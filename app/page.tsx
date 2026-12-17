"use client";

import { Activity, ArrowRight, ArrowUpRight, CheckCircle2, Clock3, Factory, Gauge, Layers3, ShieldAlert, Sparkles, Wifi, WifiOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { CategoryBreakdown, InspectionVolumeChart } from "@/components/charts";
import { Button, Card, EmptyState, LinkButton, PageIntro, SectionHeading, StatusBadge } from "@/components/ui";
import { categoryLabel, compliance, formatDate, formatDuration } from "@/lib/format";
import { getInspections } from "@/lib/history";
import type { BackendModel, InspectionRecord } from "@/types/inspection";

type Health = { status: string; model_loaded: boolean; version: string };

export default function OverviewPage() {
  const [records, setRecords] = useState<InspectionRecord[]>([]);
  const [health, setHealth] = useState<Health | null>(null);
  const [model, setModel] = useState<BackendModel | null>(null);
  const [connectionError, setConnectionError] = useState("");
  useEffect(() => {
    getInspections().then(setRecords).catch(() => setRecords([]));
    Promise.all([fetch("/api/backend/health", { cache: "no-store" }), fetch("/api/backend/models", { cache: "no-store" })]).then(async ([healthResponse, modelResponse]) => {
      if (!healthResponse.ok || !modelResponse.ok) throw new Error("API indisponible");
      const healthData: Health = await healthResponse.json();
      const modelData = await modelResponse.json();
      setHealth(healthData);
      setModel(modelData.models?.[0] ?? null);
      setConnectionError("");
    }).catch(() => setConnectionError("L’API FastAPI ne répond pas."));
  }, []);

  const anomalyCount = records.filter((record) => record.decision === "anomalie").length;
  const compliantPercent = compliance(records);
  const averageTime = records.length ? Math.round(records.reduce((sum, record) => sum + record.inference_ms, 0) / records.length) : null;
  const latest = records.slice(0, 4);

  return <>
    <PageIntro eyebrow="CENTRE DE CONTRÔLE" title="Vue d’ensemble" description="Suivez vos inspections et l’état de votre système en un coup d’œil." action={<LinkButton href="/inspection"><Sparkles size={15} /> Nouvelle inspection <ArrowRight size={14} /></LinkButton>} />
    <div className="welcome-card"><div className="welcome-copy"><div className="eyebrow">ESPACE DE TRAVAIL · AUJOURD’HUI</div><h2>La qualité, sous contrôle.</h2><p>Votre poste d’inspection visuelle est prêt à analyser les prochaines pièces.</p></div><div className="welcome-action"><LinkButton href="/inspection"><Sparkles size={15} /> Lancer une inspection <ArrowRight size={14} /></LinkButton><span className="model-caption"><Layers3 size={13} /> {model?.name || (connectionError ? "Modèle indisponible" : "Modèle en chargement")} {model?.categories?.length ? `· ${model.categories.length} catégories` : ""}</span></div></div>
    <div className="section-heading"><div><h2>Performance en direct</h2><p>Les statistiques reflètent uniquement vos résultats enregistrés sur cet appareil.</p></div><StatusBadge tone={connectionError ? "red" : health?.model_loaded ? "green" : "amber"}>{connectionError ? "API hors ligne" : health?.model_loaded ? "Système opérationnel" : "Connexion…"}</StatusBadge></div>
    <div className="metric-grid">
      <Metric icon={Factory} label="Inspections" value={records.length.toLocaleString("fr-FR")} foot="Résultats enregistrés localement" />
      <Metric icon={ShieldAlert} label="Anomalies détectées" value={anomalyCount.toLocaleString("fr-FR")} foot={records.length ? `${Math.round(anomalyCount / records.length * 100)} % des inspections` : "En attente de données réelles"} accent={!!anomalyCount} />
      <Metric icon={CheckCircle2} label="Taux conforme" value={compliantPercent === null ? "—" : `${compliantPercent} %`} foot={records.length ? `${records.length - anomalyCount} pièce${records.length - anomalyCount === 1 ? "" : "s"} saine${records.length - anomalyCount === 1 ? "" : "s"}` : "En attente de données réelles"} />
      <Metric icon={Gauge} label="Temps moyen d’analyse" value={averageTime === null ? "—" : formatDuration(averageTime)} foot={averageTime === null ? "Aucune mesure enregistrée" : `Moyenne sur ${records.length} résultat${records.length === 1 ? "" : "s"}`} />
    </div>
    {connectionError && <div className="notice error" style={{ marginTop: 12 }}><WifiOff size={13} style={{ verticalAlign: "-2px", marginRight: 6 }} />{connectionError} · Lancez FastAPI sur le port configuré pour effectuer de nouvelles inspections.</div>}
    <div className="overview-grid">
      <Card className="chart-card"><SectionHeading title="Volume d’inspection" description="Activité réelle des 7 derniers jours" action={<div className="chart-legend"><span><i className="legend-dot" /> Inspectées</span><span><i className="legend-dot anomaly" /> Anomalies</span></div>} />{records.length ? <div className="chart-wrap"><InspectionVolumeChart records={records} /></div> : <EmptyState icon={Activity} title="Votre activité apparaîtra ici" description="Les graphiques se rempliront au fil de vos inspections réelles." action={<LinkButton href="/inspection" variant="secondary">Commencer <ArrowRight size={13} /></LinkButton>} />}</Card>
      <Card className="recent-card"><SectionHeading title="Activité récente" description="Vos dernières inspections" action={<Link href="/history" className="row-link">Tout voir <ArrowUpRight size={13} /></Link>} />{latest.length ? <div className="recent-list">{latest.map((record) => <Link href={`/results/${record.id}`} className="recent-item" key={record.id}><img src={record.originalImage} className="recent-thumb" alt="" /><div className="recent-copy"><strong>{record.fileName}</strong><span>{categoryLabel(record.category)} · {formatDate(record.createdAt)}</span></div><div className="recent-item-right"><StatusBadge tone={record.decision === "anomalie" ? "red" : "green"}>{record.decision}</StatusBadge><span className="score-label">{record.score.toFixed(3)}</span></div></Link>)}</div> : <EmptyState icon={Clock3} title="Aucune activité pour le moment" description="Les résultats d’inspection sont conservés dans votre historique local." />}</Card>
    </div>
    <div className="overview-grid" style={{ marginTop: 14 }}>
      <Card className="recent-card"><SectionHeading title="Répartition par produit" description="Nombre d’inspections par catégorie" />{records.length ? <CategoryBreakdown records={records} /> : <p className="analytics-empty-copy">Les catégories apparaîtront après vos premières inspections.</p>}</Card>
      <Card className="connection-card"><div className="connection-symbol">{connectionError ? <WifiOff size={17} /> : <Wifi size={17} />}</div><div className="connection-copy"><strong>{connectionError ? "Service d’inférence hors ligne" : "Service d’inférence"}</strong><span>{connectionError ? "Vérifiez le statut de FastAPI et son URL." : model ? `${model.name} · ${model.categories.map(categoryLabel).join(", ")}` : "Lecture du statut de l’API…"}</span></div><StatusBadge tone={connectionError ? "red" : health?.model_loaded ? "green" : "amber"}>{connectionError ? "Hors ligne" : health?.model_loaded ? "Connecté" : "En attente"}</StatusBadge></Card>
    </div>
  </>;
}

function Metric({ icon: Icon, label, value, foot, accent = false }: { icon: ComponentType<{ size?: number }>; label: string; value: string; foot: string; accent?: boolean }) {
  return <Card className="metric-card"><div className="metric-head"><span>{label}</span><span className="metric-icon"><Icon size={14} /></span></div><div className="metric-value" style={accent ? { color: "#ce6954" } : undefined}>{value}</div><div className="metric-foot">{foot}</div></Card>;
}
