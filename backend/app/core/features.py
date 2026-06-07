"""Extração de features numéricas dos placemarks.

Convenção interna: ordem (lon, lat) nos coords (igual ao GeoJSON).
Métricas em metros usam haversine (raio médio da Terra).
"""

from __future__ import annotations

import math
from typing import Sequence

from .kml_parser import Placemark

EARTH_RADIUS_M = 6_371_008.8  # IUGG média

ALL_FEATURE_NAMES: list[str] = [
    "centroid_lon",
    "centroid_lat",
    "is_point",
    "is_line",
    "is_polygon",
    "n_vertices",
    "length_m",
    "area_m2",
    "perimeter_m",
    "compactness",
    "bearing_mean_deg",
    "sinuosity",
]


def haversine_m(p1: tuple[float, float], p2: tuple[float, float]) -> float:
    """Distância em metros entre dois pontos (lon, lat)."""
    lon1, lat1 = map(math.radians, p1)
    lon2, lat2 = map(math.radians, p2)
    dlon = lon2 - lon1
    dlat = lat2 - lat1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(math.sqrt(a))


def bearing_deg(p1: tuple[float, float], p2: tuple[float, float]) -> float:
    """Bearing inicial de p1→p2, em graus [0, 360)."""
    lon1, lat1 = map(math.radians, p1)
    lon2, lat2 = map(math.radians, p2)
    dlon = lon2 - lon1
    x = math.sin(dlon) * math.cos(lat2)
    y = math.cos(lat1) * math.sin(lat2) - math.sin(lat1) * math.cos(lat2) * math.cos(dlon)
    return (math.degrees(math.atan2(x, y)) + 360.0) % 360.0


def line_length_m(coords: Sequence[tuple[float, float]]) -> float:
    return sum(haversine_m(coords[i], coords[i + 1]) for i in range(len(coords) - 1))


def polygon_perimeter_m(coords: Sequence[tuple[float, float]]) -> float:
    n = len(coords)
    if n < 2:
        return 0.0
    closed = list(coords)
    if closed[0] != closed[-1]:
        closed = closed + [closed[0]]
    return line_length_m(closed)


def polygon_area_m2(coords: Sequence[tuple[float, float]]) -> float:
    """Área geodésica aproximada via projeção equirretangular local centrada no centroide.

    Boa o suficiente para fins didáticos em escala de talhão/lote.
    """
    n = len(coords)
    if n < 3:
        return 0.0
    closed = list(coords)
    if closed[0] != closed[-1]:
        closed = closed + [closed[0]]

    lat0 = sum(lat for _, lat in closed[:-1]) / (len(closed) - 1)
    lat0_rad = math.radians(lat0)
    cos_lat0 = math.cos(lat0_rad)

    def project(p: tuple[float, float]) -> tuple[float, float]:
        lon, lat = p
        x = math.radians(lon) * EARTH_RADIUS_M * cos_lat0
        y = math.radians(lat) * EARTH_RADIUS_M
        return x, y

    pts = [project(p) for p in closed]
    s = 0.0
    for i in range(len(pts) - 1):
        x1, y1 = pts[i]
        x2, y2 = pts[i + 1]
        s += x1 * y2 - x2 * y1
    return abs(s) / 2.0


def centroid(coords: Sequence[tuple[float, float]]) -> tuple[float, float]:
    n = len(coords)
    if n == 0:
        return (0.0, 0.0)
    lon = sum(c[0] for c in coords) / n
    lat = sum(c[1] for c in coords) / n
    return (lon, lat)


def mean_bearing_deg(coords: Sequence[tuple[float, float]]) -> float:
    """Média circular dos bearings entre segmentos consecutivos."""
    if len(coords) < 2:
        return 0.0
    sx = sy = 0.0
    for i in range(len(coords) - 1):
        b = math.radians(bearing_deg(coords[i], coords[i + 1]))
        sx += math.cos(b)
        sy += math.sin(b)
    return (math.degrees(math.atan2(sy, sx)) + 360.0) % 360.0


def sinuosity(coords: Sequence[tuple[float, float]]) -> float:
    """Razão comprimento_total / distância_extremos. 1.0 = reta, >1 = curvo."""
    if len(coords) < 2:
        return 0.0
    total = line_length_m(coords)
    chord = haversine_m(coords[0], coords[-1])
    if chord < 1e-9:
        return 0.0
    return total / chord


def features_for(pm: Placemark) -> dict[str, float]:
    cx, cy = centroid(pm.coords)
    base = {name: 0.0 for name in ALL_FEATURE_NAMES}
    base["centroid_lon"] = cx
    base["centroid_lat"] = cy
    base["n_vertices"] = float(len(pm.coords))

    if pm.geom_type == "Point":
        base["is_point"] = 1.0
    elif pm.geom_type == "LineString":
        base["is_line"] = 1.0
        base["length_m"] = line_length_m(pm.coords)
        base["bearing_mean_deg"] = mean_bearing_deg(pm.coords)
        base["sinuosity"] = sinuosity(pm.coords)
    elif pm.geom_type == "Polygon":
        base["is_polygon"] = 1.0
        area = polygon_area_m2(pm.coords)
        perim = polygon_perimeter_m(pm.coords)
        base["area_m2"] = area
        base["perimeter_m"] = perim
        base["compactness"] = (4 * math.pi * area / (perim**2)) if perim > 0 else 0.0
    return base


def extract_label(pm: Placemark) -> str | None:
    """Estratégia: ExtendedData['class'] → ExtendedData['label'] → Folder."""
    for key in ("class", "label", "category"):
        if key in pm.extended and pm.extended[key]:
            return pm.extended[key]
    if pm.folder:
        return pm.folder
    return None


def build_matrix(placemarks: list[Placemark]) -> tuple[list[list[float]], list[str], list[str | None], list[str]]:
    """Retorna (X, feature_names, labels, ids)."""
    feature_names = list(ALL_FEATURE_NAMES)
    X: list[list[float]] = []
    labels: list[str | None] = []
    ids: list[str] = []
    for pm in placemarks:
        f = features_for(pm)
        X.append([f[name] for name in feature_names])
        labels.append(extract_label(pm))
        ids.append(pm.id)
    return X, feature_names, labels, ids
