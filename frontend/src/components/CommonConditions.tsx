import { useEffect, useState } from "react";
import { api, type DiseaseInfo, type Lang } from "../api";
import { t } from "../i18n";

// Replaces the original "Popular Medicines" cards: same card style, but showing
// common conditions instead of medicine products and prices.
const COMMON = ["common_cold", "dengue", "allergy", "gerd"];

const URGENCY_DOT: Record<DiseaseInfo["urgency"], string> = {
  emergency: "bg-red-500",
  urgent: "bg-amber-400",
  routine: "bg-emerald-500",
};

export default function CommonConditions({ lang }: { lang: Lang }) {
  const [diseases, setDiseases] = useState<DiseaseInfo[]>([]);
  const [open, setOpen] = useState<DiseaseInfo | null>(null);

  useEffect(() => {
    Promise.all(COMMON.map(api.disease))
      .then(setDiseases)
      .catch(() => setDiseases([]));
  }, []);

  if (diseases.length === 0) return null;

  return (
    <section className="relative isolate">
      {/* Navy strip on the right edge, as in the original menu section */}
      <div className="absolute inset-y-0 right-0 -z-10 hidden w-[calc(50%-450px)] bg-navy-800 lg:block" />
      <div className="mx-auto max-w-[1200px] px-4 py-20">
        <h2 className="font-serif text-4xl font-extrabold text-ink">{t(lang, "commonTitle")}</h2>
        <p className="mt-3 mb-14 font-medium text-navy-900">{t(lang, "commonHint")} →</p>

        <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {diseases.map((d) => (
            <button
              key={d.id}
              onClick={() => setOpen(open?.id === d.id ? null : d)}
              aria-expanded={open?.id === d.id}
              className="mx-auto flex w-full max-w-[300px] flex-col text-left shadow-[20px_5px_30px_rgba(0,0,0,0.4)] transition duration-300 hover:-translate-y-4"
            >
              <div className="flex aspect-[4/3] w-full flex-col justify-end bg-gradient-to-br from-navy-700 to-navy-950 p-5">
                <span className="text-xs tracking-widest text-sky-brand uppercase">{d.name[lang === "th" ? "en" : "th"]}</span>
                <span className="mt-1 font-serif text-2xl font-bold text-white">{d.name[lang]}</span>
              </div>
              <div className="w-full bg-white p-4 lg:p-6">
                <h4 className="font-serif text-base font-extrabold text-ink">{d.department[lang]}</h4>
                <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <span className={`h-2.5 w-2.5 rounded-full ${URGENCY_DOT[d.urgency]}`} />
                  {t(lang, `urgency_${d.urgency}`)}
                </p>
              </div>
            </button>
          ))}
        </div>

        {open && (
          <div className="mt-14 rounded-xl bg-navy-900 p-6 text-white md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="box-title font-serif text-2xl">{open.name[lang]}</h3>
                <p className="mt-3 max-w-2xl text-white/85">{open.description[lang]}</p>
                <p className="mt-3 text-sm text-white/70">
                  {t(lang, "department")}: <span className="font-semibold text-white">{open.department[lang]}</span>
                </p>
              </div>
              <button onClick={() => setOpen(null)} className="shrink-0 text-sm text-white/70 hover:text-white">
                {t(lang, "close")} ✕
              </button>
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {(["precautions", "diet", "lifestyle"] as const).map((key) => (
                <div key={key}>
                  <h4 className="box-title">{t(lang, key)}</h4>
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/90">
                    {open[key].slice(0, 5).map((a) => (
                      <li key={a.en}>{a[lang]}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
