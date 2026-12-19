@echo off
setlocal

cd /d "%~dp0"

echo Demarrage API FastAPI...
start "DefectLens API" cmd /k ".\.venv313\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000"

timeout /t 8 /nobreak >nul

set "CLOUDFLARED=%USERPROFILE%\cloudflared.exe"
if not exist "%CLOUDFLARED%" (
    echo Cloudflared introuvable: %CLOUDFLARED%
    pause
    exit /b 1
)

start "DefectLens Tunnel" cmd /k ""%CLOUDFLARED%" tunnel --url http://127.0.0.1:8000"
pause
