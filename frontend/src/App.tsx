import { useEffect, useRef, useState } from "react";
import { api, type Lang, type PredictResponse, type Symptom } from "./api";
import { t } from "./i18n";
import SymptomInput from "./components/SymptomInput";
import Results from "./components/Results";
import ModelPage from "./components/ModelPage";
import CommonConditions from "./components/CommonConditions";
import Footer from "./components/Footer";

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
  const formRef = useRef<HTMLElement>(null);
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
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goTo(p: Page) {
    setPage(p);
    window.scrollTo({ top: 0 });
  }

  const byId = Object.fromEntries(symptoms.map((s) => [s.id, s]));
  const navLink = (p: Page, label: string) => (
    <button
      onClick={() => goTo(p)}
      className={`font-medium whitespace-nowrap transition ${page === p ? "text-white" : "text-white/70 hover:text-white"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen">
      <header
        className={`bg-navy-900 bg-cover bg-center bg-no-repeat ${page === "check" ? "min-h-[75vh]" : ""}`}
        style={page === "check" ? { backgroundImage: "url(/header-bg.jpg)" } : undefined}
      >
        <nav className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-5 md:py-8">
          <button onClick={() => goTo("check")} aria-label="Medora" className="shrink-0">
            <img src="/logo.png" alt="Medora" className="h-14 w-14 rounded-xl bg-white object-contain md:h-[72px] md:w-[72px]" />
          </button>
          <div className="flex items-center gap-5 text-sm md:gap-12 md:text-base">
            {navLink("check", t(lang, "navCheck"))}
            {navLink("model", t(lang, "navModel"))}
            <div className="flex overflow-hidden rounded border border-white/40 text-xs font-semibold">
              {(["th", "en"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={`px-2 py-1 ${lang === l ? "bg-white text-navy-900" : "text-white/80 hover:text-white"}`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {page === "check" && (
          <div className="mx-auto max-w-[1200px] px-4 pt-12 pb-20 text-center md:pt-16 md:text-left">
            <h1 className="mx-auto max-w-[600px] font-serif text-5xl leading-tight font-semibold text-white md:mx-0 md:text-7xl">
              {t(lang, "heroTitle")}
            </h1>
            <p className="mx-auto mt-8 max-w-[420px] leading-7 text-white md:mx-0">{t(lang, "heroBody")}</p>
            <div className="mt-8 flex justify-center gap-4 md:justify-start">
              <button
                onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth" })}
                className="min-w-[150px] border-2 border-navy-900 bg-navy-900 px-6 py-3 font-medium text-white transition hover:border-white hover:bg-white hover:text-navy-900"
              >
                {t(lang, "getStarted")}
              </button>
              <button
                onClick={() => goTo("model")}
                className="min-w-[150px] border-2 border-white px-6 py-3 font-medium text-white transition hover:bg-white hover:text-navy-900"
              >
                {t(lang, "learnMore")}
              </button>
            </div>
          </div>
        )}
      </header>

      {page === "model" ? (
        <main className="mx-auto max-w-[1200px] px-4 pb-20">
          <ModelPage lang={lang} />
        </main>
      ) : (
        <main>
          <CommonConditions lang={lang} />

          <section ref={formRef} className="scroll-mt-4 px-4 py-16">
            <h2 className="text-center font-serif text-3xl font-bold text-navy-900 md:text-4xl">{t(lang, "formTitle")}</h2>
            <div className="mx-auto mt-8 max-w-[1100px] rounded-xl bg-navy-900 p-5 text-white md:p-12">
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
                <p role="alert" className="mt-4 rounded-lg bg-red-500/20 p-4 text-sm text-red-100 ring-1 ring-red-300/40">
                  {t(lang, "error")}
                </p>
              )}
            </div>

            <div ref={resultsRef} className="mx-auto max-w-[1100px] scroll-mt-4">
              {result && <Results lang={lang} result={result} symptomsById={byId} onReset={reset} />}
            </div>
          </section>
        </main>
      )}

      <Footer lang={lang} onNavigate={goTo} />
    </div>
  );
}
