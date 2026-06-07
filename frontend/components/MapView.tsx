"use client";

import "mapbox-gl/dist/mapbox-gl.css";

import { useEffect, useMemo, useRef, useState } from "react";
import Map, { Layer, Source, type MapRef } from "react-map-gl/mapbox";

import { colorForClass } from "@/lib/utils";
import type { GeoJSONFC } from "@/lib/types";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";

type Props = {
  geojson: GeoJSONFC;
  // mapeia id → classe (predita ou rotulada); usado para colorir
  classByFeatureId?: Record<string, string>;
  classes?: string[];
  onClickFeature?: (id: string) => void;
  height?: number;
};

function bboxOf(geo: GeoJSONFC): [number, number, number, number] | null {
  let minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
  let any = false;
  const consume = (lon: number, lat: number) => {
    any = true;
    if (lon < minLon) minLon = lon;
    if (lat < minLat) minLat = lat;
    if (lon > maxLon) maxLon = lon;
    if (lat > maxLat) maxLat = lat;
  };
  for (const f of geo.features) {
    const g = f.geometry;
    if (g.type === "Point") consume(g.coordinates[0], g.coordinates[1]);
    else if (g.type === "LineString") g.coordinates.forEach((c) => consume(c[0], c[1]));
    else g.coordinates[0].forEach((c) => consume(c[0], c[1]));
  }
  return any ? [minLon, minLat, maxLon, maxLat] : null;
}

export function MapView({ geojson, classByFeatureId, classes, onClickFeature, height = 480 }: Props) {
  const mapRef = useRef<MapRef | null>(null);
  const [ready, setReady] = useState(false);

  const enriched = useMemo<GeoJSONFC>(() => {
    if (!classByFeatureId) return geojson;
    return {
      ...geojson,
      features: geojson.features.map((f) => ({
        ...f,
        properties: { ...f.properties, _class: classByFeatureId[f.id] ?? "_" },
      })),
    };
  }, [geojson, classByFeatureId]);

  const classList = classes ?? [];
  const colorExpr = useMemo(() => {
    if (!classByFeatureId || classList.length === 0) return "#2563eb";
    const expr: (string | string[])[] = ["match", ["get", "_class"]];
    classList.forEach((c) => {
      expr.push(c, colorForClass(c, classList));
    });
    expr.push("#64748b");
    return expr as unknown as string;
  }, [classByFeatureId, classList]);

  const initialViewState = useMemo(() => {
    const bb = bboxOf(geojson);
    if (!bb) return { longitude: -46.6333, latitude: -23.5505, zoom: 11 };
    return {
      longitude: (bb[0] + bb[2]) / 2,
      latitude: (bb[1] + bb[3]) / 2,
      zoom: 11,
    };
  }, [geojson]);

  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current?.getMap?.();
    if (!map) return;
    const bb = bboxOf(geojson);
    if (bb) {
      map.fitBounds([
        [bb[0], bb[1]],
        [bb[2], bb[3]],
      ], { padding: 60, duration: 600 });
    }
  }, [ready, geojson]);

  if (!MAPBOX_TOKEN) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
      >
        Defina <code className="mx-1 rounded bg-amber-100 px-1">NEXT_PUBLIC_MAPBOX_TOKEN</code> em
        <code className="mx-1 rounded bg-amber-100 px-1">.env.local</code> para ver o mapa.
      </div>
    );
  }

  return (
    <div style={{ height }} className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
      <Map
        ref={(ref) => {
          mapRef.current = ref;
          if (ref) setReady(true);
        }}
        mapboxAccessToken={MAPBOX_TOKEN}
        initialViewState={initialViewState}
        mapStyle="mapbox://styles/mapbox/light-v11"
        interactiveLayerIds={["points-layer", "lines-layer", "polygons-fill"]}
        onClick={(e) => {
          const f = e.features?.[0];
          if (f && onClickFeature) onClickFeature(String(f.id ?? f.properties?.id ?? ""));
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <Source id="data" type="geojson" data={enriched} promoteId="id">
          <Layer
            id="polygons-fill"
            type="fill"
            filter={["==", "$type", "Polygon"]}
            paint={{ "fill-color": colorExpr as never, "fill-opacity": 0.35 }}
          />
          <Layer
            id="polygons-outline"
            type="line"
            filter={["==", "$type", "Polygon"]}
            paint={{ "line-color": colorExpr as never, "line-width": 2 }}
          />
          <Layer
            id="lines-layer"
            type="line"
            filter={["==", "$type", "LineString"]}
            paint={{ "line-color": colorExpr as never, "line-width": 3 }}
          />
          <Layer
            id="points-layer"
            type="circle"
            filter={["==", "$type", "Point"]}
            paint={{
              "circle-radius": 7,
              "circle-color": colorExpr as never,
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 1.5,
            }}
          />
        </Source>
      </Map>
    </div>
  );
}
