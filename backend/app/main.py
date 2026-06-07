from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes import classify, features, preprocess, reduce, upload

app = FastAPI(title="Álgebra Linear KML/KMZ", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api")
app.include_router(features.router, prefix="/api")
app.include_router(preprocess.router, prefix="/api")
app.include_router(reduce.router, prefix="/api")
app.include_router(classify.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok"}
