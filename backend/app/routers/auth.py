from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timedelta
import uuid
import redis.asyncio as aioredis

from app.database import get_db
from app.schemas.auth import (
    RegisterRequest, LoginRequest, TokenResponse, RefreshTokenRequest,
    UserResponse, ForgotPasswordRequest, ResetPasswordRequest,
)
from app.models.user import User
from app.models.clinic import Clinic
from app.services.auth_service import (
    hash_password, verify_password, create_access_token, create_refresh_token,
    decode_token, get_user_by_email, log_audit,
)
from app.middleware.auth import get_current_user, get_redis
from app.config import get_settings

settings = get_settings()
router = APIRouter(prefix="/auth", tags=["auth"])

LOCKOUT_ATTEMPTS = 5
LOCKOUT_MINUTES = 15


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(
    body: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    existing = await get_user_by_email(db, body.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    clinic = Clinic(name=body.clinic_name)
    db.add(clinic)
    await db.flush()

    user = User(
        email=body.email,
        hashed_password=hash_password(body.password),
        full_name=body.full_name,
        clinic_id=clinic.id,
        role="admin",
        is_verified=False,
    )
    db.add(user)
    await db.flush()

    access_token = create_access_token({"sub": str(user.id)})
    refresh_token = create_refresh_token({"sub": str(user.id)})

    await log_audit(db, user.id, "register", "user", user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.jwt_access_token_expire_minutes * 60,
    )


@router.post("/login", response_model=TokenResponse)
async def login(
    body: LoginRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    ip = request.client.host if request.client else "unknown"
    lockout_key = f"lockout:{body.email}"
    attempt_key = f"attempts:{body.email}"

    if await redis.get(lockout_key):
        raise HTTPException(status_code=429, detail="Account temporarily locked. Try again in 15 minutes.")

    user = await get_user_by_email(db, body.email)
    if not user or not verify_password(body.password, user.hashed_password):
        attempts = await redis.incr(attempt_key)
        await redis.expire(attempt_key, LOCKOUT_MINUTES * 60)
        if int(attempts) >= LOCKOUT_ATTEMPTS:
            await redis.setex(lockout_key, LOCKOUT_MINUTES * 60, "1")
            await redis.delete(attempt_key)
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")

    await redis.delete(attempt_key)
    user.last_login_at = datetime.utcnow()
    await db.flush()

    access_token = create_access_token({"sub": str(user.id)})
    refresh_token = create_refresh_token({"sub": str(user.id)})

    await log_audit(db, user.id, "login", "user", user.id, ip_address=ip)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.jwt_access_token_expire_minutes * 60,
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(
    body: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    is_blacklisted = await redis.get(f"blacklist:{body.refresh_token}")
    if is_blacklisted:
        raise HTTPException(status_code=401, detail="Token revoked")

    payload = decode_token(body.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")

    access_token = create_access_token({"sub": user_id})
    new_refresh_token = create_refresh_token({"sub": user_id})

    return TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expires_in=settings.jwt_access_token_expire_minutes * 60,
    )


@router.post("/logout", status_code=200)
async def logout(
    request: Request,
    current_user: User = Depends(get_current_user),
    redis=Depends(get_redis),
):
    auth_header = request.headers.get("Authorization", "")
    token = auth_header.replace("Bearer ", "")
    if token:
        await redis.setex(f"blacklist:{token}", settings.jwt_access_token_expire_minutes * 60, "1")
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/verify-email/{token}", status_code=200)
async def verify_email(token: str, db: AsyncSession = Depends(get_db), redis=Depends(get_redis)):
    user_id = await redis.get(f"verify:{token}")
    if not user_id:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_verified = True
    await redis.delete(f"verify:{token}")
    return {"message": "Email verified successfully"}


@router.post("/forgot-password", status_code=200)
async def forgot_password(
    body: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    user = await get_user_by_email(db, body.email)
    if user:
        reset_token = str(uuid.uuid4())
        await redis.setex(f"reset:{reset_token}", 3600, str(user.id))
    return {"message": "If that email exists, a reset link has been sent"}


@router.post("/reset-password", status_code=200)
async def reset_password(
    body: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    user_id = await redis.get(f"reset:{body.token}")
    if not user_id:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.hashed_password = hash_password(body.new_password)
    await redis.delete(f"reset:{body.token}")
    return {"message": "Password reset successfully"}
