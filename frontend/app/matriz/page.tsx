"use client";

import { useEffect, useMemo } from "react";

import { getMatrix } from "@/lib/api";
import { useApp } from "@/lib/store";
import { MatrixView } from "@/components/MatrixView";
import { StepNarrative } from "@/components/StepNarrative";
import { EmptyHint, LoadingPill } from "@/components/Feedback";
import { Term } from "@/components/Term";
import { DataContext } from "@/components/DataContext";
import { bboxStats, featureStats } from "@/lib/dataInsights";

export default function MatrizPage() {
  const sessionId = useApp((s) => s.sessionId);
  const matrix = useApp((s) => s.matrix);
  const setMatrix = useApp((s) => s.setMatrix);

  useEffect(() => {
    if (!sessionId || matrix) return;
    getMatrix(sessionId).then(setMatrix).catch(console.error);
  }, [sessionId, matrix, setMatrix]);

  const insights = useMemo(() => {
    if (!matrix) return null;
    const stats = featureStats(matrix.X, matrix.feature_names);
    const constant = stats.filter((s) => s.isConstant);
    const active = stats.filter((s) => !s.isConstant);
    const lonIdx = matrix.feature_names.indexOf("centroid_lon");
    const latIdx = matrix.feature_names.indexOf("centroid_lat");
    const bbox = bboxStats(matrix.X, lonIdx, latIdx);
    const widest = [...active].sort((a, b) => b.range - a.range)[0];
    const narrowest = [...active].sort((a, b) => a.range - b.range)[0];
    const scaleRatio = widest && narrowest && narrowest.range > 0 ? widest.range / narrowest.range : null;
    return { stats, constant, active, bbox, widest, narrowest, scaleRatio };
  }, [matrix]);

  if (!sessionId) {
    return <EmptyHint>Carregue um KML/KMZ primeiro na etapa <strong>Upload</strong>.</EmptyHint>;
  }
  if (!matrix) {
    return <LoadingPill>Carregando matriz…</LoadingPill>;
  }

  const labelCount = matrix.labels.filter((l) => l !== null).length;

  return (
    <>
      <header>
        <h1 className="text-xl font-bold">Matriz de features X</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {matrix.X.length} linhas (objetos) × {matrix.feature_names.length} colunas (features).{" "}
          {labelCount} placemarks com rótulo.
        </p>
      </header>

      {insights ? (
        <DataContext title="Sobre seu X">
          <ul className="space-y-1.5">
            <li>
              <strong>{insights.active.length}</strong> de {matrix.feature_names.length} features
              têm variância &gt; 0.{" "}
              {insights.constant.length > 0 ? (
                <>
                  As demais (
                  <span className="font-mono text-xs">
                    {insights.constant.map((c) => c.name).join(", ")}
                  </span>
                  ) são <strong>constantes</strong> neste arquivo — passam zero informação ao modelo.
                  É o que acontece quando o KML só tem Points: features de linha/polígono ficam
                  zeradas.
                </>
              ) : null}
            </li>
            {insights.scaleRatio && insights.widest && insights.narrowest ? (
              <li>
                Maior range: <code className="font-mono">{insights.widest.name}</code> varia em{" "}
                {insights.widest.range.toExponential(2)}. Menor range:{" "}
                <code className="font-mono">{insights.narrowest.name}</code> varia em{" "}
                {insights.narrowest.range.toExponential(2)}. Razão ≈{" "}
                <strong>{insights.scaleRatio.toExponential(1)}×</strong> — sem padronização, a
                coluna de maior escala domina todas as distâncias.
              </li>
            ) : null}
            {insights.bbox ? (
              <li>
                Bounding box dos pontos: latitude varia <strong>{insights.bbox.latM.toFixed(0)} m</strong>,
                longitude varia <strong>{insights.bbox.lonM.toFixed(0)} m</strong>. Ou seja, todo
                o dataset cabe numa região de ~{Math.max(insights.bbox.latM, insights.bbox.lonM).toFixed(0)} m
                de raio.
              </li>
            ) : null}
          </ul>
        </DataContext>
      ) : null}

      <StepNarrative
        title="Linha = objeto, coluna = feature"
        formula="X \in \mathbb{R}^{n \times d}, \quad X_{i,j} = \text{feature } j \text{ do objeto } i"
        intuition={
          <>
            Cada placemark do KML virou um <Term slug="vetor" /> com {matrix.feature_names.length}{" "}
            entradas. Empilhando os {matrix.X.length} vetores em linhas obtemos a{" "}
            <Term slug="matriz" /> X. Toda a álgebra linear daqui em diante opera sobre essa tabela.
          </>
        }
        example={
          <>
            Imagine 3 polígonos com áreas 100, 250 e 80 m² e perímetros 40, 70, 36 m. A matriz é
            X = [[100, 40], [250, 70], [80, 36]] — colunas em escalas distintas, motivando padronização.
          </>
        }
        readHint={
          <>
            No heatmap, colunas em escalas grandes &ldquo;explodem&rdquo; o range de cor (uma cor
            dominante). Colunas zeradas aparecem uniformes. Hover em uma célula mostra o valor.
          </>
        }
      />

      <MatrixView X={matrix.X} featureNames={matrix.feature_names} ids={matrix.ids} title="X (bruto)" />
    </>
  );
}
