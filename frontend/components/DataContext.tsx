"use client";

import { Info } from "lucide-react";

type Props = {
  title?: string;
  children: React.ReactNode;
};

export function DataContext({ title = "Sobre seus dados", children }: Props) {
  return (
    <aside className="rounded-md border border-sky-200 bg-sky-50 p-3 text-sm dark:border-sky-900/60 dark:bg-sky-950/30">
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">
        <Info className="size-3.5" aria-hidden />
        {title}
      </div>
      <div className="text-slate-700 dark:text-slate-300">{children}</div>
    </aside>
  );
}
