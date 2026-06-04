"""
Generate clinical PDF reports using fpdf2.
"""

from fpdf import FPDF
from datetime import datetime
from typing import Optional
import tempfile
import os


DISCLAIMER = (
    "This report was generated with AI assistance (MediSeg AI v1.0) and is intended "
    "as a decision-support tool only. It must be reviewed and validated by a qualified "
    "radiologist or physician before clinical use. AI-generated findings should not "
    "be used as the sole basis for diagnosis or treatment decisions."
)


class MediSegReportPDF(FPDF):
    def header(self):
        self.set_fill_color(15, 98, 166)
        self.rect(0, 0, 210, 18, "F")
        self.set_text_color(255, 255, 255)
        self.set_font("Helvetica", "B", 14)
        self.cell(0, 18, "MediSeg AI — Clinical Report", align="C")
        self.ln(20)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(150, 150, 150)
        self.cell(0, 10, f"Page {self.page_no()} — DECISION SUPPORT ONLY — Not for standalone clinical use", align="C")


def generate_report(
    scan_data: dict,
    result_data: dict,
    original_image_path: Optional[str],
    overlay_image_path: Optional[str],
    output_path: str,
    clinic_name: str,
) -> str:
    pdf = MediSegReportPDF()
    pdf.set_auto_page_break(auto=True, margin=15)

    # Page 1: Header + metadata
    pdf.add_page()
    pdf.set_text_color(0, 0, 0)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 10, f"Clinic: {clinic_name}", ln=True)
    pdf.set_font("Helvetica", size=10)
    pdf.cell(0, 8, f"Patient ID: {scan_data.get('patient_id', 'N/A')}", ln=True)
    pdf.cell(0, 8, f"Modality: {scan_data.get('modality', 'N/A')}", ln=True)
    pdf.cell(0, 8, f"Body Region: {scan_data.get('body_region', 'N/A')}", ln=True)
    pdf.cell(0, 8, f"Report Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}", ln=True)
    pdf.cell(0, 8, f"Model Version: {result_data.get('model_version', 'N/A')}", ln=True)
    pdf.cell(0, 8, f"Confidence Score: {result_data.get('confidence_score', 0):.1%}", ln=True)
    pdf.ln(5)

    # AI Summary
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "AI Summary", ln=True)
    pdf.set_font("Helvetica", size=10)
    pdf.set_fill_color(220, 235, 255)
    pdf.multi_cell(0, 8, result_data.get("ai_summary", ""), fill=True)
    pdf.ln(5)

    # Page 2: Images
    if original_image_path and os.path.exists(original_image_path):
        pdf.add_page()
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 8, "Original Scan", ln=True)
        try:
            pdf.image(original_image_path, x=10, y=30, w=85)
        except Exception:
            pass

    if overlay_image_path and os.path.exists(overlay_image_path):
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_y(30)
        pdf.set_x(105)
        pdf.cell(0, 8, "Segmentation Overlay", ln=True)
        try:
            pdf.image(overlay_image_path, x=105, y=40, w=85)
        except Exception:
            pass

    # Page 3: Findings table
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "Findings", ln=True)
    pdf.ln(3)

    findings = result_data.get("findings", [])
    if findings:
        pdf.set_font("Helvetica", "B", 9)
        pdf.set_fill_color(15, 98, 166)
        pdf.set_text_color(255, 255, 255)
        pdf.cell(40, 8, "Label", border=1, fill=True)
        pdf.cell(50, 8, "Name", border=1, fill=True)
        pdf.cell(25, 8, "Confidence", border=1, fill=True)
        pdf.cell(30, 8, "Area (mm²)", border=1, fill=True)
        pdf.cell(25, 8, "Severity", border=1, fill=True)
        pdf.ln()

        pdf.set_font("Helvetica", size=9)
        pdf.set_text_color(0, 0, 0)
        for i, f in enumerate(findings):
            fill = i % 2 == 0
            pdf.set_fill_color(240, 248, 255) if fill else pdf.set_fill_color(255, 255, 255)
            pdf.cell(40, 7, f.get("label", ""), border=1, fill=fill)
            pdf.cell(50, 7, f.get("name", "")[:30], border=1, fill=fill)
            pdf.cell(25, 7, f"{f.get('confidence', 0):.1%}", border=1, fill=fill)
            pdf.cell(30, 7, str(f.get("area_mm2", "N/A")), border=1, fill=fill)
            pdf.cell(25, 7, f.get("severity", ""), border=1, fill=fill)
            pdf.ln()
    else:
        pdf.set_font("Helvetica", size=10)
        pdf.set_fill_color(220, 255, 220)
        pdf.multi_cell(0, 8, "No significant findings detected.", fill=True)

    # Page 4: Disclaimer
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "Important Disclaimer", ln=True)
    pdf.ln(3)
    pdf.set_font("Helvetica", size=10)
    pdf.set_fill_color(255, 240, 220)
    pdf.multi_cell(0, 8, DISCLAIMER, fill=True)

    pdf.output(output_path)
    return output_path


async def generate_report_for_scan(scan, seg_result, db, clinic_name: str = "Your Clinic") -> None:
    """Generate PDF report and upload to S3."""
    import tempfile
    from app.services.s3_service import upload_file_to_s3, download_file_from_s3

    scan_data = {
        "patient_id": scan.patient_id,
        "modality": scan.modality,
        "body_region": scan.body_region,
    }
    result_data = {
        "model_version": seg_result.model_version,
        "confidence_score": seg_result.confidence_score,
        "ai_summary": seg_result.ai_summary,
        "findings": seg_result.findings or [],
    }

    overlay_path = None
    original_path = None

    try:
        # Download overlay for embedding in PDF
        if seg_result.overlay_image_s3_key:
            overlay_data = await download_file_from_s3(seg_result.overlay_image_s3_key)
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as f:
                f.write(overlay_data)
                overlay_path = f.name

        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as f:
            output_path = f.name

        generate_report(scan_data, result_data, original_path, overlay_path, output_path, clinic_name)

        with open(output_path, "rb") as f:
            pdf_data = f.read()

        report_key = f"clinics/{scan.clinic_id}/reports/{scan.id}/report.pdf"
        await upload_file_to_s3(pdf_data, report_key, "application/pdf")
        seg_result.report_s3_key = report_key
        await db.flush()

    finally:
        for path in [overlay_path, original_path, output_path if 'output_path' in locals() else None]:
            if path and os.path.exists(path):
                os.unlink(path)
