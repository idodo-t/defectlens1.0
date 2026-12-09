import numpy as np
from PIL import Image, ImageFilter


class Predictor:
    """Modèle provisoire, à remplacer par PatchCore."""

    name = "stub-v0"
    ready = True

    def predict(self, img, category):
        gray = img.convert("L").resize((256, 256))
        blur = gray.filter(ImageFilter.GaussianBlur(8))
        diff = np.abs(np.asarray(gray, dtype=np.float32)
                      - np.asarray(blur, dtype=np.float32))
        amap = diff / 255.0
        score = float(min(1.0, amap.max() * 2))
        heat = np.zeros((256, 256, 3), dtype=np.float32)
        heat[..., 0] = np.clip(amap * 4, 0, 1) * 255
        base = np.asarray(img.convert("RGB").resize((256, 256)), dtype=np.float32)
        overlay = (0.6 * base + 0.4 * heat).clip(0, 255).astype(np.uint8)
        return score, Image.fromarray(overlay)
