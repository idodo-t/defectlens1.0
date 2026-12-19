import argparse
import csv
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from api.evaluation import classify_metrics, roc_auc, roc_curve


def read_csv(path):
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def write_csv(path, rows, fieldnames):
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def main():
    parser = argparse.ArgumentParser(description="Consolider les résultats DefectLens déjà générés.")
    parser.add_argument(
        "--input",
        type=Path,
        default=Path("docs/analyse/predictions_test.csv"),
    )
    parser.add_argument(
        "--summary",
        type=Path,
        default=Path("docs/analyse/synthese.csv"),
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("docs/analyse/rapport"),
    )
    parser.add_argument("--threshold", type=float, default=0.5)
    args = parser.parse_args()

    if not args.input.exists():
        raise SystemExit(f"Fichier introuvable : {args.input}")

    predictions = read_csv(args.input)
    samples = []
    normalized_rows = []
    for row in predictions:
        y = int(row["y"])
        score = float(row["score"])
        label = "anomalie" if y == 1 else "saine"
        prediction = "anomalie" if score >= args.threshold else "saine"
        normalized = {
            "category": row["categorie"],
            "image": row["image"],
            "type": row["type"],
            "label": label,
            "prediction": prediction,
            "score": score,
            "surface_pct": float(row["surface_pct"]),
            "mask_lost": row["masque_perdu_au_recadrage"],
        }
        normalized_rows.append(normalized)
        samples.append({"label": label, "score": score})

    metrics = classify_metrics(samples, args.threshold)
    category_metrics = []
    categories = sorted({row["category"] for row in normalized_rows})
    for category in categories:
        subset = [
            {"label": row["label"], "score": row["score"]}
            for row in normalized_rows
            if row["category"] == category
        ]
        category_metrics.append({
            "category": category,
            "sample_count": len(subset),
            **classify_metrics(subset, args.threshold),
        })

    false_positives = [row for row in normalized_rows if row["label"] == "saine" and row["prediction"] == "anomalie"]
    false_negatives = [row for row in normalized_rows if row["label"] == "anomalie" and row["prediction"] == "saine"]

    pixel_summary = []
    if args.summary.exists():
        for row in read_csv(args.summary):
            pixel_summary.append({
                "category": row["categorie"],
                "image_AUROC": float(row["image_AUROC"]),
                "image_AP": float(row["image_AP"]),
                "pixel_AUROC": float(row["pixel_AUROC"]),
                "pixel_AP": float(row["pixel_AP"]),
                "PRO": float(row["PRO"]),
                "IoU_moyen": float(row["IoU_moyen"]),
                "TN": int(row["TN"]),
                "FP": int(row["FP"]),
                "FN": int(row["FN"]),
                "TP": int(row["TP"]),
            })

    report = {
        "threshold": args.threshold,
        "sample_count": len(samples),
        "category_count": len(categories),
        "categories": categories,
        "metrics": metrics,
        "auc": roc_auc(samples),
        "roc": roc_curve(samples),
        "category_metrics": category_metrics,
        "false_positive_count": len(false_positives),
        "false_negative_count": len(false_negatives),
        "false_positives": false_positives,
        "false_negatives": false_negatives,
        "pixel_summary": pixel_summary,
        "generalization_scope": (
            "Évaluation intra-domaine sur six catégories MVTec AD : "
            "bottle, screw, transistor, carpet, leather, capsule."
        ),
        "generalization_limit": (
            "Ce résultat n’est pas une généralisation à des données industrielles personnelles "
            "ni à un autre dataset."
        ),
        "ablation": {
            "performed": False,
            "reason": "Aucune variante expérimentale de taille ou normalisation n’a été retrouvée dans les résultats.",
        },
    }

    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "rapport_complet.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    fields = ["category", "image", "type", "label", "prediction", "score", "surface_pct", "mask_lost"]
    write_csv(args.output / "predictions_normalisees.csv", normalized_rows, fields)
    write_csv(
        args.output / "faux_positifs.csv",
        false_positives,
        fields,
    )
    write_csv(
        args.output / "faux_negatifs.csv",
        false_negatives,
        fields,
    )

    matrix = metrics["confusion_matrix"]
    markdown = [
        "# Rapport d’évaluation complet",
        "",
        f"- Seuil: `{args.threshold:.2f}`",
        f"- Échantillons: `{len(samples)}`",
        f"- Catégories: `{', '.join(categories)}`",
        f"- Exactitude: `{metrics['accuracy']:.4f}`",
        f"- Précision: `{metrics['precision']:.4f}`",
        f"- Rappel: `{metrics['recall']:.4f}`",
        f"- F1: `{metrics['f1']:.4f}`",
        f"- AUROC image: `{report['auc']:.4f}`",
        "",
        "## Matrice de confusion",
        "",
        "| TP | FP | TN | FN |",
        "|---:|---:|---:|---:|",
        f"| {matrix['tp']} | {matrix['fp']} | {matrix['tn']} | {matrix['fn']} |",
        "",
        "## Erreurs",
        "",
        f"- Faux positifs: `{len(false_positives)}`",
        f"- Faux négatifs: `{len(false_negatives)}`",
        "",
        "## Généralisation",
        "",
        report["generalization_scope"],
        "",
        report["generalization_limit"],
        "",
        "## Ablation",
        "",
        "- Ablation non réalisée : aucune variante expérimentale vérifiable de prétraitement n’a été trouvée.",
        "",
        "## Métriques pixel",
        "",
        "Les valeurs AUROC pixel, AP pixel, PRO et IoU proviennent de `synthese.csv`.",
    ]
    (args.output / "rapport_complet.md").write_text("\n".join(markdown), encoding="utf-8")

    print("\n".join(markdown))


if __name__ == "__main__":
    main()
