"use client";

import { BlockMath } from "react-katex";
import "katex/dist/katex.min.css";
import { Brain, Eye, FunctionSquare, Lightbulb } from "lucide-react";

type Props = {
  title: string;
  formula?: string;
  intuition?: React.ReactNode;
  example?: React.ReactNode;
  readHint?: React.ReactNode;
  children?: React.ReactNode; // fallback livre, para conteúdo arbitrário
};

export function StepNarrative({ title, formula, intuition, example, readHint, children }: Props) {
  return (
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/60">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      </header>

      <div className="space-y-4 p-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {formula ? (
          <div className="overflow-x-auto rounded-md bg-slate-50 px-3 py-3 dark:bg-slate-950/40">
            <BlockMath math={formula} />
          </div>
        ) : null}

        {intuition ? (
          <Block icon={<Brain className="size-4 text-indigo-600" />} label="Intuição">
            {intuition}
          </Block>
        ) : null}

        {example ? (
          <Block icon={<FunctionSquare className="size-4 text-amber-600" />} label="Exemplo numérico">
            {example}
          </Block>
        ) : null}

        {readHint ? (
          <Block icon={<Eye className="size-4 text-emerald-600" />} label="Como ler o gráfico">
            {readHint}
          </Block>
        ) : null}

        {children ? (
          <Block icon={<Lightbulb className="size-4 text-slate-500" />} label="Nota">
            {children}
          </Block>
        ) : null}
      </div>
    </section>
  );
}

function Block({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {icon}
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}
