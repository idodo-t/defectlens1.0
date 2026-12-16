import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

from api.config import BACKEND, CATEGORIES, MODELS_DIR


def make_overlay(img, amap):
    """Superpose une carte d'anomalie (valeurs 0 à 1) sur l'image."""
    amap = np.clip(np.asarray(amap, dtype=np.float32), 0, 1)
    heat = np.zeros(amap.shape + (3,), dtype=np.float32)
    heat[..., 0] = amap * 255
    base = np.asarray(img.convert("RGB").resize(amap.shape[::-1]), dtype=np.float32)
    out = (0.6 * base + 0.4 * heat).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out)


class StubPredictor:
    """Modèle provisoire, utilisé quand les vrais modèles sont absents."""

    name = "stub-v0"
    ready = True
    categories = list(CATEGORIES)

    def predict(self, img, category):
        gray = img.convert("L").resize((256, 256))
        blur = gray.filter(ImageFilter.GaussianBlur(8))
        diff = np.abs(np.asarray(gray, dtype=np.float32)
                      - np.asarray(blur, dtype=np.float32))
        amap = diff / 255.0
        score = float(min(1.0, amap.max() * 2))
        return score, make_overlay(img, amap * 4)


class PatchCorePredictor:
    name = "patchcore"

    def __init__(self, models_dir):
        self.models_dir = Path(models_dir)
        self.categories = [c for c in CATEGORIES
                           if (self.models_dir / f"{c}.ckpt").exists()]
        self.ready = bool(self.categories)
        self._cache = {}

    def _get(self, category):
        if category not in self._cache:
            from anomalib.engine import Engine
            from anomalib.models import Patchcore

            root = Path(tempfile.gettempdir()) / "defectlens_engine" / category
            self._cache[category] = (Patchcore(), Engine(default_root_dir=str(root)))
        return self._cache[category]

    def predict(self, img, category):
        from anomalib.data import PredictDataset

        model, engine = self._get(category)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "input.png"
            img.save(path)
            preds = engine.predict(
                model=model,
                dataset=PredictDataset(path=str(path)),
                ckpt_path=str(self.models_dir / f"{category}.ckpt"),
            )
        p = preds[0]
        score = float(min(max(float(p.pred_score.reshape(-1)[0]), 0.0), 1.0))
        amap = p.anomaly_map[0].detach().cpu().numpy()
        return score, make_overlay(img, amap)


def build_predictor():
    if BACKEND == "stub":
        return StubPredictor()
    patchcore = PatchCorePredictor(MODELS_DIR)
    if BACKEND == "patchcore" or patchcore.ready:
        return patchcore
    return StubPredictor()
