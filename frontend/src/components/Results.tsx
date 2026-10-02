import { useState } from "react";
import type { DiseaseInfo, Lang, Localized, PredictResponse, Symptom } from "../api";
import { t } from "../i18n";
import Icon, { type IconName } from "./Icon";

interface Props {
  lang: Lang;
  result: PredictResponse;
  symptomsById: Record<string, Symptom>;
  onReset: () => void;
}

const URGENCY_STYLE: Record<DiseaseInfo["urgency"], string> = {
  emergency: "bg-red-50 text-red-700 ring-red-200",
  urgent: "bg-amber-50 text-amber-700 ring-amber-200",
  routine: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};
const URGENCY_DOT: Record<DiseaseInfo["urgency"], string> = {
  emergency: "bg-red-500",
  urgent: "bg-amber-500",
  routine: "bg-emerald-500",
};

export function UrgencyBadge({ lang, urgency }: { lang: Lang; urgency: DiseaseInfo["urgency"] }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${URGENCY_STYLE[urgency]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${URGENCY_DOT[urgency]}`} />
      {t(lang, `urgency_${urgency}`)}
    </span>
  );
}

export function AdviceSection({ lang, icon, title, items }: { lang: Lang; icon: IconName; title: string; items: Localized[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="flex items-center gap-2 font-semibold text-navy-900">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-sky-soft text-sky-brand">
          <Icon name={icon} className="h-4 w-4" />
        </span>
        {title}
      </h4>
      <ul className="mt-3 space-y-2">
        {items.map((a) => (
          <li key={a.en} className="flex gap-2.5 text-sm leading-relaxed text-ink">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-brand" />
            {a[lang]}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Results({ lang, result, symptomsById, onReset }: Props) {
  const [active, setActive] = useState(0);
  const top = result.predictions[0];
  const current = result.predictions[active];
  const showEmergency = top.urgency === "emergency" || result.red_flags.length > 0;
  const maxWeight = Math.max(...current.contributions.map((c) => Math.abs(c.weight)), 0.01);

  return (
    <section className="mt-12 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Medora AI</p>
          <h2 className="mt-1 font-serif text-3xl font-bold text-navy-900">{t(lang, "resultsTitle")}</h2>
        </div>
        <button
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-navy-900 ring-1 ring-slate-300 transition hover:bg-white"
        >
          <Icon name="refresh" className="h-4 w-4" />
          {t(lang, "startOver")}
        </button>
      </div>

      {showEmergency && (
        <div role="alert" className="flex gap-4 rounded-2xl border border-red-200 bg-red-50 p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-600 text-white">
            <Icon name="alert" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-bold text-red-800">{t(lang, "emergencyTitle")}</h3>
            <p className="mt-1 text-sm text-red-800">{t(lang, "emergencyBody")}</p>
            {result.red_flags.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-red-800">
                {result.red_flags.map((f) => (
                  <li key={f.symptom_id}>• {f[lang]}</li>
                ))}
              </ul>
            )}
            <a
              href="tel:1669"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              <Icon name="phone" className="h-4 w-4" /> 1669
            </a>
          </div>
        </div>
      )}

      {result.low_confidence && (
        <p className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
          {t(lang, "lowConfidence")}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3" role="tablist">
        {result.predictions.map((p, i) => {
          const on = active === i;
          return (
            <button
              key={p.id}
              role="tab"
              aria-selected={on}
              onClick={() => setActive(i)}
              className={`rounded-2xl p-5 text-left transition ${
                on ? "bg-navy-900 text-white shadow-xl shadow-navy-900/20" : "card hover:-translate-y-0.5 hover:shadow-lg"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold ${on ? "text-sky-brand" : "text-ink-light"}`}>
                  {lang === "th" ? `อันดับ ${i + 1}` : `#${i + 1}`}
                </span>
                <span className={`font-serif text-2xl font-bold tabular-nums ${on ? "text-white" : "text-navy-900"}`}>
                  {Math.round(p.relative_score * 100)}%
                </span>
              </div>
              <div className="mt-1 font-serif text-lg font-semibold">{p.name[lang]}</div>
              <div className={`mt-3 h-1.5 overflow-hidden rounded-full ${on ? "bg-white/15" : "bg-slate-100"}`}>
                <div className="h-full rounded-full bg-sky-brand" style={{ width: `${Math.max(3, p.relative_score * 100)}%` }} />
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-ink-light">{t(lang, "scoreExplain")}</p>

      <article className="card overflow-hidden">
        <div className="grid gap-6 border-b border-slate-100 p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <UrgencyBadge lang={lang} urgency={current.urgency} />
            <h3 className="mt-3 font-serif text-3xl font-bold text-navy-900">{current.name[lang]}</h3>
            <p className="text-ink-light">{current.name[lang === "th" ? "en" : "th"]}</p>
            <p className="mt-4 leading-relaxed text-ink">{current.description[lang]}</p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-sky-soft px-3.5 py-2 text-sm text-navy-900">
              <Icon name="hospital" className="h-4 w-4 text-sky-brand" />
              {t(lang, "department")}: <span className="font-semibold">{current.department[lang]}</span>
            </p>
          </div>
          <div className="rounded-2xl bg-surface p-5">
            <h4 className="flex items-center gap-2 font-semibold text-navy-900">
              <Icon name="bulb" className="h-4 w-4 text-sky-brand" />
              {t(lang, "why")}
            </h4>
            <ul className="mt-4 space-y-3">
              {current.contributions.map((c) => (
                <li key={c.symptom_id}>
                  <div className="text-sm text-ink">{symptomsById[c.symptom_id]?.name[lang] ?? c.symptom_id}</div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white ring-1 ring-slate-200/70">
                    <div
                      className={`h-full rounded-full ${c.weight > 0 ? "bg-gradient-to-r from-sky-brand to-navy-700" : "bg-slate-300"}`}
                      style={{ width: `${Math.max(3, (Math.abs(c.weight) / maxWeight) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-ink-light">{t(lang, "whyHint")}</p>
          </div>
        </div>
        <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-3">
          <AdviceSection lang={lang} icon="shield" title={t(lang, "precautions")} items={current.precautions} />
          <AdviceSection lang={lang} icon="utensils" title={t(lang, "diet")} items={current.diet} />
          <AdviceSection lang={lang} icon="activity" title={t(lang, "lifestyle")} items={current.lifestyle.slice(0, 6)} />
        </div>
      </article>

      <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-light">
        <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {result.disclaimer[lang]}
      </p>
    </section>
  );
}
