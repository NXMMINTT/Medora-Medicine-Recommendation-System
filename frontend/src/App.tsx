import { useEffect, useRef, useState } from "react";
import { api, type Lang, type PredictResponse, type Symptom } from "./api";
import { t } from "./i18n";
import SymptomInput from "./components/SymptomInput";
import Results from "./components/Results";
import ModelPage from "./components/ModelPage";
import CommonConditions from "./components/CommonConditions";
import Footer from "./components/Footer";
import Icon from "./components/Icon";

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
  const [denied, setDenied] = useState<string[]>([]);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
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

  async function analyse(symptomIds = selected, deniedIds = denied, scroll = true) {
    setLoading(true);
    setError(false);
    try {
      setResult(await api.predict(symptomIds, deniedIds));
      if (scroll) requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  // Answering a follow-up question re-runs the prediction in place without scrolling away.
  function answer(symptomId: string, has: boolean) {
    const nextSelected = has ? [...selected, symptomId] : selected;
    const nextDenied = has ? denied : [...denied, symptomId];
    setSelected(nextSelected);
    setDenied(nextDenied);
    analyse(nextSelected, nextDenied, false);
  }

  function reset() {
    setSelected([]);
    setDenied([]);
    setResult(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goTo(p: Page) {
    setPage(p);
    window.scrollTo({ top: 0 });
  }

  const byId = Object.fromEntries(symptoms.map((s) => [s.id, s]));
  const isHome = page === "check";

  return (
    <div className="min-h-screen">
      <header className="relative overflow-hidden bg-navy-900 print:hidden">
        {isHome && (
          <>
            <div
              className="absolute inset-0 bg-cover bg-right bg-no-repeat"
              style={{ backgroundImage: "url(/header-bg.jpg)" }}
              aria-hidden="true"
            />
            {/* Fade the photo into navy on the left so the headline stays readable */}
            <div
              className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-900/90 to-navy-900/10"
              aria-hidden="true"
            />
          </>
        )}

        <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5">
          <button onClick={() => goTo("check")} className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="h-11 w-11 rounded-xl bg-white object-contain p-0.5" />
            <span className="font-serif text-xl font-bold text-white">Medora</span>
          </button>
          <div className="flex items-center gap-1 text-sm sm:gap-2">
            {(["check", "model"] as const).map((p) => (
              <button
                key={p}
                onClick={() => goTo(p)}
                className={`hidden rounded-full px-4 py-2 font-medium transition sm:block ${
                  page === p ? "bg-white/15 text-white" : "text-white/70 hover:text-white"
                }`}
              >
                {t(lang, p === "check" ? "navCheck" : "navModel")}
              </button>
            ))}
            <div className="ml-1 flex rounded-full bg-white/10 p-1 text-xs font-semibold">
              {(["th", "en"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={`rounded-full px-3 py-1 transition ${lang === l ? "bg-white text-navy-900" : "text-white/75 hover:text-white"}`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {isHome && (
          <div className="relative z-10 mx-auto max-w-6xl px-4 pt-10 pb-40 sm:pt-16 sm:pb-48">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-sky-100 ring-1 ring-white/15">
              <Icon name="sparkles" className="h-3.5 w-3.5 text-sky-brand" />
              {t(lang, "tagline")}
            </span>
            <h1 className="mt-6 font-serif text-4xl font-bold whitespace-pre-line text-white sm:text-6xl">{t(lang, "heroTitle")}</h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-white/80 sm:text-lg">{t(lang, "heroBody")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="inline-flex items-center gap-2 rounded-full bg-sky-brand px-6 py-3 font-semibold text-white shadow-lg shadow-sky-brand/30 transition hover:bg-sky-500"
              >
                {t(lang, "getStarted")}
                <Icon name="arrow" className="h-4 w-4" />
              </button>
              <button
                onClick={() => goTo("model")}
                className="rounded-full px-6 py-3 font-semibold text-white ring-1 ring-white/40 transition hover:bg-white/10"
              >
                {t(lang, "learnMore")}
              </button>
            </div>
            <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-4 text-white">
              {(
                [
                  ["41", "statDiseases"],
                  ["131", "statSymptoms"],
                  ["2", "statLanguages"],
                ] as const
              ).map(([n, key]) => (
                <div key={key} className="flex items-baseline gap-2">
                  <dt className="font-serif text-3xl font-bold">{n}</dt>
                  <dd className="text-sm text-white/70">{t(lang, key)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </header>

      {page === "model" ? (
        <main className="mx-auto max-w-6xl px-4 pb-20">
          <ModelPage lang={lang} />
        </main>
      ) : (
        <main>
          <div ref={formRef} className="relative z-10 mx-auto -mt-28 max-w-6xl scroll-mt-6 px-4 print:hidden">
            <section className="card p-5 sm:p-8">
              <div className="mb-6">
                <h2 className="font-serif text-2xl font-bold text-navy-900 sm:text-3xl">{t(lang, "formTitle")}</h2>
                <p className="mt-1 text-ink-light">{t(lang, "formSubtitle")}</p>
              </div>
              <SymptomInput
                lang={lang}
                symptoms={symptoms}
                selected={selected}
                onChange={(ids) => {
                  setSelected(ids);
                  setResult(null);
                }}
                onAnalyse={() => analyse()}
                loading={loading}
              />
              {error && (
                <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
                  {t(lang, "error")}
                </p>
              )}
            </section>
          </div>

          <div ref={resultsRef} className="mx-auto max-w-6xl scroll-mt-6 px-4">
            {result && (
              <Results
                lang={lang}
                result={result}
                symptomsById={byId}
                selected={selected}
                denied={denied}
                updating={loading}
                onAnswer={answer}
                onReset={reset}
              />
            )}
          </div>

          <div className="print:hidden">
            <CommonConditions lang={lang} />
          </div>
        </main>
      )}

      <div className="print:hidden">
        <Footer lang={lang} onNavigate={goTo} />
      </div>
    </div>
  );
}
