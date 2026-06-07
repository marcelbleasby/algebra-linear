from __future__ import annotations

from fastapi import APIRouter

from ..schemas import MatrixResponse
from ..store import get_session

router = APIRouter()


@router.get("/session/{sid}/matrix", response_model=MatrixResponse)
def matrix(sid: str):
    s = get_session(sid)
    return MatrixResponse(
        X=s.X.tolist(),
        feature_names=s.feature_names,
        labels=s.labels,
        ids=s.ids,
    )
