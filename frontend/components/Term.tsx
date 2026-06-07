"use client";

import Link from "next/link";
import { useState } from "react";
import { InlineMath } from "react-katex";

import { getTerm } from "@/lib/glossary";

type Props = {
  slug: string;
  children?: React.ReactNode;
};

export function Term({ slug, children }: Props) {
  const def = getTerm(slug);
  const [open, setOpen] = useState(false);

  if (!def) {
    return <span className="text-amber-700">{children ?? slug}</span>;
  }

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setTimeout(() => setOpen(false), 100)}
        className="cursor-help border-b border-dotted border-slate-500 text-slate-900 underline-offset-2 hover:border-slate-900 focus:outline-none dark:border-slate-400 dark:text-slate-100"
      >
        {children ?? def.title}
      </button>
      {open ? (
        <span
          role="tooltip"
          className="absolute left-0 top-full z-30 mt-1 block w-72 rounded-md border border-slate-200 bg-white p-3 text-xs leading-snug shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <span className="mb-1 block font-semibold text-slate-900 dark:text-slate-100">
            {def.title}
          </span>
          <span className="block text-slate-700 dark:text-slate-300">{def.short}</span>
          {def.formula ? (
            <span className="mt-2 block text-sm text-slate-800 dark:text-slate-200">
              <InlineMath math={def.formula} />
            </span>
          ) : null}
          <Link
            href={`/glossario#${def.slug}`}
            className="mt-2 block text-blue-600 hover:underline dark:text-blue-400"
          >
            ver no glossário →
          </Link>
        </span>
      ) : null}
    </span>
  );
}
