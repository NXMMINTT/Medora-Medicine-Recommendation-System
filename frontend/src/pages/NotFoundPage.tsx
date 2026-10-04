import { Link } from "react-router-dom";
import { t } from "../i18n";
import { useLang } from "../state";

export default function NotFoundPage() {
  const { lang } = useLang();
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="font-serif text-7xl font-bold text-sky-brand">404</p>
      <h1 className="mt-4 font-serif text-2xl font-bold text-navy-900">{t(lang, "notFound")}</h1>
      <Link to="/" className="mt-8 rounded-xl bg-navy-900 px-5 py-3 font-semibold text-white hover:bg-navy-700">
        {t(lang, "goHome")}
      </Link>
    </section>
  );
}
