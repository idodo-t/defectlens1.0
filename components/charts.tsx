"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { InspectionRecord } from "@/types/inspection";
import { categoryLabel, lastSevenDays } from "@/lib/format";

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ dataKey?: string; value?: number; color?: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><strong>{label}</strong>{payload.map((item) => <span key={item.dataKey} style={{ display: "block", marginTop: 3, color: item.color }}>{item.dataKey === "anomalies" ? "Anomalies" : "Pièces inspectées"} · {item.value}</span>)}</div>;
}

export function InspectionVolumeChart({ records }: { records: InspectionRecord[] }) {
  const data = lastSevenDays(records);
  return <ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 2, right: 0, left: -24, bottom: 0 }} barGap={5}>
    <CartesianGrid vertical={false} stroke="#edf1ef" strokeDasharray="3 5" />
    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#929f99", fontSize: 9 }} dy={8} />
    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#a3aea8", fontSize: 8 }} />
    <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f6f9f7" }} />
    <Bar dataKey="inspected" fill="#138568" radius={[4, 4, 0, 0]} maxBarSize={18} />
    <Bar dataKey="anomalies" fill="#e97862" radius={[4, 4, 0, 0]} maxBarSize={18} />
  </BarChart></ResponsiveContainer>;
}

export function CategoryBreakdown({ records }: { records: InspectionRecord[] }) {
  const categories = [...new Set(records.map((record) => record.category))].map((category) => ({ category, total: records.filter((record) => record.category === category).length })).sort((a, b) => b.total - a.total);
  if (!categories.length) return <p className="analytics-empty-copy">Les catégories apparaîtront après vos premières inspections.</p>;
  const max = Math.max(...categories.map((item) => item.total));
  return <div className="category-bars">{categories.map(({ category, total }) => <div className="category-row" key={category}><span>{categoryLabel(category)}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(5, total / max * 100)}%` }} /></div><strong>{total}</strong></div>)}</div>;
}

export function ScoreDistribution({ records }: { records: InspectionRecord[] }) {
  const ranges = [0, 0, 0, 0, 0];
  records.forEach((record) => { ranges[Math.min(4, Math.floor(record.score * 5))] += 1; });
  const max = Math.max(1, ...ranges);
  return <div className="score-histogram">{ranges.map((count, index) => <div className="hist-column" key={index} title={`${(index / 5).toFixed(1)}–${((index + 1) / 5).toFixed(1)} · ${count} inspection${count === 1 ? "" : "s"}`}><i style={{ height: `${count ? Math.max(5, count / max * 100) : 2}%`, opacity: count ? 1 : 0.24 }} /><span className="hist-label">{(index / 5).toFixed(1)}</span></div>)}</div>;
}

export function DecisionMix({ records }: { records: InspectionRecord[] }) {
  const data = [
    { name: "Conformes", value: records.filter((record) => record.decision === "saine").length, color: "#198562" },
    { name: "Anomalies", value: records.filter((record) => record.decision === "anomalie").length, color: "#e97862" },
  ].filter((item) => item.value > 0);
  if (!data.length) return <p className="analytics-empty-copy">Aucune inspection réelle à répartir pour le moment.</p>;
  return <div className="decision-chart-layout"><div className="decision-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={66} paddingAngle={3} stroke="none">{data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="donut-total"><strong>{records.length}</strong><span>inspections</span></div></div><div className="decision-legend">{data.map((item) => <div key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><strong>{item.value}</strong></div>)}</div></div>;
}

export function ProcessingTimeChart({ records }: { records: InspectionRecord[] }) {
  const data = [...new Set(records.map((record) => record.category))].map((category) => {
    const group = records.filter((record) => record.category === category);
    return { category: categoryLabel(category), ms: Math.round(group.reduce((sum, record) => sum + record.inference_ms, 0) / group.length) };
  });
  if (!data.length) return <p className="analytics-empty-copy">La durée moyenne apparaîtra après vos premières inspections.</p>;
  return <ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical" margin={{ top: 0, right: 15, left: 4, bottom: 0 }}><CartesianGrid horizontal={false} stroke="#edf1ef" strokeDasharray="3 5" /><XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: "#9aa69f", fontSize: 8 }} tickFormatter={(value: number) => value >= 1000 ? `${(value / 1000).toFixed(0)}s` : `${value}ms`} /><YAxis dataKey="category" type="category" width={76} axisLine={false} tickLine={false} tick={{ fill: "#7d8b84", fontSize: 9 }} /><Tooltip formatter={(value) => [`${value} ms`, "Temps moyen"]} /><Bar dataKey="ms" fill="#138568" radius={[0, 4, 4, 0]} maxBarSize={17} /></BarChart></ResponsiveContainer>;
}
