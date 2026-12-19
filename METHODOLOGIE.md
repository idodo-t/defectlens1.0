# Méthodologie DefectLens

## Dataset

DefectLens utilise MVTec AD pour les catégories bottle, screw, transistor et carpet. L’entraînement doit utiliser uniquement les images normales. Cette sélection doit être vérifiée dans le notebook Kaggle réel avant publication des résultats.

Limites :

- MVTec AD contient des images de laboratoire, pas nécessairement représentatives d’une ligne industrielle réelle.
- Quatre catégories sur quinze sont évaluées dans cette version.
- Les performances ne peuvent pas être généralisées directement à d’autres objets ou défauts.

## Prétraitement

L’API convertit les images en RGB. Le prétraitement de modèle est réalisé par `PredictDataset` d’Anomalib. Les paramètres internes du checkpoint ne doivent pas être supposés identiques entre catégories sans vérification du notebook.

Aucune augmentation de données n’est appliquée dans le dépôt actuel. Cette absence doit être expliquée : PatchCore apprend un référentiel de caractéristiques sur des images normales et l’augmentation peut modifier les conditions visuelles du domaine.

## Explicabilité

La carte de chaleur est une superposition issue de la carte d’anomalie PatchCore. Elle indique les zones de forte énergie de déviation. Elle ne démontre pas une cause physique du défaut et ne constitue pas une explication causale.

## Évaluation

Les métriques image attendues sont précision, rappel, spécificité, F1, exactitude et AUROC. Pour les métriques pixel, il faut conserver les masques MVTec et calculer ROC pixel et PRO. Une matrice de confusion doit être produite au même seuil pour toutes les catégories.

## Résultats déjà disponibles

Les sorties vérifiables du projet sont consolidées dans :

- `docs/analyse/predictions_test.csv` : scores, labels, catégories et types de défaut ;
- `docs/analyse/synthese.csv` : AUROC image/pixel, AP, PRO, IoU, matrice de confusion ;
- `docs/analyse/erreurs/` : exemples visuels de faux positifs et faux négatifs ;
- `docs/analyse/courbes_roc_pr.png` : courbes ROC et précision-rappel ;
- `docs/analyse/detection_par_type.csv` ;
- `docs/analyse/detection_par_taille.csv`.

Le script `python scripts/analyze_existing_results.py --threshold 0.5` produit un rapport JSON, une matrice normalisée, les faux positifs, les faux négatifs et le rapport Markdown complet dans `docs/analyse/rapport/`.

## Généralisation

Les résultats sur les catégories `bottle`, `screw`, `transistor`, `carpet`, `leather` et `capsule` constituent une évaluation sur plusieurs catégories MVTec AD. Ils ne constituent pas une validation sur un autre dataset industriel ni sur des données personnelles.

## Ablation

Une étude d’ablation n’est pas réalisée : aucune variante vérifiée avec une autre résolution, normalisation ou augmentation n’est disponible dans les résultats actuels. Cette lacune doit être annoncée explicitement.
