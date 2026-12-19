import base64
import io
import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field
from typing import Literal

from api.config import DEFAULT_THRESHOLD, MAX_UPLOAD_BYTES, VERSION, WARMUP, validate_threshold
from api.evaluation import classify_metrics, roc_auc, roc_curve, validate_samples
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


class EvaluationSample(BaseModel):
    label: Literal["saine", "anomalie"]
    score: float = Field(ge=0, le=1)


class EvaluationRequest(BaseModel):
    threshold: float = Field(default=DEFAULT_THRESHOLD, ge=0, le=1)
    samples: list[EvaluationSample]


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": predictor.ready, "version": VERSION}


@app.get("/models")
def models():
    return {"models": [{"name": predictor.name, "categories": predictor.categories}]}


@app.get("/method")
def method():
    return {
        "dataset": {
            "name": "MVTec AD",
            "scope": ["bottle", "screw", "transistor", "carpet"],
            "source_url": "https://www.mvtec.com/company/research/datasets/mvtec-ad",
            "training_rule": "Images normales uniquement",
            "limits": [
                "Images photographiées en laboratoire",
                "4 catégories évaluées sur les 15 catégories disponibles",
                "Performance potentiellement limitée hors du domaine MVTec AD",
            ],
        },
        "preprocessing": {
            "image_mode": "RGB",
            "implementation": "PredictDataset d’Anomalib",
            "custom_resize_documented": False,
            "custom_normalization_documented": False,
            "augmentation_training": "Non appliquée dans ce dépôt",
        },
        "explainability": {
            "method": "Carte d’anomalie issue de PatchCore",
            "provided_output": "Superposition rouge sur l’image source",
            "limits": [
                "Corrélation avec les pixels défectueux non garantie",
                "Ne fournit pas une explication causale",
            ],
        },
        "evaluation": {
            "metrics": ["accuracy", "precision", "recall", "specificity", "F1", "AUROC"],
            "roc_auc_reachable": True,
            "pixel_metrics": "PRO et ROC pixel doivent être calculés depuis les masques",
        },
    }


@app.post("/evaluate")
def evaluate(request: EvaluationRequest):
    samples = validate_samples([sample.model_dump() for sample in request.samples])
    return {
        "metrics": classify_metrics(samples, request.threshold),
        "auc": roc_auc(samples),
        "roc": roc_curve(samples),
        "sample_count": len(samples),
    }


@app.post("/predict")
async def predict(
    request: Request,
    file: UploadFile = File(...),
    category: str = Form("bottle"),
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

    form = await request.form()
    threshold = form.get("threshold")
    try:
        if threshold is not None and (not isinstance(threshold, str) or threshold.strip() == ""):
            raise ValueError("Le seuil doit être un nombre compris entre 0 et 1.")
        threshold_value = None if threshold is None else float(threshold)
        thr = validate_threshold(threshold_value)
    except (TypeError, ValueError) as exc:
        raise HTTPException(400, str(exc)) from exc

    start = time.perf_counter()
    try:
        score, overlay = predictor.predict(img.convert("RGB"), category)
    except RuntimeError as exc:
        logger.exception("Échec de la prédiction")
        raise HTTPException(503, str(exc)) from exc
    elapsed_ms = round((time.perf_counter() - start) * 1000)

    buffer = io.BytesIO()
    overlay.save(buffer, format="PNG")
    logger.info("predict model=%s category=%s score=%.3f ms=%d",
                predictor.name, category, score, elapsed_ms)
    return {
        "model": predictor.name,
        "decision": "anomalie" if score >= thr else "saine",
        "score": round(score, 4),
        "threshold": thr,
        "category": category,
        "checkpoint": predictor.checkpoint_for(category),
        "model_version": predictor.model_version,
        "heatmap_png_base64": base64.b64encode(buffer.getvalue()).decode(),
        "inference_ms": elapsed_ms,
    }
