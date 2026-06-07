"use client";

import { useMemo, useState } from "react";

import { boundaryGrid, pca, predict, train } from "@/lib/api";
import Link from "next/link";

import { useApp, type ModelKind } from "@/lib/store";
import type { BoundaryGridResponse } from "@/lib/types";
import { ScatterProjection } from "@/components/ScatterProjection";
import { StepNarrative } from "@/components/StepNarrative";
import { EmptyHint, ErrorBanner, LoadingPill } from "@/components/Feedback";
import { Term } from "@/components/Term";
import { DataContext } from "@/components/DataContext";
import { classBalance } from "@/lib/dataInsights";
import { colorForClass } from "@/lib/utils";
import Plot from "@/components/Plot";

export default function ClassificarPage() {
  const sessionId = useApp((s) => s.sessionId);
  const matrix = useApp((s) => s.matrix);
  const standardized = useApp((s) => s.standardized);
  const pcaR = useApp((s) => s.pca);
  const trainR = useApp((s) => s.train);
  const predictionsR = useApp((s) => s.predictions);
  const setPca = useApp((s) => s.setPca);
  const setTrain = useApp((s) => s.setTrain);
  const setPredictions = useApp((s) => s.setPredictions);
  const runs = useApp((s) => s.runs);
  const saveRun = useApp((s) => s.saveRun);

  const [model, setModel] = useState<ModelKind>("svm");
  const [C, setC] = useState(1.0);
  const [nEstimators, setNEstimators] = useState(200);
  const [maxDepth, setMaxDepth] = useState(4);
  const [learningRate, setLearningRate] = useState(0.1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [grid, setGrid] = useState<BoundaryGridResponse | null>(null);

  const useStandardized = !!standardized;

  async function runOne(kind: ModelKind) {
    if (!sessionId) return;
    const t = await train(sessionId, {
      model: kind,
      C,
      useStandardized,
      n_estimators: nEstimators,
      max_depth: maxDepth,
      learning_rate: learningRate,
    });
    const p = await predict(sessionId);
    saveRun(kind, { train: t, predictions: p });
    return { t, p };
  }

  async function run() {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    setGrid(null);
    try {
      const r = await runOne(model);
      if (!r) return;
      setTrain(r.t);
      setPredictions(r.p);
      if (!pcaR) setPca(await pca(sessionId, 2, useStandardized));
      const g = await boundaryGrid(sessionId, 60, 0.4);
      setGrid(g);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  async function runAll() {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    setGrid(null);
    try {
      for (const kind of ["svm", "logreg", "xgboost"] as ModelKind[]) {
        const r = await runOne(kind);
        if (!r) continue;
        setTrain(r.t);
        setPredictions(r.p);
      }
      if (!pcaR) setPca(await pca(sessionId, 2, useStandardized));
      const g = await boundaryGrid(sessionId, 60, 0.4);
      setGrid(g);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const allThreeDone = !!(runs.svm && runs.logreg && runs.xgboost);

  const linearBoundaries2D = useMemo(() => {
    if (!trainR || !pcaR || !trainR.is_linear) return undefined;
    const comps = pcaR.components;
    return trainR.weights.map((w, idx) => ({
      w: [dot(comps[0], w), dot(comps[1], w)] as [number, number],
      b: trainR.bias[idx] ?? 0,
    }));
  }, [trainR, pcaR]);

  const confusion = useMemo(() => {
    if (!matrix || !predictionsR) return null;
    const classes = predictionsR.classes;
    const mat: Record<string, Record<string, number>> = {};
    classes.forEach((c) => {
      mat[c] = {};
      classes.forEach((p) => (mat[c][p] = 0));
    });
    matrix.labels.forEach((t, i) => {
      const p = predictionsR.predictions[i];
      if (t && p && mat[t]) mat[t][p] = (mat[t][p] ?? 0) + 1;
    });
    return { classes, mat };
  }, [matrix, predictionsR]);

  const importanceData = useMemo(() => {
    if (!trainR?.feature_importances || !trainR.feature_names) return null;
    const pairs = trainR.feature_names
      .map((name, i) => ({ name, value: trainR.feature_importances![i] }))
      .sort((a, b) => b.value - a.value);
    return pairs;
  }, [trainR]);

  if (!sessionId) return <EmptyHint>Carregue um arquivo primeiro.</EmptyHint>;

  return (
    <>
      <header>
        <h1 className="text-xl font-bold">Classificação</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Treina um classificador e visualiza a fronteira no plano PCA. Compare lineares (<Term slug="svm" />,{" "}
          <Term slug="logreg" />) com não-linear (<Term slug="xgboost" />).
        </p>
      </header>

      {model === "xgboost" ? (
        <StepNarrative
          title="XGBoost — fronteira não-linear via árvores"
          formula="F_M(\mathbf{x}) = \sum_{m=1}^{M} \eta\, h_m(\mathbf{x})"
          intuition={
            <>
              Em vez de um único hiperplano, XGBoost soma M árvores de decisão pequenas, cada uma
              corrigindo erros da anterior via gradiente da perda (boosting). Cada nó faz cortes
              eixo-paralelos &mdash; a fronteira final é irregular e captura interações entre
              features que SVM/LogReg lineares não conseguem.
            </>
          }
          example={
            <>
              Se classe depende de &ldquo;área grande E sinuosidade baixa&rdquo;, um modelo linear
              precisa de combinação ponderada; XGBoost aprende isso diretamente como caminho na
              árvore: <code>se area &gt; 1000 então (se sinuosity &lt; 1.2 então cls=A …)</code>.
            </>
          }
          readHint={
            <>
              <strong>Importância de feature</strong>: barras altas = features mais consultadas
              pelas árvores. <strong>Contour no plano PCA</strong>: regiões coloridas mostram a
              classe que XGBoost prevê em cada ponto; bordas curvas/quebradas indicam não-linearidade.
              Como o modelo treina no espaço completo, a projeção 2D é só uma janela.
            </>
          }
        />
      ) : (
        <StepNarrative
          title="Modelo linear: w · x + b = 0"
          formula="\mathbf{w} \cdot \mathbf{x} + b = 0"
          intuition={
            <>
              <Term slug="svm" /> maximiza margem; <Term slug="logreg" /> modela probabilidades via
              sigmoide. Ambos aprendem o mesmo objeto: um vetor <strong>w</strong> e um deslocamento{" "}
              <strong>b</strong>. O sinal de w·x + b decide o lado.
            </>
          }
          example={
            <>
              Em 2D, se w = (1, 2) e b = −3, a fronteira é x₁ + 2x₂ = 3. Ponto (2, 1) dá +1 → classe
              positiva. C grande → margem estreita; C pequeno → margem larga.
            </>
          }
          readHint={
            <>
              A fronteira no scatter PC1×PC2 é projeção do hiperplano d-dimensional. Pontos com
              margem ≤ 1 ficam realçados (SVs). Matriz de confusão revela onde o modelo erra
              (<Term slug="confusao" />).
            </>
          }
        />
      )}

      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col">
          modelo
          <select
            value={model}
            onChange={(e) => setModel(e.target.value as ModelKind)}
            className="mt-1 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="svm">SVM linear</option>
            <option value="logreg">LogReg</option>
            <option value="xgboost">XGBoost (não-linear)</option>
          </select>
        </label>

        {model !== "xgboost" ? (
          <label className="flex flex-col">
            C (regularização)
            <input
              type="number"
              step="0.1"
              min="0.01"
              value={C}
              onChange={(e) => setC(parseFloat(e.target.value || "1"))}
              className="mt-1 w-24 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        ) : (
          <>
            <label className="flex flex-col">
              n_estimators
              <input
                type="number"
                min={10}
                max={2000}
                step={10}
                value={nEstimators}
                onChange={(e) => setNEstimators(parseInt(e.target.value || "200", 10))}
                className="mt-1 w-24 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="flex flex-col">
              max_depth
              <input
                type="number"
                min={1}
                max={20}
                value={maxDepth}
                onChange={(e) => setMaxDepth(parseInt(e.target.value || "4", 10))}
                className="mt-1 w-20 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="flex flex-col">
              learning_rate
              <input
                type="number"
                min={0.01}
                max={1}
                step={0.01}
                value={learningRate}
                onChange={(e) => setLearningRate(parseFloat(e.target.value || "0.1"))}
                className="mt-1 w-24 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </>
        )}

        <button
          onClick={run}
          disabled={busy}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
        >
          {busy ? "Treinando…" : "Treinar + prever"}
        </button>
        <button
          onClick={runAll}
          disabled={busy}
          className="rounded-md border border-slate-900 px-3 py-1.5 text-slate-900 hover:bg-slate-900 hover:text-white disabled:opacity-50 dark:border-slate-100 dark:text-slate-100 dark:hover:bg-slate-100 dark:hover:text-slate-900"
        >
          Treinar os 3 modelos
        </button>
        {busy ? <LoadingPill>Treinando modelo…</LoadingPill> : null}
      </div>

      <ErrorBanner error={error} />

      {matrix ? <ClassBalanceInsight labels={matrix.labels} /> : null}
      {trainR && trainR.accuracy > 0.999 ? (
        <DataContext title="Atenção: acurácia muito alta no treino">
          O modelo acertou ≥99.9% dos exemplos vistos. Sem holdout não dá pra distinguir
          aprendizado real de memorização. Em modelos com muitas árvores (XGBoost) ou com C grande
          (SVM/LogReg), 100% no treino é esperado e <strong>não</strong> reflete generalização.
          Avalie em conjunto de teste separado antes de confiar.
        </DataContext>
      ) : null}

      <RunsStatus runs={runs} allDone={allThreeDone} />


      {trainR ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Modelo" value={trainR.model} />
            <Metric label="Acurácia (treino)" value={`${(trainR.accuracy * 100).toFixed(1)}%`} />
            <Metric
              label="Classes"
              value={String(trainR.classes.length)}
              hint={trainR.classes.join(" · ")}
            />
          </div>

          {confusion ? <ConfusionMatrix classes={confusion.classes} mat={confusion.mat} /> : null}

          {importanceData ? <FeatureImportance items={importanceData} /> : null}

          {pcaR && pcaR.X_proj[0]?.length >= 2 ? (
            <BoundaryScatter
              pcaProj={pcaR.X_proj}
              labels={matrix?.labels ?? []}
              classes={trainR.classes}
              linearBoundaries={linearBoundaries2D}
              gridResp={grid}
              highlightedIdx={trainR.support_vectors_idx ?? undefined}
            />
          ) : null}
        </div>
      ) : (
        <EmptyHint>Escolha o modelo e clique em <strong>Treinar + prever</strong>.</EmptyHint>
      )}
    </>
  );
}

function BoundaryScatter({
  pcaProj,
  labels,
  classes,
  linearBoundaries,
  gridResp,
  highlightedIdx,
}: {
  pcaProj: number[][];
  labels: (string | null)[];
  classes: string[];
  linearBoundaries?: { w: [number, number]; b: number }[];
  gridResp: BoundaryGridResponse | null;
  highlightedIdx?: number[];
}) {
  // Se temos grid (contour) → usar Plot com heatmap+scatter
  if (gridResp) {
    const xs = linspace(gridResp.x_range[0], gridResp.x_range[1], gridResp.grid);
    const ys = linspace(gridResp.y_range[0], gridResp.y_range[1], gridResp.grid);
    const colorscale = classes.map((c, i) => [
      i / Math.max(1, classes.length - 1),
      hexToRgba(colorForClass(c, classes), 0.32),
    ]) as Array<[number, string]>;

    const scatterTraces = classes.map((c) => {
      const xsP: number[] = [];
      const ysP: number[] = [];
      pcaProj.forEach((row, i) => {
        if (labels[i] === c) {
          xsP.push(row[0]);
          ysP.push(row[1]);
        }
      });
      return {
        type: "scatter" as const,
        mode: "markers" as const,
        name: c,
        x: xsP,
        y: ysP,
        marker: { size: 9, color: colorForClass(c, classes), line: { color: "#ffffff", width: 1 } },
      };
    });

    return (
      <Plot
        data={[
          {
            type: "heatmap",
            x: xs,
            y: ys,
            z: gridResp.Z,
            colorscale,
            showscale: false,
            zsmooth: false,
            hoverinfo: "skip",
          },
          ...scatterTraces,
        ] as never}
        layout={{
          title: { text: "Fronteira de decisão no plano PC1 × PC2 (contour por classe)" },
          autosize: true,
          height: 520,
          margin: { l: 60, r: 30, t: 50, b: 50 },
          xaxis: { title: { text: "PC1" }, range: gridResp.x_range, zeroline: true },
          yaxis: { title: { text: "PC2" }, range: gridResp.y_range, zeroline: true, scaleanchor: "x" },
        }}
        useResizeHandler
        style={{ width: "100%" }}
        config={{ displayModeBar: false, responsive: true }}
      />
    );
  }

  // Modo linear sem grid: reusa ScatterProjection
  return (
    <ScatterProjection
      X={pcaProj.map((r) => [r[0], r[1]])}
      labels={labels}
      classes={classes}
      axisLabels={["PC1", "PC2"]}
      title="Fronteira de decisão projetada em PC1 × PC2"
      decisionBoundary={linearBoundaries}
      highlightedIdx={highlightedIdx}
    />
  );
}

function FeatureImportance({ items }: { items: { name: string; value: number }[] }) {
  const top = items.slice(0, 12);
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold">Importância das features</h2>
      <Plot
        data={[
          {
            type: "bar",
            orientation: "h",
            x: top.map((p) => p.value).reverse(),
            y: top.map((p) => p.name).reverse(),
            marker: { color: "#0891b2" },
            hovertemplate: "%{y}: %{x:.3f}<extra></extra>",
          },
        ]}
        layout={{
          height: Math.max(220, 28 * top.length + 60),
          margin: { l: 130, r: 30, t: 10, b: 40 },
          xaxis: { title: { text: "importância (soma=1)" } },
        }}
        useResizeHandler
        style={{ width: "100%" }}
        config={{ displayModeBar: false, responsive: true }}
      />
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-0.5 text-lg font-semibold">{value}</div>
      {hint ? <div className="mt-0.5 text-xs text-slate-500">{hint}</div> : null}
    </div>
  );
}

function ConfusionMatrix({ classes, mat }: { classes: string[]; mat: Record<string, Record<string, number>> }) {
  const max = Math.max(1, ...classes.flatMap((c) => classes.map((p) => mat[c]?.[p] ?? 0)));
  return (
    <div className="overflow-x-auto rounded-md border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 font-semibold">Matriz de confusão</div>
      <table className="border-collapse">
        <thead>
          <tr>
            <th className="px-2 py-1 text-left text-slate-500">real \ pred</th>
            {classes.map((c) => (
              <th key={c} className="px-2 py-1 text-right">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classes.map((tc) => (
            <tr key={tc}>
              <td className="px-2 py-1 font-semibold">{tc}</td>
              {classes.map((pc) => {
                const v = mat[tc]?.[pc] ?? 0;
                const intensity = v / max;
                const correct = tc === pc;
                return (
                  <td
                    key={pc}
                    className="px-2 py-1 text-right font-mono"
                    style={{
                      background: correct
                        ? `rgba(16, 185, 129, ${0.1 + 0.5 * intensity})`
                        : v > 0
                        ? `rgba(220, 38, 38, ${0.1 + 0.5 * intensity})`
                        : undefined,
                    }}
                  >
                    {v}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function linspace(a: number, b: number, n: number): number[] {
  if (n <= 1) return [a];
  const step = (b - a) / (n - 1);
  return Array.from({ length: n }, (_, i) => a + i * step);
}

function ClassBalanceInsight({ labels }: { labels: (string | null)[] }) {
  const bal = classBalance(labels);
  if (!bal.minority || !bal.majority || bal.minority === bal.majority) return null;
  const skewed = bal.ratio >= 3;
  if (!skewed) return null;
  return (
    <DataContext title="Distribuição de classes desbalanceada">
      Classe majoritária <code>{bal.majority}</code> ({bal.counts[bal.majority]}) é{" "}
      <strong>{bal.ratio.toFixed(1)}×</strong> maior que a minoritária <code>{bal.minority}</code> (
      {bal.counts[bal.minority]}). Acurácia global pode enganar: um modelo &ldquo;preguiçoso&rdquo;
      prevendo sempre <code>{bal.majority}</code> já chuta{" "}
      {((bal.counts[bal.majority] / bal.total) * 100).toFixed(1)}% certo. Olhe a linha da
      minoritária na matriz de confusão e procure recall &gt; 0.
    </DataContext>
  );
}

function RunsStatus({
  runs,
  allDone,
}: {
  runs: Partial<Record<ModelKind, { train: { accuracy: number; model: string } }>>;
  allDone: boolean;
}) {
  const kinds: ModelKind[] = ["svm", "logreg", "xgboost"];
  const trained = kinds.filter((k) => runs[k]).length;
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-semibold">Modelos treinados nesta sessão</span>
        <span className="text-slate-500">{trained}/3</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {kinds.map((k) => {
          const r = runs[k];
          return (
            <div
              key={k}
              className={
                r
                  ? "rounded border border-emerald-300 bg-emerald-50 px-2 py-1 dark:border-emerald-900/60 dark:bg-emerald-950/30"
                  : "rounded border border-dashed border-slate-300 px-2 py-1 dark:border-slate-700"
              }
            >
              <div className="font-mono uppercase">{k}</div>
              <div className="text-slate-600 dark:text-slate-400">
                {r ? `acc ${(r.train.accuracy * 100).toFixed(1)}%` : "pendente"}
              </div>
            </div>
          );
        })}
      </div>
      {allDone ? (
        <div className="mt-3">
          <Link
            href="/mapa"
            className="inline-block rounded-md bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700"
          >
            Ver comparativo no mapa →
          </Link>
        </div>
      ) : (
        <div className="mt-2 text-slate-500">
          Treine os 3 (ou clique em &ldquo;Treinar os 3 modelos&rdquo;) para liberar o mapa
          comparativo.
        </div>
      )}
    </div>
  );
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
