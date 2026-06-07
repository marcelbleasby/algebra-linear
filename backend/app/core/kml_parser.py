"""Parser de KML/KMZ para uma representação intermediária simples.

Saída por placemark: dict com id estável, geometria (tipo + coords lat/lon),
nome da pasta pai, e atributos brutos (ExtendedData + name/description).
A extração de features numéricas vive em `core/features.py`.
"""

from __future__ import annotations

import io
import zipfile
from dataclasses import dataclass, field
from typing import Any
from xml.etree import ElementTree as ET

NS = {"kml": "http://www.opengis.net/kml/2.2"}


@dataclass
class Placemark:
    id: str
    geom_type: str  # "Point" | "LineString" | "Polygon"
    coords: list[tuple[float, float]]  # [(lon, lat), ...] — convenção GeoJSON
    name: str | None = None
    description: str | None = None
    folder: str | None = None
    extended: dict[str, str] = field(default_factory=dict)

    def to_geojson_feature(self) -> dict[str, Any]:
        if self.geom_type == "Point":
            geometry = {"type": "Point", "coordinates": list(self.coords[0])}
        elif self.geom_type == "LineString":
            geometry = {"type": "LineString", "coordinates": [list(c) for c in self.coords]}
        else:  # Polygon
            geometry = {
                "type": "Polygon",
                "coordinates": [[list(c) for c in self.coords]],
            }
        return {
            "type": "Feature",
            "id": self.id,
            "geometry": geometry,
            "properties": {
                "name": self.name,
                "description": self.description,
                "folder": self.folder,
                **self.extended,
            },
        }


def _parse_coords(text: str) -> list[tuple[float, float]]:
    """KML coords são 'lon,lat[,alt] lon,lat[,alt] ...' separadas por espaço/linha."""
    out: list[tuple[float, float]] = []
    for raw in text.replace("\n", " ").split():
        parts = raw.split(",")
        if len(parts) < 2:
            continue
        try:
            lon = float(parts[0])
            lat = float(parts[1])
        except ValueError:
            continue
        out.append((lon, lat))
    return out


def _local(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def _find_either(el: ET.Element, ns_path: str, plain_path: str) -> ET.Element | None:
    found = el.find(ns_path, NS)
    if found is None:
        found = el.find(plain_path)
    return found


def _extract_extended(pm_el: ET.Element) -> dict[str, str]:
    """Suporta dois formatos KML:

    1. ``<ExtendedData><Data name="k"><value>v</value></Data></ExtendedData>``
    2. ``<ExtendedData><SchemaData schemaUrl=...><SimpleData name="k">v</SimpleData></SchemaData></ExtendedData>``
    """
    out: dict[str, str] = {}
    ext = _find_either(pm_el, "kml:ExtendedData", "ExtendedData")
    if ext is None:
        return out
    for node in ext.iter():
        tag = _local(node.tag)
        if tag == "Data":
            name = node.get("name")
            value_el = _find_either(node, "kml:value", "value")
            if name and value_el is not None and value_el.text is not None:
                out[name] = value_el.text.strip()
        elif tag == "SimpleData":
            name = node.get("name")
            if name and node.text is not None:
                out[name] = node.text.strip()
    return out


def _walk(el: ET.Element, folder: str | None, out: list[Placemark], counter: list[int]) -> None:
    for child in list(el):
        tag = _local(child.tag)
        if tag == "Folder":
            name_el = _find_either(child, "kml:name", "name")
            child_folder = name_el.text.strip() if name_el is not None and name_el.text else folder
            _walk(child, child_folder, out, counter)
        elif tag == "Document":
            name_el = _find_either(child, "kml:name", "name")
            child_folder = name_el.text.strip() if name_el is not None and name_el.text else folder
            _walk(child, child_folder if folder is None else folder, out, counter)
        elif tag == "Placemark":
            pm = _placemark_from_element(child, folder, counter)
            if pm is not None:
                out.append(pm)


def _placemark_from_element(pm: ET.Element, folder: str | None, counter: list[int]) -> Placemark | None:
    name_el = _find_either(pm, "kml:name", "name")
    desc_el = _find_either(pm, "kml:description", "description")
    name = name_el.text.strip() if name_el is not None and name_el.text else None
    desc = desc_el.text.strip() if desc_el is not None and desc_el.text else None
    extended = _extract_extended(pm)

    # geometria — pega a primeira encontrada (sem MultiGeometry recursivo por enquanto)
    point = _find_either(pm, ".//kml:Point/kml:coordinates", ".//Point/coordinates")
    line = _find_either(pm, ".//kml:LineString/kml:coordinates", ".//LineString/coordinates")
    poly = _find_either(
        pm,
        ".//kml:Polygon//kml:outerBoundaryIs//kml:coordinates",
        ".//Polygon//outerBoundaryIs//coordinates",
    )

    if point is not None and point.text:
        coords = _parse_coords(point.text)
        geom_type = "Point"
    elif line is not None and line.text:
        coords = _parse_coords(line.text)
        geom_type = "LineString"
    elif poly is not None and poly.text:
        coords = _parse_coords(poly.text)
        geom_type = "Polygon"
    else:
        return None

    if not coords:
        return None

    counter[0] += 1
    pid = pm.get("id") or f"pm-{counter[0]}"
    return Placemark(
        id=pid,
        geom_type=geom_type,
        coords=coords,
        name=name,
        description=desc,
        folder=folder,
        extended=extended,
    )


def parse_kml_bytes(data: bytes) -> list[Placemark]:
    """Parse de conteúdo KML puro (não-zipado)."""
    root = ET.fromstring(data)
    out: list[Placemark] = []
    counter = [0]
    _walk(root, folder=None, out=out, counter=counter)
    return out


def parse_kmz_bytes(data: bytes) -> list[Placemark]:
    """Parse de KMZ: lê primeiro .kml dentro do zip (geralmente doc.kml)."""
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        kml_name = next((n for n in zf.namelist() if n.lower().endswith(".kml")), None)
        if kml_name is None:
            raise ValueError("KMZ não contém arquivo .kml")
        with zf.open(kml_name) as f:
            return parse_kml_bytes(f.read())


def parse_any(filename: str, data: bytes) -> list[Placemark]:
    """Decide entre KML e KMZ pela extensão / magic bytes."""
    lower = filename.lower()
    if lower.endswith(".kmz") or data[:2] == b"PK":
        return parse_kmz_bytes(data)
    return parse_kml_bytes(data)
