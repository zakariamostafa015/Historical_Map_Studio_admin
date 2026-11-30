import type { FeatureCollection } from "geojson";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl" with { "resolution-mode": "import" };
import { collection } from "./location-features";

const source = "studio-regions";
const fill = "studio-region-fill";
const drawing = "studio-region-drawing";
const outlines = ["soft", "dashed", "dotted"] as const;
const dashArrays = { soft: [8, 2], dashed: [3, 2], dotted: [1, 2] };

export function createRegionLayers(map: MapLibreMap) {
  map.addSource(source, { type: "geojson", data: collection([]) });
  map.addLayer({ id: fill, type: "fill", source, paint: {
    "fill-color": ["get", "fill"], "fill-opacity": ["get", "fillOpacity"],
  } });
  for (const dash of outlines) {
    map.addLayer({ id: `studio-region-${dash}`, source, type: "line", filter: ["==", ["get", "dash"], dash],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ["get", "border"], "line-opacity": ["get", "borderOpacity"], "line-width": 2,
        "line-blur": dash === "soft" ? 1.2 : 0.45, "line-dasharray": dashArrays[dash] },
    });
  }
  map.addSource(drawing, { type: "geojson", data: collection([]) });
  map.addLayer({ id: `${drawing}-path`, type: "line", source: drawing, filter: ["==", ["geometry-type"], "LineString"],
    paint: { "line-color": "#f8ebc1", "line-width": 3, "line-dasharray": [2, 2] } });
  map.addLayer({ id: `${drawing}-points`, type: "circle", source: drawing, filter: ["==", ["geometry-type"], "Point"],
    paint: { "circle-radius": 4, "circle-color": "#363c2b", "circle-stroke-color": "#fff7e0", "circle-stroke-width": 2 } });

  return {
    setRegions: (data: FeatureCollection) => (map.getSource(source) as GeoJSONSource).setData(data),
    setDrawing: (data: FeatureCollection) => (map.getSource(drawing) as GeoJSONSource).setData(data),
    at(point: [number, number]) {
      return [...new Set(map.queryRenderedFeatures(point, { layers: [fill] })
        .filter(row => Number(row.properties.fillOpacity) > 0 || Number(row.properties.borderOpacity) > 0)
        .flatMap(row => typeof row.properties.regionId === "string" ? [row.properties.regionId as string] : []))];
    },
  };
}
