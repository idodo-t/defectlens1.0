FROM python:3.13-slim
WORKDIR /app
RUN pip install --no-cache-dir streamlit requests pillow
COPY app ./app
ENV API_URL=http://api:8000
EXPOSE 8501
CMD ["streamlit", "run", "app/streamlit_app.py", "--server.address=0.0.0.0", "--server.port=8501"]
