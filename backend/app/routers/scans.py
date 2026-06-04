from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import Optional
from datetime import datetime
import uuid
import math
import redis.asyncio as aioredis

from app.database import get_db
from app.middleware.auth import get_current_user, get_redis
from app.models.user import User
from app.models.scan import Scan, ScanStatus, Modality, BodyRegion, FileFormat
from app.models.segmentation_result import SegmentationResult
from app.schemas.scan import (
    ScanUploadResponse, ScanStatusResponse, ScanListResponse, ScanSummary,
    SegmentationResultResponse, FindingResponse,
)
from app.services.s3_service import upload_file_to_s3, generate_presigned_url, delete_s3_file
from app.services.auth_service import log_audit
from app.config import get_settings
import structlog

settings = get_settings()
logger = structlog.get_logger()
router = APIRouter(prefix="/scans", tags=["scans"])

ALLOWED_EXTENSIONS = {".dcm", ".dicom", ".png", ".jpg", ".jpeg", ".nii", ".gz"}
ALLOWED_CONTENT_TYPES = {
    "image/png", "image/jpeg", "application/dicom",
    "application/octet-stream",
}


def _detect_format(filename: str) -> str:
    name = filename.lower()
    if name.endswith(".dcm") or name.endswith(".dicom"):
        return FileFormat.DICOM
    if name.endswith(".nii") or name.endswith(".nii.gz"):
        return FileFormat.NIFTI
    if name.endswith(".png"):
        return FileFormat.PNG
    return FileFormat.JPEG


