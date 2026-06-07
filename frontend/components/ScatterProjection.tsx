"use client";

import { useMemo } from "react";

import { colorForClass } from "@/lib/utils";

import Plot from "./Plot";

type Props = {
  X: number[][]; // (n, 2)
  labels?: (string | null)[];
  classes?: string[];
  highlightedIdx?: number[];
  title?: string;
  axisLabels?: [string, string];
  decisionBoundary?: { w: [number, number]; b: number; color?: string }[];
};

export function ScatterProjection({
  X,
  labels,
  classes,
  highlightedIdx,
  title,
  axisLabels = ["dim 1", "dim 2"],
  decisionBoundary,
}: Props) {
  const traces = useMemo(() => {
    if (!labels || !classes || classes.length === 0) {
      return [
        {
          type: "scatter" as const,
          mode: "markers" as const,
          x: X.map((row) => row[0]),
          y: X.map((row) => row[1]),
          marker: { size: 9, color: "#2563eb", opacity: 0.85 },
        },
      ];
    }
    return classes.map((c) => {
      const xs: number[] = [];
      const ys: number[] = [];
      X.forEach((row, i) => {
        if (labels[i] === c) {
          xs.push(row[0]);
          ys.push(row[1]);
        }
      });
      return {
        type: "scatter" as const,
        mode: "markers" as const,
        name: c,
        x: xs,
        y: ys,
        marker: { size: 9, color: colorForClass(c, classes), opacity: 0.9 },
      };
    });
  }, [X, labels, classes]);

  const lineTraces = useMemo(() => {
    if (!decisionBoundary || X.length === 0) return [];
    const xs = X.map((r) => r[0]);
    const ys = X.map((r) => r[1]);
    const xmin = Math.min(...xs);
    const xmax = Math.max(...xs);
    const ymin = Math.min(...ys);
    const ymax = Math.max(...ys);
    return decisionBoundary.map((bd, i) => {
      const [w1, w2] = bd.w;
      const b = bd.b;
      // w1*x + w2*y + b = 0  =>  y = -(w1*x + b)/w2  (se w2≠0)
      let lineX: number[];
      let lineY: number[];
      if (Math.abs(w2) > 1e-9) {
        lineX = [xmin, xmax];
        lineY = lineX.map((x) => -(w1 * x + b) / w2);
      } else if (Math.abs(w1) > 1e-9) {
        const x0 = -b / w1;
        lineX = [x0, x0];
        lineY = [ymin, ymax];
      } else {
        return null;
      }
      return {
        type: "scatter" as const,
        mode: "lines" as const,
        x: lineX,
        y: lineY,
        line: { color: bd.color ?? "#0f172a", width: 2, dash: "dash" },
        name: `boundary ${i + 1}`,
        showlegend: false,
      };
    }).filter(Boolean) as object[];
  }, [decisionBoundary, X]);

  const highlightTrace = useMemo(() => {
    if (!highlightedIdx || highlightedIdx.length === 0) return null;
    return {
      type: "scatter" as const,
      mode: "markers" as const,
      x: highlightedIdx.map((i) => X[i]?.[0]).filter((v) => v !== undefined),
      y: highlightedIdx.map((i) => X[i]?.[1]).filter((v) => v !== undefined),
      marker: { size: 14, color: "rgba(15,23,42,0)", line: { color: "#0f172a", width: 2 } },
      name: "destacados",
      showlegend: false,
    };
  }, [highlightedIdx, X]);

  const data = [...traces, ...lineTraces];
  if (highlightTrace) data.push(highlightTrace);

  return (
    <Plot
      data={data as never}
      layout={{
        title: { text: title ?? "Projeção 2D" },
        autosize: true,
        height: 480,
        margin: { l: 60, r: 30, t: 50, b: 50 },
        xaxis: { title: { text: axisLabels[0] }, zeroline: true },
        yaxis: { title: { text: axisLabels[1] }, zeroline: true, scaleanchor: "x" },
      }}
      useResizeHandler
      style={{ width: "100%" }}
      config={{ displayModeBar: false, responsive: true }}
    />
  );
}
