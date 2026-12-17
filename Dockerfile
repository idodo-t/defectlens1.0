FROM python:3.13-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
COPY requirements.txt requirements-ml.txt ./
RUN pip install -r requirements.txt \
 && pip install --extra-index-url https://download.pytorch.org/whl/cpu -r requirements-ml.txt
COPY api ./api
ENV MODELS_DIR=/app/models/patchcore
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=300s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
