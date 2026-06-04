from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from datetime import datetime


class FindingResponse(BaseModel):
    region_id: str
    label: str
    name: str
    confidence: float
    color_hex: str
    area_mm2: Optional[float] = None
    volume_mm3: Optional[float] = None
    bounding_box: dict
    organ_contacts: List[str]
    severity: str


class SegmentationResultResponse(BaseModel):
    id: UUID
    scan_id: UUID
    model_version: str
    confidence_score: float
    findings: List[FindingResponse]
    total_regions_found: int
    total_tumor_volume_mm3: Optional[float] = None
    ai_summary: str
    overlay_image_url: Optional[str] = None
    heatmap_image_url: Optional[str] = None
    report_download_url: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ScanUploadResponse(BaseModel):
    scan_id: UUID
    status: str
    message: str
    task_id: str


class ScanStatusResponse(BaseModel):
    scan_id: UUID
    status: str
    progress_percent: int
    processing_duration_seconds: Optional[float] = None
    error_message: Optional[str] = None
    result: Optional[SegmentationResultResponse] = None

    model_config = {"from_attributes": True}


class ScanSummary(BaseModel):
    id: UUID
    patient_id: str
    modality: str
    body_region: str
    status: str
    total_regions_found: Optional[int] = None
    confidence_score: Optional[float] = None
    created_at: datetime
    processing_duration_seconds: Optional[float] = None

    model_config = {"from_attributes": True}


class ScanListResponse(BaseModel):
    scans: List[ScanSummary]
    total: int
    page: int
    per_page: int
    total_pages: int
