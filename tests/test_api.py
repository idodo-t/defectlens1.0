import io

from fastapi.testclient import TestClient
from PIL import Image

from api.main import app

client = TestClient(app)


def make_png():
    buffer = io.BytesIO()
    Image.new("RGB", (64, 64), (120, 120, 120)).save(buffer, format="PNG")
    return buffer.getvalue()


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_models():
    response = client.get("/models")
    assert response.status_code == 200
    assert "bottle" in response.json()["models"][0]["categories"]


def test_predict_ok():
    files = {"file": ("a.png", make_png(), "image/png")}
    response = client.post("/predict", files=files, data={"category": "bottle"})
    assert response.status_code == 200
    body = response.json()
    assert body["decision"] in ("saine", "anomalie")
    assert 0 <= body["score"] <= 1
    assert body["heatmap_png_base64"]


def test_stub_does_not_flag_a_flat_healthy_image_as_anomaly():
    files = {"file": ("healthy.png", make_png(), "image/png")}
    response = client.post(
        "/predict",
        files=files,
        data={"category": "bottle", "threshold": "0.5"},
    )
    assert response.status_code == 200
    assert response.json()["decision"] == "saine"


def test_predict_empty_file():
    files = {"file": ("a.png", b"", "image/png")}
    assert client.post("/predict", files=files).status_code == 400


def test_predict_wrong_format():
    files = {"file": ("a.txt", b"hello", "text/plain")}
    assert client.post("/predict", files=files).status_code == 400


def test_predict_corrupted_image():
    files = {"file": ("a.png", b"pas une image", "image/png")}
    assert client.post("/predict", files=files).status_code == 400


def test_predict_unknown_category():
    files = {"file": ("a.png", make_png(), "image/png")}
    response = client.post("/predict", files=files, data={"category": "xyz"})
    assert response.status_code == 400


def test_predict_threshold_values():
    for threshold in ("0", "0.1", "0.5", "0.94", "1"):
        files = {"file": ("a.png", make_png(), "image/png")}
        response = client.post(
            "/predict",
            files=files,
            data={"category": "bottle", "threshold": threshold},
        )
        assert response.status_code == 200
        assert float(response.json()["threshold"]) == float(threshold)


def test_predict_missing_threshold_uses_default():
    files = {"file": ("a.png", make_png(), "image/png")}
    response = client.post("/predict", files=files, data={"category": "bottle"})
    assert response.status_code == 200
    assert response.json()["threshold"] == 0.5


def test_predict_invalid_threshold():
    for threshold in ("-0.1", "1.1", "invalid", "", "nan", "inf"):
        files = {"file": ("a.png", make_png(), "image/png")}
        response = client.post(
            "/predict",
            files=files,
            data={"category": "bottle", "threshold": threshold},
        )
        assert response.status_code == 400, (
            f"Seuil invalide accepté: {threshold!r}, "
            f"réponse: {response.status_code} {response.text}"
        )


def test_predict_returns_category_checkpoint_and_model_version():
    files = {"file": ("a.png", make_png(), "image/png")}
    response = client.post(
        "/predict",
        files=files,
        data={"category": "bottle", "threshold": "0.5"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["category"] == "bottle"
    assert body["checkpoint"] == "bottle.ckpt"
    assert body["model_version"]


def test_method_reports_real_project_status():
    response = client.get("/method")
    assert response.status_code == 200
    body = response.json()
    assert body["preprocessing"]["augmentation_training"] == "Non appliquée dans ce dépôt"
    assert body["explainability"]["method"] == "Carte d’anomalie issue de PatchCore"


def test_evaluate_returns_confusion_and_metrics():
    response = client.post("/evaluate", json={
        "threshold": 0.5,
        "samples": [
            {"label": "saine", "score": 0.2},
            {"label": "saine", "score": 0.4},
            {"label": "anomalie", "score": 0.6},
            {"label": "anomalie", "score": 0.8},
        ],
    })
    assert response.status_code == 200
    body = response.json()
    assert body["metrics"]["confusion_matrix"] == {"tp": 2, "fp": 0, "tn": 2, "fn": 0}
    assert body["metrics"]["accuracy"] == 1
    assert body["auc"] == 1
