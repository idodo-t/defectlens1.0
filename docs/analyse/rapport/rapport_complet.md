# Rapport d’évaluation complet

- Seuil: `0.50`
- Échantillons: `507`
- Catégories: `bottle, capsule, carpet, leather, screw, transistor`
- Exactitude: `0.9507`
- Précision: `0.9828`
- Rappel: `0.9475`
- F1: `0.9648`
- AUROC image: `0.9861`

## Matrice de confusion

| TP | FP | TN | FN |
|---:|---:|---:|---:|
| 343 | 6 | 139 | 19 |

## Erreurs

- Faux positifs: `6`
- Faux négatifs: `19`

## Généralisation

Évaluation intra-domaine sur six catégories MVTec AD : bottle, screw, transistor, carpet, leather, capsule.

Ce résultat n’est pas une généralisation à des données industrielles personnelles ni à un autre dataset.

## Ablation

- Ablation non réalisée : aucune variante expérimentale vérifiable de prétraitement n’a été trouvée.

## Métriques pixel

Les valeurs AUROC pixel, AP pixel, PRO et IoU proviennent de `synthese.csv`.