export type Prediction = {
  model: string;
  decision: "saine" | "anomalie";
  score: number;
  threshold: number;
  heatmap_png_base64: string;
  inference_ms: number;
  category?: string;
  checkpoint?: string;
  model_version?: string;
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

export type MethodReport = {
  dataset: {
    name: string;
    scope: string[];
    source_url: string;
    training_rule: string;
    limits: string[];
  };
  preprocessing: {
    image_mode: string;
    implementation: string;
    custom_resize_documented: boolean;
    custom_normalization_documented: boolean;
    augmentation_training: string;
  };
  explainability: {
    method: string;
    provided_output: string;
    limits: string[];
  };
  evaluation: {
    metrics: string[];
    roc_auc_reachable: boolean;
    pixel_metrics: string;
  };
};
