import { useEffect, type ReactNode } from "react";

// Navy band under the nav bar for inner pages, so the header reads as one block.
export default function PageHeader({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Medora`;
    return () => {
      document.title = "Medora";
    };
  }, [title]);

  return (
    <div className="bg-navy-900 print:hidden">
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-12">
        {children}
        <h1 className="font-serif text-3xl font-bold text-white sm:text-4xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-white/75">{intro}</p>}
      </div>
    </div>
  );
}
