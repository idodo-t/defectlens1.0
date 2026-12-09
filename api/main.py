import base64
import io
import logging
import time

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from api.config import CATEGORIES, DEFAULT_THRESHOLD, MAX_UPLOAD_BYTES, VERSION
from api.predictor import Predictor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("defectlens")

app = FastAPI(title="DefectLens", version=VERSION)
predictor = Predictor()
ALLOWED_TYPES = {"image/jpeg", "image/png"}


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": predictor.ready, "version": VERSION}


@app.get("/models")
def models():
    return {"models": [{"name": predictor.name, "categories": CATEGORIES}]}


@app.post("/predict")
async def predict(
    file: UploadFile = File(...),
    category: str = Form("bottle"),
    threshold: float | None = Form(None),
):
    if category not in CATEGORIES:
        raise HTTPException(400, f"Catégorie inconnue. Choix : {CATEGORIES}")
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, "Format non accepté : utilisez JPG ou PNG.")
    data = await file.read()
    if len(data) == 0:
        raise HTTPException(400, "Fichier vide.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "Fichier trop volumineux (max 10 Mo).")
    try:
        img = Image.open(io.BytesIO(data))
        img.load()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(400, "Image illisible ou corrompue.")

    start = time.perf_counter()
    score, overlay = predictor.predict(img.convert("RGB"), category)
    elapsed_ms = round((time.perf_counter() - start) * 1000)

    thr = DEFAULT_THRESHOLD if threshold is None else threshold
    buffer = io.BytesIO()
    overlay.save(buffer, format="PNG")
    logger.info("predict category=%s score=%.3f ms=%d", category, score, elapsed_ms)
    return {
        "decision": "anomalie" if score >= thr else "saine",
        "score": round(score, 4),
        "threshold": thr,
        "heatmap_png_base64": base64.b64encode(buffer.getvalue()).decode(),
        "inference_ms": elapsed_ms,
    }
