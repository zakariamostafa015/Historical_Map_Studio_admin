import type { GeoJSONSource, Map as MapLibre, SymbolLayerSpecification, ExpressionSpecification } from "maplibre-gl" with { "resolution-mode": "import" };
import type { Position } from "../domain/data-values";
import { cameraBounds } from "./map-config";
import { collection, feature, type locationFeatures, type LocationOverlay } from "./location-features";
import { clusterCountImage, locationGlyphImages } from "./location-glyph";

export { locationRadius, type LocationOverlay } from "./location-features";

const pointSource = "studio-location-points";
const areaSource = "studio-location-areas";
const uncertaintySource = "studio-location-uncertainty";
const activeSource = "studio-location-active";
const previewSource = "studio-location-preview";
const clusters = "studio-location-clusters";
const points = "studio-location-markers";
const areas = "studio-location-fill";
const active = "studio-location-active-markers";

export function inLocationMap([longitude, latitude]: Position): boolean {
  const [west, south, east, north] = cameraBounds;
  return longitude >= west && longitude <= east && latitude >= south && latitude <= north;
}

const shapes = ["circle", "square", "diamond"] as const;

function markerImage(shape: typeof shapes[number]) {
  const width = 64;
  const data = new Uint8Array(width * width * 4);
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const dx = Math.abs(x + 0.5 - width / 2);
    const dy = Math.abs(y + 0.5 - width / 2);
    const distance = shape === "circle" ? Math.hypot(dx, dy) - 16 : shape === "square" ? Math.max(dx, dy) - 16 : (dx + dy - 21) / Math.SQRT2;
    data[(y * width + x) * 4 + 3] = Math.min(255, Math.max(0, Math.round(192 - distance * 16)));
  }
  return { width, height: width, data };
}

const meaningColor: ExpressionSpecification = ["match", ["get", "meaning"],
  "documented", "#174735", "approximate", "#715714", "disputed", "#962e29", "illustrative", "#514776", "#555852"];
const isCluster: ExpressionSpecification = ["has", "point_count"];
const highlighted: ExpressionSpecification = ["boolean", ["feature-state", "active"], false];

function markerLayer(id: string, source: string, interactive: boolean): SymbolLayerSpecification {
  return {
    id, source, type: "symbol", ...(interactive ? { filter: ["!", isCluster] } : {}),
    layout: {
      "icon-image": ["concat", "studio-marker-", ["get", "shape"]],
      "icon-size": ["/", ["get", "size"], 16],
      "icon-allow-overlap": true, "icon-ignore-placement": true,
    },
    paint: {
      "icon-color": ["get", "color"], "icon-halo-color": ["get", "outlineColor"],
      "icon-halo-width": ["get", "outlineWidth"],
      "icon-opacity": interactive ? ["case", highlighted, 0, ["get", "opacity"]] : ["get", "opacity"],
    },
  };
}

function glyphLayer(id: string, source: string, interactive: boolean): SymbolLayerSpecification {
  const marker = markerLayer(id, source, interactive);
  return { ...marker, layout: { ...marker.layout, "icon-image": ["concat", "studio-glyph-", ["get", "glyph"]],
    "icon-size": ["/", ["max", 12, ["get", "size"]], 16] },
  paint: { "icon-opacity": marker.paint?.["icon-opacity"] } };
}

