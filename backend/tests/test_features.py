import math
from pathlib import Path

from app.core.features import (
    build_matrix,
    haversine_m,
    line_length_m,
    polygon_area_m2,
    polygon_perimeter_m,
    sinuosity,
)
from app.core.kml_parser import Placemark, parse_kml_bytes

FIXTURE = Path(__file__).parent / "fixtures" / "sample.kml"


def test_haversine_known_distance():
    # ~1 grau de longitude no equador ≈ 111_195 m
    d = haversine_m((0.0, 0.0), (1.0, 0.0))
    assert abs(d - 111_195) < 200


def test_line_length_straight_segment():
    coords = [(0.0, 0.0), (1.0, 0.0)]
    assert abs(line_length_m(coords) - haversine_m(*coords)) < 1e-6


def test_polygon_area_small_square_meters():
    # quadrado de ~111 km x 111 km no equador
    coords = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    area = polygon_area_m2(coords)
    # ordem de grandeza: ~12.3 bilhões m²
    assert 1.0e10 < area < 1.6e10


def test_polygon_perimeter_square():
    coords = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    perim = polygon_perimeter_m(coords)
    # 4 lados × 111_195
    assert abs(perim - 4 * 111_195) / perim < 0.01


def test_sinuosity_straight_is_one():
    coords = [(0.0, 0.0), (1.0, 0.0)]
    assert abs(sinuosity(coords) - 1.0) < 1e-9


def test_sinuosity_zigzag_greater_than_one():
    coords = [(0.0, 0.0), (0.5, 0.5), (1.0, 0.0)]
    assert sinuosity(coords) > 1.0


def test_build_matrix_dimensions():
    pms = parse_kml_bytes(FIXTURE.read_bytes())
    X, names, labels, ids = build_matrix(pms)
    assert len(X) == len(pms)
    assert all(len(row) == len(names) for row in X)
    assert len(labels) == len(pms)
    assert len(ids) == len(pms)
    assert set(labels) == {"poste", "rota", "terreno"}


def test_point_features_flagged():
    pm = Placemark(id="x", geom_type="Point", coords=[(0.0, 0.0)])
    from app.core.features import features_for

    f = features_for(pm)
    assert f["is_point"] == 1.0
    assert f["is_line"] == 0.0
    assert f["is_polygon"] == 0.0


def test_polygon_compactness_circle_ish():
    # quadrado: 4πA/P² ≈ π/4 ≈ 0.785
    coords = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    area = polygon_area_m2(coords)
    perim = polygon_perimeter_m(coords)
    compactness = 4 * math.pi * area / (perim**2)
    assert 0.75 < compactness < 0.80
