from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..core.linalg import lda, pca, svd_truncated
from ..schemas import LDARequest, LDAResponse, PCAResponse, ReduceRequest, SVDResponse
from ..store import get_session

router = APIRouter()


def _select_X(s, use_standardized: bool):
    if use_standardized and s.X_std is not None:
        return s.X_std
    return s.X


@router.post("/session/{sid}/pca", response_model=PCAResponse)
def do_pca(sid: str, body: ReduceRequest):
    s = get_session(sid)
    X = _select_X(s, body.use_standardized)
    r = pca(X, k=body.k)
    return PCAResponse(
        components=r.components.tolist(),
        explained_variance=r.explained_variance.tolist(),
        explained_variance_ratio=r.explained_variance_ratio.tolist(),
        mean=r.mean.tolist(),
        covariance=r.covariance.tolist(),
        X_proj=r.X_proj.tolist(),
    )


@router.post("/session/{sid}/svd", response_model=SVDResponse)
def do_svd(sid: str, body: ReduceRequest):
    s = get_session(sid)
    X = _select_X(s, body.use_standardized)
    r = svd_truncated(X, k=body.k)
    return SVDResponse(
        U=r.U.tolist(),
        S=r.S.tolist(),
        Vt=r.Vt.tolist(),
        reconstruction_error=r.reconstruction_error,
    )


@router.post("/session/{sid}/lda", response_model=LDAResponse)
def do_lda(sid: str, body: LDARequest):
    s = get_session(sid)
    y = [lbl if lbl is not None else "_unlabeled" for lbl in s.labels]
    if len(set(y) - {"_unlabeled"}) < 2:
        raise HTTPException(status_code=400, detail="LDA requer pelo menos 2 classes rotuladas")
    X = _select_X(s, body.use_standardized)
    r = lda(X, y, k=body.k)
    return LDAResponse(
        scalings=r.scalings.tolist(),
        X_proj=r.X_proj.tolist(),
        classes=r.classes,
        class_means={c: v.tolist() for c, v in r.class_means.items()},
    )
