"use client";

import { ArrowDownUp, ArrowRight, Clock3, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, Card, EmptyState, LinkButton, PageIntro, StatusBadge } from "@/components/ui";
import { categoryLabel, formatDate, formatDuration } from "@/lib/format";
import { getInspections } from "@/lib/history";
import type { InspectionRecord } from "@/types/inspection";

export default function HistoryPage() {
  const [records, setRecords] = useState<InspectionRecord[]>([]);
  const [query, setQuery] = useState("");
  const [decision, setDecision] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("newest");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { getInspections().then(setRecords).catch(() => setRecords([])).finally(() => setLoaded(true)); }, []);
  const categories = [...new Set(records.map((record) => record.category))];
  const filtered = useMemo(() => records.filter((record) => {
    const matchesQuery = `${record.fileName} ${record.category} ${record.model}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (decision === "all" || record.decision === decision) && (category === "all" || record.category === category);
  }).sort((a, b) => sort === "score" ? b.score - a.score : sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)), [records, query, decision, category, sort]);

  return <>
    <PageIntro eyebrow="TRAÇABILITÉ" title="Historique" description="Retrouvez les résultats réellement enregistrés sur cet appareil." action={<LinkButton href="/inspection"><SlidersHorizontal size={14} /> Nouvelle inspection <ArrowRight size={13} /></LinkButton>} />
    <div className="history-toolbar"><label className="search-field"><Search size={14} /><input aria-label="Rechercher dans l’historique" placeholder="Rechercher par fichier, catégorie ou modèle…" value={query} onChange={(event) => setQuery(event.target.value)} /></label><select className="filter-select" aria-label="Filtrer par décision" value={decision} onChange={(event) => setDecision(event.target.value)}><option value="all">Toutes les décisions</option><option value="anomalie">Anomalies</option><option value="saine">Conformes</option></select><select className="filter-select" aria-label="Filtrer par catégorie" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">Toutes les catégories</option>{categories.map((item) => <option value={item} key={item}>{categoryLabel(item)}</option>)}</select><select className="filter-select" aria-label="Ordre de tri" value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Plus récentes</option><option value="oldest">Plus anciennes</option><option value="score">Score le plus élevé</option></select></div>
    <Card className="table-card">{!loaded ? <div className="loading-page"><span className="spinner" /> Chargement de l’historique…</div> : records.length === 0 ? <div className="history-empty"><EmptyState icon={Clock3} title="Aucune inspection enregistrée" description="Après votre première inspection réussie, son résultat apparaîtra ici et alimentera les analyses." action={<LinkButton href="/inspection">Créer une inspection <ArrowRight size={13} /></LinkButton>} /></div> : filtered.length === 0 ? <div className="history-empty"><EmptyState icon={Search} title="Aucun résultat" description="Modifiez la recherche ou les filtres pour afficher d’autres inspections." action={<Button variant="secondary" onClick={() => { setQuery(""); setDecision("all"); setCategory("all"); }}>Effacer les filtres</Button>} /></div> : <><div className="table-scroll"><table className="history-table"><thead><tr><th>IMAGE · FICHIER</th><th>DATE</th><th>CATÉGORIE</th><th>DÉCISION</th><th>SCORE</th><th>SEUIL</th><th>ANALYSE</th><th>MODÈLE</th><th /></tr></thead><tbody>{filtered.map((record) => <tr key={record.id}><td><div className="file-cell"><img src={record.originalImage} className="table-thumb" alt="" /><span title={record.fileName}>{record.fileName}</span></div></td><td>{formatDate(record.createdAt)}</td><td>{categoryLabel(record.category)}</td><td><StatusBadge tone={record.decision === "anomalie" ? "red" : "green"}>{record.decision === "anomalie" ? "Anomalie" : "Conforme"}</StatusBadge></td><td className="score-cell">{record.score.toFixed(4)}</td><td>{record.threshold.toFixed(2)}</td><td>{formatDuration(record.inference_ms)}</td><td>{record.model}</td><td><Link href={`/results/${record.id}`} className="row-link">Détails <ArrowRight size={12} /></Link></td></tr>)}</tbody></table></div><div className="table-count">{filtered.length} résultat{filtered.length === 1 ? "" : "s"} affiché{filtered.length === 1 ? "" : "s"} · Stockage local du navigateur</div></>}</Card>
    {records.length > 0 && <div className="local-note"><ArrowDownUp size={12} /> Ces résultats proviennent des réponses de l’API et restent disponibles uniquement dans ce navigateur.</div>}
  </>;
}
