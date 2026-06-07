from __future__ import annotations

import numpy as np
from fastapi import APIRouter, HTTPException

from ..core.linalg import pca as pca_decomp
from ..core.models import predict, train
from ..schemas import (
    BoundaryGridRequest,
    BoundaryGridResponse,
    PredictResponse,
    TrainRequest,
    TrainResponse,
)
from ..store import get_session

router = APIRouter()


@router.post("/session/{sid}/train", response_model=TrainResponse)
def do_train(sid: str, body: TrainRequest):
    s = get_session(sid)
    y = [lbl for lbl in s.labels if lbl is not None]
    if len(set(y)) < 2 or len(y) != len(s.labels):
        raise HTTPException(status_code=400, detail="todos os placemarks precisam de label e ≥2 classes")
    X = s.X_std if body.use_standardized and s.X_std is not None else s.X
    r = train(
        X,
        s.labels,
        kind=body.model,  # type: ignore[arg-type]
        C=body.C,
        n_estimators=body.n_estimators,
        max_depth=body.max_depth,
        learning_rate=body.learning_rate,
    )
    s.last_train = r
    s.last_train_used_std = body.use_standardized
    return TrainResponse(
        model=r.model_kind,
        classes=r.classes,
        weights=r.weights.tolist(),
        bias=r.bias.tolist(),
        accuracy=r.accuracy,
        is_linear=r.is_linear,
        support_vectors_idx=r.support_vectors_idx,
        feature_importances=r.feature_importances.tolist() if r.feature_importances is not None else None,
        feature_names=s.feature_names,
    )


@router.post("/session/{sid}/boundary_grid", response_model=BoundaryGridResponse)
def do_boundary_grid(sid: str, body: BoundaryGridRequest):
    """Amostra grade no plano PC1×PC2 e classifica via último modelo treinado.

    Reconstrói pontos do plano para o espaço original via X_proj·V + μ (preenche
    dims fora do plano com a média). É aproximação, mas suficiente p/ contour 2D.
    """
    s = get_session(sid)
    if s.last_train is None:
        raise HTTPException(status_code=400, detail="treine um modelo antes de gerar o grid")
    X_base = s.X_std if s.last_train_used_std and s.X_std is not None else s.X

    p = pca_decomp(X_base, k=2)
    proj = p.X_proj  # (n, 2)
    x_min, x_max = float(proj[:, 0].min()), float(proj[:, 0].max())
    y_min, y_max = float(proj[:, 1].min()), float(proj[:, 1].max())
    span_x = x_max - x_min or 1.0
    span_y = y_max - y_min or 1.0
    x_min -= body.pad * span_x
    x_max += body.pad * span_x
    y_min -= body.pad * span_y
    y_max += body.pad * span_y

    g = max(10, min(120, int(body.grid)))
    xs = np.linspace(x_min, x_max, g)
    ys = np.linspace(y_min, y_max, g)
    XX, YY = np.meshgrid(xs, ys)
    pts2d = np.column_stack([XX.ravel(), YY.ravel()])  # (g*g, 2)

    # reconstrói no espaço original: x = mean + pts2d @ components (2,d)
    components = p.components  # (2, d)
    X_recon = p.mean + pts2d @ components

    preds, proba = predict(s.last_train, X_recon)
    class_to_idx = {c: i for i, c in enumerate(s.last_train.classes)}
    Z = np.array([class_to_idx[c] for c in preds]).reshape(g, g)
    proba_max = None
    if proba is not None:
        proba_max = proba.max(axis=1).reshape(g, g).tolist()

    return BoundaryGridResponse(
        x_range=[x_min, x_max],
        y_range=[y_min, y_max],
        grid=g,
        classes=s.last_train.classes,
        Z=Z.tolist(),
        proba_max=proba_max,
    )


@router.post("/session/{sid}/predict", response_model=PredictResponse)
def do_predict(sid: str):
    s = get_session(sid)
    if s.last_train is None:
        raise HTTPException(status_code=400, detail="treine um modelo antes de prever")
    X = s.X_std if s.last_train_used_std and s.X_std is not None else s.X
    preds, proba = predict(s.last_train, X)
    return PredictResponse(
        ids=s.ids,
        predictions=preds,
        proba=proba.tolist() if proba is not None else None,
        classes=s.last_train.classes,
    )
