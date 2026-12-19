# DefectLens 1.0

Plateforme d’inspection visuelle industrielle construite autour de l’API FastAPI et du modèle PatchCore existants. L’interface Next.js apporte un espace de supervision, un parcours d’inspection, une comparaison visuelle des résultats, un historique local et des analyses calculées à partir des inspections réelles.

## Démarrage rapide

### Sur localhost, sur Windows

1. Double-cliquez sur [`start-defectlens.bat`](start-defectlens.bat).
2. Attendez l’ouverture des fenêtres **DefectLens API** et **DefectLens Web**.
3. Ouvrez http://localhost:3000.
4. Vérifiez l’API sur http://127.0.0.1:8000/health.

Pour arrêter les services locaux :

```powershell
powershell -ExecutionPolicy Bypass -File .\stop-defectlens.ps1
```

Pour démarrer manuellement :

```powershell
.\.venv313\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000
npm run dev
```

### Sur Vercel

Vercel héberge actuellement l’interface Next.js. FastAPI/PatchCore doit être accessible depuis une URL HTTPS publique.

Pour une démonstration depuis cet ordinateur :

1. Double-cliquez sur [`start-vercel-backend.bat`](start-vercel-backend.bat).
2. Gardez ouvertes les fenêtres **DefectLens API** et **DefectLens Tunnel**.
3. Dans le terminal Cloudflare, copiez l’URL `https://*.trycloudflare.com`.
4. Dans Vercel, ajoutez ou remplacez la variable :
   ```text
   DEFECTLENS_API_URL=https://<nouvelle-url-cloudflare>
   ```
5. Redéployez l’application en Production.
6. Vérifiez :
   - https://defectlens1-0.vercel.app/api/backend/health
   - https://defectlens1-0.vercel.app/api/backend/models

La nouvelle URL Cloudflare peut changer à chaque redémarrage du tunnel. Tant que l’ordinateur, FastAPI et Cloudflare tournent, Vercel peut appeler PatchCore.

Pour un déploiement permanent, utilisez Render, Railway ou Fly.io avec `Dockerfile`, les quatre checkpoints `models/patchcore` et au moins 4 à 8 Go de RAM. Consultez [`render.yaml`](render.yaml).

## Architecture

- `app/` : application Next.js App Router, composants et routes proxy.
- `components/` : navigation, composants d’interface et graphiques.
- `api/` : API FastAPI et inférence PatchCore, contrat `/health`, `/models`, `/predict` conservé.
- `app/streamlit_app.py` : ancienne interface Streamlit maintenue.
- `Dockerfile.app` : conteneur Streamlit historique.
- `Dockerfile.web` : conteneur Next.js.

Le frontend appelle FastAPI via `/api/backend/*` sur le serveur Next.js. La variable serveur `DEFECTLENS_API_URL` configure FastAPI ; elle n’est pas exposée au navigateur. Sa valeur locale par défaut est `http://127.0.0.1:8000`.

## Écran d’accueil et déploiement

Le logo et les icônes fournis se trouvent sous `public/brand/`. Le splash s’affiche une fois par session à l’ouverture de `/`. Une URL interne ouverte directement conserve sa route et affiche la page demandée sans redirection.

En production, définir `NEXT_PUBLIC_SITE_URL` avec l’origine publique du site, par exemple `https://inspection.example.com`, afin que les URLs Open Graph soient absolues et correctes. Cette valeur est injectée au build de l’image Next.js. Avec Docker Compose, la définir dans `.env` avant `docker compose build web`. Définir aussi `DEFECTLENS_API_URL` côté serveur Next.js avec une URL FastAPI joignable depuis le serveur Next.js (par exemple le nom DNS interne du service dans Docker). Ne pas conserver les valeurs `localhost` de développement en production. Le navigateur appelle le proxy Next.js ; FastAPI n’a donc pas besoin d’autoriser le domaine frontend par CORS pour ce parcours.

## Démarrage local

### Lancement rapide Windows

