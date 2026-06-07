from __future__ import annotations

from fastapi import APIRouter

from ..core.linalg import standardize
from ..schemas import StandardizeResponse
from ..store import get_session

router = APIRouter()


@router.post("/session/{sid}/standardize", response_model=StandardizeResponse)
def do_standardize(sid: str):
    s = get_session(sid)
    r = standardize(s.X)
    s.X_std = r.X_std
    s.mean = r.mean
    s.scale = r.scale
    return StandardizeResponse(
        X_std=r.X_std.tolist(),
        mean=r.mean.tolist(),
        scale=r.scale.tolist(),
    )
