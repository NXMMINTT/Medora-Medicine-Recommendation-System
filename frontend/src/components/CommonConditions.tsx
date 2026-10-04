import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type DiseaseInfo, type Lang } from "../api";
import { t } from "../i18n";
import Icon, { type IconName } from "./Icon";
import { UrgencyBadge } from "./Results";

// Replaces the original "Popular Medicines" cards with common conditions (no medicine products or prices).
const COMMON: { id: string; icon: IconName; tint: string }[] = [
  { id: "common_cold", icon: "thermometer", tint: "bg-sky-soft text-sky-brand" },
  { id: "dengue", icon: "droplet", tint: "bg-rose-50 text-rose-500" },
  { id: "allergy", icon: "wind", tint: "bg-emerald-50 text-emerald-600" },
  { id: "gerd", icon: "flame", tint: "bg-amber-50 text-amber-600" },
];

export default function CommonConditions({ lang }: { lang: Lang }) {
  const [diseases, setDiseases] = useState<Record<string, DiseaseInfo>>({});

  useEffect(() => {
    Promise.all(COMMON.map((c) => api.disease(c.id)))
      .then((list) => setDiseases(Object.fromEntries(list.map((d) => [d.id, d]))))
      .catch(() => setDiseases({}));
  }, []);

  if (Object.keys(diseases).length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Medora</p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-navy-900 sm:text-4xl">{t(lang, "commonTitle")}</h2>
          <p className="mt-2 text-ink-light">{t(lang, "commonSubtitle")}</p>
        </div>
        <Link
          to="/diseases"
          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 ring-1 ring-slate-300 transition hover:bg-sky-soft"
        >
          {t(lang, "seeAll")}
          <Icon name="arrow" className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {COMMON.map(({ id, icon, tint }) => {
          const d = diseases[id];
          if (!d) return null;
          return (
            <Link
              key={id}
              to={`/diseases/${id}`}
              className="card group flex flex-col p-6 transition duration-200 hover:-translate-y-1 hover:shadow-xl"
            >
              <span className={`grid h-12 w-12 place-items-center rounded-xl ${tint}`}>
                <Icon name={icon} className="h-6 w-6" />
              </span>
              <h3 className="mt-5 font-serif text-xl font-bold text-navy-900">{d.name[lang]}</h3>
              <p className="text-sm text-ink-light">{d.name[lang === "th" ? "en" : "th"]}</p>
              <div className="mt-4">
                <UrgencyBadge lang={lang} urgency={d.urgency} />
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-brand">
                {t(lang, "viewDetails")}
                <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
