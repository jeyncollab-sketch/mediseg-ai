import uuid
from datetime import datetime
from sqlalchemy import String, Integer, Float, DateTime, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
import enum


class Modality(str, enum.Enum):
    MRI = "MRI"
    CT = "CT"
    XRAY = "XRAY"
    ULTRASOUND = "ULTRASOUND"


class BodyRegion(str, enum.Enum):
    BRAIN = "BRAIN"
    LUNG = "LUNG"
    LIVER = "LIVER"
    KIDNEY = "KIDNEY"
    PROSTATE = "PROSTATE"
    BREAST = "BREAST"
    SPINE = "SPINE"
    PELVIS = "PELVIS"
    ABDOMEN = "ABDOMEN"
    OTHER = "OTHER"


class FileFormat(str, enum.Enum):
    DICOM = "DICOM"
    PNG = "PNG"
    JPEG = "JPEG"
    NIFTI = "NIFTI"


class ScanStatus(str, enum.Enum):
    UPLOADED = "UPLOADED"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class Scan(Base):
    __tablename__ = "scans"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    clinic_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("clinics.id"), nullable=False)
    patient_id: Mapped[str] = mapped_column(String(255), nullable=False)
    modality: Mapped[str] = mapped_column(SAEnum(Modality, name="modality_enum"), nullable=False)
    body_region: Mapped[str] = mapped_column(SAEnum(BodyRegion, name="body_region_enum"), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(500), nullable=False)
    s3_key: Mapped[str] = mapped_column(String(1000), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    file_format: Mapped[str] = mapped_column(SAEnum(FileFormat, name="file_format_enum"), nullable=False)
    status: Mapped[str] = mapped_column(
        SAEnum(ScanStatus, name="scan_status_enum"),
        default=ScanStatus.UPLOADED,
        nullable=False,
    )
    celery_task_id: Mapped[str] = mapped_column(String(255), nullable=True)
    processing_started_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    processing_completed_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    processing_duration_seconds: Mapped[float] = mapped_column(Float, nullable=True)
    error_message: Mapped[str] = mapped_column(Text, nullable=True)
    deleted_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user: Mapped["User"] = relationship("User", back_populates="scans")
    clinic: Mapped["Clinic"] = relationship("Clinic", back_populates="scans")
    segmentation_result: Mapped["SegmentationResult"] = relationship(
        "SegmentationResult", back_populates="scan", uselist=False
    )
