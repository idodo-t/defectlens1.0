export type Prediction = {
  model: string;
  decision: "saine" | "anomalie";
  score: number;
  threshold: number;
  heatmap_png_base64: string;
  inference_ms: number;
};

export type InspectionRecord = Prediction & {
  id: string;
  createdAt: string;
  fileName: string;
  category: string;
  originalImage: string;
  overlayImage: string;
};

export type BackendModel = { name: string; categories: string[] };
