from __future__ import annotations

import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile

from ..core.features import build_matrix
from ..core.kml_parser import parse_any
from ..schemas import UploadResponse
from ..store import create_session

router = APIRouter()


@router.post("/upload", response_model=UploadResponse)
async def upload(file: UploadFile = File(...)):
    if file.filename is None:
        raise HTTPException(status_code=400, detail="filename obrigatório")
    data = await file.read()
    try:
        placemarks = parse_any(file.filename, data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"falha ao parsear: {e}") from e
    if not placemarks:
        raise HTTPException(status_code=400, detail="nenhum placemark encontrado")

    X_list, names, labels, ids = build_matrix(placemarks)
    X = np.array(X_list, dtype=float)
    state = create_session(placemarks, X, names, labels, ids)

    geojson = {
        "type": "FeatureCollection",
        "features": [pm.to_geojson_feature() for pm in placemarks],
    }
    has_labels = any(lbl is not None for lbl in labels)
    return UploadResponse(
        session_id=state.id,
        n_objects=len(placemarks),
        feature_names=names,
        has_labels=has_labels,
        geojson=geojson,
    )
