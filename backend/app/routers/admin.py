from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
import uuid

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.user import User
from app.models.clinic import Clinic
from app.models.scan import Scan
from app.schemas.auth import UserResponse

router = APIRouter(prefix="/admin", tags=["admin"])


def _require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return current_user


@router.get("/users")
async def list_all_users(
    page: int = Query(1, ge=1),
    per_page: int = Query(20),
    search: Optional[str] = None,
    clinic_id: Optional[str] = None,
    current_user: User = Depends(_require_admin),
    db: AsyncSession = Depends(get_db),
):
    q = select(User)
    if search:
        q = q.where(User.email.ilike(f"%{search}%"))
    if clinic_id:
        q = q.where(User.clinic_id == uuid.UUID(clinic_id))
    result = await db.execute(q.offset((page - 1) * per_page).limit(per_page))
    users = result.scalars().all()
    return [UserResponse.model_validate(u) for u in users]


@router.get("/clinics")
async def list_clinics(
    current_user: User = Depends(_require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Clinic))
    clinics = result.scalars().all()
    return [{"id": c.id, "name": c.name, "subscription_tier": c.subscription_tier, "is_active": c.is_active} for c in clinics]


@router.get("/stats")
async def platform_stats(
    current_user: User = Depends(_require_admin),
    db: AsyncSession = Depends(get_db),
):
    total_scans = (await db.execute(select(func.count(Scan.id)))).scalar() or 0
    total_clinics = (await db.execute(select(func.count(Clinic.id)))).scalar() or 0
    total_users = (await db.execute(select(func.count(User.id)))).scalar() or 0
    return {
        "total_scans": total_scans,
        "total_clinics": total_clinics,
        "total_users": total_users,
    }


@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    body: dict,
    current_user: User = Depends(_require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = body.get("role", user.role)
    await db.flush()
    return {"message": "Role updated"}


@router.put("/users/{user_id}/subscription")
async def update_user_subscription(
    user_id: str,
    body: dict,
    current_user: User = Depends(_require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if "tier" in body:
        user.subscription_tier = body["tier"]
    if "scans_limit" in body:
        user.scans_limit = body["scans_limit"]
    await db.flush()
    return {"message": "Subscription updated"}
