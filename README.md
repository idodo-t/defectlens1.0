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

Créer un environnement Python 3.13 et installer les dépendances de l'API et de
l'interface :

```powershell
py -3.13 -m venv .venv313
.\.venv313\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install -r requirements-ml.txt
```

Les dépendances ML (PyTorch et anomalib) sont nécessaires aux modèles PatchCore
fournis dans `models/patchcore`. Elles doivent être installées dans le même
environnement que l'API et l'interface.

Depuis la racine du dépôt, lancer l'API dans un premier terminal :

```powershell
python -m uvicorn api.main:app --reload
```

En mode automatique, l'API utilise PatchCore si ses dépendances et ses modèles
sont disponibles, sinon elle démarre avec le modèle de démonstration `stub-v0`.
Pour exiger PatchCore, définir `MODEL_BACKEND=patchcore` ; si ses dépendances
manquent, `/predict` renvoie alors une erreur explicite `503`.

Dans un second terminal, activer le même environnement et lancer l'interface :

```powershell
.\.venv313\Scripts\Activate.ps1
python -m streamlit run app/streamlit_app.py
```

L'interface s'ouvre sur `http://localhost:8501` et l'API sur
`http://127.0.0.1:8000`.
