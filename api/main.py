import base64
from contextlib import asynccontextmanager
import io
import logging
import time

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from api.config import DEFAULT_THRESHOLD, MAX_UPLOAD_BYTES, VERSION, WARMUP
from api.predictor import build_predictor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("defectlens")

predictor = build_predictor()


@asynccontextmanager
async def lifespan(_app):
    if WARMUP and hasattr(predictor, "warmup"):
        logger.info("Prechauffage des modeles...")
        predictor.warmup()
        logger.info("Modeles prets.")
    yield


app = FastAPI(title="DefectLens", version=VERSION, lifespan=lifespan)
ALLOWED_TYPES = {"image/jpeg", "image/png"}


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": predictor.ready, "version": VERSION}


@app.get("/models")
def models():
    return {"models": [{"name": predictor.name, "categories": predictor.categories}]}


@app.post("/predict")
async def predict(
    file: UploadFile = File(...),
    category: str = Form("bottle"),
    threshold: float | None = Form(None),
):
    if category not in predictor.categories:
        raise HTTPException(400, f"Catégorie non disponible. Choix : {predictor.categories}")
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
    try:
        score, overlay = predictor.predict(img.convert("RGB"), category)
    except RuntimeError as exc:
        logger.exception("Échec de la prédiction")
        raise HTTPException(503, str(exc)) from exc
    elapsed_ms = round((time.perf_counter() - start) * 1000)

    thr = DEFAULT_THRESHOLD if threshold is None else threshold
    buffer = io.BytesIO()
    overlay.save(buffer, format="PNG")
    logger.info("predict model=%s category=%s score=%.3f ms=%d",
                predictor.name, category, score, elapsed_ms)
    return {
        "model": predictor.name,
        "decision": "anomalie" if score >= thr else "saine",
        "score": round(score, 4),
        "threshold": thr,
        "heatmap_png_base64": base64.b64encode(buffer.getvalue()).decode(),
        "inference_ms": elapsed_ms,
    }
