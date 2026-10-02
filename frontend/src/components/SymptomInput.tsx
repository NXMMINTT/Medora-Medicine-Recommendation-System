import { useMemo, useState } from "react";
import { api, type Lang, type Symptom } from "../api";
import { t } from "../i18n";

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
    <section className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        <div>
          <label htmlFor="free-text" className="text-sm font-semibold text-white">
            {t(lang, "freeTextLabel")}
          </label>
          <textarea
            id="free-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) extract();
            }}
            rows={3}
            placeholder={t(lang, "freeTextPlaceholder")}
            className="mt-2 w-full resize-none rounded-md bg-white p-3 text-base text-ink outline-none focus:ring-4 focus:ring-sky-brand/40"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              onClick={extract}
              disabled={parsing || !text.trim()}
              className="rounded-md border-2 border-white/60 bg-navy-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white hover:text-navy-900 disabled:opacity-40"
            >
              {parsing ? t(lang, "extracting") : t(lang, "extract")}
            </button>
            {parseNote && <span className="text-sm text-white/75">{parseNote}</span>}
          </div>
        </div>

        <div className="relative">
          <label htmlFor="search" className="text-sm font-semibold text-white">
            {t(lang, "searchLabel")}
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
            className="mt-2 w-full rounded-md bg-white p-3 text-base text-ink outline-none focus:ring-4 focus:ring-sky-brand/40"
          />
          {matches.length > 0 && (
            <ul className="absolute right-0 left-0 z-10 mt-1 overflow-hidden rounded-md bg-white text-ink shadow-xl">
              {matches.map((s) => (
                <li key={s.id}>
                  <button
                    onClick={() => {
                      add([s.id]);
                      setQuery("");
                    }}
                    className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left hover:bg-sky-50"
                  >
                    <span className="font-medium">{s.name[lang]}</span>
                    <span className="truncate text-xs text-slate-400">{s.name[lang === "th" ? "en" : "th"]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <aside className="rounded-lg border border-white/15 bg-white/5 p-5 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            {t(lang, "selected")} <span className="text-white/60">({selected.length})</span>
          </h2>
          {selected.length > 0 && (
            <button onClick={() => onChange([])} className="text-xs text-white/60 hover:text-red-300">
              {t(lang, "clear")}
            </button>
          )}
        </div>
        <div className="mt-3 flex min-h-16 flex-wrap content-start gap-2">
          {selected.length === 0 && <p className="text-sm text-white/50">{t(lang, "selectedEmpty")}</p>}
          {selected.map((id) => (
            <span
              key={id}
              className="inline-flex items-center gap-1 rounded-full bg-white py-1 pr-1 pl-3 text-sm font-medium text-navy-900"
            >
              {byId[id]?.name[lang] ?? id}
              <button
                onClick={() => onChange(selected.filter((s) => s !== id))}
                aria-label={`remove ${id}`}
                className="grid h-5 w-5 place-items-center rounded-full text-navy-700 hover:bg-navy-900/10"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <button
          onClick={onAnalyse}
          disabled={selected.length === 0 || loading}
          className="mt-5 w-full rounded-md border-[3px] border-white/60 bg-navy-700 py-3.5 text-lg font-semibold text-white transition hover:bg-white hover:text-navy-900 disabled:opacity-40"
        >
          {loading ? t(lang, "analysing") : t(lang, "analyse")}
        </button>
        {selected.length > 0 && selected.length < 3 && (
          <p className="mt-2 text-center text-xs text-white/60">{t(lang, "tipMore")}</p>
        )}
      </aside>
    </section>
  );
}
