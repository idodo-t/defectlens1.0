from pathlib import Path

import requests

API = "http://127.0.0.1:8000"
root = Path.home() / "Documents" / "defectlens_samples"
results = []

for cat_dir in sorted(root.iterdir()):
    if not cat_dir.is_dir():
        continue
    for img in sorted(cat_dir.glob("*.png")):
        expected = "saine" if img.name.startswith("good_") else "anomalie"
        with open(img, "rb") as f:
            resp = requests.post(
                f"{API}/predict",
                files={"file": (img.name, f, "image/png")},
                data={"category": cat_dir.name},
                timeout=300,
            )
        if resp.status_code != 200:
            print(cat_dir.name, img.name, "ERREUR", resp.status_code, resp.text[:100])
            continue
        d = resp.json()
        ok = d["decision"] == expected
        results.append(ok)
        line = (f"{cat_dir.name:10} {img.name:32} attendu={expected:8} "
                f"obtenu={d['decision']:8} score={d['score']:.3f} "
                f"{d['inference_ms']:5d} ms {'OK' if ok else 'XX'}")
        print(line)

print(f"\n{sum(results)}/{len(results)} corrects")
