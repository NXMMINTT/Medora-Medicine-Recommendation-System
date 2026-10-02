import { useEffect, useState } from "react";
import { api, type Lang, type ModelInfo } from "../api";
import { t, tList } from "../i18n";

const MODEL_NAMES: Record<string, string> = {
  logistic_regression: "Logistic Regression",
  linear_svc: "Linear SVC",
  bernoulli_nb: "Bernoulli Naive Bayes",
  random_forest: "Random Forest",
};

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

export default function ModelPage({ lang }: { lang: Lang }) {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api.model().then(setInfo).catch(() => setError(true));
  }, []);

  return (
    <section className="space-y-6 pt-12">
      <div>
        <p className="eyebrow">Medora AI</p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-navy-900">{t(lang, "modelTitle")}</h1>
        <p className="mt-3 max-w-2xl text-ink-light">{t(lang, "modelIntro")}</p>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{t(lang, "error")}</p>}

      {info && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ["rawRows", info.dataset.raw_rows],
                ["uniqueRows", info.dataset.unique_rows],
                ["symptomsCount", info.dataset.symptoms],
                ["diseasesCount", info.dataset.diseases],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="card p-5">
                <div className="text-xs font-medium text-ink-light">{t(lang, key)}</div>
                <div className="mt-1 font-serif text-3xl font-bold tabular-nums text-navy-900">{value.toLocaleString()}</div>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            <h2 className="px-5 pt-5 pb-3 font-serif text-xl font-bold text-navy-900">{t(lang, "comparison")}</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">{t(lang, "model")}</th>
                    <th className="px-5 py-2 text-right font-medium">{t(lang, "fullCol")}</th>
                    <th className="px-5 py-2 text-right font-medium">{t(lang, "partialCol")}</th>
                    <th className="px-5 py-2 text-right font-medium">{t(lang, "partialTop3Col")}</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(info.results).map(([name, r]) => {
                    const inUse = name === info.production_model;
                    return (
                      <tr key={name} className={`border-t border-slate-100 ${inUse ? "bg-sky-soft" : ""}`}>
                        <td className="px-5 py-2.5 font-medium">
                          {MODEL_NAMES[name] ?? name}
                          {inUse && (
                            <span className="ml-2 rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                              {t(lang, "inUse")}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{pct(r.full_top1)}</td>
                        <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{pct(r.partial_top1)}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{pct(r.partial_top3)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">{t(lang, "partialExplain")}</p>
          </div>

          <div className="rounded-2xl bg-amber-50 p-6 ring-1 ring-amber-200">
            <h2 className="font-semibold text-amber-900">{t(lang, "limitations")}</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-amber-900">
              {tList(lang, "limitationsBody").map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
