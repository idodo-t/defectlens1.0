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
