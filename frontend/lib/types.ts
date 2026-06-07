export type GeoJSONFeature = {
  type: "Feature";
  id: string;
  geometry:
    | { type: "Point"; coordinates: [number, number] }
    | { type: "LineString"; coordinates: [number, number][] }
    | { type: "Polygon"; coordinates: [number, number][][] };
  properties: Record<string, unknown>;
};

export type GeoJSONFC = {
  type: "FeatureCollection";
  features: GeoJSONFeature[];
};

export type UploadResponse = {
  session_id: string;
  n_objects: number;
  feature_names: string[];
  has_labels: boolean;
  geojson: GeoJSONFC;
};

export type MatrixResponse = {
  X: number[][];
  feature_names: string[];
  labels: (string | null)[];
  ids: string[];
};

export type StandardizeResponse = {
  X_std: number[][];
  mean: number[];
  scale: number[];
};

export type PCAResponse = {
  components: number[][];
  explained_variance: number[];
  explained_variance_ratio: number[];
  mean: number[];
  covariance: number[][];
  X_proj: number[][];
};

export type SVDResponse = {
  U: number[][];
  S: number[];
  Vt: number[][];
  reconstruction_error: number;
};

export type LDAResponse = {
  scalings: number[][];
  X_proj: number[][];
  classes: string[];
  class_means: Record<string, number[]>;
};

export type TrainResponse = {
  model: string;
  classes: string[];
  weights: number[][];
  bias: number[];
  accuracy: number;
  is_linear: boolean;
  support_vectors_idx: number[] | null;
  feature_importances: number[] | null;
  feature_names: string[] | null;
};

export type BoundaryGridResponse = {
  x_range: [number, number];
  y_range: [number, number];
  grid: number;
  classes: string[];
  Z: number[][];
  proba_max: number[][] | null;
};

export type PredictResponse = {
  ids: string[];
  predictions: string[];
  proba: number[][] | null;
  classes: string[];
};
