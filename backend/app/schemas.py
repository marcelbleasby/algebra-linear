from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel


class UploadResponse(BaseModel):
    session_id: str
    n_objects: int
    feature_names: list[str]
    has_labels: bool
    geojson: dict[str, Any]  # FeatureCollection


class MatrixResponse(BaseModel):
    X: list[list[float]]
    feature_names: list[str]
    labels: list[str | None]
    ids: list[str]


class StandardizeResponse(BaseModel):
    X_std: list[list[float]]
    mean: list[float]
    scale: list[float]


class ReduceRequest(BaseModel):
    k: int | None = None
    use_standardized: bool = True


class PCAResponse(BaseModel):
    components: list[list[float]]
    explained_variance: list[float]
    explained_variance_ratio: list[float]
    mean: list[float]
    covariance: list[list[float]]
    X_proj: list[list[float]]


class SVDResponse(BaseModel):
    U: list[list[float]]
    S: list[float]
    Vt: list[list[float]]
    reconstruction_error: float


class LDARequest(BaseModel):
    k: int | None = None
    use_standardized: bool = True


class LDAResponse(BaseModel):
    scalings: list[list[float]]
    X_proj: list[list[float]]
    classes: list[str]
    class_means: dict[str, list[float]]


class TrainRequest(BaseModel):
    model: Literal["svm", "logreg", "xgboost"] = "svm"
    C: float = 1.0
    use_standardized: bool = True
    n_estimators: int = 200
    max_depth: int = 4
    learning_rate: float = 0.1


class TrainResponse(BaseModel):
    model: str
    classes: list[str]
    weights: list[list[float]]
    bias: list[float]
    accuracy: float
    is_linear: bool = True
    support_vectors_idx: list[int] | None = None
    feature_importances: list[float] | None = None
    feature_names: list[str] | None = None


class BoundaryGridRequest(BaseModel):
    grid: int = 60
    pad: float = 0.5  # margem em "desvios" do plano PCA


class BoundaryGridResponse(BaseModel):
    x_range: list[float]
    y_range: list[float]
    grid: int
    classes: list[str]
    Z: list[list[int]]  # índice da classe predita na grade (grid × grid)
    proba_max: list[list[float]] | None = None  # confiança máxima por célula


class PredictResponse(BaseModel):
    ids: list[str]
    predictions: list[str]
    proba: list[list[float]] | None = None
    classes: list[str]
