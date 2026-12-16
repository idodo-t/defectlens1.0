import base64
import os

import requests
import streamlit as st
from PIL import Image, UnidentifiedImageError

API_URL = os.getenv("API_URL", "http://127.0.0.1:8000")

st.set_page_config(page_title="DefectLens 1.0", page_icon="◈", layout="wide")

st.markdown(
    """
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');
:root { --ink:#17231f; --muted:#74817b; --green:#147b5c; --line:#e7ece9; --paper:#f5f8f6; }
html, body, [class*="css"] { font-family:'DM Sans',sans-serif; color:var(--ink); }
.stApp { background: radial-gradient(ellipse at 80% 0%,#e5f3ec 0,transparent 38%),#f5f8f6; }
[data-testid="stHeader"] { background:transparent; }
[data-testid="stSidebar"] { background:#fff; border-right:1px solid var(--line); }
[data-testid="stSidebar"] > div:first-child { padding-top:2rem; }
.block-container { max-width:1320px; padding-top:2.2rem; padding-bottom:4rem; }
.brand { display:flex; align-items:center; gap:12px; font-family:Manrope,sans-serif; font-size:19px; font-weight:800; letter-spacing:-.6px; }
.brand-mark { width:38px;height:38px;border-radius:13px;background:#147b5c;color:white;display:grid;place-items:center;font-size:20px;box-shadow:0 6px 16px #147b5c33; }
.eyebrow { margin-top:38px; color:#16815e; font-size:11px; letter-spacing:1.7px; font-weight:700; text-transform:uppercase; }
.hero-title { font:800 clamp(34px,4vw,54px)/1.08 Manrope,sans-serif; letter-spacing:-2.7px; margin:10px 0 14px; }
.hero-copy { color:var(--muted);font-size:16px;max-width:650px;line-height:1.7; }
.topline { display:flex;justify-content:space-between;align-items:center; }
.status-pill { color:#147b5c;background:#e5f4ed;border:1px solid #d1eadd;border-radius:99px;padding:8px 13px;font-size:12px;font-weight:700; }
.panel { background:#fff;border:1px solid var(--line);border-radius:20px;padding:24px;box-shadow:0 10px 35px #233d3010;margin-top:20px; }
.panel-title { font:700 17px Manrope,sans-serif;margin:0 0 5px; }
.panel-sub { color:var(--muted);font-size:13px;margin-bottom:20px; }
.section-label { color:#89958f;font-size:11px;text-transform:uppercase;letter-spacing:1.4px;font-weight:700;margin:24px 0 8px; }
.metric-card { background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-height:110px; }
.metric-label { color:var(--muted);font-size:12px;font-weight:600; }
.metric-value { font:700 25px Manrope,sans-serif;margin-top:10px;letter-spacing:-.8px; }
.result-banner { border-radius:16px;padding:18px 21px;margin:18px 0;display:flex;gap:12px;align-items:center;font-weight:700; }
.result-ok { background:#e9f6ee;color:#147b5c;border:1px solid #d2ead9; }
.result-bad { background:#fff0ed;color:#bd4938;border:1px solid #f5d8d2; }
.stButton > button { border-radius:12px;border:0;background:#147b5c;color:#fff;font-weight:700;padding:12px 24px;box-shadow:0 6px 15px #147b5c30;transition:all .2s; }
.stButton > button:hover { background:#0e654a;transform:translateY(-1px);box-shadow:0 9px 20px #147b5c40; }
[data-testid="stFileUploader"] section { background:#f8fbf9;border:1.5px dashed #b8ccc1;border-radius:16px;padding:18px; }
[data-testid="stFileUploader"] section:hover { border-color:#147b5c; }
[data-testid="stImage"] img { border-radius:14px;border:1px solid var(--line); }
[data-testid="stMetric"] { background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px; }
div[data-baseweb="select"] > div, [data-testid="stSlider"] { border-radius:10px; }
footer { visibility:hidden; }
@media(max-width:700px) { .block-container{padding:1.2rem 1rem 3rem}.hero-title{letter-spacing:-1.4px}.panel{padding:18px} }
</style>
""",
    unsafe_allow_html=True,
)

@st.cache_data(ttl=30)
def _fetch_categories():
    resp = requests.get(f"{API_URL}/models", timeout=5)
    resp.raise_for_status()
    models = resp.json().get("models", [])
    if not models:
        raise ValueError("L’API n’a annoncé aucun modèle.")
    return models[0].get("categories", [])


def get_categories():
    try:
        return _fetch_categories(), None
    except (requests.RequestException, ValueError, KeyError, IndexError) as exc:
        # Do not cache a connection failure; the UI recovers as soon as the API returns.
        return [], str(exc)


