import { useEffect, useRef, useState } from "react";
import { api, type Lang, type PredictResponse, type Symptom } from "./api";
import { t } from "./i18n";
import SymptomInput from "./components/SymptomInput";
import Results from "./components/Results";
import ModelPage from "./components/ModelPage";

type Page = "check" | "model";

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem("medora-lang");
    if (saved === "th" || saved === "en") return saved;
  } catch {
    /* storage unavailable */
  }
  return "th";
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [page, setPage] = useState<Page>("check");
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.symptoms().then(setSymptoms).catch(() => setError(true));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("medora-lang", lang);
    } catch {
      /* storage unavailable */
    }
  }, [lang]);

  async function analyse() {
    setLoading(true);
    setError(false);
    try {
      setResult(await api.predict(selected));
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setSelected([]);
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const byId = Object.fromEntries(symptoms.map((s) => [s.id, s]));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <button onClick={() => setPage("check")} className="flex items-center gap-2 text-left">
            <img src="/favicon.svg" alt="" className="h-8 w-8" />
            <div>
              <div className="text-lg font-bold leading-tight text-brand-900">Medora</div>
              <div className="hidden text-xs text-slate-500 sm:block">{t(lang, "tagline")}</div>
            </div>
          </button>
          <nav className="flex items-center gap-1 text-sm">
            {(["check", "model"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  page === p ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t(lang, p === "check" ? "navCheck" : "navModel")}
              </button>
            ))}
            <div className="ml-2 flex rounded-lg border border-slate-200 p-0.5 text-xs font-semibold">
              {(["th", "en"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={`rounded-md px-2 py-1 ${lang === l ? "bg-brand-600 text-white" : "text-slate-500"}`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16">
        {page === "model" ? (
          <ModelPage lang={lang} />
        ) : (
          <>
            <section className="pt-10 pb-6">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{t(lang, "heroTitle")}</h1>
              <p className="mt-3 max-w-2xl text-slate-600">{t(lang, "heroBody")}</p>
            </section>

            <SymptomInput
              lang={lang}
              symptoms={symptoms}
              selected={selected}
              onChange={(ids) => {
                setSelected(ids);
                setResult(null);
              }}
              onAnalyse={analyse}
              loading={loading}
            />

            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {t(lang, "error")}
              </p>
            )}

            <div ref={resultsRef} className="scroll-mt-20">
              {result && <Results lang={lang} result={result} symptomsById={byId} onReset={reset} />}
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-6 text-xs leading-relaxed text-slate-500">
          <strong className="text-slate-700">{t(lang, "disclaimerTitle")}:</strong>{" "}
          {lang === "th"
            ? "Medora เป็นเครื่องมือเพื่อการเรียนรู้ ไม่ใช่การวินิจฉัยทางการแพทย์ ควรปรึกษาแพทย์หรือเภสัชกรก่อนใช้ยาทุกครั้ง · ฉุกเฉินโทร 1669"
            : "Medora is an educational tool, not a medical diagnosis. Always consult a doctor or pharmacist before taking medication. · Emergency (Thailand): 1669"}
        </div>
      </footer>
    </div>
  );
}
