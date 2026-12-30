@echo off
setlocal

cd /d "%~dp0"

echo Demarrage API FastAPI...
start "DefectLens API" cmd /k ".\.venv313\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000"

timeout /t 8 /nobreak >nul

echo Demarrage du tunnel public...
start "DefectLens Tunnel" cmd /k "npx.cmd --yes localtunnel --port 8000 --subdomain defectlens-api-salamtech"
pause