@router.post("/upload", response_model=ScanUploadResponse, status_code=201)
async def upload_scan(
    request: Request,
    file: UploadFile = File(...),
    patient_id: str = Form(...),
    modality: str = Form(...),
    body_region: str = Form(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Validate quota
    if current_user.scans_used_this_month >= current_user.scans_limit:
        raise HTTPException(status_code=429, detail="Monthly scan quota exceeded")

    # Validate file size
    file_data = await file.read()
    size_mb = len(file_data) / (1024 * 1024)
    if size_mb > settings.max_upload_size_mb:
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.max_upload_size_mb}MB limit")

    # Validate extension
    filename = file.filename or "upload"
    ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported file format")

    scan_id = uuid.uuid4()
    file_format = _detect_format(filename)
    s3_key = f"clinics/{current_user.clinic_id}/scans/{scan_id}/original{ext}"

    await upload_file_to_s3(file_data, s3_key, file.content_type or "application/octet-stream")

    scan = Scan(
        id=scan_id,
        user_id=current_user.id,
        clinic_id=current_user.clinic_id,
        patient_id=patient_id,
        modality=modality,
        body_region=body_region,
        original_filename=filename,
        s3_key=s3_key,
        file_size_bytes=len(file_data),
        file_format=file_format,
        status=ScanStatus.UPLOADED,
    )
    db.add(scan)

    current_user.scans_used_this_month += 1
    await db.flush()

    # Dispatch Celery task
    from app.tasks.process_scan import process_scan_task
    task = process_scan_task.delay(str(scan_id))
    scan.celery_task_id = task.id
    await db.flush()

    ip = request.client.host if request.client else None
    await log_audit(db, current_user.id, "scan_uploaded", "scan", scan_id, ip_address=ip)

    return ScanUploadResponse(
        scan_id=scan_id,
        status="UPLOADED",
        message="Scan uploaded successfully. Processing started.",
        task_id=task.id,
    )


@router.get("/", response_model=ScanListResponse)
async def list_scans(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    modality: Optional[str] = None,
    body_region: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = [
        Scan.clinic_id == current_user.clinic_id,
        Scan.deleted_at == None,
    ]
    if status:
        conditions.append(Scan.status == status)
    if modality:
        conditions.append(Scan.modality == modality)
    if body_region:
        conditions.append(Scan.body_region == body_region)
    if search:
        conditions.append(Scan.patient_id.ilike(f"%{search}%"))

    count_result = await db.execute(select(func.count(Scan.id)).where(and_(*conditions)))
    total = count_result.scalar() or 0

    offset = (page - 1) * per_page
    result = await db.execute(
        select(Scan)
        .where(and_(*conditions))
        .order_by(Scan.created_at.desc())
        .offset(offset)
        .limit(per_page)
    )
    scans = result.scalars().all()

    scan_summaries = []
    for scan in scans:
        seg = scan.segmentation_result
        scan_summaries.append(ScanSummary(
            id=scan.id,
            patient_id=scan.patient_id,
            modality=scan.modality,
            body_region=scan.body_region,
            status=scan.status,
            total_regions_found=seg.total_regions_found if seg else None,
            confidence_score=seg.confidence_score if seg else None,
            created_at=scan.created_at,
            processing_duration_seconds=scan.processing_duration_seconds,
        ))

    return ScanListResponse(
        scans=scan_summaries,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=math.ceil(total / per_page) if total else 0,
    )


def _build_result_response(seg: SegmentationResult) -> SegmentationResultResponse:
    findings = [FindingResponse(**f) for f in (seg.findings or [])]
    return SegmentationResultResponse(
        id=seg.id,
        scan_id=seg.scan_id,
        model_version=seg.model_version,
        confidence_score=seg.confidence_score,
        findings=findings,
        total_regions_found=seg.total_regions_found,
        total_tumor_volume_mm3=seg.total_tumor_volume_mm3,
        ai_summary=seg.ai_summary,
        overlay_image_url=generate_presigned_url(seg.overlay_image_s3_key) if seg.overlay_image_s3_key else None,
        heatmap_image_url=generate_presigned_url(seg.heatmap_image_s3_key) if seg.heatmap_image_s3_key else None,
        report_download_url=generate_presigned_url(seg.report_s3_key) if seg.report_s3_key else None,
        created_at=seg.created_at,
    )


@router.get("/{scan_id}", response_model=ScanStatusResponse)
async def get_scan(
    scan_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Scan).where(Scan.id == scan_id, Scan.clinic_id == current_user.clinic_id, Scan.deleted_at == None)
    )
    scan = result.scalar_one_or_none()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    ip = request.client.host if request.client else None
    await log_audit(db, current_user.id, "scan_viewed", "scan", scan_id, ip_address=ip)

    seg_response = None
    if scan.segmentation_result:
        seg_response = _build_result_response(scan.segmentation_result)

    progress = 0
    if scan.status == ScanStatus.PROCESSING:
        progress = 50
    elif scan.status == ScanStatus.COMPLETED:
        progress = 100

    return ScanStatusResponse(
        scan_id=scan.id,
        status=scan.status,
        progress_percent=progress,
        processing_duration_seconds=scan.processing_duration_seconds,
        error_message=scan.error_message,
        result=seg_response,
    )


@router.get("/{scan_id}/status", response_model=ScanStatusResponse)
async def get_scan_status(
    scan_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    result = await db.execute(
        select(Scan).where(Scan.id == scan_id, Scan.clinic_id == current_user.clinic_id)
    )
    scan = result.scalar_one_or_none()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    progress_raw = await redis.get(f"scan_progress:{scan_id}")
    progress = int(progress_raw) if progress_raw else (100 if scan.status == ScanStatus.COMPLETED else 0)

    seg_response = None
    if scan.status == ScanStatus.COMPLETED and scan.segmentation_result:
        seg_response = _build_result_response(scan.segmentation_result)

    return ScanStatusResponse(
        scan_id=scan.id,
        status=scan.status,
        progress_percent=progress,
        processing_duration_seconds=scan.processing_duration_seconds,
        error_message=scan.error_message,
        result=seg_response,
    )


@router.delete("/{scan_id}", status_code=204)
async def delete_scan(
    scan_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Scan).where(Scan.id == scan_id, Scan.clinic_id == current_user.clinic_id, Scan.deleted_at == None)
    )
    scan = result.scalar_one_or_none()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    if current_user.role != "admin" and scan.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    # Delete S3 files
    await delete_s3_file(scan.s3_key)
    if scan.segmentation_result:
        seg = scan.segmentation_result
        if seg.overlay_image_s3_key:
            await delete_s3_file(seg.overlay_image_s3_key)
        if seg.report_s3_key:
            await delete_s3_file(seg.report_s3_key)

    scan.deleted_at = datetime.utcnow()
    await db.flush()


@router.get("/{scan_id}/report")
async def get_report(
    scan_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Scan).where(Scan.id == scan_id, Scan.clinic_id == current_user.clinic_id)
    )
    scan = result.scalar_one_or_none()
    if not scan or not scan.segmentation_result:
        raise HTTPException(status_code=404, detail="Report not available")

    seg = scan.segmentation_result
    if not seg.report_s3_key:
        # Generate report now
        from app.services.report_generator import generate_report_for_scan
        await generate_report_for_scan(scan, seg, db)

    ip = request.client.host if request.client else None
    await log_audit(db, current_user.id, "report_downloaded", "scan", scan_id, ip_address=ip)

    return {"report_url": generate_presigned_url(seg.report_s3_key)}


@router.post("/{scan_id}/reprocess", status_code=200)
async def reprocess_scan(
    scan_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")

    result = await db.execute(
        select(Scan).where(Scan.id == scan_id, Scan.clinic_id == current_user.clinic_id)
    )
    scan = result.scalar_one_or_none()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    scan.status = ScanStatus.UPLOADED
    scan.error_message = None
    await db.flush()

    from app.tasks.process_scan import process_scan_task
    task = process_scan_task.delay(str(scan_id))
    scan.celery_task_id = task.id
    await db.flush()

    return {"message": "Scan queued for reprocessing", "task_id": task.id}
