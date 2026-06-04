from pydantic import BaseModel
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from app.schemas.auth import UserResponse


class ClinicResponse(BaseModel):
    id: UUID
    name: str
    subscription_tier: str
    members: List[UserResponse] = []
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ClinicUpdateRequest(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    pacs_url: Optional[str] = None
    pacs_integration_enabled: Optional[bool] = None


class ClinicStatsResponse(BaseModel):
    total_scans: int
    scans_this_month: int
    scans_this_week: int
    avg_processing_time_seconds: float
    accuracy_rate: float
    most_common_modality: str
    most_common_region: str
    findings_breakdown: dict
    monthly_scan_trend: List[dict]


class InviteMemberRequest(BaseModel):
    email: str
    role: str
