# DefectLens 2.0

Plateforme d’inspection visuelle industrielle construite autour de l’API FastAPI et du modèle PatchCore existants. L’interface Next.js apporte un espace de supervision, un parcours d’inspection, une comparaison visuelle des résultats, un historique local et des analyses calculées à partir des inspections réelles.

## Architecture

- `app/` : application Next.js App Router, composants et routes proxy.
- `components/` : navigation, composants d’interface et graphiques.
- `api/` : API FastAPI et inférence PatchCore, contrat `/health`, `/models`, `/predict` conservé.
- `app/streamlit_app.py` : ancienne interface Streamlit maintenue.
- `Dockerfile.app` : conteneur Streamlit historique.
- `Dockerfile.web` : conteneur Next.js.

Le frontend appelle FastAPI via `/api/backend/*` sur le serveur Next.js. La variable serveur `DEFECTLENS_API_URL` configure FastAPI ; elle n’est pas exposée au navigateur. Sa valeur locale par défaut est `http://127.0.0.1:8000`.

## Démarrage local

Installer les dépendances Node.js :

```powershell
npm install
```

Dans un premier terminal, démarrer FastAPI avec le même environnement Python que PatchCore :

```powershell
.\.venv313\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

Dans un second terminal, démarrer DefectLens 2.0 :

```powershell
npm run dev
```

Ouvrir `http://localhost:3000`. L’interface Streamlit d’origine reste disponible séparément sur `http://localhost:8501` si elle est lancée.

Pour changer l’adresse de FastAPI, créer un fichier `.env.local` :

```env
DEFECTLENS_API_URL=http://127.0.0.1:8000
```

Redémarrer le serveur Next.js après modification de cette variable. Avec Docker Compose, l’interface Next.js est disponible sur `http://localhost:3000`, l’ancienne interface Streamlit sur `http://localhost:8501` et FastAPI sur `http://localhost:8000`.

## Données et historique

Les prédictions, scores, seuils, durées et superpositions affichés proviennent directement de l’API. L’historique et les analyses sont calculés à partir des seules réponses d’inspection enregistrées dans IndexedDB sur le navigateur actuel ; ils ne sont pas partagés entre postes.

L’API actuelle ne fournit aucune route ni base de données d’historique. Pour un historique partagé ou une traçabilité multi-utilisateur, ajouter ultérieurement des tables PostgreSQL et des routes FastAPI de persistance avec des règles de rétention adaptées, sans modifier le contrat de prédiction existant.

Les images sont limitées à PNG/JPEG et 10 Mo, puis transmises au proxy Next.js et à FastAPI. La variable de configuration du backend reste côté serveur.
