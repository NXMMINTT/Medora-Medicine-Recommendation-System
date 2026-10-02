import { useMemo, useState } from "react";
import { api, type Lang, type Symptom } from "../api";
import { t } from "../i18n";
import Icon from "./Icon";

interface Props {
  lang: Lang;
  symptoms: Symptom[];
  selected: string[];
  onChange: (ids: string[]) => void;
  onAnalyse: () => void;
  loading: boolean;
}

export default function SymptomInput({ lang, symptoms, selected, onChange, onAnalyse, loading }: Props) {
  const [text, setText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseNote, setParseNote] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const byId = useMemo(() => Object.fromEntries(symptoms.map((s) => [s.id, s])), [symptoms]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return symptoms
      .filter((s) => !selected.includes(s.id))
      .filter((s) =>
        [s.name.th, s.name.en, s.id.replaceAll("_", " "), ...s.aliases].some((v) => v.toLowerCase().includes(q)),
      )
      .slice(0, 8);
  }, [query, symptoms, selected]);

  function add(ids: string[]) {
    onChange([...new Set([...selected, ...ids])]);
  }

  async function extract() {
    if (!text.trim()) return;
    setParsing(true);
    setParseNote(null);
    try {
      const res = await api.parse(text);
      add(res.symptoms);
      setParseNote(
        res.symptoms.length === 0
          ? t(lang, "noneFound")
          : `${t(lang, "foundVia", { n: res.symptoms.length })} ${res.method === "claude" ? t(lang, "viaClaude") : ""}`,
      );
      if (res.symptoms.length) setText("");
    } catch {
      setParseNote(t(lang, "error"));
    } finally {
      setParsing(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        <div>
          <label htmlFor="free-text" className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Icon name="message" className="h-4 w-4 text-sky-brand" />
            {t(lang, "freeTextLabel")}
          </label>
          <div className="relative mt-2">
            <textarea
              id="free-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) extract();
              }}
              rows={3}
              placeholder={t(lang, "freeTextPlaceholder")}
              className="field resize-none pb-14"
            />
            <button
              onClick={extract}
              disabled={parsing || !text.trim()}
              className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-navy-700 disabled:bg-slate-300"
            >
              <Icon name="sparkles" className="h-4 w-4" />
              {parsing ? t(lang, "extracting") : t(lang, "extract")}
            </button>
          </div>
          {parseNote && <p className="mt-2 text-sm text-ink-light">{parseNote}</p>}
        </div>

        <div className="relative">
          <label htmlFor="search" className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Icon name="search" className="h-4 w-4 text-sky-brand" />
            {t(lang, "orSearch")}
          </label>
          <input
            id="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) {
                add([matches[0].id]);
                setQuery("");
              }
            }}
            placeholder={t(lang, "searchPlaceholder")}
            autoComplete="off"
            className="field mt-2"
          />
          {matches.length > 0 && (
            <ul className="absolute right-0 left-0 z-20 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              {matches.map((s) => (
                <li key={s.id}>
                  <button
                    onClick={() => {
                      add([s.id]);
                      setQuery("");
                    }}
                    className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left hover:bg-sky-soft"
                  >
                    <span className="font-medium text-ink">{s.name[lang]}</span>
                    <span className="truncate text-xs text-slate-400">{s.name[lang === "th" ? "en" : "th"]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <aside className="flex flex-col rounded-2xl bg-sky-soft p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-navy-900">
            {t(lang, "selected")}
            <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs text-sky-brand">{selected.length}</span>
          </h3>
          {selected.length > 0 && (
            <button onClick={() => onChange([])} className="text-xs font-medium text-ink-light hover:text-red-600">
              {t(lang, "clear")}
            </button>
          )}
        </div>
        <div className="mt-4 flex min-h-20 flex-1 flex-wrap content-start gap-2">
          {selected.length === 0 && <p className="text-sm text-ink-light/70">{t(lang, "selectedEmpty")}</p>}
          {selected.map((id) => (
            <span
              key={id}
              className="inline-flex items-center gap-1 rounded-full bg-white py-1.5 pr-1.5 pl-3.5 text-sm font-medium text-navy-900 shadow-sm ring-1 ring-sky-brand/20"
            >
              {byId[id]?.name[lang] ?? id}
              <button
                onClick={() => onChange(selected.filter((s) => s !== id))}
                aria-label={`remove ${id}`}
                className="grid h-5 w-5 place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Icon name="x" className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <button
          onClick={onAnalyse}
          disabled={selected.length === 0 || loading}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3.5 font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-700 disabled:bg-slate-300 disabled:shadow-none"
        >
          {loading ? t(lang, "analysing") : t(lang, "analyse")}
          {!loading && <Icon name="arrow" className="h-4 w-4" />}
        </button>
        {selected.length > 0 && selected.length < 3 && (
          <p className="mt-2 text-center text-xs text-ink-light">{t(lang, "tipMore")}</p>
        )}
      </aside>
    </div>
  );
}