export function createLocationLayers(map: MapLibre) {
  for (const shape of shapes) map.addImage(`studio-marker-${shape}`, markerImage(shape), { sdf: true, pixelRatio: 2 });
  for (const { id, ...image } of locationGlyphImages()) map.addImage(`studio-glyph-${id}`, image, { pixelRatio: 2 });
  for (let count = 2; count < 100; count++) map.addImage(`studio-cluster-count-${count}`, clusterCountImage(String(count)));
  map.addImage("studio-cluster-count-many", clusterCountImage("99+"));
  for (const id of [areaSource, uncertaintySource, activeSource, previewSource]) {
    map.addSource(id, { type: "geojson", data: collection([]) });
  }
  map.addSource(pointSource, { type: "geojson", data: collection([]), cluster: true, clusterRadius: 36, clusterMaxZoom: 13 });
  map.addLayer({ id: areas, type: "fill", source: areaSource,
    paint: { "fill-color": ["get", "color"], "fill-opacity": ["*", ["get", "opacity"], 0.2] } });
  map.addLayer({ id: "studio-location-area-outline", type: "line", source: areaSource,
    paint: { "line-color": meaningColor, "line-opacity": ["case", highlighted, 1, 0.68],
      "line-width": ["case", highlighted, 3, 1.5], "line-dasharray": [2, 2] } });
  map.addLayer({ id: "studio-location-uncertainty-fill", type: "fill", source: uncertaintySource,
    paint: { "fill-color": meaningColor, "fill-opacity": 0.09 } });
  map.addLayer({ id: "studio-location-uncertainty-outline", type: "line", source: uncertaintySource,
    paint: { "line-color": meaningColor, "line-width": 1.25, "line-opacity": 0.65, "line-dasharray": [1, 3] } });
  map.addLayer({ id: clusters, type: "circle", source: pointSource, filter: isCluster,
    paint: { "circle-color": "#315d49", "circle-radius": ["step", ["get", "point_count"], 14, 10, 18, 50, 22],
      "circle-stroke-width": 2, "circle-stroke-color": "#ffffff" } });
  map.addLayer({ id: "studio-location-cluster-count", type: "symbol", source: pointSource, filter: isCluster,
    layout: { "icon-image": ["case", [">", ["get", "point_count"], 99], "studio-cluster-count-many",
      ["concat", "studio-cluster-count-", ["to-string", ["get", "point_count"]]]], "icon-allow-overlap": true } });
  map.addLayer({ id: "studio-location-confidence", type: "circle", source: pointSource,
    filter: ["all", ["!", isCluster], ["==", ["get", "selectable"], true], ["!=", ["get", "meaning"], "documented"]],
    paint: { "circle-color": "transparent", "circle-stroke-color": meaningColor, "circle-stroke-width": 1.5,
      "circle-radius": ["+", ["/", ["get", "size"], 2], ["get", "outlineWidth"], 3] } });
  map.addLayer(markerLayer(points, pointSource, true));
  map.addLayer(glyphLayer("studio-location-glyphs", pointSource, true));
  map.addLayer(markerLayer(active, activeSource, false));
  map.addLayer(glyphLayer("studio-location-active-glyphs", activeSource, false));
  map.addLayer({ id: "studio-location-preview-fill", type: "fill", source: previewSource, filter: ["==", ["geometry-type"], "Polygon"],
    paint: { "fill-color": "#ae7223", "fill-opacity": 0.15 } });
  map.addLayer({ id: "studio-location-preview-line", type: "line", source: previewSource,
    paint: { "line-color": "#92591a", "line-width": 2, "line-dasharray": [2, 2] } });
  map.addLayer({ id: "studio-location-preview-point", type: "circle", source: previewSource, filter: ["==", ["geometry-type"], "Point"],
    paint: { "circle-color": ["match", ["get", "kind"], "modern", "#2a627f", "historical", "#164735", "previous", "#59636b", "#92591a"],
      "circle-radius": 9, "circle-stroke-width": 2, "circle-stroke-color": "#ffffff" } });

  let current: ReturnType<typeof locationFeatures> | undefined;
  let selected: string | undefined;
  let hovered: string | undefined;
  let related: readonly string[] | undefined;
  let highlightedIds: string[] = [];

  function updateActive() {
    for (const id of highlightedIds) {
      map.removeFeatureState({ source: pointSource, id });
      map.removeFeatureState({ source: areaSource, id });
    }
    highlightedIds = [];
    const features = [];
    const activeIds = new Map<string, "hovered" | "selected">();
    if (hovered) activeIds.set(hovered, "hovered");
    for (const id of related ?? []) activeIds.set(id, "selected");
    if (selected) activeIds.set(selected, "selected");
    for (const [id, state] of activeIds) {
      highlightedIds.push(id);
      map.setFeatureState({ source: pointSource, id }, { active: true });
      map.setFeatureState({ source: areaSource, id }, { active: true });
      const marker = current?.markers.get(id);
      if (marker) features.push({ ...marker.point, properties: { ...marker.point.properties, ...marker.style[state] } });
    }
    map.getSource<GeoJSONSource>(activeSource)?.setData(collection(features));
  }

  function hits([x, y]: [number, number]) {
    return map.queryRenderedFeatures([[x - 18, y - 18], [x + 18, y + 18]], { layers: [active, clusters, points, areas] });
  }

  return {
    setLocations(features: ReturnType<typeof locationFeatures>) {
      current = features;
      map.getSource<GeoJSONSource>(pointSource)?.setData(features.points);
      map.getSource<GeoJSONSource>(areaSource)?.setData(features.areas);
      map.getSource<GeoJSONSource>(uncertaintySource)?.setData(features.uncertainty);
      updateActive();
    },
    setSelection(id?: string, highlights?: readonly string[]) {
      if (selected === id && related === highlights) return;
      selected = id;
      related = highlights;
      updateActive();
    },
    hover(point?: [number, number]) {
      const hit = point && hits(point).find(item => item.layer.id === areas || item.properties.selectable === true);
      const id = typeof hit?.properties.id === "string" ? hit.properties.id : undefined;
      if (hovered === id) return;
      hovered = id;
      updateActive();
    },
    unclustered() {
      return new Set(map.queryRenderedFeatures({ layers: [points, active] }).map(item => String(item.properties.id)));
    },
    setPreview(overlays: LocationOverlay[], vertices: Position[]) {
      const items = overlays.map(({ geometry, kind }) => feature(geometry, { kind }));
      if (vertices.length > 1) items.push(feature({ type: "LineString", coordinates: vertices }));
      for (const coordinates of vertices) items.push(feature({ type: "Point", coordinates }));
      map.getSource<GeoJSONSource>(previewSource)?.setData(collection(items));
    },
    async locationsAt(at: [number, number]) {
      const rendered = hits(at);
      const ids = rendered.filter(item => item.layer.id === areas || item.properties.selectable === true)
        .flatMap(item => typeof item.properties.id === "string" ? [item.properties.id] : []);
      const cluster = rendered.find(item => item.layer.id === clusters && item.geometry.type === "Point");
      const source = map.getSource<GeoJSONSource>(pointSource);
      if (ids.length || !cluster || !source || cluster.geometry.type !== "Point") return { ids: [...new Set(ids)] };

      const clusterId = Number(cluster.properties.cluster_id);
      const zoom = await source.getClusterExpansionZoom(clusterId);
      if (zoom <= 13 && zoom > map.getZoom()) {
        const [lng, lat] = cluster.geometry.coordinates;
        return { ids, expand: () => map.easeTo({ center: [lng, lat], zoom,
          duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 250 }) };
      }
      const leaves = await source.getClusterLeaves(clusterId, Number(cluster.properties.point_count), 0);
      return { ids: [...new Set(leaves.flatMap(item => typeof item.properties?.id === "string" ? [item.properties.id] : []))] };
    },
  };
}
