"use client";

import { AlertTriangle, CheckCircle2, Database, Gauge, Server, ShieldCheck, Trash2, Wifi, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Card, PageIntro, StatusBadge } from "@/components/ui";
import { deleteInspections, getInspections } from "@/lib/history";
import type { BackendModel, InspectionRecord, MethodReport } from "@/types/inspection";

const THRESHOLD_KEY = "defectlens-threshold";
type Health = { status: string; model_loaded: boolean; version: string };

export default function SettingsPage() {
  const [threshold, setThreshold] = useState(.5);
  const [health, setHealth] = useState<Health | null>(null);
  const [model, setModel] = useState<BackendModel | null>(null);
  const [offline, setOffline] = useState(false);
  const [records, setRecords] = useState<InspectionRecord[]>([]);
  const [method, setMethod] = useState<MethodReport | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const rawSaved = localStorage.getItem(THRESHOLD_KEY); const saved = rawSaved === null ? NaN : Number(rawSaved);
    if (Number.isFinite(saved) && saved >= 0 && saved <= 1) setThreshold(saved);
    getInspections().then(setRecords).catch(() => setRecords([]));
    Promise.all([fetch("/api/backend/health", { cache: "no-store" }), fetch("/api/backend/models", { cache: "no-store" })]).then(async ([healthResponse, modelResponse]) => {
      if (!healthResponse.ok || !modelResponse.ok) throw new Error("API hors ligne");
      setHealth(await healthResponse.json());
      const body = await modelResponse.json();
      setModel(body.models?.[0] || null);
    }).catch(() => setOffline(true));
    fetch("/api/backend/method", { cache: "no-store" })
      .then(async (response) => response.ok ? setMethod(await response.json()) : null)
      .catch(() => setMethod(null));
  }, []);

  function saveThreshold(value: number) { setThreshold(value); localStorage.setItem(THRESHOLD_KEY, String(value)); setMessage("Seuil par défaut enregistré sur cet appareil."); }
  async function clearHistory() {
    if (!window.confirm("Supprimer toutes les inspections et images enregistrées sur cet appareil ? Cette action est définitive.")) return;
    try { await deleteInspections(); setRecords([]); setMessage("L’historique local a été supprimé."); }
    catch { setMessage("Impossible de supprimer l’historique local."); }
  }

  return <>
    <PageIntro eyebrow="CONFIGURATION" title="Paramètres" description="Configurez les préférences locales et consultez les services connectés." />
    {message && <div className="notice" role="status" style={{ marginBottom: 14 }}>{message}</div>}
    <div className="settings-grid">
      {method && <Card className="settings-card"><div className="model-title"><Database size={15} /> Méthodologie vérifiable</div><p>Informations déclarées par le backend. Elles doivent être mises à jour si le notebook ou les checkpoints changent.</p><div className="setting-line"><div><strong>Dataset</strong><span>{method.dataset.name} · {method.dataset.scope.join(", ")}</span></div><span className="setting-value">Source officielle</span></div><div className="setting-line"><div><strong>Augmentation</strong><span>{method.preprocessing.augmentation_training}</span></div><span className="setting-value">Documentée</span></div><div className="setting-line"><div><strong>Explicabilité</strong><span>{method.explainability.method}</span></div><span className="setting-value">Heatmap</span></div><div className="setting-line"><div><strong>Limites</strong><span>{method.dataset.limits[0]}</span></div><span className="setting-value">{method.dataset.limits.length} points</span></div><div className="notice warning" style={{ marginTop: 13 }}><AlertTriangle size={13} style={{ verticalAlign: "-2px", marginRight: 6 }} />{method.explainability.limits[0]}.</div></Card>}
      <Card className="settings-card"><div className="model-title"><Gauge size={15} /> Préférences d’inspection</div><p>Le seuil est transmis à FastAPI au lancement de chaque inspection. Vous pouvez aussi l’ajuster avant l’analyse.</p><div className="setting-line"><div><strong>Seuil par défaut</strong><span>Score à partir duquel une anomalie est déclarée</span></div><div className="threshold-setting"><input aria-label="Seuil de décision par défaut" type="range" min="0" max="1" step="0.01" value={threshold} onChange={(event) => saveThreshold(Number(event.target.value))} /><strong>{threshold.toFixed(2)}</strong></div></div><div className="setting-line"><div><strong>Images acceptées</strong><span>PNG et JPEG, vérifiés avant transmission</span></div><span className="setting-value">Maximum 10 Mo</span></div><div className="setting-line"><div><strong>Modèle actif</strong><span>Source lue depuis /models</span></div><span className="setting-value">{model?.name || (offline ? "Indisponible" : "Chargement…")}</span></div></Card>
      <Card className="settings-card"><div className="model-title"><Server size={15} /> Services</div><p>Les requêtes FastAPI passent par une route proxy Next.js côté serveur. L’adresse backend n’est jamais exposée dans le navigateur.</p><div className="setting-line"><div><strong>API FastAPI</strong><span>Vérification via /health</span></div><StatusBadge tone={offline ? "red" : health?.status === "ok" ? "green" : "amber"}>{offline ? "Hors ligne" : health?.status === "ok" ? "Connectée" : "Vérification…"}</StatusBadge></div><div className="setting-line"><div><strong>Chargement du modèle</strong><span>{model?.name || "Modèle déclaré par /models"}</span></div><StatusBadge tone={health?.model_loaded ? "green" : offline ? "red" : "amber"}>{health?.model_loaded ? "Prêt" : offline ? "Indisponible" : "Vérification…"}</StatusBadge></div><div className="setting-line"><div><strong>Version de l’API</strong><span>Version réellement retournée</span></div><span className="setting-value">{health?.version || "—"}</span></div><div className="setting-line"><div><strong>Catégories disponibles</strong><span>Liste transmise par le modèle</span></div><span className="setting-value">{model?.categories.join(", ") || "—"}</span></div></Card>
      <Card className="settings-card"><div className="model-title"><Database size={15} /> Données locales</div><p>Les résultats et leurs images sont conservés dans IndexedDB sur cet appareil. Il n’existe pas de synchronisation serveur.</p><div className="setting-line"><div><strong>Inspections enregistrées</strong><span>Résultats et visuels d’inspection</span></div><span className="setting-value">{records.length} résultat{records.length === 1 ? "" : "s"}</span></div><div className="setting-line"><div><strong>Stockage</strong><span>IndexedDB · navigateur actuel</span></div><StatusBadge><CheckCircle2 size={10} /> Local</StatusBadge></div><div className="setting-line"><div><strong>Suppression des données</strong><span>Effacer l’historique et les images de cet appareil</span></div><Button variant="danger" onClick={clearHistory}><Trash2 size={13} /> Effacer l’historique</Button></div></Card>
      <Card className="settings-card"><div className="model-title"><ShieldCheck size={15} /> Confidentialité et traçabilité</div><p>Aucune statistique de démonstration n’est utilisée. Les indicateurs reflètent les résultats retournés par l’API.</p><div className="setting-line"><div><strong>Prédictions</strong><span>{model?.name ? `Calculées par ${model.name}` : "Modèle déclaré par l’API FastAPI"}</span></div><StatusBadge tone={offline ? "amber" : "green"}>{offline ? "API hors ligne" : "Réponse réelle"}</StatusBadge></div><div className="setting-line"><div><strong>Historique partagé</strong><span>Le backend actuel ne fournit pas d’API d’historique</span></div><span className="setting-value">Non disponible</span></div><div className="notice warning" style={{ marginTop: 13 }}><AlertTriangle size={13} style={{ verticalAlign: "-2px", marginRight: 6 }} />Pour un historique partagé entre postes, la prochaine évolution recommandée est une base PostgreSQL avec des routes de persistance côté FastAPI.</div></Card>
    </div>
  </>;
}
