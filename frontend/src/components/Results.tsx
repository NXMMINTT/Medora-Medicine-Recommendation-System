import { useState } from "react";
import type { Lang, Localized, PredictResponse, Prediction, Symptom } from "../api";
import { t } from "../i18n";

interface Props {
  lang: Lang;
  result: PredictResponse;
  symptomsById: Record<string, Symptom>;
  onReset: () => void;
}

const URGENCY_STYLE: Record<Prediction["urgency"], string> = {
  emergency: "bg-red-100 text-red-800 ring-red-200",
  urgent: "bg-amber-100 text-amber-800 ring-amber-200",
  routine: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

export default function Results({ lang, result, symptomsById, onReset }: Props) {
  const [active, setActive] = useState(0);
  const top = result.predictions[0];
  const current = result.predictions[active];
  const showEmergency = top.urgency === "emergency" || result.red_flags.length > 0;

  return (
    <section className="mt-10 space-y-4">
      <div className="flex items-end justify-between">
        <h2 className="text-2xl font-bold text-slate-900">{t(lang, "resultsTitle")}</h2>
        <button onClick={onReset} className="text-sm font-medium text-brand-700 hover:underline">
          {t(lang, "startOver")}
        </button>
      </div>

      {showEmergency && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-600 text-lg font-bold text-white">!</span>
            <div>
              <h3 className="font-bold text-red-900">{t(lang, "emergencyTitle")}</h3>
              <p className="mt-1 text-sm text-red-800">{t(lang, "emergencyBody")}</p>
              {result.red_flags.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-red-800">
                  {result.red_flags.map((f) => (
                    <li key={f.symptom_id}>{f[lang]}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {result.low_confidence && (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">{t(lang, "lowConfidence")}</p>
      )}

      <div className="grid gap-3 sm:grid-cols-3" role="tablist">
        {result.predictions.map((p, i) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={active === i}
            onClick={() => setActive(i)}
            className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition ${
              active === i ? "border-brand-500 ring-2 ring-brand-100" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>#{i + 1}</span>
              <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ${URGENCY_STYLE[p.urgency]}`}>
                {t(lang, `urgency_${p.urgency}`)}
              </span>
            </div>
            <div className="mt-2 font-semibold text-slate-900">{p.name[lang]}</div>
            <div className="mt-3 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(2, p.relative_score * 100)}%` }} />
              </div>
              <span className="w-12 text-right text-sm font-semibold tabular-nums">{Math.round(p.relative_score * 100)}%</span>
            </div>
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500">{t(lang, "scoreExplain")}</p>

      <Detail lang={lang} p={current} symptomsById={symptomsById} />

      <p className="text-xs text-slate-500">{result.disclaimer[lang]}</p>
    </section>
  );
}

function Detail({ lang, p, symptomsById }: { lang: Lang; p: Prediction; symptomsById: Record<string, Symptom> }) {
  const maxWeight = Math.max(...p.contributions.map((c) => Math.abs(c.weight)), 0.01);

  return (
    <article className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900">{p.name[lang]}</h3>
          <p className="text-sm text-slate-400">{p.name[lang === "th" ? "en" : "th"]}</p>
          <p className="mt-3 leading-relaxed text-slate-700">{p.description[lang]}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 text-sm">
          <span className="text-slate-500">{t(lang, "department")}: </span>
          <span className="font-semibold text-slate-800">{p.department[lang]}</span>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-700">{t(lang, "why")}</h4>
          <p className="mt-1 text-xs text-slate-500">{t(lang, "whyHint")}</p>
          <ul className="mt-3 space-y-2">
            {p.contributions.map((c) => (
              <li key={c.symptom_id} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-sm">
                <span className="truncate text-slate-700">{symptomsById[c.symptom_id]?.name[lang] ?? c.symptom_id}</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${c.weight > 0 ? "bg-brand-500" : "bg-slate-300"}`}
                    style={{ width: `${Math.max(3, (Math.abs(c.weight) / maxWeight) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="space-y-4">
        <AdviceList lang={lang} title={t(lang, "precautions")} items={p.precautions} />
        <AdviceList lang={lang} title={t(lang, "diet")} items={p.diet} />
        <AdviceList lang={lang} title={t(lang, "lifestyle")} items={p.lifestyle.slice(0, 6)} />
      </div>
    </article>
  );
}

function AdviceList({ lang, title, items }: { lang: Lang; title: string; items: Localized[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold text-slate-700">{title}</h4>
      <ul className="mt-2 space-y-1.5">
        {items.map((a) => (
          <li key={a.en} className="flex gap-2 text-sm text-slate-700">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
            {a[lang]}
          </li>
        ))}
      </ul>
    </div>
  );
}
