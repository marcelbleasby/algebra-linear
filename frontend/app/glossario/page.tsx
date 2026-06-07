import Link from "next/link";
import { BlockMath } from "react-katex";
import "katex/dist/katex.min.css";

import { ALL_TERMS } from "@/lib/glossary";

export const metadata = { title: "Glossário · Álgebra Linear" };

export default function GlossarioPage() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold">Glossário</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Conceitos de álgebra linear e aprendizado supervisionado usados em cada etapa.
        </p>
      </header>

      <nav aria-label="Índice" className="flex flex-wrap gap-2 text-xs">
        {ALL_TERMS.map((t) => (
          <a
            key={t.slug}
            href={`#${t.slug}`}
            className="rounded-full border border-slate-200 px-3 py-1 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {t.title}
          </a>
        ))}
      </nav>

      <div className="space-y-6">
        {ALL_TERMS.map((t) => (
          <article
            key={t.slug}
            id={t.slug}
            className="scroll-mt-20 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-lg font-semibold">{t.title}</h2>
            <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-300">{t.short}</p>
            {t.formula ? (
              <div className="my-3 overflow-x-auto">
                <BlockMath math={t.formula} />
              </div>
            ) : null}
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{t.long}</p>
            {t.related && t.related.length > 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                relacionado:{" "}
                {t.related.map((r, i) => (
                  <span key={r}>
                    <Link href={`#${r}`} className="text-blue-600 hover:underline dark:text-blue-400">
                      {r}
                    </Link>
                    {i < (t.related?.length ?? 0) - 1 ? ", " : ""}
                  </span>
                ))}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