Depuis la racine du projet, double-cliquez sur [`start-defectlens.bat`](start-defectlens.bat).

Ce script ouvre les services FastAPI et Next.js, attend leur démarrage puis ouvre `http://localhost:3000`.

Pour arrêter les services locaux :

```powershell
powershell -ExecutionPolicy Bypass -File .\stop-defectlens.ps1
```

Installer les dépendances Node.js :

```powershell
npm install
```

Dans un premier terminal, démarrer FastAPI avec le même environnement Python que PatchCore :

```powershell
.\.venv313\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

Dans un second terminal, démarrer DefectLens 1.0 :

```powershell
npm run dev
```

Ouvrir `http://localhost:3000`. L’interface Streamlit d’origine reste disponible séparément sur `http://localhost:8501` si elle est lancée.

Pour changer l’adresse de FastAPI, créer un fichier `.env.local` :

```env
DEFECTLENS_API_URL=http://127.0.0.1:8000
```

Redémarrer le serveur Next.js après modification de cette variable. Avec Docker Compose, l’interface Next.js est disponible sur `http://localhost:3000`, l’ancienne interface Streamlit sur `http://localhost:8501` et FastAPI sur `http://localhost:8000`.

## Déploiement séparé FastAPI/Next.js

Vercel héberge l’interface Next.js. Il ne fournit pas automatiquement l’inférence FastAPI/PatchCore.

1. Déployer `Dockerfile` sur Render, Railway ou Fly.io avec au moins 4 à 8 Go de RAM.
2. Conserver les checkpoints PatchCore dans `models/patchcore` sur le serveur ou les télécharger depuis un stockage privé au démarrage.
3. Ajouter dans Vercel la variable de production `DEFECTLENS_API_URL=https://<service-backend>/`.
4. Redéployer l’application Vercel.
5. Vérifier `https://<service-backend>/health` puis `https://<frontend>/api/backend/health`.

Le fichier `render.yaml` décrit le service FastAPI sur Render. Il n’est pas suffisant tant que les quatre checkpoints ne sont pas disponibles sur l’hôte du backend.

## Données et historique

Les prédictions, scores, seuils, durées et superpositions affichés proviennent directement de l’API. L’historique et les analyses sont calculés à partir des seules réponses d’inspection enregistrées dans IndexedDB sur le navigateur actuel ; ils ne sont pas partagés entre postes.

L’API actuelle ne fournit aucune route ni base de données d’historique. Pour un historique partagé ou une traçabilité multi-utilisateur, ajouter ultérieurement des tables PostgreSQL et des routes FastAPI de persistance avec des règles de rétention adaptées, sans modifier le contrat de prédiction existant.

Les images sont limitées à PNG/JPEG et 10 Mo, puis transmises au proxy Next.js et à FastAPI. La variable de configuration du backend reste côté serveur.

## Évaluation scientifique reproductible

- `GET /method` décrit les limites du dataset, le prétraitement réellement déclaré, l’absence d’augmentation et les limites de la carte de chaleur.
- `POST /evaluate` calcule précision, rappel, spécificité, F1, exactitude, matrice de confusion, courbe ROC et AUROC à partir de labels et de scores réels fournis par le client.
- `python scripts/check_samples.py --root <dossier_images>` exécute les images d’échantillonnage, calcule les métriques réelles, puis écrit `evaluation.json`, `evaluation.csv` et `evaluation.md`.

Le script attend une arborescence `<catégorie>/<saine|anomalie>/<image>` ou `<catégorie>/<nom>.png`. Pour les anciens dossiers, les noms commençant par `good_` sont considérés sains et les autres noms anormaux.

Pour consolider les résultats déjà générés sur Kaggle :

```powershell
.\.venv313\Scripts\python.exe scripts\analyze_existing_results.py --threshold 0.5
```

Le rapport utilise les CSV présents dans `docs/analyse`, notamment `predictions_test.csv` et `synthese.csv`. Il produit une matrice de confusion, les métriques image, les faux positifs/négatifs et les indicateurs pixel/PRO disponibles.
