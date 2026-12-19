"use client";

import { AlertCircle, ArrowLeft, Download, Expand, Image as ImageIcon, Minus, Plus, ShieldAlert, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, LinkButton, PageIntro, StatusBadge } from "@/components/ui";
import { categoryLabel, formatDate, formatDuration } from "@/lib/format";
import { getInspection } from "@/lib/history";
import type { InspectionRecord } from "@/types/inspection";

type ViewMode = "compare" | "original" | "overlay";

export default function ResultPage() {
  const params = useParams<{ id: string }>();
  const [record, setRecord] = useState<InspectionRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<ViewMode>("compare");
  const [compare, setCompare] = useState(100);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => { getInspection(params.id).then((result) => setRecord(result || null)).catch(() => setRecord(null)).finally(() => setLoaded(true)); }, [params.id]);

  if (!loaded) return <div className="loading-page"><span className="spinner" /> Chargement du résultat…</div>;
  if (!record) return <><PageIntro eyebrow="RÉSULTAT D’INSPECTION" title="Résultat introuvable" description="Ce résultat n’est pas disponible dans l’historique local de ce navigateur." /><div className="notice warning"><AlertCircle size={14} style={{ verticalAlign: "-3px", marginRight: 7 }} />L’historique est enregistré localement et peut avoir été effacé ou ouvert depuis un autre appareil.</div><LinkButton href="/history" variant="secondary" style={{ marginTop: 14 }}><ArrowLeft size={14} /> Retour à l’historique</LinkButton></>;

  const anomalous = record.decision === "anomalie";
  const visibleImage = view === "original" ? record.originalImage : record.overlayImage;
  function downloadOverlay() { const link = document.createElement("a"); link.href = record!.overlayImage; link.download = `defectlens-${record!.id}-superposition.png`; link.click(); }

  return <>
    <div className="result-topline"><Link href="/history" className="back-link"><ArrowLeft size={14} /> Historique</Link><StatusBadge tone={anomalous ? "red" : "green"}>{anomalous ? "Anomalie détectée" : "Pièce conforme"}</StatusBadge></div>
    <PageIntro eyebrow="RÉSULTAT D’INSPECTION" title={record.fileName} description={`${categoryLabel(record.category)} · Inspectée le ${formatDate(record.createdAt, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}`} action={<Button variant="secondary" onClick={downloadOverlay}><Download size={14} /> Télécharger la superposition</Button>} />
    <div className="result-layout">
      <Card className="visual-card">
        <div className="visual-toolbar"><div className="visual-tabs" role="tablist" aria-label="Mode d’affichage"><button className={`visual-tab ${view === "compare" ? "active" : ""}`} onClick={() => setView("compare")}>Comparaison</button><button className={`visual-tab ${view === "original" ? "active" : ""}`} onClick={() => setView("original")}>Originale</button><button className={`visual-tab ${view === "overlay" ? "active" : ""}`} onClick={() => setView("overlay")}>Superposition</button></div><div className="visual-controls"><Button variant="ghost" onClick={() => setZoom((value) => Math.max(.5, +(value - .25).toFixed(2)))} aria-label="Dézoomer"><Minus size={13} /></Button><span style={{ color: "#87958e", fontSize: 9, minWidth: 31, textAlign: "center" }}>{Math.round(zoom * 100)}%</span><Button variant="ghost" onClick={() => setZoom((value) => Math.min(2, +(value + .25).toFixed(2)))} aria-label="Zoomer"><Plus size={13} /></Button><Button variant="ghost" onClick={() => setFullscreen(true)} aria-label="Plein écran"><Expand size={13} /></Button></div></div>
        <div className="compare-stage"><div className="compare-wrap" style={{ transform: `scale(${zoom})`, transition: "transform .2s" }}>
          {view === "compare" ? <><img className="compare-base" src={record.originalImage} alt="Image originale inspectée" /><img className="compare-overlay" src={record.overlayImage} alt="Superposition de chaleur réelle retournée par PatchCore" style={{ clipPath: `inset(0 ${100 - compare}% 0 0)` }} /><span className="compare-label left">SUPERPOSITION IA</span><span className="compare-label right">ORIGINALE</span><input className="compare-range" aria-label="Comparer l’image originale à la superposition" type="range" min="0" max="100" value={compare} onChange={(event) => setCompare(Number(event.target.value))} /></> : <><img className="compare-image" src={visibleImage} alt={view === "original" ? "Image originale" : "Superposition de chaleur PatchCore"} /><span className="compare-label left">{view === "original" ? "IMAGE ORIGINALE" : "SUPERPOSITION PATCHCORE"}</span></>}
        </div></div>
        <div className="visual-caption">{view === "compare" ? "Faites glisser le curseur pour comparer l’image originale et la superposition générée par le modèle." : view === "original" ? "Image source reçue par l’API FastAPI pour l’inspection." : "Superposition de chaleur réellement retournée par l’API. Les zones rouges sont issues de la carte d’anomalie PatchCore."}</div>
      </Card>
      <div>
        <Card className="decision-card"><div className="decision-heading"><span className={`decision-icon ${anomalous ? "bad" : "good"}`}>{anomalous ? <ShieldAlert size={18} /> : <ShieldCheck size={18} />}</span><div><strong>{anomalous ? "Anomalie détectée" : "Pièce conforme"}</strong><span>Décision du modèle d’inspection</span></div></div><div className="score-scale"><div className="score-scale-head"><span>Score d’anomalie</span><strong style={{ color: anomalous ? "#ce6954" : "#18815d" }}>{record.score.toFixed(4)}</strong></div><div className="score-track"><i className="score-threshold" style={{ left: `${record.threshold * 100}%` }} /><i className="score-marker" style={{ left: `${record.score * 100}%` }} /></div><div className="score-scale-head" style={{ marginTop: 7 }}><span>0,00 · Conforme</span><span>Seuil {record.threshold.toFixed(2)}</span><span>1,00 · Anomalie</span></div></div></Card>
        <Card className="detail-card"><h3>Détails de l’inspection</h3><div className="result-metrics" style={{ padding: "0 0 12px" }}><div className="result-metric"><span>Score</span><strong>{record.score.toFixed(3)}</strong></div><div className="result-metric"><span>Seuil appliqué</span><strong>{record.threshold.toFixed(2)}</strong></div><div className="result-metric"><span>Temps d’analyse</span><strong>{formatDuration(record.inference_ms)}</strong></div><div className="result-metric"><span>Catégorie</span><strong style={{ fontSize: 12 }}>{categoryLabel(record.category)}</strong></div></div><div className="detail-line"><span>Modèle</span><strong>{record.model}</strong></div><div className="detail-line"><span>Version du modèle</span><strong>{record.model_version || "Non fournie"}</strong></div><div className="detail-line"><span>Checkpoint</span><strong>{record.checkpoint || "Non fourni"}</strong></div><div className="detail-line"><span>Nom du fichier</span><strong style={{ maxWidth: "62%", overflow: "hidden", textOverflow: "ellipsis" }}>{record.fileName}</strong></div><div className="detail-line"><span>Source du résultat</span><strong>API FastAPI</strong></div></Card>
        <div className="local-note" style={{ padding: "10px 5px" }}><ImageIcon size={12} /> Les deux images affichées proviennent de l’inspection et de la réponse réelle du modèle.</div>
      </div>
    </div>
    {fullscreen && <div className="fullscreen-backdrop" role="dialog" aria-modal="true" aria-label="Image en plein écran" onClick={() => setFullscreen(false)}><div className="fullscreen-panel" onClick={(event) => event.stopPropagation()}><button className="fullscreen-close" onClick={() => setFullscreen(false)} aria-label="Fermer"><X size={18} /></button>{view === "compare" ? <div className="compare-wrap"><img className="compare-base" src={record.originalImage} alt="Image originale" /><img className="compare-overlay" src={record.overlayImage} alt="Superposition PatchCore" style={{ clipPath: `inset(0 ${100 - compare}% 0 0)` }} /><input className="compare-range" aria-label="Curseur de comparaison" type="range" min="0" max="100" value={compare} onChange={(event) => setCompare(Number(event.target.value))} /></div> : <img src={visibleImage} alt="Résultat de l’inspection" />}</div></div>}
  </>;
}
