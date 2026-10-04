import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, type PredictResponse } from "../api";
import { t } from "../i18n";
import { checkUrl, readCheckHash, saveToHistory, useLang, useSymptoms } from "../state";
import SymptomInput from "../components/SymptomInput";
import Results from "../components/Results";
import CommonConditions from "../components/CommonConditions";
import Icon from "../components/Icon";

// One-click demos. Each set is checked in backend/tests to predict the named disease first.
export const EXAMPLES = [
  { id: "dengue", symptoms: ["high_fever", "pain_behind_the_eyes", "joint_pain", "red_spots_over_body", "nausea"] },
  { id: "allergy", symptoms: ["continuous_sneezing", "shivering", "chills", "watering_from_eyes"] },
  { id: "migraine", symptoms: ["headache", "blurred_and_distorted_vision", "acidity", "indigestion"] },
  { id: "urinary_tract_infection", symptoms: ["burning_micturition", "bladder_discomfort", "foul_smell_of_urine", "continuous_feel_of_urine"] },
  { id: "gerd", symptoms: ["stomach_pain", "acidity", "ulcers_on_tongue", "vomiting", "cough"] },
  { id: "heart_attack", symptoms: ["vomiting", "breathlessness", "sweating", "chest_pain"] },
] as const;

const EXAMPLE_LABEL: Record<string, { th: string; en: string }> = {
  dengue: { th: "ไข้เลือดออก", en: "Dengue" },
  allergy: { th: "ภูมิแพ้", en: "Allergy" },
  migraine: { th: "ไมเกรน", en: "Migraine" },
  urinary_tract_infection: { th: "ทางเดินปัสสาวะอักเสบ", en: "UTI" },
  gerd: { th: "กรดไหลย้อน", en: "Acid reflux" },
  heart_attack: { th: "เจ็บหน้าอก (ฉุกเฉิน)", en: "Chest pain (emergency)" },
};

export default function HomePage() {
  const { lang } = useLang();
  const { symptoms, byId } = useSymptoms();
  const location = useLocation();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>([]);
  const [denied, setDenied] = useState<string[]>([]);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  async function analyse(symptomIds = selected, deniedIds = denied, scroll = true) {
    setLoading(true);
    setError(false);
    try {
      const res = await api.predict(symptomIds, deniedIds);
      setResult(res);
      saveToHistory(symptomIds, deniedIds, res);
      // Keep the URL in sync so the result can be bookmarked or shared.
      navigate(checkUrl(symptomIds, deniedIds), { replace: true });
      if (scroll) requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  // Opening a shared link, a history entry or "check with these symptoms" lands here with a hash.
  useEffect(() => {
    const fromHash = readCheckHash(location.hash);
    if (!fromHash || fromHash.symptoms.join() === selected.join()) return;
    setSelected(fromHash.symptoms);
    setDenied(fromHash.denied);
    analyse(fromHash.symptoms, fromHash.denied);
  }, [location.hash]);

  useEffect(() => {
    if (location.hash === "#check") formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash]);

  function answer(symptomId: string, has: boolean) {
    const nextSelected = has ? [...selected, symptomId] : selected;
    const nextDenied = has ? denied : [...denied, symptomId];
    setSelected(nextSelected);
    setDenied(nextDenied);
    analyse(nextSelected, nextDenied, false);
  }

  function tryExample(ids: readonly string[]) {
    setSelected([...ids]);
    setDenied([]);
    analyse([...ids], []);
  }

  function reset() {
    setSelected([]);
    setDenied([]);
    setResult(null);
    navigate("/", { replace: true });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <div id="check" ref={formRef} className="relative z-10 mx-auto -mt-28 max-w-6xl scroll-mt-6 px-4 print:hidden">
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

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <Icon name="sparkles" className="h-4 w-4 text-sky-brand" />
              {t(lang, "examplesTitle")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => tryExample(ex.symptoms)}
                  disabled={loading}
                  data-testid={`example-${ex.id}`}
                  className="rounded-full bg-surface px-4 py-2 text-sm font-medium text-navy-900 ring-1 ring-slate-200 transition hover:bg-sky-soft hover:ring-sky-brand/40 disabled:opacity-50"
                >
                  {EXAMPLE_LABEL[ex.id][lang]}
                </button>
              ))}
            </div>
          </div>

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
    </>
  );
}
