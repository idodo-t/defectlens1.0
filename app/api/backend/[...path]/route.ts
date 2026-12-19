import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 180;
const maxBytes = 10 * 1024 * 1024;

function backendUrl(request: NextRequest, path: string[]): URL | null {
  const endpoint = path.join("/");
  if (!(["health", "models", "predict", "method", "evaluate"] as string[]).includes(endpoint)) return null;
  const base = process.env.DEFECTLENS_API_URL || process.env.API_URL || "";
  if (!base) return null;
  if (/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i.test(`${base.replace(/\/+$/, "")}/`)) return null;
  try {
    const baseUrl = new URL(base);
    const host = request.headers.get("host");
    if (host && (baseUrl.host === host || baseUrl.host.split(":")[0] === host.split(":")[0])) return null;
    return new URL(endpoint, `${base.replace(/\/+$/, "")}/`);
  } catch {
    return null;
  }
}

async function getRoute(_request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (path.join("/") === "predict") return NextResponse.json({ detail: "Méthode non autorisée." }, { status: 405 });
  const target = backendUrl(_request, path);
  if (!target) return NextResponse.json({ detail: "Route inconnue." }, { status: 404 });
  try {
    const response = await fetch(target, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    return new NextResponse(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("Content-Type") || "application/json" } });
  } catch {
    return NextResponse.json({ detail: "L’API FastAPI est indisponible. Vérifiez le service et DEFECTLENS_API_URL." }, { status: 502 });
  }
}

async function postRoute(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (path.join("/") !== "predict") return NextResponse.json({ detail: "Méthode non autorisée." }, { status: 405 });
  const target = backendUrl(request, path);
  if (!target) return NextResponse.json({ detail: "Route inconnue." }, { status: 404 });
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > maxBytes + 64 * 1024) return NextResponse.json({ detail: "Image trop volumineuse (maximum 10 Mo)." }, { status: 413 });

  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ detail: "Requête d’inspection invalide." }, { status: 400 }); }
  const image = form.get("file");
  const category = form.get("category");
  const thresholdValue = form.get("threshold");
  let threshold: string | null = null;
  if (thresholdValue !== null) {
    if (typeof thresholdValue !== "string" || thresholdValue.trim() === "") {
      return NextResponse.json({ detail: "Le seuil doit être un nombre compris entre 0 et 1." }, { status: 400 });
    }
    const thresholdRaw = Number(thresholdValue);
    if (!Number.isFinite(thresholdRaw) || thresholdRaw < 0 || thresholdRaw > 1) {
      return NextResponse.json({ detail: "Le seuil doit être compris entre 0 et 1." }, { status: 400 });
    }
    threshold = String(thresholdRaw);
  }
  if (!(image instanceof File)) return NextResponse.json({ detail: "Sélectionnez une image à inspecter." }, { status: 400 });
  if (image.size === 0) return NextResponse.json({ detail: "Le fichier sélectionné est vide." }, { status: 400 });
  if (image.size > maxBytes) return NextResponse.json({ detail: "Image trop volumineuse (maximum 10 Mo)." }, { status: 413 });
  if (!["image/png", "image/jpeg"].includes(image.type)) return NextResponse.json({ detail: "Format refusé. Utilisez une image PNG ou JPEG." }, { status: 400 });
  const bytes = new Uint8Array(await image.slice(0, 8).arrayBuffer());
  const isPng = bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value);
  const isJpeg = bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if ((image.type === "image/png" && !isPng) || (image.type === "image/jpeg" && !isJpeg)) return NextResponse.json({ detail: "Le contenu du fichier ne correspond pas à une image valide." }, { status: 400 });

  const payload = new FormData();
  payload.append("file", image, image.name.replace(/[\r\n"\\]/g, "_"));
  if (typeof category === "string") payload.append("category", category);
  if (typeof threshold === "string") payload.append("threshold", threshold);
  try {
    const response = await fetch(target, { method: "POST", body: payload, cache: "no-store", signal: AbortSignal.timeout(180_000) });
    return new NextResponse(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("Content-Type") || "application/json" } });
  } catch {
    return NextResponse.json({ detail: "L’API n’a pas répondu à temps. Vérifiez que PatchCore a terminé son chargement, puis réessayez." }, { status: 502 });
  }
}

export { getRoute as GET, postRoute as POST };
