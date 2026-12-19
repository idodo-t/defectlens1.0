import argparse
import csv
import json
from pathlib import Path

import requests

from api.evaluation import classify_metrics, roc_auc


def image_label(category_dir, image):
    relatives = image.relative_to(category_dir).parts
    if len(relatives) > 1:
        folder = relatives[0].lower()
        if folder in ("good", "normal", "saine"):
            return "saine"
        if folder in ("bad", "defect", "defective", "anomalie"):
            return "anomalie"
    name = image.name.lower()
    return "saine" if name.startswith(("good_", "normal_", "saine_")) else "anomalie"


def discover_images(root):
    for category_dir in sorted(path for path in root.iterdir() if path.is_dir()):
        for image in sorted(category_dir.rglob("*")):
            if image.suffix.lower() in (".png", ".jpg", ".jpeg"):
                yield category_dir.name, image


def main():
    parser = argparse.ArgumentParser(description="Évaluer DefectLens sur des images étiquetées.")
    parser.add_argument("--root", type=Path, default=Path.home() / "Documents" / "defectlens_samples")
    parser.add_argument("--api", default="http://127.0.0.1:8000")
    parser.add_argument("--threshold", type=float, default=0.5)
    parser.add_argument("--output", type=Path, default=Path("evaluation"))
    args = parser.parse_args()

    if not args.root.exists():
        raise SystemExit(f"Dossier introuvable: {args.root}")
    if not 0 <= args.threshold <= 1:
        raise SystemExit("Le seuil doit être compris entre 0 et 1.")

    rows = []
    samples = []
    for category, image in discover_images(args.root):
        label = image_label(args.root / category, image)
        content_type = "image/png" if image.suffix.lower() == ".png" else "image/jpeg"
        with image.open("rb") as handle:
            response = requests.post(
                f"{args.api}/predict",
                files={"file": (image.name, handle, content_type)},
                data={"category": category, "threshold": str(args.threshold)},
                timeout=300,
            )
        if response.status_code != 200:
            print(f"{category}/{image.name}: ERREUR {response.status_code} {response.text[:100]}")
            continue
        result = response.json()
        rows.append({
            "category": category,
            "filename": image.name,
            "label": label,
            "prediction": result["decision"],
            "score": result["score"],
            "threshold": result["threshold"],
            "inference_ms": result["inference_ms"],
        })
        samples.append({"label": label, "score": result["score"]})
        correct = "OK" if label == result["decision"] else "XX"
        print(f"{category:10} {image.name:32} attendu={label:8} obtenu={result['decision']:8} "
              f"score={result['score']:.3f} {result['inference_ms']:5d} ms {correct}")

    args.output.mkdir(parents=True, exist_ok=True)
    if not rows:
        raise SystemExit("Aucune image PNG/JPEG évaluée.")

    report = {
        "threshold": args.threshold,
        "sample_count": len(samples),
        "metrics": classify_metrics(samples, args.threshold),
        "auc": roc_auc(samples),
        "results": rows,
    }
    (args.output / "evaluation.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    with (args.output / "evaluation.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

    metrics = report["metrics"]
    matrix = metrics["confusion_matrix"]
    markdown = [
        "# Évaluation reproductible DefectLens",
        "",
        f"- Seuil: `{args.threshold:.2f}`",
        f"- Échantillons: `{len(samples)}`",
        f"- Exactitude: `{metrics['accuracy']:.4f}`",
        f"- Précision: `{metrics['precision']:.4f}`",
        f"- Rappel: `{metrics['recall']:.4f}`",
        f"- F1: `{metrics['f1']:.4f}`",
        f"- AUROC: `{report['auc'] if report['auc'] is not None else 'non calculable'}`",
        "",
        "| TP | FP | TN | FN |",
        "|---:|---:|---:|---:|",
        f"| {matrix['tp']} | {matrix['fp']} | {matrix['tn']} | {matrix['fn']} |",
    ]
    (args.output / "evaluation.md").write_text("\n".join(markdown), encoding="utf-8")

    print("\n" + "\n".join(markdown))


if __name__ == "__main__":
    main()
