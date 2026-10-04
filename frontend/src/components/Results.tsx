import { useState } from "react";
import type { DiseaseInfo, Lang, Localized, PredictResponse, Prediction, Symptom } from "../api";
import { t } from "../i18n";
import Icon, { type IconName } from "./Icon";
import { checkUrl } from "../state";

interface Props {
  lang: Lang;
  result: PredictResponse;
  symptomsById: Record<string, Symptom>;
  selected: string[];
  denied: string[];
  updating: boolean;
  onAnswer: (symptomId: string, has: boolean) => void;
  onReset: () => void;
}

// Google Maps search for the suggested department. Only the department name goes in the URL,
// never anything the user typed.
function hospitalSearchUrl(lang: Lang, p: Prediction): string {
  const dept = p.department[lang].split(" / ")[0];
  let query: string;
  if (p.urgency === "emergency") query = lang === "th" ? "ห้องฉุกเฉิน โรงพยาบาล ใกล้ฉัน" : "emergency room near me";
  else query = lang === "th" ? `โรงพยาบาล แผนก${dept} ใกล้ฉัน` : `hospital ${dept} near me`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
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

export default function Results({ lang, result, symptomsById, selected, denied, updating, onAnswer, onReset }: Props) {
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + checkUrl(selected, denied));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: nothing useful to do */
    }
  }
  const top = result.predictions[0];
  const current = result.predictions[active];
  const showEmergency = top.urgency === "emergency" || result.red_flags.length > 0;
  const maxWeight = Math.max(...current.contributions.map((c) => Math.abs(c.weight)), 0.01);

  return (
    <section className="mt-12 space-y-5">
      <PrintSummary lang={lang} result={result} symptomsById={symptomsById} selected={selected} denied={denied} />

      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <p className="eyebrow">Medora AI</p>
          <h2 className="mt-1 font-serif text-3xl font-bold text-navy-900">{t(lang, "resultsTitle")}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={copyLink}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-navy-900 ring-1 ring-slate-300 transition hover:bg-sky-soft"
          >
            <Icon name={copied ? "check" : "link"} className="h-4 w-4" />
            {t(lang, copied ? "copied" : "shareLink")}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-navy-900 ring-1 ring-slate-300 transition hover:bg-sky-soft"
          >
            <Icon name="printer" className="h-4 w-4" />
            {t(lang, "printSummary")}
          </button>
          <button
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-navy-900 ring-1 ring-slate-300 transition hover:bg-white"
          >
            <Icon name="refresh" className="h-4 w-4" />
            {t(lang, "startOver")}
          </button>
        </div>
      </div>

      <div className={`space-y-5 transition-opacity print:hidden ${updating ? "opacity-60" : ""}`}>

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

      {result.follow_up.length > 0 && (
        <FollowUpBox lang={lang} result={result} symptomsById={symptomsById} updating={updating} onAnswer={onAnswer} />
      )}

      <article className="card overflow-hidden">
        <div className="grid gap-6 border-b border-slate-100 p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <UrgencyBadge lang={lang} urgency={current.urgency} />
            <h3 className="mt-3 font-serif text-3xl font-bold text-navy-900">{current.name[lang]}</h3>
            <p className="text-ink-light">{current.name[lang === "th" ? "en" : "th"]}</p>
            <p className="mt-4 leading-relaxed text-ink">{current.description[lang]}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-2 rounded-full bg-sky-soft px-3.5 py-2 text-sm text-navy-900">
                <Icon name="hospital" className="h-4 w-4 text-sky-brand" />
                {t(lang, "department")}: <span className="font-semibold">{current.department[lang]}</span>
              </p>
              <a
                href={hospitalSearchUrl(lang, current)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold text-white transition ${
                  current.urgency === "emergency" ? "bg-red-600 hover:bg-red-700" : "bg-navy-900 hover:bg-navy-700"
                }`}
              >
                <Icon name="mapPin" className="h-4 w-4" />
                {t(lang, current.urgency === "emergency" ? "findEmergency" : "findHospital")}
              </a>
            </div>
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
      </div>
    </section>
  );
}

function FollowUpBox({
  lang,
  result,
  symptomsById,
  updating,
  onAnswer,
}: {
  lang: Lang;
  result: PredictResponse;
  symptomsById: Record<string, Symptom>;
  updating: boolean;
  onAnswer: (symptomId: string, has: boolean) => void;
}) {
  const diseaseName = Object.fromEntries(result.predictions.map((p) => [p.id, p.name[lang]]));
  return (
    <div className="card border-sky-brand/30 bg-gradient-to-br from-white to-sky-soft p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-brand text-white">
          <Icon name="help" className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-serif text-lg font-bold text-navy-900">{t(lang, "followTitle")}</h3>
          <p className="text-sm text-ink-light">{updating ? t(lang, "updating") : t(lang, "followBody")}</p>
        </div>
      </div>
      <ul className="mt-5 grid gap-3 md:grid-cols-3">
        {result.follow_up.map((q) => (
          <li key={q.symptom_id} className="flex flex-col justify-between gap-4 rounded-xl bg-white p-4 ring-1 ring-slate-200/80">
            <div>
              <p className="font-semibold text-navy-900">
                {t(lang, "followQuestion", { s: symptomsById[q.symptom_id]?.name[lang] ?? q.symptom_id })}
              </p>
              <p className="mt-1 text-xs text-ink-light">{t(lang, "followHint", { d: diseaseName[q.disease_id] ?? "" })}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={updating}
                onClick={() => onAnswer(q.symptom_id, true)}
                className="rounded-lg bg-navy-900 py-2 text-sm font-semibold text-white transition hover:bg-navy-700 disabled:opacity-50"
              >
                {t(lang, "yes")}
              </button>
              <button
                disabled={updating}
                onClick={() => onAnswer(q.symptom_id, false)}
                className="rounded-lg py-2 text-sm font-semibold text-navy-900 ring-1 ring-slate-300 transition hover:bg-surface disabled:opacity-50"
              >
                {t(lang, "no")}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Only visible when printing: a one-page summary to bring to a doctor.
function PrintSummary({
  lang,
  result,
  symptomsById,
  selected,
  denied,
}: {
  lang: Lang;
  result: PredictResponse;
  symptomsById: Record<string, Symptom>;
  selected: string[];
  denied: string[];
}) {
  const name = (id: string) => symptomsById[id]?.name[lang] ?? id;
  const date = new Date().toLocaleString(lang === "th" ? "th-TH" : "en-GB", { dateStyle: "long", timeStyle: "short" });
  return (
    <div className="hidden text-sm text-black print:block">
      <div className="flex items-center justify-between border-b-2 border-navy-900 pb-3">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-12 w-12" />
          <div>
            <div className="font-serif text-xl font-bold text-navy-900">{t(lang, "summaryTitle")}</div>
            <div className="text-xs">Medora</div>
          </div>
        </div>
        <div className="text-right text-xs">
          {t(lang, "summaryDate")}: {date}
        </div>
      </div>

      <h3 className="mt-5 font-bold">{t(lang, "summarySymptoms")}</h3>
      <p className="mt-1">{selected.map(name).join(", ")}</p>
      {denied.length > 0 && (
        <>
          <h3 className="mt-4 font-bold">{t(lang, "summaryDenied")}</h3>
          <p className="mt-1">{denied.map(name).join(", ")}</p>
        </>
      )}

      <h3 className="mt-5 font-bold">{t(lang, "summaryResults")}</h3>
      <table className="mt-2 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-black">
            <th className="py-1.5 pr-2">#</th>
            <th className="py-1.5 pr-2">{lang === "th" ? "โรค" : "Condition"}</th>
            <th className="py-1.5 pr-2">%</th>
            <th className="py-1.5 pr-2">{t(lang, "summaryUrgency")}</th>
            <th className="py-1.5">{t(lang, "department")}</th>
          </tr>
        </thead>
        <tbody>
          {result.predictions.map((p, i) => (
            <tr key={p.id} className="border-b border-gray-300 align-top">
              <td className="py-1.5 pr-2">{i + 1}</td>
              <td className="py-1.5 pr-2">
                {p.name[lang]} <span className="text-gray-600">({p.name[lang === "th" ? "en" : "th"]})</span>
              </td>
              <td className="py-1.5 pr-2">{Math.round(p.relative_score * 100)}%</td>
              <td className="py-1.5 pr-2">{t(lang, `urgency_${p.urgency}`)}</td>
              <td className="py-1.5">{p.department[lang]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-gray-600">{t(lang, "scoreExplain")}</p>

      {result.red_flags.length > 0 && (
        <div className="mt-4 border border-black p-3">
          <strong>{t(lang, "emergencyTitle")}</strong>
          <ul className="mt-1 list-disc pl-5">
            {result.red_flags.map((f) => (
              <li key={f.symptom_id}>{f[lang]}</li>
            ))}
          </ul>
        </div>
      )}

      <h3 className="mt-5 font-bold">{t(lang, "summaryNotes")}</h3>
      <div className="mt-2 space-y-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-6 border-b border-dotted border-gray-500" />
        ))}
      </div>

      <p className="mt-8 border-t border-gray-300 pt-2 text-xs text-gray-600">{t(lang, "summaryFooter")}</p>
    </div>
  );
}
