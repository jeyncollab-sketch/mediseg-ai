import uuid
from datetime import datetime
from sqlalchemy import String, Float, Integer, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSON
from app.database import Base


class SegmentationResult(Base):
    __tablename__ = "segmentation_results"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scan_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scans.id"), nullable=False, unique=True)
    model_version: Mapped[str] = mapped_column(String(100), nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    findings: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    overlay_image_s3_key: Mapped[str] = mapped_column(String(1000), nullable=True)
    heatmap_image_s3_key: Mapped[str] = mapped_column(String(1000), nullable=True)
    raw_mask_s3_key: Mapped[str] = mapped_column(String(1000), nullable=True)
    total_regions_found: Mapped[int] = mapped_column(Integer, default=0)
    total_tumor_volume_mm3: Mapped[float] = mapped_column(Float, nullable=True)
    ai_summary: Mapped[str] = mapped_column(Text, nullable=False, default="")
    report_s3_key: Mapped[str] = mapped_column(String(1000), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    scan: Mapped["Scan"] = relationship("Scan", back_populates="segmentation_result")
