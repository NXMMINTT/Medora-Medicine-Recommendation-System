import type { Lang } from "../api";
import { t } from "../i18n";

export default function Footer({ lang, onNavigate }: { lang: Lang; onNavigate: (page: "check" | "model") => void }) {
  const linkClass = "font-medium text-stone-300 transition hover:text-white text-left";
  return (
    <footer className="bg-navy-900">
      <div className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-12 px-4 py-20 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <button onClick={() => onNavigate("check")} aria-label="Medora">
            <img src="/logo.png" alt="Medora" className="w-[130px] rounded-xl bg-white" />
          </button>
        </div>
        <div>
          <h4 className="mb-6 text-lg font-semibold text-white">{t(lang, "footerAbout")}</h4>
          <ul className="grid gap-4">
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
          <h4 className="mb-6 text-lg font-semibold text-white">{t(lang, "footerEmergency")}</h4>
          <ul className="grid gap-4">
            {(["hotline1669", "hotline1422", "hotline1323"] as const).map((key) => (
              <li key={key}>
                <a href={`tel:${t(lang, key).slice(0, 4)}`} className={linkClass}>
                  {t(lang, key)}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-6 text-lg font-semibold text-white">{t(lang, "footerNote")}</h4>
          <p className="text-sm leading-relaxed text-stone-300">{t(lang, "footerNoteBody")}</p>
        </div>
      </div>
      <div className="border-t border-white/10 p-4 text-center text-white">{t(lang, "footerBar")}</div>
    </footer>
  );
}
