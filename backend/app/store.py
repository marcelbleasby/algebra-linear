"""Estado in-memory por sessão. Dev only — perde no restart."""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from typing import Any

import numpy as np

from .core.kml_parser import Placemark


@dataclass
class SessionState:
    id: str
    placemarks: list[Placemark]
    X: np.ndarray
    feature_names: list[str]
    labels: list[str | None]
    ids: list[str]
    X_std: np.ndarray | None = None
    mean: np.ndarray | None = None
    scale: np.ndarray | None = None
    last_train: Any = None  # core.models.TrainResult
    last_train_used_std: bool = True


_STORE: dict[str, SessionState] = {}


def create_session(
    placemarks: list[Placemark],
    X: np.ndarray,
    feature_names: list[str],
    labels: list[str | None],
    ids: list[str],
) -> SessionState:
    sid = uuid.uuid4().hex[:12]
    state = SessionState(
        id=sid,
        placemarks=placemarks,
        X=X,
        feature_names=feature_names,
        labels=labels,
        ids=ids,
    )
    _STORE[sid] = state
    return state


def get_session(sid: str) -> SessionState:
    if sid not in _STORE:
        from fastapi import HTTPException

        raise HTTPException(status_code=404, detail=f"sessão {sid} não encontrada")
    return _STORE[sid]
