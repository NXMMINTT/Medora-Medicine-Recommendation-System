export type Lang = "th" | "en";
export type Localized = { en: string; th: string };

export interface Symptom {
  id: string;
  name: Localized;
  aliases: string[];
  severity: number;
}

export interface DiseaseInfo {
  id: string;
  name: Localized;
  description: Localized;
  urgency: "emergency" | "urgent" | "routine";
  department: Localized;
  precautions: Localized[];
  diet: Localized[];
  lifestyle: Localized[];
}

export interface Prediction extends DiseaseInfo {
  probability: number;
  relative_score: number;
  contributions: { symptom_id: string; weight: number }[];
}

export interface PredictResponse {
  predictions: Prediction[];
  low_confidence: boolean;
  follow_up: { symptom_id: string; disease_id: string }[];
  red_flags: ({ symptom_id: string } & Localized)[];
  disclaimer: Localized;
}

export interface ModelInfo {
  trained_at: string;
  production_model: string;
  dataset: { raw_rows: number; unique_rows: number; symptoms: number; diseases: number };
  cv: string;
  results: Record<string, { full_top1: number; full_top3: number; partial_top1: number; partial_top3: number }>;
  notes: string[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

export const api = {
  symptoms: () => request<Symptom[]>("/api/symptoms"),
  parse: (text: string) =>
    request<{ symptoms: string[]; method: "local" | "claude" }>("/api/parse", {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  predict: (symptoms: string[], denied: string[] = []) =>
    request<PredictResponse>("/api/predict", { method: "POST", body: JSON.stringify({ symptoms, denied }) }),
  disease: (id: string) => request<DiseaseInfo>(`/api/diseases/${id}`),
  model: () => request<ModelInfo>("/api/model"),
};
