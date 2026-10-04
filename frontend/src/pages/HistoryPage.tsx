import { useState } from "react";
import { Link } from "react-router-dom";
import { t } from "../i18n";
import { checkUrl, deleteHistory, loadHistory, useLang, useSymptoms } from "../state";
import PageHeader from "../components/PageHeader";
import Icon from "../components/Icon";
import { UrgencyBadge } from "../components/Results";
import type { Urgency } from "../api";

export default function HistoryPage() {
  const { lang } = useLang();
  const { byId } = useSymptoms();
  const [entries, setEntries] = useState(loadHistory);

  function remove(id?: string) {
    deleteHistory(id);
    setEntries(loadHistory());
  }

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(lang === "th" ? "th-TH" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <PageHeader title={t(lang, "historyTitle")} intro={t(lang, "historyIntro")} />
      <section className="mx-auto max-w-4xl px-4 py-10">
        {entries.length === 0 ? (
          <div className="card flex flex-col items-center p-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sky-soft text-sky-brand">
              <Icon name="clock" className="h-7 w-7" />
            </span>
            <p className="mt-4 text-ink-light">{t(lang, "historyEmpty")}</p>
            <Link to="/#check" className="mt-6 rounded-xl bg-navy-900 px-5 py-3 font-semibold text-white hover:bg-navy-700">
              {t(lang, "historyStart")}
            </Link>
          </div>
        ) : (
          <>
            <div className="flex justify-end">
              <button onClick={() => remove()} className="text-sm font-medium text-ink-light hover:text-red-600">
                {t(lang, "clearHistory")}
              </button>
            </div>
            <ol className="mt-3 space-y-4">
              {entries.map((e) => (
                <li key={e.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm text-ink-light">
                      <Icon name="clock" className="h-4 w-4" />
                      {fmt(e.at)}
                    </div>
                    <div className="flex gap-2">
                      <Link
                        to={checkUrl(e.symptoms, e.denied)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-navy-700"
                      >
                        {t(lang, "reopen")}
                        <Icon name="arrow" className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        onClick={() => remove(e.id)}
                        aria-label={t(lang, "remove")}
                        className="grid h-8 w-8 place-items-center rounded-full text-slate-400 ring-1 ring-slate-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <h2 className="font-serif text-xl font-bold text-navy-900">{e.top[0]?.name[lang]}</h2>
                    {e.top[0] && <UrgencyBadge lang={lang} urgency={e.top[0].urgency as Urgency} />}
                  </div>
                  <p className="mt-1 text-sm text-ink-light">
                    {e.top
                      .slice(1)
                      .map((p) => `${p.name[lang]} ${Math.round(p.score * 100)}%`)
                      .join(" · ")}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {e.symptoms.map((s) => (
                      <span key={s} className="rounded-full bg-sky-soft px-2.5 py-1 text-xs text-navy-900">
                        {byId[s]?.name[lang] ?? s}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </>
  );
}
