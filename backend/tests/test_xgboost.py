from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app

FIXTURE = Path(__file__).parent / "fixtures" / "sample.kml"
client = TestClient(app)


def _upload() -> str:
    r = client.post(
        "/api/upload",
        files={"file": ("sample.kml", FIXTURE.read_bytes(), "application/vnd.google-earth.kml+xml")},
    )
    return r.json()["session_id"]


def test_xgboost_train_predict():
    sid = _upload()
    client.post(f"/api/session/{sid}/standardize")
    r = client.post(
        f"/api/session/{sid}/train",
        json={"model": "xgboost", "n_estimators": 50, "max_depth": 3},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["model"] == "xgboost"
    assert body["is_linear"] is False
    assert body["accuracy"] >= 0.99
    assert body["feature_importances"] is not None
    assert len(body["feature_importances"]) == len(body["feature_names"])

    pred = client.post(f"/api/session/{sid}/predict").json()
    assert len(pred["predictions"]) == 9
    assert set(pred["predictions"]) == {"poste", "rota", "terreno"}


def test_boundary_grid_after_xgboost():
    sid = _upload()
    client.post(f"/api/session/{sid}/standardize")
    client.post(f"/api/session/{sid}/train", json={"model": "xgboost", "n_estimators": 50})
    r = client.post(f"/api/session/{sid}/boundary_grid", json={"grid": 30, "pad": 0.3})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["grid"] == 30
    assert len(body["Z"]) == 30
    assert len(body["Z"][0]) == 30
    assert set(c for row in body["Z"] for c in row).issubset(set(range(len(body["classes"]))))


def test_boundary_grid_after_svm():
    sid = _upload()
    client.post(f"/api/session/{sid}/standardize")
    client.post(f"/api/session/{sid}/train", json={"model": "svm"})
    r = client.post(f"/api/session/{sid}/boundary_grid", json={"grid": 20})
    assert r.status_code == 200, r.text
    assert r.json()["grid"] == 20
