"""
Celery task for async scan processing.
"""

from celery import Celery
from app.config import get_settings
import structlog

settings = get_settings()
logger = structlog.get_logger()

celery_app = Celery(
    "mediseg",
    broker=settings.redis_url,
    backend=settings.redis_url,
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    task_track_started=True,
    worker_prefetch_multiplier=1,
    task_soft_time_limit=120,
    task_time_limit=180,
    task_routes={"mediseg.process_scan": {"queue": "segmentation"}},
)


@celery_app.task(
    name="mediseg.process_scan",
    bind=True,
    max_retries=2,
    acks_late=True,
)
def process_scan_task(self, scan_id: str):
    """Full async scan processing pipeline."""
    import asyncio
    import tempfile
    import os
    import numpy as np
    import cv2
    from datetime import datetime

    async def _run():
        import redis.asyncio as aioredis
        from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
        from sqlalchemy import select

        def _make_async_url(url: str) -> str:
            if url.startswith("postgresql://"):
                return url.replace("postgresql://", "postgresql+asyncpg://", 1)
            return url

        engine = create_async_engine(_make_async_url(settings.database_url))
        AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        redis_client = aioredis.from_url(settings.redis_url, decode_responses=True)

        import uuid
        scan_uuid = uuid.UUID(scan_id)

        async with AsyncSessionLocal() as db:
            from app.models.scan import Scan, ScanStatus
            from app.models.segmentation_result import SegmentationResult
            from app.models.clinic import Clinic

            result = await db.execute(select(Scan).where(Scan.id == scan_uuid))
            scan = result.scalar_one_or_none()
            if not scan:
                logger.error("scan_not_found", scan_id=scan_id)
                return

            try:
                scan.status = ScanStatus.PROCESSING
                scan.processing_started_at = datetime.utcnow()
                await db.commit()

                await redis_client.setex(f"scan_progress:{scan_id}", 600, "10")

                # Download file
                from app.services.s3_service import download_file_from_s3, upload_file_to_s3
                file_data = await download_file_from_s3(scan.s3_key)

                await redis_client.setex(f"scan_progress:{scan_id}", 600, "30")

                # Write to temp file
                ext = scan.original_filename.rsplit(".", 1)[-1] if "." in scan.original_filename else "png"
                with tempfile.NamedTemporaryFile(suffix=f".{ext}", delete=False) as tmp:
                    tmp.write(file_data)
                    tmp_path = tmp.name

                await redis_client.setex(f"scan_progress:{scan_id}", 600, "50")

                # Run AI pipeline
                from app.ai.segmentation import get_model
                model = get_model(settings.ai_model_path, settings.ai_device)
                pipeline_result = model.run_full_pipeline(
                    tmp_path, scan.file_format, scan.modality, scan.body_region
                )

                await redis_client.setex(f"scan_progress:{scan_id}", 600, "75")

                # Save overlay image
                overlay_img = pipeline_result["overlay_image"]
                _, overlay_bytes = cv2.imencode(".png", overlay_img)
                overlay_key = f"clinics/{scan.clinic_id}/scans/{scan_id}/overlay.png"
                await upload_file_to_s3(overlay_bytes.tobytes(), overlay_key, "image/png")

                os.unlink(tmp_path)

                await redis_client.setex(f"scan_progress:{scan_id}", 600, "90")

                # Save result to DB
                seg_result = SegmentationResult(
                    scan_id=scan_uuid,
                    model_version=pipeline_result["model_version"],
                    confidence_score=pipeline_result["confidence_score"],
                    findings=pipeline_result["findings"],
                    overlay_image_s3_key=overlay_key,
                    total_regions_found=pipeline_result["total_regions"],
                    ai_summary=pipeline_result["ai_summary"],
                )
                db.add(seg_result)

                completed_at = datetime.utcnow()
                duration = (completed_at - scan.processing_started_at).total_seconds()
                scan.status = ScanStatus.COMPLETED
                scan.processing_completed_at = completed_at
                scan.processing_duration_seconds = duration

                await db.commit()

                # Generate PDF report
                result_row = await db.execute(
                    select(SegmentationResult).where(SegmentationResult.scan_id == scan_uuid)
                )
                seg = result_row.scalar_one_or_none()

                clinic_result = await db.execute(select(Clinic).where(Clinic.id == scan.clinic_id))
                clinic = clinic_result.scalar_one_or_none()

                if seg and clinic:
                    from app.services.report_generator import generate_report_for_scan
                    await generate_report_for_scan(scan, seg, db, clinic_name=clinic.name)

                await redis_client.setex(f"scan_progress:{scan_id}", 600, "100")
                logger.info("scan_processed", scan_id=scan_id, duration=duration)

            except Exception as e:
                logger.error("scan_processing_failed", scan_id=scan_id, error=str(e))
                result2 = await db.execute(select(Scan).where(Scan.id == scan_uuid))
                scan2 = result2.scalar_one_or_none()
                if scan2:
                    from app.models.scan import ScanStatus
                    scan2.status = ScanStatus.FAILED
                    scan2.error_message = str(e)
                    await db.commit()

        await redis_client.aclose()
        await engine.dispose()

    import asyncio
    try:
        loop = asyncio.get_event_loop()
        if loop.is_closed():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
        loop.run_until_complete(_run())
    except Exception as e:
        logger.error("celery_task_error", scan_id=scan_id, error=str(e))
