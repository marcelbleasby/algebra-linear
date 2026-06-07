"use client";

import Plot from "./Plot";

type Props = {
  X: number[][];
  featureNames: string[];
  ids?: string[];
  title?: string;
};

export function MatrixView({ X, featureNames, ids, title }: Props) {
  if (X.length === 0) return null;
  const rowLabels = ids ?? X.map((_, i) => `row ${i}`);
  return (
    <Plot
      data={[
        {
          type: "heatmap",
          z: X,
          x: featureNames,
          y: rowLabels,
          colorscale: "Viridis",
          showscale: true,
          hovertemplate: "%{y} · %{x}<br>valor: %{z:.3f}<extra></extra>",
        },
      ]}
      layout={{
        title: { text: title ?? "Matriz X" },
        autosize: true,
        height: Math.min(600, 80 + rowLabels.length * 22),
        margin: { l: 80, r: 30, t: 50, b: 100 },
        xaxis: { tickangle: -40 },
      }}
      useResizeHandler
      style={{ width: "100%" }}
      config={{ displayModeBar: false, responsive: true }}
    />
  );
}
