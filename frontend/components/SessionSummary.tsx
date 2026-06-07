"use client";

import { Check, Circle } from "lucide-react";

import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

type StepRow = {
  label: string;
  done: boolean;
  hint?: string;
};

export function SessionSummary() {
  const sessionId = useApp((s) => s.sessionId);
  const nObjects = useApp((s) => s.nObjects);
  const featureNames = useApp((s) => s.featureNames);
  const matrix = useApp((s) => s.matrix);
  const standardized = useApp((s) => s.standardized);
  const pca = useApp((s) => s.pca);
  const svd = useApp((s) => s.svd);
  const lda = useApp((s) => s.lda);
  const train = useApp((s) => s.train);
  const predictions = useApp((s) => s.predictions);

  const classes = matrix
    ? Array.from(new Set(matrix.labels.filter((l): l is string => !!l))).sort()
    : [];
  const labelCount = matrix?.labels.filter((l) => l !== null).length ?? 0;

  const steps: StepRow[] = [
    { label: "Upload", done: !!sessionId },
    { label: "Matriz X", done: !!matrix },
    { label: "Padronização", done: !!standardized },
    {
      label: "Redução",
      done: !!(pca || svd || lda),
      hint: [pca && "PCA", svd && "SVD", lda && "LDA"].filter(Boolean).join(" · ") || undefined,
    },
    {
      label: "Classificação",
      done: !!train,
      hint: train ? `${train.model} · acc ${(train.accuracy * 100).toFixed(1)}%` : undefined,
    },
    { label: "Predição", done: !!predictions },
  ];

  if (!sessionId) {
    return (
      <aside className="rounded-lg border border-dashed border-slate-300 bg-white/60 p-4 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/40">
        Sem sessão ativa. Carregue um KML/KMZ para começar.
      </aside>
    );
  }

  return (
    <aside className="sticky top-4 space-y-4 rounded-lg border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div className="text-slate-500">sessão</div>
        <div className="font-mono text-[11px]">{sessionId}</div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Stat label="n (objetos)" value={String(nObjects)} />
        <Stat label="d (features)" value={String(featureNames.length)} />
        <Stat label="rotulados" value={`${labelCount}/${nObjects}`} />
        <Stat label="classes" value={String(classes.length || "—")} />
      </div>

      {classes.length > 0 ? (
        <div>
          <div className="mb-1 text-slate-500">classes</div>
          <ul className="space-y-0.5">
            {classes.map((c) => {
              const count = matrix?.labels.filter((l) => l === c).length ?? 0;
              return (
                <li key={c} className="flex justify-between">
                  <span className="truncate">{c}</span>
                  <span className="ml-2 text-slate-500">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div>
        <div className="mb-1 text-slate-500">progresso</div>
        <ul className="space-y-1">
          {steps.map((s) => (
            <li key={s.label} className="flex items-start gap-2">
              {s.done ? (
                <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-hidden />
              ) : (
                <Circle className="mt-0.5 size-3.5 shrink-0 text-slate-300" aria-hidden />
              )}
              <span className={cn("flex-1", s.done ? "text-slate-900 dark:text-slate-100" : "text-slate-500")}>
                {s.label}
                {s.hint ? (
                  <span className="ml-1 text-[10px] text-slate-500">· {s.hint}</span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {predictions ? (
        <div>
          <div className="mb-1 text-slate-500">distribuição prevista</div>
          <ul className="space-y-0.5">
            {predictions.classes.map((c) => {
              const count = predictions.predictions.filter((p) => p === c).length;
              return (
                <li key={c} className="flex justify-between">
                  <span className="truncate">{c}</span>
                  <span className="ml-2 text-slate-500">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-50 px-2 py-1.5 dark:bg-slate-800/50">
      <div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className="font-mono text-sm">{value}</div>
    </div>
  );
}
