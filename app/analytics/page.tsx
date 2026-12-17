"use client";

import { Activity, BarChart3, CheckCircle2, Clock3, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { CategoryBreakdown, DecisionMix, InspectionVolumeChart, ProcessingTimeChart, ScoreDistribution } from "@/components/charts";
import { Card, PageIntro, SectionHeading } from "@/components/ui";
import { compliance } from "@/lib/format";
import { getInspections } from "@/lib/history";
import type { InspectionRecord } from "@/types/inspection";

export default function AnalyticsPage() {
  const [records, setRecords] = useState<InspectionRecord[]>([]);
  useEffect(() => { getInspections().then(setRecords).catch(() => setRecords([])); }, []);
  const anomalies = records.filter((record) => record.decision === "anomalie").length;
  const averageScore = records.length ? records.reduce((sum, record) => sum + record.score, 0) / records.length : null;
  const averageTime = records.length ? Math.round(records.reduce((sum, record) => sum + record.inference_ms, 0) / records.length) : null;
  return <>
    <PageIntro eyebrow="QUALITÉ & PERFORMANCE" title="Analyses" description="Indicateurs calculés à partir des inspections enregistrées dans ce navigateur." />
    <div className="notice" style={{ marginBottom: 14 }}><Activity size={13} style={{ verticalAlign: "-2px", marginRight: 6 }} />Les données proviennent uniquement de vos réponses FastAPI enregistrées localement. Aucun historique centralisé n’est fourni par le backend.</div>
    <div className="metric-grid analytics-kpis"><Metric icon={BarChart3} label="Inspections enregistrées" value={records.length.toLocaleString("fr-FR")} /> <Metric icon={ShieldAlert} label="Anomalies" value={anomalies.toLocaleString("fr-FR")} /> <Metric icon={CheckCircle2} label="Taux conforme" value={compliance(records) === null ? "—" : `${compliance(records)} %`} /> <Metric icon={Activity} label="Score moyen" value={averageScore === null ? "—" : averageScore.toFixed(3)} /> <Metric icon={Clock3} label="Temps moyen" value={averageTime === null ? "—" : averageTime >= 1000 ? `${(averageTime / 1000).toFixed(1)} s` : `${averageTime} ms`} /> <Metric icon={BarChart3} label="Fenêtre temporelle" value="7 jours" detail="Graphique d’activité" /></div>
    <div className="analytics-layout" style={{ marginTop: 14 }}>
      <Card className="analytics-chart"><SectionHeading title="Volume d’inspection" description="Pièces inspectées et anomalies par jour" />{records.length ? <div className="chart-wrap"><InspectionVolumeChart records={records} /></div> : <p className="analytics-empty-copy">Les tendances apparaîtront dès que l’historique contient des inspections.</p>}</Card>
      <Card className="analytics-chart"><SectionHeading title="Conformité" description="Répartition des décisions du modèle" />{records.length ? <DecisionMix records={records} /> : <p className="analytics-empty-copy">Aucune décision réelle n’est encore disponible.</p>}</Card>
      <Card className="analytics-chart"><SectionHeading title="Répartition des catégories" description="Volume réel par type de produit" />{records.length ? <CategoryBreakdown records={records} /> : <p className="analytics-empty-copy">Les catégories se rempliront après vos premières inspections.</p>}</Card>
      <Card className="analytics-chart"><SectionHeading title="Distribution des scores" description="Scores d’anomalie issus des inspections enregistrées" />{records.length ? <><div className="score-histogram">{[0, 0, 0, 0, 0].map((_, index) => { const start = index / 5; const count = records.filter((record) => record.score >= start && (index === 4 ? record.score <= 1 : record.score < start + .2)).length; const max = Math.max(1, ...[0, 1, 2, 3, 4].map((range) => records.filter((record) => record.score >= range / 5 && (range === 4 ? record.score <= 1 : record.score < (range + 1) / 5)).length)); return <div className="hist-column" key={index} title={`${start.toFixed(1)}–${((index + 1) / 5).toFixed(1)} · ${count}`}><i style={{ height: `${count ? Math.max(5, count / max * 100) : 2}%`, opacity: count ? 1 : .24 }} /><span className="hist-label">{start.toFixed(1)}</span></div>; })}</div><div className="field-foot"><span>Score faible</span><span>Score élevé</span></div></> : <p className="analytics-empty-copy">Aucun score réel à distribuer pour le moment.</p>}</Card>
      <Card className="analytics-chart"><SectionHeading title="Temps de traitement" description="Durée moyenne par catégorie, mesurée par FastAPI" />{records.length ? <div className="chart-wrap"><ProcessingTimeChart records={records} /></div> : <p className="analytics-empty-copy">Les temps mesurés apparaîtront après vos premières inspections.</p>}</Card>
      <Card className="analytics-chart"><SectionHeading title="Méthode de calcul" description="Traçabilité des données affichées" /><div className="method-list"><div><i className="legend-dot" /><span>Décisions, scores et temps issus de <strong>/predict</strong></span></div><div><i className="legend-dot" /><span>Catégories lues depuis <strong>/models</strong></span></div><div><i className="legend-dot" /><span>Statut du service lu depuis <strong>/health</strong></span></div><div><i className="legend-dot" /><span>Historique stocké dans IndexedDB, sur cet appareil</span></div></div></Card>
    </div>
  </>;
}

function Metric({ icon: Icon, label, value, detail }: { icon: ComponentType<{ size?: number }>; label: string; value: string; detail?: string }) { return <Card className="metric-card"><div className="metric-head"><span>{label}</span><span className="metric-icon"><Icon size={14} /></span></div><div className="metric-value">{value}</div><div className="metric-foot">{detail || "Données locales réelles"}</div></Card>; }
