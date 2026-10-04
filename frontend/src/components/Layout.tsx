import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { t } from "../i18n";
import { useLang } from "../state";
import Footer from "./Footer";
import Icon from "./Icon";

const NAV = [
  { to: "/", key: "navCheck" },
  { to: "/diseases", key: "navDiseases" },
  { to: "/history", key: "navHistory" },
  { to: "/model", key: "navModel" },
] as const;

export default function Layout() {
  const { lang, setLang } = useLang();
  const { pathname, hash } = useLocation();
  const isHome = pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);

  // New page: start at the top (the home page handles its own #hash scrolling).
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
      isActive ? "bg-white/15 text-white" : "text-white/70 hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="relative overflow-hidden bg-navy-900 print:hidden">
        {isHome && (
          <>
            <div className="absolute inset-0 bg-cover bg-right bg-no-repeat" style={{ backgroundImage: "url(/header-bg.jpg)" }} aria-hidden="true" />
            <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-900/90 to-navy-900/10" aria-hidden="true" />
          </>
        )}

        <nav className="relative z-10 mx-auto max-w-6xl px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="h-11 w-11 rounded-xl bg-white object-contain p-0.5" />
              <span className="font-serif text-xl font-bold text-white">Medora</span>
            </Link>
            <div className="flex items-center gap-1">
              <div className="hidden items-center gap-1 md:flex">
                {NAV.map((n) => (
                  <NavLink key={n.to} to={n.to} end className={navClass}>
                    {t(lang, n.key)}
                  </NavLink>
                ))}
              </div>
              <div className="ml-2 flex rounded-full bg-white/10 p-1 text-xs font-semibold">
                {(["th", "en"] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    aria-pressed={lang === l}
                    className={`rounded-full px-3 py-1 transition ${lang === l ? "bg-white text-navy-900" : "text-white/75 hover:text-white"}`}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                aria-label={t(lang, "navMenu")}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav"
                className="ml-2 rounded-full p-2 text-white transition hover:bg-white/10 md:hidden"
              >
                <Icon name={menuOpen ? "x" : "menu"} className="h-6 w-6" />
              </button>
            </div>
          </div>
          {/* Mobile: links in a collapsible menu behind the hamburger button */}
          {menuOpen && (
            <div id="mobile-nav" className="mt-3 flex flex-col gap-1 rounded-2xl bg-navy-950/90 p-2 ring-1 ring-white/10 md:hidden">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end className={navClass} onClick={() => setMenuOpen(false)}>
                  {t(lang, n.key)}
                </NavLink>
              ))}
            </div>
          )}
        </nav>

        {isHome && <Hero />}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <div className="print:hidden">
        <Footer lang={lang} />
      </div>
    </div>
  );
}

function Hero() {
  const { lang } = useLang();
  const scrollToCheck = () => document.getElementById("check")?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 pt-8 pb-40 sm:pt-14 sm:pb-48">
      <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-sky-100 ring-1 ring-white/15">
        <Icon name="sparkles" className="h-3.5 w-3.5 text-sky-brand" />
        {t(lang, "tagline")}
      </span>
      <h1 className="mt-6 font-serif text-4xl font-bold whitespace-pre-line text-white sm:text-6xl">{t(lang, "heroTitle")}</h1>
      <p className="mt-5 max-w-lg text-base leading-relaxed text-white/80 sm:text-lg">{t(lang, "heroBody")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          onClick={scrollToCheck}
          className="inline-flex items-center gap-2 rounded-full bg-sky-brand px-6 py-3 font-semibold text-white shadow-lg shadow-sky-brand/30 transition hover:bg-sky-500"
        >
          {t(lang, "getStarted")}
          <Icon name="arrow" className="h-4 w-4" />
        </button>
        <Link to="/diseases" className="rounded-full px-6 py-3 font-semibold text-white ring-1 ring-white/40 transition hover:bg-white/10">
          {t(lang, "navDiseases")}
        </Link>
      </div>
      <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-4 text-white">
        {(
          [
            ["41", "statDiseases"],
            ["131", "statSymptoms"],
            ["2", "statLanguages"],
          ] as const
        ).map(([n, key]) => (
          <div key={key} className="flex items-baseline gap-2">
            <dt className="font-serif text-3xl font-bold">{n}</dt>
            <dd className="text-sm text-white/70">{t(lang, key)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
