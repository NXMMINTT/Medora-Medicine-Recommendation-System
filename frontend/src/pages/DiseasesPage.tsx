import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type DiseaseSummary, type Urgency } from "../api";
import { t } from "../i18n";
import { useLang } from "../state";
import PageHeader from "../components/PageHeader";
import Icon from "../components/Icon";
import { UrgencyBadge } from "../components/Results";

const FILTERS: (Urgency | "")[] = ["", "emergency", "urgent", "routine"];

export default function DiseasesPage() {
  const { lang } = useLang();
  const [params, setParams] = useSearchParams();
  const [all, setAll] = useState<DiseaseSummary[] | null>(null);
  const [error, setError] = useState(false);
  const q = params.get("q") ?? "";
  const urgency = (params.get("urgency") ?? "") as Urgency | "";

  useEffect(() => {
    api.diseases().then(setAll).catch(() => setError(true));
  }, []);

  // Filtering runs client-side: 41 rows, so instant feedback beats a request per keystroke.
  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (all ?? []).filter(
      (d) =>
        (!urgency || d.urgency === urgency) &&
        (!needle || d.name.en.toLowerCase().includes(needle) || d.name.th.includes(needle)),
    );
  }, [all, q, urgency]);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <>
      <PageHeader title={t(lang, "diseasesTitle")} intro={t(lang, "diseasesIntro")} />
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => update("q", e.target.value)}
              placeholder={t(lang, "searchDiseases")}
              aria-label={t(lang, "searchDiseases")}
              className="field pl-11"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group">
            {FILTERS.map((f) => (
              <button
                key={f || "all"}
                onClick={() => update("urgency", f)}
                aria-pressed={urgency === f}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  urgency === f ? "bg-navy-900 text-white" : "bg-surface text-navy-900 ring-1 ring-slate-200 hover:bg-sky-soft"
                }`}
              >
                {f ? t(lang, `urgency_${f}`) : t(lang, "filterAll")}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{t(lang, "error")}</p>}

        {all && (
          <p className="mt-6 text-sm text-ink-light" aria-live="polite">
            {t(lang, "resultsCount", { n: items.length })}
          </p>
        )}

        <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {!all &&
            !error &&
            Array.from({ length: 6 }, (_, i) => <li key={i} className="card h-36 animate-pulse bg-slate-100" />)}
          {items.map((d) => (
            <li key={d.id}>
              <Link
                to={`/diseases/${d.id}`}
                className="card group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-navy-900">{d.name[lang]}</h2>
                    <p className="text-sm text-ink-light">{d.name[lang === "th" ? "en" : "th"]}</p>
                  </div>
                  <Icon name="arrow" className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-brand" />
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                  <UrgencyBadge lang={lang} urgency={d.urgency} />
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-light">
                    <Icon name="hospital" className="h-3.5 w-3.5" />
                    {d.department[lang]}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {all && items.length === 0 && <p className="mt-10 text-center text-ink-light">{t(lang, "noDiseases")}</p>}
      </section>
    </>
  );
}
