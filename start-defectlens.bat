@echo off
setlocal

cd /d "%~dp0"

echo Demarrage de DefectLens...

start "DefectLens API" cmd /k ".\.venv313\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000"
start "DefectLens Web" cmd /k "npm run dev"

timeout /t 8 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo Interface : http://localhost:3000
echo API       : http://127.0.0.1:8000
echo.
echo Fermez les fenetres DefectLens API et DefectLens Web pour les arrêter.
pause
