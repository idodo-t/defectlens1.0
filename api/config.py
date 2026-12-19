import os
import math
from pathlib import Path

VERSION = "1.0.0"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "10")) * 1024 * 1024
DEFAULT_THRESHOLD = float(os.getenv("THRESHOLD", "0.5"))
CATEGORIES = ["bottle", "screw", "transistor", "carpet"]
MODELS_DIR = Path(os.getenv("MODELS_DIR", "models/patchcore"))
BACKEND = os.getenv("MODEL_BACKEND", "auto")  # auto | patchcore | stub
WARMUP = os.getenv("WARMUP", "1") == "1"


def validate_threshold(value: float | None) -> float:
    threshold = DEFAULT_THRESHOLD if value is None else value
    if not isinstance(threshold, (int, float)) or isinstance(threshold, bool):
        raise ValueError("Le seuil doit être un nombre compris entre 0 et 1.")
    threshold = float(threshold)
    if not math.isfinite(threshold) or threshold < 0.0 or threshold > 1.0:
        raise ValueError("Le seuil doit être compris entre 0 et 1.")
    return threshold
