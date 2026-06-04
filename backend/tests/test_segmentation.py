import pytest
import numpy as np
from app.ai.segmentation import MediSegModel


@pytest.fixture
def demo_model():
    model = MediSegModel(model_path="./nonexistent_weights.pth", device="cpu", confidence_threshold=0.5)
    assert model.demo_mode is True
    return model


def test_demo_mode_returns_masks(demo_model):
    dummy_tensor = None  # demo mode doesn't use the tensor
    masks = demo_model._generate_demo_masks(dummy_tensor)
    assert masks.shape == (6, 512, 512)
    assert masks.dtype == np.float32
    assert masks.max() > 0


def test_preprocess_output_shape(demo_model):
    import numpy as np
    img = np.random.randint(0, 255, (256, 256, 3), dtype=np.uint8)
    tensor = demo_model.preprocess(img)
    assert tensor.shape == (1, 3, 512, 512)


def test_post_process_structure(demo_model):
    masks = demo_model._generate_demo_masks(None)
    img = np.random.randint(0, 255, (256, 256, 3), dtype=np.uint8)
    result = demo_model.post_process(masks, img)
    assert "findings" in result
    assert "overlay_image" in result
    assert "total_regions" in result
    assert isinstance(result["findings"], list)
    for finding in result["findings"]:
        assert "region_id" in finding
        assert "label" in finding
        assert "confidence" in finding
        assert "area_mm2" in finding
        assert "severity" in finding
        assert finding["severity"] in ("low", "medium", "high")


def test_ai_summary_no_findings(demo_model):
    summary = demo_model.generate_ai_summary([], "MRI", "BRAIN", True)
    assert "No significant abnormalities" in summary
    assert "[DEMO MODE]" in summary


def test_ai_summary_with_findings(demo_model):
    findings = [
        {"label": "tumor", "severity": "high", "confidence": 0.9, "area_mm2": 500},
        {"label": "lesion", "severity": "low", "confidence": 0.7, "area_mm2": 100},
    ]
    summary = demo_model.generate_ai_summary(findings, "CT", "LUNG", False)
    assert "tumor" in summary.lower()
    assert "lesion" in summary.lower()


def test_full_pipeline_demo(demo_model, tmp_path):
    from PIL import Image
    import numpy as np
    img_path = str(tmp_path / "test.png")
    img = Image.fromarray(np.random.randint(0, 255, (256, 256, 3), dtype=np.uint8))
    img.save(img_path)

    result = demo_model.run_full_pipeline(img_path, "PNG", "MRI", "BRAIN")
    assert "findings" in result
    assert "ai_summary" in result
    assert "model_version" in result
    assert "demo" in result["model_version"]
    assert "confidence_score" in result
    assert isinstance(result["confidence_score"], float)
