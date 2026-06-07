"use client";

import { useState } from "react";

import { standardize } from "@/lib/api";
import { useApp } from "@/lib/store";
import { MatrixView } from "@/components/MatrixView";
import { StepNarrative } from "@/components/StepNarrative";
import { EmptyHint, ErrorBanner, LoadingPill } from "@/components/Feedback";
import { Term } from "@/components/Term";
import { DataContext } from "@/components/DataContext";

export default function PadronizarPage() {
  const sessionId = useApp((s) => s.sessionId);
  const matrix = useApp((s) => s.matrix);
  const standardized = useApp((s) => s.standardized);
  const setStandardized = useApp((s) => s.setStandardized);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function run() {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    try {
      setStandardized(await standardize(sessionId));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  if (!sessionId) return <EmptyHint>Carregue um arquivo primeiro.</EmptyHint>;

  return (
    <>
      <header>
        <h1 className="text-xl font-bold">Padronização (z-score)</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Subtrai a <Term slug="media" /> e divide pelo <Term slug="desvio" />, coluna a coluna.
        </p>
      </header>

      <StepNarrative
        title="Por que cada coluna em pé de igualdade?"
        formula="z_{i,j} = \frac{x_{i,j} - \mu_j}{\sigma_j}"
        intuition={
          <>
            Modelos lineares e PCA usam <Term slug="covariancia" /> e distâncias euclidianas. Sem
            <Term slug="padronizacao" />, uma feature em metros (área ≈ 10⁴) afoga uma adimensional
            (sinuosidade ≈ 1). Após z-score, toda coluna tem média 0 e desvio 1 — comparáveis.
          </>
        }
        example={
          <>
            Coluna <code>area_m2</code> com valores [100, 250, 80] → μ=143.3, σ≈75.7. Padronizando:
            <code className="ml-1">[−0.57, +1.41, −0.83]</code>. Agora compatível em escala com
            qualquer outra feature padronizada.
          </>
        }
        readHint={
          <>
            Os dois heatmaps abaixo (bruto × padronizado) revelam: o bruto tem colunas dominantes
            (poucas cores); o padronizado mostra contraste em <em>todas</em> as colunas, pois o
            range fica em torno de [-3, +3]. Confira os valores de μ e σ por coluna.
          </>
        }
      />

      <div className="flex items-center gap-3">
        <button
          onClick={run}
          disabled={busy}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
        >
          {busy ? "Calculando…" : standardized ? "Recalcular" : "Padronizar X"}
        </button>
        {busy ? <LoadingPill /> : null}
      </div>

      <ErrorBanner error={error} />

      {standardized && matrix ? (
        <>
          <StandardizationInsight names={matrix.feature_names} mean={standardized.mean} scale={standardized.scale} />

          <div className="grid gap-4 md:grid-cols-2">
            <StatBox title="μ — média por coluna" names={matrix.feature_names} values={standardized.mean} />
            <StatBox title="σ — desvio-padrão por coluna" names={matrix.feature_names} values={standardized.scale} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                Antes — X bruto
              </h2>
              <MatrixView X={matrix.X} featureNames={matrix.feature_names} ids={matrix.ids} title="X" />
            </div>
            <div>
              <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                Depois — Z padronizado
              </h2>
              <MatrixView
                X={standardized.X_std}
                featureNames={matrix.feature_names}
                ids={matrix.ids}
                title="Z = (X − μ) / σ"
              />
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}

function StandardizationInsight({
  names,
  mean,
  scale,
}: {
  names: string[];
  mean: number[];
  scale: number[];
}) {
  const items = names.map((name, i) => ({ name, mean: mean[i], scale: scale[i] }));
  const active = items.filter((it) => Math.abs(it.scale) > 1e-9);
  const constant = items.filter((it) => Math.abs(it.scale) < 1e-9);
  const widest = [...active].sort((a, b) => b.scale - a.scale)[0];
  const narrowest = [...active].sort((a, b) => a.scale - b.scale)[0];
  if (!widest || !narrowest) return null;
  const ratio = narrowest.scale > 0 ? widest.scale / narrowest.scale : null;
  return (
    <DataContext title="O que mudou na sua matriz">
      <ul className="space-y-1.5">
        <li>
          σ mais alto antes da padronização:{" "}
          <code className="font-mono">{widest.name}</code> (σ={widest.scale.toExponential(2)}).
          σ mais baixo: <code className="font-mono">{narrowest.name}</code> (σ=
          {narrowest.scale.toExponential(2)}).
          {ratio ? (
            <>
              {" "}Diferença ≈ <strong>{ratio.toExponential(1)}×</strong>. Depois do z-score, ambas
              têm σ=1: a coluna grande não &ldquo;manda mais&rdquo; nas distâncias.
            </>
          ) : null}
        </li>
        {constant.length > 0 ? (
          <li>
            <strong>{constant.length} colunas constantes</strong> ({constant.map((c) => c.name).join(", ")})
            ficam com σ≈0. O backend protege com ε para não dividir por zero, mas elas continuam
            sem informação útil — PCA vai dar autovalor 0 e classificadores vão ignorá-las.
          </li>
        ) : null}
      </ul>
    </DataContext>
  );
}

function StatBox({ title, names, values }: { title: string; names: string[]; values: number[] }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-1 font-semibold">{title}</div>
      <ul className="space-y-0.5 font-mono">
        {names.map((name, i) => (
          <li key={name} className="flex justify-between gap-2">
            <span className="truncate text-slate-500">{name}</span>
            <span>{values[i]?.toFixed(4)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
