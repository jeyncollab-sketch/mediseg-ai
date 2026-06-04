"""
MediSeg AI — Core segmentation pipeline.

Uses segmentation_models_pytorch with a UNet backbone (EfficientNet-B4 encoder).
Falls back to DEMO mode when real weights are not available.
"""

import torch
import torch.nn as nn
import numpy as np
import cv2
from PIL import Image
from pathlib import Path
from typing import Optional
import uuid

try:
    import pydicom
    HAS_PYDICOM = True
except ImportError:
    HAS_PYDICOM = False

try:
    import SimpleITK as sitk
    HAS_SITK = True
except ImportError:
    HAS_SITK = False

try:
    import segmentation_models_pytorch as smp
    HAS_SMP = True
except ImportError:
    HAS_SMP = False


class MediSegModel:
    """Main segmentation model wrapper"""

    LABEL_COLORS = {
        "tumor": "#FF4444",
        "lesion": "#FF8800",
        "organ": "#44BB44",
        "fracture": "#4488FF",
        "mass": "#FF44FF",
        "edema": "#FFFF44",
    }

    def __init__(self, model_path: str, device: str = "cpu", confidence_threshold: float = 0.5):
        self.device = torch.device(device)
        self.confidence_threshold = confidence_threshold
        self.model_path = model_path
        self.demo_mode = True
        self.model = self._load_model()

    def _load_model(self) -> Optional[nn.Module]:
        if not HAS_SMP:
            self.demo_mode = True
            return None
        try:
            model = smp.Unet(
                encoder_name="efficientnet-b4",
                encoder_weights=None,
                in_channels=3,
                classes=6,
            )
            if Path(self.model_path).exists():
                checkpoint = torch.load(self.model_path, map_location=self.device)
                model.load_state_dict(checkpoint["model_state_dict"])
                model.eval()
                self.demo_mode = False
            else:
                self.demo_mode = True
            model.to(self.device)
            return model
        except Exception:
            self.demo_mode = True
            return None

    def preprocess(self, image_array: np.ndarray) -> torch.Tensor:
        img = cv2.resize(image_array, (512, 512))
        if len(img.shape) == 2:
            img = np.stack([img, img, img], axis=-1)
        img = img.astype(np.float32)
        img = (img - img.min()) / (img.max() - img.min() + 1e-8)
        tensor = torch.FloatTensor(img).permute(2, 0, 1).unsqueeze(0)
        return tensor.to(self.device)

    def load_image(self, file_path: str, file_format: str) -> np.ndarray:
        if file_format == "DICOM" and HAS_PYDICOM:
            dcm = pydicom.dcmread(file_path)
            array = dcm.pixel_array.astype(np.float32)
            if hasattr(dcm, "RescaleSlope"):
                array = array * float(dcm.RescaleSlope) + float(dcm.RescaleIntercept)
            array = np.clip(array, -1000, 3000)
            return array
        elif file_format == "NIFTI" and HAS_SITK:
            img = sitk.ReadImage(file_path)
            return sitk.GetArrayFromImage(img)[0]
        else:
            img = Image.open(file_path).convert("RGB")
            return np.array(img)

    def run_inference(self, tensor: torch.Tensor) -> np.ndarray:
        if self.demo_mode or self.model is None:
            return self._generate_demo_masks(tensor)
        with torch.no_grad():
            output = self.model(tensor)
            probs = torch.sigmoid(output)
            return probs.squeeze(0).cpu().numpy()

    def _generate_demo_masks(self, tensor: torch.Tensor) -> np.ndarray:
        masks = np.zeros((6, 512, 512), dtype=np.float32)
        center_x = np.random.randint(180, 330)
        center_y = np.random.randint(180, 330)
        radius_x = np.random.randint(25, 55)
        radius_y = np.random.randint(20, 45)
        y_coords, x_coords = np.ogrid[:512, :512]
        ellipse_mask = ((x_coords - center_x) ** 2 / radius_x ** 2 +
                        (y_coords - center_y) ** 2 / radius_y ** 2) <= 1
        masks[0][ellipse_mask] = 0.85 + np.random.rand(*masks[0][ellipse_mask].shape) * 0.1
        masks[1][200:230, 280:310] = 0.72
        return masks

    def post_process(self, masks: np.ndarray, original_image: np.ndarray,
                     pixel_spacing_mm: float = 0.5) -> dict:
        label_names = ["tumor", "lesion", "organ", "fracture", "mass", "edema"]
        findings = []

        overlay = cv2.resize(original_image.copy(), (512, 512))
        if len(overlay.shape) == 2:
            overlay = cv2.cvtColor(overlay.astype(np.uint8), cv2.COLOR_GRAY2BGR)
        else:
            overlay = overlay.astype(np.uint8)
        overlay = ((overlay - overlay.min()) /
                   (overlay.max() - overlay.min() + 1e-8) * 255).astype(np.uint8)

        for i, label in enumerate(label_names):
            mask = (masks[i] > self.confidence_threshold).astype(np.uint8)
            if mask.sum() == 0:
                continue

            num_components, labeled, stats, _ = cv2.connectedComponentsWithStats(mask)

            for comp_idx in range(1, num_components):
                comp_mask = (labeled == comp_idx).astype(np.uint8)
                pixel_count = int(comp_mask.sum())
                if pixel_count < 50:
                    continue

                x = int(stats[comp_idx, cv2.CC_STAT_LEFT])
                y = int(stats[comp_idx, cv2.CC_STAT_TOP])
                w = int(stats[comp_idx, cv2.CC_STAT_WIDTH])
                h = int(stats[comp_idx, cv2.CC_STAT_HEIGHT])

                area_mm2 = round(pixel_count * pixel_spacing_mm ** 2, 2)
                max_confidence = float(masks[i][comp_mask == 1].max())

                color_hex = self.LABEL_COLORS.get(label, "#FFFFFF")
                color_bgr = self._hex_to_bgr(color_hex)

                colored_mask = np.zeros_like(overlay)
                colored_mask[comp_mask == 1] = color_bgr
                overlay = cv2.addWeighted(overlay, 1.0, colored_mask, 0.4, 0)
                contours, _ = cv2.findContours(comp_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                cv2.drawContours(overlay, contours, -1, color_bgr, 2)

                if area_mm2 > 1000:
                    severity = "high"
                elif area_mm2 > 200:
                    severity = "medium"
                else:
                    severity = "low"

                findings.append({
                    "region_id": str(uuid.uuid4()),
                    "label": label,
                    "name": f"{label.capitalize()} region {len(findings) + 1}",
                    "confidence": round(max_confidence, 3),
                    "color_hex": color_hex,
                    "pixel_count": pixel_count,
                    "area_mm2": area_mm2,
                    "volume_mm3": None,
                    "bounding_box": {"x": x, "y": y, "w": w, "h": h},
                    "organ_contacts": [],
                    "severity": severity,
                })

        return {
            "findings": findings,
            "overlay_image": overlay,
            "total_regions": len(findings),
            "demo_mode": self.demo_mode,
        }

    def _hex_to_bgr(self, hex_color: str) -> tuple:
        hex_color = hex_color.lstrip("#")
        r = int(hex_color[0:2], 16)
        g = int(hex_color[2:4], 16)
        b = int(hex_color[4:6], 16)
        return (b, g, r)

    def generate_ai_summary(self, findings: list, modality: str, body_region: str, demo_mode: bool) -> str:
        if not findings:
            summary = f"No significant abnormalities detected in this {modality} scan of the {body_region.lower()} region."
        else:
            tumor_count = sum(1 for f in findings if f["label"] == "tumor")
            lesion_count = sum(1 for f in findings if f["label"] == "lesion")
            high_severity = sum(1 for f in findings if f["severity"] == "high")

            summary = f"Analysis identified {len(findings)} region(s) of interest"
            if tumor_count:
                summary += f" including {tumor_count} potential tumor(s)"
            if lesion_count:
                summary += f" and {lesion_count} lesion(s)"
            summary += f" in the {body_region.lower()} {modality} scan."
            if high_severity:
                summary += f" {high_severity} finding(s) require immediate radiologist review."

        if demo_mode:
            summary = "[DEMO MODE] " + summary
        return summary

    def run_full_pipeline(self, file_path: str, file_format: str,
                          modality: str, body_region: str) -> dict:
        original = self.load_image(file_path, file_format)
        tensor = self.preprocess(original)
        masks = self.run_inference(tensor)
        result = self.post_process(masks, original)
        result["ai_summary"] = self.generate_ai_summary(
            result["findings"], modality, body_region, result["demo_mode"]
        )
        result["model_version"] = "unet-efficientnet-b4-v1.0" + ("-demo" if self.demo_mode else "")
        result["confidence_score"] = (
            round(float(np.mean([f["confidence"] for f in result["findings"]])), 3)
            if result["findings"] else 0.0
        )
        return result


_model_singleton: Optional[MediSegModel] = None


def get_model(model_path: str = "./ai/weights/unet_segmentation.pth", device: str = "cpu") -> MediSegModel:
    global _model_singleton
    if _model_singleton is None:
        _model_singleton = MediSegModel(model_path=model_path, device=device)
    return _model_singleton