categories, error = get_categories()
with st.sidebar:
    st.markdown('<div class="brand"><span class="brand-mark">◈</span>DefectLens 1.0</div>', unsafe_allow_html=True)
    st.markdown('<div class="section-label">Configuration inspection</div>', unsafe_allow_html=True)
    if categories:
        category = st.selectbox("Catégorie de pièce", categories)
    else:
        category = None
    threshold = st.slider("Seuil de décision", 0.0, 1.0, 0.5, 0.01, help="Une baisse du seuil détecte davantage de défauts potentiels.")
    st.markdown('<div class="section-label">Service de prédiction</div>', unsafe_allow_html=True)
    st.caption(f"API · {API_URL}")
    if error:
        st.warning("API indisponible. Vérifiez que le service FastAPI est lancé.")
    else:
        st.success("API connectée")

st.markdown('<div class="topline"><div class="brand"><span class="brand-mark">◈</span>DefectLens 1.0 <span style="color:#9aa69f;font-weight:500">/ Inspection</span></div><span class="status-pill">● &nbsp;Contrôle qualité IA</span></div>', unsafe_allow_html=True)
st.markdown('<div class="eyebrow">Vision industrielle · Contrôle qualité</div>', unsafe_allow_html=True)
st.markdown('<div class="hero-title">La précision au cœur<br>de chaque inspection.</div>', unsafe_allow_html=True)
st.markdown('<div class="hero-copy">Analysez vos pièces en quelques secondes. L’intelligence artificielle détecte les anomalies et les localise avec une carte de chaleur explicite.</div>', unsafe_allow_html=True)

if error:
    st.error(f"Impossible de charger les catégories depuis l’API ({API_URL}). Lancez le service depuis la racine du projet avec `.\\.venv313\\Scripts\\python.exe -m uvicorn api.main:app --reload`. Détail : {error}")
    st.stop()

st.markdown('<div class="panel"><div class="panel-title">Nouvelle inspection</div><div class="panel-sub">Importez une image nette de votre pièce pour lancer le contrôle.</div>', unsafe_allow_html=True)
uploaded = st.file_uploader("Image de la pièce", type=["jpg", "jpeg", "png"], label_visibility="collapsed", help="Formats pris en charge : JPG et PNG")
if uploaded:
    st.caption(f"Image sélectionnée · {uploaded.name} · {uploaded.size / 1024:.0f} Ko")
    try:
        original = Image.open(uploaded)
        original.load()
    except (UnidentifiedImageError, OSError):
        st.error("Cette image est illisible. Essayez un fichier JPG ou PNG valide.")
        st.stop()
    if st.button("Lancer l’inspection  →", type="primary", disabled=not category):
        try:
            with st.spinner("Inspection de la pièce en cours…"):
                resp = requests.post(
                    f"{API_URL}/predict",
                    files={"file": (uploaded.name, uploaded.getvalue(), uploaded.type)},
                    data={"category": category, "threshold": str(threshold)},
                    timeout=120,
                )
            if resp.status_code != 200:
                try:
                    detail = resp.json().get("detail", resp.text)
                except ValueError:
                    detail = resp.text
                st.error(f"L’inspection a échoué : {detail}")
            else:
                result = resp.json()
                st.markdown("</div>", unsafe_allow_html=True)
                anomaly = result["decision"] == "anomalie"
                banner_class = "result-bad" if anomaly else "result-ok"
                banner_text = "ANOMALIE DÉTECTÉE" if anomaly else "PIÈCE SAINE"
                symbol = "!" if anomaly else "✓"
                st.markdown(f'<div class="result-banner {banner_class}"><span style="font-size:20px">{symbol}</span>{banner_text}<span style="font-weight:500;margin-left:auto">{category}</span></div>', unsafe_allow_html=True)
                score_cols = st.columns(4)
                metrics = [("Score d’anomalie", f"{result['score']:.4f}"), ("Seuil appliqué", f"{result['threshold']:.2f}"), ("Temps d’analyse", f"{result['inference_ms']:,} ms".replace(",", " ")), ("Modèle", result["model"])]
                for col, (label, value) in zip(score_cols, metrics):
                    col.markdown(f'<div class="metric-card"><div class="metric-label">{label}</div><div class="metric-value">{value}</div></div>', unsafe_allow_html=True)
                st.markdown('<div class="section-label">Résultat visuel</div>', unsafe_allow_html=True)
                left, right = st.columns(2, gap="large")
                left.markdown('<div class="panel-title">Image inspectée</div>', unsafe_allow_html=True)
                left.image(original, use_container_width=True)
                right.markdown('<div class="panel-title">Localisation de l’anomalie</div>', unsafe_allow_html=True)
                heatmap = base64.b64decode(result["heatmap_png_base64"])
                right.image(heatmap, use_container_width=True)
                st.markdown('<div style="color:#84918a;font-size:12px;margin-top:22px">La carte de chaleur met en évidence les zones qui ont contribué au score d’anomalie.</div>', unsafe_allow_html=True)
        except requests.RequestException as exc:
            st.error(f"L’API ne répond pas. Vérifiez le service et réessayez. Détail : {exc}")
st.markdown("</div>", unsafe_allow_html=True)
