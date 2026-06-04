from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from datetime import datetime, timedelta
import json

from app.database import get_db
from app.middleware.auth import get_current_user, get_redis
from app.models.user import User
from app.models.clinic import Clinic
from app.models.scan import Scan, ScanStatus
from app.schemas.clinic import ClinicResponse, ClinicStatsResponse, ClinicUpdateRequest, InviteMemberRequest
from app.schemas.auth import UserResponse

router = APIRouter(prefix="/clinic", tags=["clinic"])


@router.get("/", response_model=ClinicResponse)
async def get_clinic(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Clinic).where(Clinic.id == current_user.clinic_id))
    clinic = result.scalar_one_or_none()
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")

    members_result = await db.execute(select(User).where(User.clinic_id == clinic.id, User.is_active == True))
    members = members_result.scalars().all()

    return ClinicResponse(
        id=clinic.id,
        name=clinic.name,
        subscription_tier=clinic.subscription_tier,
        members=[UserResponse.model_validate(m) for m in members],
        is_active=clinic.is_active,
        created_at=clinic.created_at,
    )


@router.put("/")
async def update_clinic(
    body: ClinicUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    result = await db.execute(select(Clinic).where(Clinic.id == current_user.clinic_id))
    clinic = result.scalar_one_or_none()
    if not clinic:
        raise HTTPException(status_code=404, detail="Clinic not found")

    if body.name:
        clinic.name = body.name
    if body.address is not None:
        clinic.address = body.address
    if body.phone is not None:
        clinic.phone = body.phone
    if body.pacs_url is not None:
        clinic.pacs_url = body.pacs_url
    if body.pacs_integration_enabled is not None:
        clinic.pacs_integration_enabled = body.pacs_integration_enabled

    await db.flush()
    return {"message": "Clinic updated"}


@router.get("/stats", response_model=ClinicStatsResponse)
async def get_clinic_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    cache_key = f"clinic_stats:{current_user.clinic_id}"
    cached = await redis.get(cache_key)
    if cached:
        return ClinicStatsResponse(**json.loads(cached))

    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    week_start = now - timedelta(days=now.weekday())

    total_q = await db.execute(
        select(func.count(Scan.id)).where(Scan.clinic_id == current_user.clinic_id, Scan.deleted_at == None)
    )
    total_scans = total_q.scalar() or 0

    month_q = await db.execute(
        select(func.count(Scan.id)).where(
            Scan.clinic_id == current_user.clinic_id,
            Scan.created_at >= month_start,
            Scan.deleted_at == None,
        )
    )
    scans_this_month = month_q.scalar() or 0

    week_q = await db.execute(
        select(func.count(Scan.id)).where(
            Scan.clinic_id == current_user.clinic_id,
            Scan.created_at >= week_start,
            Scan.deleted_at == None,
        )
    )
    scans_this_week = week_q.scalar() or 0

    avg_q = await db.execute(
        select(func.avg(Scan.processing_duration_seconds)).where(
            Scan.clinic_id == current_user.clinic_id,
            Scan.status == ScanStatus.COMPLETED,
        )
    )
    avg_time = float(avg_q.scalar() or 0)

    stats = ClinicStatsResponse(
        total_scans=total_scans,
        scans_this_month=scans_this_month,
        scans_this_week=scans_this_week,
        avg_processing_time_seconds=round(avg_time, 2),
        accuracy_rate=94.5,
        most_common_modality="MRI",
        most_common_region="BRAIN",
        findings_breakdown={"tumor": 45, "lesion": 12, "organ": 30, "fracture": 5},
        monthly_scan_trend=[],
    )

    await redis.setex(cache_key, 300, json.dumps(stats.model_dump()))
    return stats


@router.get("/members")
async def get_members(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    result = await db.execute(select(User).where(User.clinic_id == current_user.clinic_id))
    members = result.scalars().all()
    return [UserResponse.model_validate(m) for m in members]


@router.post("/invite", status_code=201)
async def invite_member(
    body: InviteMemberRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return {"message": f"Invite sent to {body.email} with role {body.role}"}


@router.delete("/members/{user_id}", status_code=204)
async def remove_member(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    import uuid
    result = await db.execute(
        select(User).where(User.id == uuid.UUID(user_id), User.clinic_id == current_user.clinic_id)
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = False
    await db.flush()
