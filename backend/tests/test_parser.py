import io
import zipfile
from pathlib import Path

import pytest

from app.core.kml_parser import parse_any, parse_kml_bytes, parse_kmz_bytes

FIXTURE = Path(__file__).parent / "fixtures" / "sample.kml"


def test_parse_kml_finds_all_placemarks():
    data = FIXTURE.read_bytes()
    pms = parse_kml_bytes(data)
    assert len(pms) == 9
    kinds = {pm.geom_type for pm in pms}
    assert kinds == {"Point", "LineString", "Polygon"}


def test_parse_kml_extracts_class_extended_data():
    pms = parse_kml_bytes(FIXTURE.read_bytes())
    classes = {pm.extended.get("class") for pm in pms}
    assert classes == {"poste", "rota", "terreno"}


def test_parse_kml_extracts_folder():
    pms = parse_kml_bytes(FIXTURE.read_bytes())
    folders = {pm.folder for pm in pms}
    assert folders == {"postes", "rotas", "terrenos"}


def test_parse_kmz_roundtrip(tmp_path):
    kml_bytes = FIXTURE.read_bytes()
    kmz_path = tmp_path / "sample.kmz"
    with zipfile.ZipFile(kmz_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("doc.kml", kml_bytes)
    pms = parse_kmz_bytes(kmz_path.read_bytes())
    assert len(pms) == 9


def test_parse_any_dispatch_by_magic_bytes(tmp_path):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("doc.kml", FIXTURE.read_bytes())
    pms = parse_any("noext", buf.getvalue())
    assert len(pms) == 9


def test_kmz_without_kml_raises():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("other.txt", b"nope")
    with pytest.raises(ValueError):
        parse_kmz_bytes(buf.getvalue())
