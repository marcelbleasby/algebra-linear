import type {
  BoundaryGridResponse,
  LDAResponse,
  MatrixResponse,
  PCAResponse,
  PredictResponse,
  StandardizeResponse,
  SVDResponse,
  TrainResponse,
  UploadResponse,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function jsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  return (await res.json()) as T;
}

export async function uploadFile(file: File): Promise<UploadResponse> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`${BASE}/api/upload`, { method: "POST", body: fd });
  return jsonOrThrow<UploadResponse>(res);
}

export async function getMatrix(sid: string): Promise<MatrixResponse> {
  return jsonOrThrow(await fetch(`${BASE}/api/session/${sid}/matrix`));
}

export async function standardize(sid: string): Promise<StandardizeResponse> {
  return jsonOrThrow(
    await fetch(`${BASE}/api/session/${sid}/standardize`, { method: "POST" }),
  );
}

export async function pca(
  sid: string,
  k = 2,
  useStandardized = true,
): Promise<PCAResponse> {
  return jsonOrThrow(
    await fetch(`${BASE}/api/session/${sid}/pca`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ k, use_standardized: useStandardized }),
    }),
  );
}

export async function svd(
  sid: string,
  k = 2,
  useStandardized = true,
): Promise<SVDResponse> {
  return jsonOrThrow(
    await fetch(`${BASE}/api/session/${sid}/svd`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ k, use_standardized: useStandardized }),
    }),
  );
}

export async function lda(
  sid: string,
  k = 2,
  useStandardized = true,
): Promise<LDAResponse> {
  return jsonOrThrow(
    await fetch(`${BASE}/api/session/${sid}/lda`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ k, use_standardized: useStandardized }),
    }),
  );
}

export type TrainParams = {
  model: "svm" | "logreg" | "xgboost";
  C?: number;
  useStandardized?: boolean;
  n_estimators?: number;
  max_depth?: number;
  learning_rate?: number;
};

export async function train(sid: string, params: TrainParams): Promise<TrainResponse> {
  const body = {
    model: params.model,
    C: params.C ?? 1.0,
    use_standardized: params.useStandardized ?? true,
    n_estimators: params.n_estimators ?? 200,
    max_depth: params.max_depth ?? 4,
    learning_rate: params.learning_rate ?? 0.1,
  };
  return jsonOrThrow(
    await fetch(`${BASE}/api/session/${sid}/train`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

export async function predict(sid: string): Promise<PredictResponse> {
  return jsonOrThrow(
    await fetch(`${BASE}/api/session/${sid}/predict`, { method: "POST" }),
  );
}

export async function boundaryGrid(
  sid: string,
  grid = 60,
  pad = 0.4,
): Promise<BoundaryGridResponse> {
  return jsonOrThrow(
    await fetch(`${BASE}/api/session/${sid}/boundary_grid`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ grid, pad }),
    }),
  );
}
