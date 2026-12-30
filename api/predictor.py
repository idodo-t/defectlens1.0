import tempfile
from pathlib import Path
import uuid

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
    model_version = "1.0.0"

    def checkpoint_for(self, category):
        return f"{category}.ckpt"

    def predict(self, img, category):
        gray = img.convert("L").resize((256, 256))
        blur = gray.filter(ImageFilter.GaussianBlur(8))
        diff = np.abs(np.asarray(gray, dtype=np.float32)
                      - np.asarray(blur, dtype=np.float32))
        robust_peak = float(np.percentile(diff, 95.0))
        residual_floor = max(float(np.percentile(diff, 80.0)), 1.0)
        local_energy = max(0.0, robust_peak - residual_floor)
        score = float(min(1.0, local_energy / 36.0))
        amap = np.clip((diff - residual_floor) / 36.0, 0.0, 1.0)
        return score, make_overlay(img, amap)


class PatchCorePredictor:
    name = "patchcore"
    model_version = "1.0.0"

    def __init__(self, models_dir):
        self.models_dir = Path(models_dir)
        self.categories = [c for c in CATEGORIES
                           if (self.models_dir / f"{c}.ckpt").exists()]
        self._cpu_dir = Path(tempfile.gettempdir()) / "defectlens_cpu_checkpoints"
        self._cpu_dir.mkdir(parents=True, exist_ok=True)
        self._cache = {}
        self._loaded = set()
        self.dependency_error = None
        try:
            # Check the complete import path at startup. Having checkpoint files
            # alone does not mean this backend can actually run in the active venv.
            from anomalib.data import PredictDataset  # noqa: F401
            from anomalib.engine import Engine  # noqa: F401
            from anomalib.models import Patchcore  # noqa: F401
        except (ImportError, ModuleNotFoundError) as exc:
            self.dependency_error = str(exc)
        self.ready = bool(self.categories) and self.dependency_error is None

    def _get(self, category):
        if category not in self._cache:
            from anomalib.engine import Engine
            from anomalib.models import Patchcore

            root = Path(tempfile.gettempdir()) / "defectlens_engine" / category
            self._cache[category] = (Patchcore(), Engine(default_root_dir=str(root)))
        return self._cache[category]

    def checkpoint_for(self, category):
        if category not in self.categories:
            raise ValueError(f"Catégorie non disponible : {category}")
        source = self.models_dir / f"{category}.ckpt"
        destination = self._cpu_dir / f"{category}.ckpt"
        if not destination.exists() or destination.stat().st_mtime < source.stat().st_mtime:
            import torch

            checkpoint = torch.load(
                str(source),
                map_location="cpu",
                weights_only=False,
            )
            torch.save(checkpoint, destination)
        return str(destination)

    def predict(self, img, category):
        if self.dependency_error:
            raise RuntimeError(
                "Dépendances PatchCore manquantes. Installez-les avec "
                ".\\.venv313\\Scripts\\python.exe -m pip install -r requirements-ml.txt"
            ) from None
        from anomalib.data import PredictDataset

        model, engine = self._get(category)
        input_dir = Path(__file__).resolve().parents[1] / "tmp_predict"
        input_dir.mkdir(exist_ok=True)
        path = input_dir / f"input-{uuid.uuid4().hex}.png"
        try:
            img.save(path)
            ckpt = None if category in self._loaded else str(
                self.checkpoint_for(category))
            preds = engine.predict(
                model=model,
                dataset=PredictDataset(path=str(path)),
                ckpt_path=ckpt,
            )
            self._loaded.add(category)
        finally:
            path.unlink(missing_ok=True)
        p = preds[0]
        score = float(min(max(float(p.pred_score.reshape(-1)[0]), 0.0), 1.0))
        amap = p.anomaly_map[0].detach().cpu().numpy()
        return score, make_overlay(img, amap)

    def warmup(self):
        dummy = Image.new("RGB", (256, 256), (128, 128, 128))
        for category in self.categories:
            self.predict(dummy, category)


def build_predictor():
    if BACKEND == "stub":
        return StubPredictor()
    patchcore = PatchCorePredictor(MODELS_DIR)
    if BACKEND == "patchcore":
        return patchcore
    if patchcore.ready:
        return patchcore
    return StubPredictor()
