import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl" with { "resolution-mode": "import" };
import { emptyRouteLines, type RouteLines } from "./route-features";

const sourceId = "historical-route-lines";
const dashPatterns = {
  documented: undefined,
  approximate: [2.5, 1.5],
  disputed: [3, 1, 0.6, 1],
  illustrative: [0.7, 1.5],
  unknown: [1, 2.8],
};

export function createRouteLayers(map: MapLibreMap) {
  map.addSource(sourceId, { type: "geojson", data: emptyRouteLines });
  const layers: string[] = [];
  for (const [confidence, dash] of Object.entries(dashPatterns)) {
    const id = `historical-route-${confidence}`;
    const offset = ["get", "offset"] as const;
    for (const casing of [true, false]) {
      const layerId = casing ? `${id}-outline` : id;
      map.addLayer({ id: layerId, source: sourceId, type: "line", filter: ["==", ["get", "confidence"], confidence],
        layout: { "line-cap": "round", "line-join": "round", "line-sort-key": ["case", ["get", "selected"], 1, 0] },
        paint: { "line-offset": [...offset], "line-color": casing ? "#ffffef" : ["get", "color"],
          "line-width": ["case", ["get", "selected"], casing ? 7 : 4.5, casing ? 5 : 3],
          ...(dash ? { "line-dasharray": dash } : {}) },
      });
      if (!casing) layers.push(layerId);
    }
  }
  return {
    setData: (lines: RouteLines) => (map.getSource(sourceId) as GeoJSONSource).setData(lines),
    at([x, y]: [number, number]) {
      const hits = map.queryRenderedFeatures([[x - 4, y - 4], [x + 4, y + 4]], { layers });
      return [...new Set(hits.flatMap(feature => typeof feature.properties.routeId === "string" ? [feature.properties.routeId as string] : []))];
    },
  };
}
