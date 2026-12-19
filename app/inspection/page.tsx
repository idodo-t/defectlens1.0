"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight, Check, FileImage, FileUp, Image as ImageIcon, LockKeyhole, RefreshCw, ScanLine, ShieldCheck, Sparkles, Trash2, UploadCloud, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import type { FileRejection } from "react-dropzone";
import { Button, Card, PageIntro, StatusBadge } from "@/components/ui";
import { fileToDataUrl, saveInspection } from "@/lib/history";
import type { BackendModel, Prediction } from "@/types/inspection";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const THRESHOLD_KEY = "defectlens-threshold";

export default function InspectionPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [category, setCategory] = useState("");
  const [threshold, setThreshold] = useState(0.5);
  const [model, setModel] = useState<BackendModel | null>(null);
  const [apiError, setApiError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const rawThreshold = localStorage.getItem(THRESHOLD_KEY); const savedThreshold = rawThreshold === null ? NaN : Number(rawThreshold);
    if (Number.isFinite(savedThreshold) && savedThreshold >= 0 && savedThreshold <= 1) setThreshold(savedThreshold);
    fetch("/api/backend/models", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("L’API FastAPI est indisponible. Vérifiez qu’elle est lancée sur le port 8000.");
      const body = await response.json();
      const first: BackendModel | undefined = body.models?.[0];
      if (!first?.categories?.length) throw new Error("Aucun modèle avec des catégories disponibles n’a été annoncé par l’API.");
      setModel(first);
      setCategory(first.categories[0]);
      setApiError("");
    }).catch((reason) => setApiError(reason.message || "Connexion à l’API impossible."));
  }, []);

  const onDrop = useCallback((accepted: File[], rejected: FileRejection[]) => {
    setError("");
    if (rejected.length) {
      const code = rejected[0].errors[0]?.code;
      setError(code === "file-too-large" ? "Le fichier dépasse la limite de 10 Mo." : "Format non pris en charge. Choisissez une image PNG ou JPEG.");
      return;
    }
    const selected = accepted[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }, []);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const dropzone = useDropzone({ onDrop, accept: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] }, maxSize: MAX_FILE_SIZE, maxFiles: 1, multiple: false, disabled: loading });

  function clearFile() { setFile(null); setPreview(""); setError(""); }

  async function submit() {
    if (!file || !category) return;
    setLoading(true); setError("");
    try {
      const body = new FormData();
      body.append("file", file, file.name);
      body.append("category", category);
      body.append("threshold", String(threshold));
      const response = await fetch("/api/backend/predict", { method: "POST", body });
      const resultBody = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(resultBody.detail || `L’inspection a échoué (HTTP ${response.status}).`);
      const prediction = resultBody as Prediction;
      if (!prediction.heatmap_png_base64 || !["saine", "anomalie"].includes(prediction.decision) || typeof prediction.score !== "number") throw new Error("La réponse de l’API ne contient pas un résultat d’inspection valide.");
      const id = crypto.randomUUID();
      await saveInspection({ ...prediction, id, createdAt: new Date().toISOString(), fileName: file.name, category, originalImage: await fileToDataUrl(file), overlayImage: `data:image/png;base64,${prediction.heatmap_png_base64}` });
      localStorage.setItem(THRESHOLD_KEY, String(threshold));
      router.push(`/results/${id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Une erreur est survenue. Réessayez.");
    } finally { setLoading(false); }
  }

  return <>
    <PageIntro eyebrow="INSPECTION VISUELLE" title="Nouvelle inspection" description="Importez une image de pièce pour détecter et localiser les anomalies." action={<StatusBadge tone={apiError ? "red" : model ? "green" : "amber"}>{apiError ? "API indisponible" : model ? "API connectée" : "Connexion…"}</StatusBadge>} />
    {apiError && <div className="notice error" style={{ marginBottom: 14 }}><AlertCircle size={13} style={{ verticalAlign: "-2px", marginRight: 6 }} />{apiError}</div>}
    <div className="inspection-layout">
      <Card className="inspection-card">
        <div className="section-heading" style={{ margin: "0 0 15px" }}><div><h2>Image à inspecter</h2><p>Image nette, vue complète du produit</p></div><StatusBadge tone="neutral">ÉTAPE 01 / 01</StatusBadge></div>
        <AnimatePresence mode="wait">
          {file && preview ? <motion.div key="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="upload-preview"><img src={preview} alt={`Aperçu de ${file.name}`} /><div className="preview-overlay"><Button variant="secondary" onClick={() => dropzone.open()}><RefreshCw size={12} /> Remplacer</Button><Button variant="secondary" onClick={clearFile} aria-label="Supprimer l’image"><Trash2 size={12} /></Button></div></div>
            <div className="upload-meta"><span className="file-glyph"><FileImage size={15} /></span><div className="file-copy"><strong>{file.name}</strong><span>{(file.size / 1024 / 1024).toFixed(2)} Mo · {file.type === "image/png" ? "PNG" : "JPEG"}</span></div><StatusBadge><Check size={10} /> Image prête</StatusBadge></div>
          </motion.div> : <motion.div key="drop" {...dropzone.getRootProps({ className: `dropzone ${dropzone.isDragActive ? "active" : ""}` })} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <span className="upload-icon">{dropzone.isDragActive ? <UploadCloud size={22} /> : <FileUp size={22} />}</span>
            <strong>{dropzone.isDragActive ? "Déposez votre image ici" : <>Glissez votre image ici, ou <em>parcourir</em></>}</strong>
            <p>Formats acceptés : PNG ou JPEG</p><small>Taille maximale · 10 Mo</small>
          </motion.div>}
        </AnimatePresence>
        <input {...dropzone.getInputProps()} />
        {error && <div className="form-error"><AlertCircle size={14} /> <span>{error}</span></div>}
        <div className="field-group"><label className="field-label" htmlFor="category">Catégorie de produit <span className="field-hint">Catégories annoncées par l’API</span></label><select id="category" className="select-field" value={category} onChange={(event) => setCategory(event.target.value)} disabled={!model || loading}>{model?.categories.map((item) => <option value={item} key={item}>{({ bottle: "Bouteille", screw: "Vis", transistor: "Transistor", carpet: "Textile" } as Record<string, string>)[item] || item}</option>)}</select></div>
        <div className="field-group"><label className="field-label" htmlFor="threshold">Seuil de décision <span className="field-hint">Le score au-dessus de ce seuil indique une anomalie</span></label><div className="range-row"><input id="threshold" type="range" min="0" max="1" step="0.01" value={threshold} onChange={(event) => setThreshold(Number(event.target.value))} /><span className="range-value">{threshold.toFixed(2)}</span></div><div className="field-foot"><span>Plus sensible</span><span>Moins sensible</span></div></div>
        {model && <div className="field-group"><div className="model-card"><div className="model-title"><ScanLine size={14} /> Modèle d’inspection <StatusBadge>{model.name}</StatusBadge></div><p>Inférence exécutée par le service FastAPI connecté. Les scores et la carte de chaleur proviennent directement du modèle.</p><div className="model-detail"><span>Catégories disponibles</span><strong>{model.categories.length}</strong></div></div></div>}
        <Button className="submit-inspection" onClick={submit} disabled={!file || !category || !model || !!apiError || loading}>{loading ? <><span className="spinner" /> Analyse en cours…</> : <><Sparkles size={15} /> Lancer l’inspection <ArrowRight size={14} /></>}</Button>
        <div className="local-note"><LockKeyhole size={12} /> L’image est envoyée à votre API FastAPI configurée. Le résultat et ses images sont conservés dans le stockage local de ce navigateur.</div>
      </Card>
      <div>
        <Card className="settings-card"><div className="model-title"><ImageIcon size={15} /> Un résultat lisible</div><p style={{ marginBottom: 0 }}>Après l’inspection, comparez l’image originale et la superposition de chaleur produite par le modèle. Le seuil choisi est transmis à FastAPI pour calculer la décision.</p><div className="setting-line"><div><strong>Décision de conformité</strong><span>Score comparé au seuil sélectionné</span></div><span className="setting-value">Score ≥ seuil</span></div><div className="setting-line"><div><strong>Localisation visuelle</strong><span>Carte de chaleur issue de l’inférence</span></div><span className="setting-value">PatchCore</span></div></Card>
        <Card className="settings-card" style={{ marginTop: 13 }}><div className="model-title"><ShieldCheck size={15} /> Chargement sécurisé</div><p style={{ marginBottom: 0 }}>Les images PNG et JPEG sont validées avant transmission. La taille maximale est limitée à 10 Mo.</p><div style={{ display: "flex", gap: 8, marginTop: 14, alignItems: "center", color: "#81958a", fontSize: 9 }}><LockKeyhole size={13} /> Les images ne sont pas conservées par le backend après l’analyse.</div></Card>
      </div>
    </div>
  </>;
}
