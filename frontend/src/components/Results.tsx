import { useState, type ReactNode } from "react";
import type { Lang, Localized, PredictResponse, Prediction, Symptom } from "../api";
import { t } from "../i18n";

interface Props {
  lang: Lang;
  result: PredictResponse;
  symptomsById: Record<string, Symptom>;
  onReset: () => void;
}

const URGENCY_STYLE: Record<Prediction["urgency"], string> = {
  emergency: "bg-red-500 text-white",
  urgent: "bg-amber-400 text-navy-900",
  routine: "bg-emerald-400 text-navy-900",
};

export default function Results({ lang, result, symptomsById, onReset }: Props) {
  const [active, setActive] = useState(0);
  const top = result.predictions[0];
  const current = result.predictions[active];
  const showEmergency = top.urgency === "emergency" || result.red_flags.length > 0;

  return (
    <section className="mt-16">
      <h2 className="text-center font-serif text-3xl font-bold text-navy-900 md:text-4xl">{t(lang, "resultsTitle")}</h2>
      <div className="mt-2 text-center">
        <button onClick={onReset} className="text-sm font-medium text-navy-700 underline-offset-4 hover:underline">
          ↺ {t(lang, "startOver")}
        </button>
      </div>

      <div className="mt-8 space-y-5">
        {showEmergency && (
          <div role="alert" className="rounded-xl bg-red-600 p-5 text-white">
            <h3 className="font-bold">⚠ {t(lang, "emergencyTitle")}</h3>
            <p className="mt-1 text-sm">{t(lang, "emergencyBody")}</p>
            {result.red_flags.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                {result.red_flags.map((f) => (
                  <li key={f.symptom_id}>{f[lang]}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {result.low_confidence && (
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-300">{t(lang, "lowConfidence")}</p>
        )}

        <div className="grid gap-4 sm:grid-cols-3" role="tablist">
          {result.predictions.map((p, i) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={active === i}
              onClick={() => setActive(i)}
              className={`rounded-xl p-5 text-left text-white transition ${
                active === i ? "bg-navy-900 ring-4 ring-sky-brand" : "bg-navy-700/90 hover:bg-navy-800"
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/70">#{i + 1}</span>
                <span className={`rounded-full px-2 py-0.5 font-semibold ${URGENCY_STYLE[p.urgency]}`}>
                  {t(lang, `urgency_${p.urgency}`)}
                </span>
              </div>
              <div className="mt-2 font-serif text-lg font-semibold">{p.name[lang]}</div>
              <div className="mt-3 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-sky-brand" style={{ width: `${Math.max(2, p.relative_score * 100)}%` }} />
                </div>
                <span className="w-12 text-right text-sm font-semibold tabular-nums">{Math.round(p.relative_score * 100)}%</span>
              </div>
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-light">{t(lang, "scoreExplain")}</p>

        <div className="grid gap-5 md:grid-cols-3">
          <Box title={lang === "th" ? "โรค" : "Disease"}>
            <p className="font-serif text-xl font-semibold">{current.name[lang]}</p>
            <p className="text-sm text-white/60">{current.name[lang === "th" ? "en" : "th"]}</p>
            <p className="mt-3 text-sm text-white/80">
              {t(lang, "department")}: <span className="font-semibold text-white">{current.department[lang]}</span>
            </p>
          </Box>
          <Box title={lang === "th" ? "คำอธิบาย" : "Description"}>
            <p className="leading-relaxed">{current.description[lang]}</p>
          </Box>
          <Box title={t(lang, "why")}>
            <ul className="space-y-2">
              {current.contributions.map((c) => (
                <li key={c.symptom_id} className="grid grid-cols-[minmax(0,8rem)_1fr] items-center gap-3 text-sm">
                  <span className="truncate">{symptomsById[c.symptom_id]?.name[lang] ?? c.symptom_id}</span>
                  <WeightBar weight={c.weight} max={Math.max(...current.contributions.map((x) => Math.abs(x.weight)), 0.01)} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-white/60">{t(lang, "whyHint")}</p>
          </Box>
          <AdviceBox lang={lang} title={t(lang, "precautions")} items={current.precautions} />
          <AdviceBox lang={lang} title={t(lang, "diet")} items={current.diet} />
          <AdviceBox lang={lang} title={t(lang, "lifestyle")} items={current.lifestyle.slice(0, 6)} />
        </div>

        <p className="rounded-md bg-red-600/90 p-4 text-sm font-semibold text-yellow-200">{result.disclaimer[lang]}</p>
      </div>
    </section>
  );
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[10px] bg-navy-900 p-5 text-white">
      <h5 className="box-title mb-4">{title}</h5>
      {children}
    </div>
  );
}

function WeightBar({ weight, max }: { weight: number; max: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-white/15">
      <div
        className={`h-full rounded-full ${weight > 0 ? "bg-sky-brand" : "bg-white/30"}`}
        style={{ width: `${Math.max(3, (Math.abs(weight) / max) * 100)}%` }}
      />
    </div>
  );
}

function AdviceBox({ lang, title, items }: { lang: Lang; title: string; items: Localized[] }) {
  if (items.length === 0) return null;
  return (
    <Box title={title}>
      <ul className="list-disc space-y-1.5 pl-5 text-sm">
        {items.map((a) => (
          <li key={a.en}>{a[lang]}</li>
        ))}
      </ul>
    </Box>
  );
}
