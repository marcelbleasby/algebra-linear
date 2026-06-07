from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app

FIXTURE = Path(__file__).parent / "fixtures" / "sample.kml"
client = TestClient(app)


def _upload() -> str:
    with FIXTURE.open("rb") as f:
        r = client.post("/api/upload", files={"file": ("sample.kml", f, "application/vnd.google-earth.kml+xml")})
    assert r.status_code == 200, r.text
    return r.json()["session_id"]


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_upload_returns_session():
    body = client.post(
        "/api/upload",
        files={"file": ("sample.kml", FIXTURE.read_bytes(), "application/vnd.google-earth.kml+xml")},
    ).json()
    assert body["n_objects"] == 9
    assert body["has_labels"] is True
    assert len(body["geojson"]["features"]) == 9


def test_full_pipeline():
    sid = _upload()
    m = client.get(f"/api/session/{sid}/matrix").json()
    assert len(m["X"]) == 9
    std = client.post(f"/api/session/{sid}/standardize").json()
    assert len(std["X_std"]) == 9
    pca = client.post(f"/api/session/{sid}/pca", json={"k": 2}).json()
    assert len(pca["X_proj"][0]) == 2
    svd = client.post(f"/api/session/{sid}/svd", json={"k": 2}).json()
    assert len(svd["S"]) == 2
    lda = client.post(f"/api/session/{sid}/lda", json={}).json()
    assert len(lda["classes"]) == 3
    train = client.post(f"/api/session/{sid}/train", json={"model": "logreg"}).json()
    assert train["accuracy"] >= 0.99  # fixture quase trivialmente separável
    pred = client.post(f"/api/session/{sid}/predict").json()
    assert len(pred["predictions"]) == 9
