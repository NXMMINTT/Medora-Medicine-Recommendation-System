import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, type Lang, type PredictResponse, type Symptom } from "./api";

// ---- Language ---------------------------------------------------------------

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "th", setLang: () => {} });

function storedLang(): Lang {
  try {
    const saved = localStorage.getItem("medora-lang");
    if (saved === "th" || saved === "en") return saved;
  } catch {
    /* storage unavailable */
  }
  return "th";
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(storedLang);
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("medora-lang", lang);
    } catch {
      /* storage unavailable */
    }
  }, [lang]);
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

// ---- Symptom catalogue (fetched once, shared by every page) -----------------

let symptomsPromise: Promise<Symptom[]> | null = null;

export function useSymptoms(): { symptoms: Symptom[]; byId: Record<string, Symptom>; error: boolean } {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    symptomsPromise ??= api.symptoms();
    symptomsPromise.then(setSymptoms).catch(() => {
      symptomsPromise = null;
      setError(true);
    });
  }, []);
  return { symptoms, byId: Object.fromEntries(symptoms.map((s) => [s.id, s])), error };
}

// ---- Check history (kept only in this browser) --------------------------------

export interface HistoryEntry {
  id: string;
  at: string;
  symptoms: string[];
  denied: string[];
  top: { id: string; name: { en: string; th: string }; urgency: string; score: number }[];
}

const HISTORY_KEY = "medora-history";
const HISTORY_LIMIT = 20;

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function writeHistory(entries: HistoryEntry[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
  } catch {
    /* storage full or unavailable: history is a convenience, so ignore */
  }
}

export function saveToHistory(symptoms: string[], denied: string[], result: PredictResponse) {
  const entry: HistoryEntry = {
    id: `${Date.now()}`,
    at: new Date().toISOString(),
    symptoms,
    denied,
    top: result.predictions.map((p) => ({ id: p.id, name: p.name, urgency: p.urgency, score: p.relative_score })),
  };
  // Re-running the same check (e.g. answering a follow-up) replaces the latest entry instead of piling up.
  const [latest, ...rest] = loadHistory();
  const sameSession = latest && Date.now() - Date.parse(latest.at) < 10 * 60_000 && latest.symptoms.every((s) => symptoms.includes(s));
  writeHistory([entry, ...(sameSession ? rest : [latest, ...rest].filter(Boolean))].slice(0, HISTORY_LIMIT));
}

export function deleteHistory(id?: string) {
  writeHistory(id ? loadHistory().filter((e) => e.id !== id) : []);
}

// ---- Shareable check URLs ---------------------------------------------------
// Symptoms live in the URL hash, not the query string: the hash never reaches the server,
// so health details don't end up in server or proxy logs.

export function checkUrl(symptoms: string[], denied: string[] = []): string {
  const params = new URLSearchParams({ s: symptoms.join(",") });
  if (denied.length) params.set("no", denied.join(","));
  return `/#${params}`;
}

export function readCheckHash(hash: string): { symptoms: string[]; denied: string[] } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const s = params.get("s");
  if (!s) return null;
  const split = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);
  return { symptoms: split(s), denied: split(params.get("no")) };
}
