"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useApp, type ModelKind } from "@/lib/store";
import { MapView } from "@/components/MapView";
import { EmptyHint } from "@/components/Feedback";
import { StepNarrative } from "@/components/StepNarrative";
import { FinalThoughts } from "@/components/FinalThoughts";
import { colorForClass } from "@/lib/utils";

const KINDS: ModelKind[] = ["svm", "logreg", "xgboost"];
const LABEL: Record<ModelKind, string> = {
  svm: "SVM linear",
  logreg: "LogReg",
  xgboost: "XGBoost",
};

export default function MapaPage() {
  const sessionId = useApp((s) => s.sessionId);
  const geojson = useApp((s) => s.geojson);
  const matrix = useApp((s) => s.matrix);
  const runs = useApp((s) => s.runs);
  const [selected, setSelected] = useState<string | null>(null);

  if (!sessionId || !geojson) {
    return <EmptyHint>Carregue um arquivo primeiro.</EmptyHint>;
  }

  const trained = KINDS.filter((k) => runs[k]);
  const allThree = trained.length === 3;

  if (!allThree) {
    return (
      <>
        <header>
          <h1 className="text-xl font-bold">Mapa comparativo</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Treine SVM, LogReg e XGBoost para liberar a comparação visual.
          </p>
        </header>
        <div className="rounded-md border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 font-semibold">Status</div>
          <div className="grid grid-cols-3 gap-3">
            {KINDS.map((k) => (
              <div
                key={k}
                className={
                  runs[k]
                    ? "rounded border border-emerald-300 bg-emerald-50 p-3 text-center dark:border-emerald-900/60 dark:bg-emerald-950/30"
                    : "rounded border border-dashed border-slate-300 p-3 text-center dark:border-slate-700"
                }
              >
                <div className="font-semibold">{LABEL[k]}</div>
                <div className="mt-1 text-xs text-slate-500">
                  {runs[k]
                    ? `acc ${(runs[k]!.train.accuracy * 100).toFixed(1)}%`
                    : "pendente"}
                </div>
              </div>
            ))}
          </div>
          <Link
            href="/classificar"
            className="mt-4 inline-block rounded-md bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900"
          >
            Ir para Classificar →
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <header>
        <h1 className="text-xl font-bold">Mapa comparativo dos 3 modelos</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Mesmo dataset, três classificadores. Cores = classe predita por cada modelo.
        </p>
      </header>

      <StepNarrative
        title="Como comparar"
        intuition={
          <>
            SVM e LogReg traçam fronteiras lineares no espaço d-dim — costumam concordar entre si.
            XGBoost soma árvores e captura interações não-lineares: cores mudam onde o modelo
            achou padrões que linhas retas não pegam.
          </>
        }
        readHint={
          <>
            Procure regiões onde os 3 mapas <strong>concordam</strong> (alta confiança) e
            <strong> regiões de discordância</strong> (modelos divergem — geralmente fronteira de
            classe ou outliers). A tabela abaixo quantifica acurácia e divergências par-a-par.
          </>
        }
      />

      <ComparisonTable runs={runs} matrix={matrix} />

      <div className="grid gap-4 lg:grid-cols-3">
        {KINDS.map((kind) => {
          const r = runs[kind]!;
          const classByFeatureId: Record<string, string> = {};
          r.predictions.ids.forEach((id, i) => {
            classByFeatureId[id] = r.predictions.predictions[i];
          });
          const wrongIds = new Set<string>();
          if (matrix) {
            matrix.ids.forEach((id, i) => {
              const true_ = matrix.labels[i];
              const pred = classByFeatureId[id];
              if (true_ && pred && true_ !== pred) wrongIds.add(id);
            });
          }
          return (
            <ModelMapCard
              key={kind}
              kind={kind}
              acc={r.train.accuracy}
              wrong={wrongIds.size}
              n={r.predictions.ids.length}
              classByFeatureId={classByFeatureId}
              classes={r.predictions.classes}
              geojson={geojson}
              onClick={setSelected}
            />
          );
        })}
      </div>

      {selected ? (
        <div className="rounded-md border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-1 font-semibold">placemark {selected}</div>
          {matrix ? (
            <div>
              rótulo real: <strong>{matrix.labels[matrix.ids.indexOf(selected)] ?? "—"}</strong>
            </div>
          ) : null}
          <div className="mt-1 grid grid-cols-3 gap-2">
            {KINDS.map((k) => {
              const r = runs[k]!;
              const idx = r.predictions.ids.indexOf(selected);
              const pred = idx >= 0 ? r.predictions.predictions[idx] : "—";
              const proba = idx >= 0 ? r.predictions.proba?.[idx] : null;
              const maxP = proba ? Math.max(...proba) : null;
              return (
                <div key={k} className="rounded border border-slate-200 p-2 dark:border-slate-800">
                  <div className="text-xs uppercase text-slate-500">{LABEL[k]}</div>
                  <div className="font-semibold">{pred}</div>
                  {maxP !== null ? (
                    <div className="text-xs text-slate-500">conf {(maxP * 100).toFixed(1)}%</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <ClassLegend
        classes={Array.from(new Set(KINDS.flatMap((k) => runs[k]!.predictions.classes))).sort()}
      />

      <FinalThoughts runs={runs} matrix={matrix} />
    </>
  );
}

function ModelMapCard({
  kind,
  acc,
  wrong,
  n,
  classByFeatureId,
  classes,
  geojson,
  onClick,
}: {
  kind: ModelKind;
  acc: number;
  wrong: number;
  n: number;
  classByFeatureId: Record<string, string>;
  classes: string[];
  geojson: import("@/lib/types").GeoJSONFC;
  onClick: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
        <div className="font-semibold">{LABEL[kind]}</div>
        <div className="text-xs text-slate-500">
          acc <span className="font-mono text-slate-900 dark:text-slate-100">{(acc * 100).toFixed(1)}%</span>
          {wrong > 0 ? <span className="ml-2">· {wrong}/{n} erros</span> : null}
        </div>
      </div>
      <MapView
        geojson={geojson}
        classByFeatureId={classByFeatureId}
        classes={classes}
        onClickFeature={onClick}
        height={360}
      />
    </div>
  );
}

function ComparisonTable({
  runs,
  matrix,
}: {
  runs: Partial<Record<ModelKind, import("@/lib/store").ModelRun>>;
  matrix: import("@/lib/types").MatrixResponse | null;
}) {
  const metrics = useMemo(() => {
    return KINDS.map((kind) => {
      const r = runs[kind]!;
      const acc = r.train.accuracy;
      let wrong = 0;
      if (matrix) {
        matrix.ids.forEach((id, i) => {
          const idx = r.predictions.ids.indexOf(id);
          const pred = r.predictions.predictions[idx];
          const true_ = matrix.labels[i];
          if (true_ && pred && true_ !== pred) wrong++;
        });
      }
      return { kind, acc, wrong };
    });
  }, [runs, matrix]);

  const pairwise = useMemo(() => {
    const out: { a: ModelKind; b: ModelKind; agree: number; disagree: number }[] = [];
    for (let i = 0; i < KINDS.length; i++) {
      for (let j = i + 1; j < KINDS.length; j++) {
        const ra = runs[KINDS[i]]!;
        const rb = runs[KINDS[j]]!;
        let agree = 0;
        ra.predictions.ids.forEach((id, idx) => {
          const jdx = rb.predictions.ids.indexOf(id);
          if (jdx >= 0 && ra.predictions.predictions[idx] === rb.predictions.predictions[jdx]) {
            agree++;
          }
        });
        const total = ra.predictions.ids.length;
        out.push({ a: KINDS[i], b: KINDS[j], agree, disagree: total - agree });
      }
    }
    return out;
  }, [runs]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-md border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 font-semibold">Acurácia por modelo</div>
        <table className="w-full">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th className="pb-1">modelo</th>
              <th className="pb-1">acc</th>
              <th className="pb-1">erros</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.kind} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1">{LABEL[m.kind]}</td>
                <td className="py-1 font-mono">{(m.acc * 100).toFixed(1)}%</td>
                <td className="py-1 font-mono">{m.wrong}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 font-semibold">Concordância par-a-par</div>
        <table className="w-full">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th className="pb-1">par</th>
              <th className="pb-1">concordam</th>
              <th className="pb-1">divergem</th>
            </tr>
          </thead>
          <tbody>
            {pairwise.map((p) => (
              <tr key={`${p.a}-${p.b}`} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1">
                  {LABEL[p.a]} × {LABEL[p.b]}
                </td>
                <td className="py-1 font-mono">{p.agree}</td>
                <td className="py-1 font-mono">{p.disagree}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ClassLegend({ classes }: { classes: string[] }) {
  if (classes.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      <span className="text-slate-500">classes:</span>
      {classes.map((c) => (
        <span key={c} className="flex items-center gap-1">
          <span
            className="inline-block size-3 rounded-sm"
            style={{ background: colorForClass(c, classes) }}
          />
          {c}
        </span>
      ))}
    </div>
  );
}
