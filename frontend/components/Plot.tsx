"use client";

import dynamic from "next/dynamic";
import type { PlotParams } from "react-plotly.js";

const Plot = dynamic(
  async () => {
    const factory = (await import("react-plotly.js/factory")).default;
    const Plotly = await import("plotly.js-dist-min");
    return factory(Plotly as unknown as Parameters<typeof factory>[0]);
  },
  { ssr: false },
) as unknown as React.ComponentType<PlotParams>;

export default Plot;
