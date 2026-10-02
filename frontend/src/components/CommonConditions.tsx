import { useEffect, useState } from "react";
import { api, type DiseaseInfo, type Lang } from "../api";
import { t } from "../i18n";
import Icon, { type IconName } from "./Icon";
import { AdviceSection, UrgencyBadge } from "./Results";

// Replaces the original "Popular Medicines" cards with common conditions (no medicine products or prices).
const COMMON: { id: string; icon: IconName; tint: string }[] = [
  { id: "common_cold", icon: "thermometer", tint: "bg-sky-soft text-sky-brand" },
  { id: "dengue", icon: "droplet", tint: "bg-rose-50 text-rose-500" },
  { id: "allergy", icon: "wind", tint: "bg-emerald-50 text-emerald-600" },
  { id: "gerd", icon: "flame", tint: "bg-amber-50 text-amber-600" },
];

export default function CommonConditions({ lang }: { lang: Lang }) {
  const [diseases, setDiseases] = useState<Record<string, DiseaseInfo>>({});
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all(COMMON.map((c) => api.disease(c.id)))
      .then((list) => setDiseases(Object.fromEntries(list.map((d) => [d.id, d]))))
      .catch(() => setDiseases({}));
  }, []);

  if (Object.keys(diseases).length === 0) return null;
  const open = openId ? diseases[openId] : null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-20">
      <p className="eyebrow">Medora</p>
      <h2 className="mt-2 font-serif text-3xl font-bold text-navy-900 sm:text-4xl">{t(lang, "commonTitle")}</h2>
      <p className="mt-2 text-ink-light">{t(lang, "commonSubtitle")}</p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {COMMON.map(({ id, icon, tint }) => {
          const d = diseases[id];
          if (!d) return null;
          const active = openId === id;
          return (
            <button
              key={id}
              onClick={() => setOpenId(active ? null : id)}
              aria-expanded={active}
              className={`card group flex flex-col p-6 text-left transition duration-200 hover:-translate-y-1 hover:shadow-xl ${
                active ? "ring-2 ring-sky-brand" : ""
              }`}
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
            </button>
          );
        })}
      </div>

      {open && (
        <div className="card mt-6 overflow-hidden">
          <div className="flex items-start justify-between gap-4 bg-navy-900 p-6 text-white sm:p-8">
            <div>
              <h3 className="font-serif text-2xl font-bold">{open.name[lang]}</h3>
              <p className="mt-2 max-w-2xl text-white/80">{open.description[lang]}</p>
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm">
                <Icon name="hospital" className="h-4 w-4 text-sky-brand" />
                {t(lang, "department")}: <span className="font-semibold">{open.department[lang]}</span>
              </p>
            </div>
            <button
              onClick={() => setOpenId(null)}
              aria-label={t(lang, "close")}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-3">
            <AdviceSection lang={lang} icon="shield" title={t(lang, "precautions")} items={open.precautions} />
            <AdviceSection lang={lang} icon="utensils" title={t(lang, "diet")} items={open.diet.slice(0, 5)} />
            <AdviceSection lang={lang} icon="activity" title={t(lang, "lifestyle")} items={open.lifestyle.slice(0, 5)} />
          </div>
        </div>
      )}
    </section>
  );
}
