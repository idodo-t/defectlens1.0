# DefectLens 1.0 : détection et localisation d'anomalies industrielles par deep learning

Projet  Vision par Ordinateur et Développement d'Applications Intelligentes.

## Objectif
À partir d'une image de pièce, DefectLens 1.0 donne une décision (saine / anomalie), un score et une carte de chaleur qui localise le défaut.

## Données
MVTec AD (catégories : bottle, screw, transistor, carpet).

## Modèles comparés
PatchCore, STFPM, autoencodeur convolutif.

## Structure
- notebooks/ : expérimentations
- api/ : API FastAPI (/health, /predict, /models)
- app/ : interface utilisateur
- models/ : modèles retenus et seuils
- results/ : métriques et cartes de chaleur
- tests/ : tests de l'API
- docs/ : cahier des charges et rapport

## Installation
À compléter.
