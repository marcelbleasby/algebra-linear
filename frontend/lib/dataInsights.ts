export type FeatureStat = {
  name: string;
  min: number;
  max: number;
  mean: number;
  variance: number;
  isConstant: boolean;
  range: number;
};

export function featureStats(X: number[][], names: string[]): FeatureStat[] {
  if (X.length === 0) return [];
  const d = names.length;
  const n = X.length;
  const out: FeatureStat[] = [];
  for (let j = 0; j < d; j++) {
    let mn = Infinity, mx = -Infinity, sum = 0;
    for (let i = 0; i < n; i++) {
      const v = X[i][j];
      if (v < mn) mn = v;
      if (v > mx) mx = v;
      sum += v;
    }
    const mean = sum / n;
    let varSum = 0;
    for (let i = 0; i < n; i++) varSum += (X[i][j] - mean) ** 2;
    const variance = varSum / Math.max(1, n - 1);
    const range = mx - mn;
    out.push({
      name: names[j],
      min: mn,
      max: mx,
      mean,
      variance,
      range,
      isConstant: variance < 1e-12,
    });
  }
  return out;
}

export function classBalance(labels: (string | null)[]): {
  counts: Record<string, number>;
  total: number;
  minority: string | null;
  majority: string | null;
  ratio: number; // majority / minority
} {
  const counts: Record<string, number> = {};
  let total = 0;
  labels.forEach((l) => {
    if (l) {
      counts[l] = (counts[l] ?? 0) + 1;
      total++;
    }
  });
  const entries = Object.entries(counts).sort((a, b) => a[1] - b[1]);
  const minority = entries[0]?.[0] ?? null;
  const majority = entries[entries.length - 1]?.[0] ?? null;
  const ratio =
    minority && majority && counts[minority] > 0
      ? counts[majority] / counts[minority]
      : 1;
  return { counts, total, minority, majority, ratio };
}

export function bboxStats(X: number[][], lonIdx: number, latIdx: number) {
  if (X.length === 0 || lonIdx < 0 || latIdx < 0) return null;
  let lonMin = Infinity, lonMax = -Infinity, latMin = Infinity, latMax = -Infinity;
  for (const row of X) {
    if (row[lonIdx] < lonMin) lonMin = row[lonIdx];
    if (row[lonIdx] > lonMax) lonMax = row[lonIdx];
    if (row[latIdx] < latMin) latMin = row[latIdx];
    if (row[latIdx] > latMax) latMax = row[latIdx];
  }
  const lonSpan = lonMax - lonMin;
  const latSpan = latMax - latMin;
  // ~111 km por grau na latitude; longitude varia c/ cos(lat)
  const meanLat = (latMin + latMax) / 2;
  const lonM = lonSpan * 111_320 * Math.cos((meanLat * Math.PI) / 180);
  const latM = latSpan * 110_540;
  return { lonMin, lonMax, latMin, latMax, lonM, latM };
}
