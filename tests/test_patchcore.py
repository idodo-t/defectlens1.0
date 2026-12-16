import importlib.util
from pathlib import Path

import pytest
from PIL import Image

MODEL = Path("models/patchcore/bottle.ckpt")

pytestmark = pytest.mark.skipif(
    not MODEL.exists() or importlib.util.find_spec("anomalib") is None,
    reason="modèles PatchCore ou anomalib absents",
)


def test_patchcore_bottle():
    from api.predictor import PatchCorePredictor

    predictor = PatchCorePredictor("models/patchcore")
    score, overlay = predictor.predict(Image.new("RGB", (128, 128), (90, 90, 90)), "bottle")
    assert 0 <= score <= 1
    assert overlay.size[0] > 0
