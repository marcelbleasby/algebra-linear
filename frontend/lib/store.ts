import { create } from "zustand";

import type {
  GeoJSONFC,
  LDAResponse,
  MatrixResponse,
  PCAResponse,
  PredictResponse,
  StandardizeResponse,
  SVDResponse,
  TrainResponse,
} from "./types";

export type ModelKind = "svm" | "logreg" | "xgboost";

export type ModelRun = {
  train: TrainResponse;
  predictions: PredictResponse;
};

type AppState = {
  sessionId: string | null;
  geojson: GeoJSONFC | null;
  featureNames: string[];
  hasLabels: boolean;
  nObjects: number;

  matrix: MatrixResponse | null;
  standardized: StandardizeResponse | null;
  pca: PCAResponse | null;
  svd: SVDResponse | null;
  lda: LDAResponse | null;
  train: TrainResponse | null;
  predictions: PredictResponse | null;
  runs: Partial<Record<ModelKind, ModelRun>>;

  setUpload: (sid: string, geo: GeoJSONFC, names: string[], hasLabels: boolean, n: number) => void;
  setMatrix: (m: MatrixResponse) => void;
  setStandardized: (s: StandardizeResponse) => void;
  setPca: (p: PCAResponse) => void;
  setSvd: (s: SVDResponse) => void;
  setLda: (l: LDAResponse) => void;
  setTrain: (t: TrainResponse) => void;
  setPredictions: (p: PredictResponse) => void;
  saveRun: (kind: ModelKind, run: ModelRun) => void;
  reset: () => void;
};

export const useApp = create<AppState>((set) => ({
  sessionId: null,
  geojson: null,
  featureNames: [],
  hasLabels: false,
  nObjects: 0,
  matrix: null,
  standardized: null,
  pca: null,
  svd: null,
  lda: null,
  train: null,
  predictions: null,
  runs: {},
  setUpload: (sid, geo, names, hasLabels, n) =>
    set({
      sessionId: sid,
      geojson: geo,
      featureNames: names,
      hasLabels,
      nObjects: n,
      matrix: null,
      standardized: null,
      pca: null,
      svd: null,
      lda: null,
      train: null,
      predictions: null,
      runs: {},
    }),
  setMatrix: (m) => set({ matrix: m }),
  setStandardized: (s) => set({ standardized: s }),
  setPca: (p) => set({ pca: p }),
  setSvd: (s) => set({ svd: s }),
  setLda: (l) => set({ lda: l }),
  setTrain: (t) => set({ train: t }),
  setPredictions: (p) => set({ predictions: p }),
  saveRun: (kind, run) => set((s) => ({ runs: { ...s.runs, [kind]: run } })),
  reset: () =>
    set({
      sessionId: null,
      geojson: null,
      featureNames: [],
      hasLabels: false,
      nObjects: 0,
      matrix: null,
      standardized: null,
      pca: null,
      svd: null,
      lda: null,
      train: null,
      predictions: null,
      runs: {},
    }),
}));
