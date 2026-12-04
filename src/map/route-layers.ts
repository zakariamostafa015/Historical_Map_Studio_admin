import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl" with { "resolution-mode": "import" };
import { emptyRouteLines, type RouteMapData } from "./route-features";

const sourceId = "historical-route-lines";
const markerLayer = "historical-journey-leaders";
const markerImage = "studio-journey-leader";
const dashPatterns = {
  documented: undefined,
  approximate: [2.5, 1.5],
  disputed: [3, 1, 0.6, 1],
  illustrative: [0.7, 1.5],
  unknown: [1, 2.8],
};

export function createRouteLayers(map: MapLibreMap) {
  map.addSource(sourceId, { type: "geojson", data: emptyRouteLines });
  const size = 24;
  for (const stopped of [false, true]) {
    const image = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - size / 2;
      const dy = y + 0.5 - size / 2;
      const distance = stopped ? Math.abs(Math.hypot(dx, dy) - 4.7) - 2
        : Math.max(dy - 5, (Math.abs(dx) - (dy + 7) * 0.56) * 0.9);
      image[(y * size + x) * 4 + 3] = Math.max(0, Math.min(255, 192 - distance * 32));
    }
    map.addImage(stopped ? `${markerImage}-stop` : markerImage, { width: size, height: size, data: image }, { sdf: true });
  }
  const layers: string[] = [];
  for (const casing of [true, false]) {
    for (const [confidence, dash] of Object.entries(dashPatterns)) {
      const id = `historical-route-${confidence}`;
      const layerId = casing ? `${id}-outline` : id;
      map.addLayer({ id: layerId, source: sourceId, type: "line",
        filter: ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get", "confidence"], confidence]],
        layout: { "line-cap": "round", "line-join": "round",
          "line-sort-key": ["case", ["==", ["get", "journeyState"], "drawing"], 2, ["get", "selected"], 1, 0] },
        paint: { "line-offset": ["get", "offset"],
          "line-color": casing ? ["case", ["==", ["get", "journeyState"], "drawing"], "#243b30", "#ffffef"] : ["get", "color"],
          "line-width": ["case", ["==", ["get", "journeyState"], "drawing"], casing ? 10.5 : 5.5,
            ["get", "selected"], casing ? 7 : 4.5, casing ? 5 : 3],
          "line-opacity": ["case", ["==", ["get", "journeyState"], "completed"], 0.78, 1],
          ...(dash ? { "line-dasharray": dash } : {}) },
      });
      if (!casing) layers.push(layerId);
    }
  }
  map.addLayer({ id: markerLayer, source: sourceId, type: "symbol", filter: ["==", ["geometry-type"], "Point"],
    layout: { "icon-image": ["case", ["boolean", ["get", "stopped"], false], `${markerImage}-stop`, markerImage],
      "icon-allow-overlap": true, "icon-ignore-placement": true, "icon-size": 1,
      "icon-rotation-alignment": "map", "icon-pitch-alignment": "map", "icon-rotate": ["get", "bearing"],
      "icon-offset": ["get", "iconOffset"] },
    paint: { "icon-color": ["get", "color"], "icon-halo-color": "#fffdfa", "icon-halo-width": 2.5 } });
  return {
    setData: (data: RouteMapData) => (map.getSource(sourceId) as GeoJSONSource).setData(data),
    raiseMarkers: () => map.moveLayer(markerLayer),
    at([x, y]: [number, number]) {
      const hits = map.queryRenderedFeatures([[x - 4, y - 4], [x + 4, y + 4]], { layers });
      return [...new Set(hits.flatMap(feature => typeof feature.properties.routeId === "string" ? [feature.properties.routeId as string] : []))];
    },
  };
}
