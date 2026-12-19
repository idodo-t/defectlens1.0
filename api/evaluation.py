import math


def confusion_matrix(samples, threshold):
    tp = fp = tn = fn = 0
    for sample in samples:
        actual = sample["label"] == "anomalie"
        predicted = float(sample["score"]) >= threshold
        if actual and predicted:
            tp += 1
        elif actual:
            fn += 1
        elif predicted:
            fp += 1
        else:
            tn += 1
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn}


def safe_ratio(numerator, denominator):
    return 0.0 if denominator == 0 else numerator / denominator


def classify_metrics(samples, threshold):
    matrix = confusion_matrix(samples, threshold)
    tp, fp, tn, fn = matrix["tp"], matrix["fp"], matrix["tn"], matrix["fn"]
    precision = safe_ratio(tp, tp + fp)
    recall = safe_ratio(tp, tp + fn)
    specificity = safe_ratio(tn, tn + fp)
    f1 = safe_ratio(2 * precision * recall, precision + recall)
    accuracy = safe_ratio(tp + tn, tp + tn + fp + fn)
    return {
        "threshold": threshold,
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "specificity": specificity,
        "f1": f1,
        "confusion_matrix": matrix,
    }


def roc_auc(samples):
    positives = [float(sample["score"]) for sample in samples if sample["label"] == "anomalie"]
    negatives = [float(sample["score"]) for sample in samples if sample["label"] == "saine"]
    if not positives or not negatives:
        return None
    wins = sum(
        1.0 if positive > negative else 0.5 if positive == negative else 0.0
        for positive in positives
        for negative in negatives
    )
    return wins / (len(positives) * len(negatives))


def roc_curve(samples, points=101):
    thresholds = [i / max(points - 1, 1) for i in range(points)]
    curve = []
    for threshold in thresholds:
        matrix = confusion_matrix(samples, threshold)
        fpr = safe_ratio(matrix["fp"], matrix["fp"] + matrix["tn"])
        tpr = safe_ratio(matrix["tp"], matrix["tp"] + matrix["fn"])
        curve.append({"threshold": threshold, "fpr": fpr, "tpr": tpr})
    return curve


def validate_samples(samples):
    if not isinstance(samples, list) or not samples:
        raise ValueError("Fournissez une liste non vide d’échantillons.")
    normalized = []
    for index, sample in enumerate(samples):
        if not isinstance(sample, dict):
            raise ValueError(f"Échantillon {index}: objet attendu.")
        label = sample.get("label")
        score = sample.get("score")
        if label not in ("saine", "anomalie"):
            raise ValueError(f"Échantillon {index}: label attendu `saine` ou `anomalie`.")
        if isinstance(score, bool) or not isinstance(score, (int, float)):
            raise ValueError(f"Échantillon {index}: score numérique attendu.")
        score = float(score)
        if not math.isfinite(score) or score < 0 or score > 1:
            raise ValueError(f"Échantillon {index}: score hors de l’intervalle [0, 1].")
        normalized.append({"label": label, "score": score})
    return normalized
