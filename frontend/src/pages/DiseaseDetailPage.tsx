import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, type DiseaseInfo } from "../api";
import { t } from "../i18n";
import { checkUrl, useLang, useSymptoms } from "../state";
import PageHeader from "../components/PageHeader";
import Icon from "../components/Icon";
import { AdviceSection, UrgencyBadge } from "../components/Results";
import NotFoundPage from "./NotFoundPage";

export default function DiseaseDetailPage() {
  const { id = "" } = useParams();
  const { lang } = useLang();
  const { byId } = useSymptoms();
  const [disease, setDisease] = useState<DiseaseInfo | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "missing" | "error">("loading");

  useEffect(() => {
    setStatus("loading");
    api
      .disease(id)
      .then((d) => {
        setDisease(d);
        setStatus("ok");
      })
      .catch((e: Error) => setStatus(e.message.startsWith("404") ? "missing" : "error"));
  }, [id]);

  if (status === "missing") return <NotFoundPage />;

  const back = (
    <Link to="/diseases" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-white/70 hover:text-white">
      <Icon name="back" className="h-4 w-4" />
      {t(lang, "backToList")}
    </Link>
  );

  if (status !== "ok" || !disease) {
    return (
      <>
        <PageHeader title={status === "error" ? t(lang, "error") : "…"}>{back}</PageHeader>
        <div className="mx-auto max-w-6xl px-4 py-10">
          {status === "loading" && <div className="card h-64 animate-pulse bg-slate-100" />}
        </div>
      </>
    );
  }

  const typical = disease.typical_symptoms.slice(0, 8);

  return (
    <>
      <PageHeader title={disease.name[lang]} intro={disease.name[lang === "th" ? "en" : "th"]}>
        {back}
      </PageHeader>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 lg:grid-cols-[1.6fr_1fr]">
        <article className="card p-6 sm:p-8">
          <UrgencyBadge lang={lang} urgency={disease.urgency} />
          <p className="mt-4 text-lg leading-relaxed text-ink">{disease.description[lang]}</p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-sky-soft px-3.5 py-2 text-sm text-navy-900">
            <Icon name="hospital" className="h-4 w-4 text-sky-brand" />
            {t(lang, "department")}: <span className="font-semibold">{disease.department[lang]}</span>
          </p>
          <div className="mt-8 grid gap-8 border-t border-slate-100 pt-8 md:grid-cols-3">
            <AdviceSection lang={lang} icon="shield" title={t(lang, "precautions")} items={disease.precautions} />
            <AdviceSection lang={lang} icon="utensils" title={t(lang, "diet")} items={disease.diet} />
            <AdviceSection lang={lang} icon="activity" title={t(lang, "lifestyle")} items={disease.lifestyle.slice(0, 6)} />
          </div>
        </article>

        <aside className="card h-fit p-6">
          <h2 className="font-serif text-xl font-bold text-navy-900">{t(lang, "typicalSymptoms")}</h2>
          <p className="mt-1 text-xs text-ink-light">{t(lang, "typicalHint")}</p>
          <ul className="mt-5 space-y-3">
            {typical.map((s) => (
              <li key={s.symptom_id}>
                <div className="flex justify-between text-sm">
                  <span className="text-ink">{byId[s.symptom_id]?.name[lang] ?? s.symptom_id}</span>
                  <span className="text-ink-light tabular-nums">{Math.round(s.frequency * 100)}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-sky-brand" style={{ width: `${s.frequency * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <Link
            to={checkUrl(typical.slice(0, 5).map((s) => s.symptom_id))}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 font-semibold text-white transition hover:bg-navy-700"
          >
            {t(lang, "checkWithThese")}
            <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </>
  );
}
