import os
from pathlib import Path

VERSION = "1.0.0"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "10")) * 1024 * 1024
DEFAULT_THRESHOLD = float(os.getenv("THRESHOLD", "0.5"))
CATEGORIES = ["bottle", "screw", "transistor", "carpet"]
MODELS_DIR = Path(os.getenv("MODELS_DIR", "models/patchcore"))
BACKEND = os.getenv("MODEL_BACKEND", "auto")  # auto | patchcore | stub
WARMUP = os.getenv("WARMUP", "1") == "1"
