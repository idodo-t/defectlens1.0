import os

VERSION = "1.0.0"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "10")) * 1024 * 1024
DEFAULT_THRESHOLD = float(os.getenv("THRESHOLD", "0.5"))
CATEGORIES = ["bottle", "screw", "transistor", "carpet"]
