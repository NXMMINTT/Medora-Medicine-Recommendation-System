import type { Lang } from "../api";
import { t } from "../i18n";
import Icon from "./Icon";

export default function Footer({ lang, onNavigate }: { lang: Lang; onNavigate: (page: "check" | "model") => void }) {
  const linkClass = "text-sm text-white/65 transition hover:text-white text-left";
  return (
    <footer className="bg-navy-950 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.4fr]">
        <div>
          <button onClick={() => onNavigate("check")} className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="h-11 w-11 rounded-xl bg-white object-contain p-0.5" />
            <span className="font-serif text-xl font-bold">Medora</span>
          </button>
          <p className="mt-4 max-w-xs text-sm text-white/60">{t(lang, "tagline")}</p>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-semibold tracking-wide">{t(lang, "footerAbout")}</h4>
          <ul className="grid gap-3">
            <li>
              <button onClick={() => onNavigate("check")} className={linkClass}>
                {t(lang, "navCheck")}
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate("model")} className={linkClass}>
                {t(lang, "footerHowItWorks")}
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate("model")} className={linkClass}>
                {t(lang, "footerLimitations")}
              </button>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-semibold tracking-wide">{t(lang, "footerEmergency")}</h4>
          <ul className="grid gap-3">
            {(["hotline1669", "hotline1422", "hotline1323"] as const).map((key) => (
              <li key={key}>
                <a href={`tel:${t(lang, key).slice(0, 4)}`} className={`${linkClass} inline-flex items-center gap-2`}>
                  <Icon name="phone" className="h-3.5 w-3.5 text-sky-brand" />
                  {t(lang, key)}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="info" className="h-4 w-4 text-sky-brand" />
            {t(lang, "footerNote")}
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-white/65">{t(lang, "footerNoteBody")}</p>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-white/50">{t(lang, "footerBar")}</div>
    </footer>
  );
}
