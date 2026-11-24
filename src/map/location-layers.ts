import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl" with { "resolution-mode": "import" };
import type { Position } from "../domain/data-values";
import type { StudioRecord } from "../domain/studio-data";
import { cameraBounds } from "./map-config";

type Location = StudioRecord<"locations">;
export type LocationOverlay = { geometry: NonNullable<Location["geometry"]>; kind: "historical" | "modern" | "uncertainty" };

const pointSource = "studio-location-points";
const areaSource = "studio-location-areas";
const previewSource = "studio-location-preview";
const clusters = "studio-location-clusters";
const points = "studio-location-markers";
const areas = "studio-location-fill";

function collection(features: Feature[]): FeatureCollection {
  return { type: "FeatureCollection", features };
}

function feature(geometry: Geometry, properties: Feature["properties"] = {}): Feature {
  return { type: "Feature", geometry, properties };
}

export function inLocationMap([longitude, latitude]: Position): boolean {
  const [west, south, east, north] = cameraBounds;
  return longitude >= west && longitude <= east && latitude >= south && latitude <= north;
}

export function createLocationLayers(map: MapLibre) {
  map.addSource(areaSource, { type: "geojson", data: collection([]) });
  map.addSource(pointSource, { type: "geojson", data: collection([]), cluster: true, clusterRadius: 36, clusterMaxZoom: 13 });
  map.addSource(previewSource, { type: "geojson", data: collection([]) });
  map.addLayer({ id: areas, type: "fill", source: areaSource, paint: { "fill-color": "#315d49", "fill-opacity": 0.19 } });
  map.addLayer({ id: "studio-location-area-outline", type: "line", source: areaSource,
    paint: { "line-color": "#315d49", "line-opacity": 0.55, "line-dasharray": [2, 2] } });
  map.addLayer({ id: clusters, type: "circle", source: pointSource, filter: ["has", "point_count"],
    paint: { "circle-color": "#315d49", "circle-radius": ["step", ["get", "point_count"], 14, 10, 18, 50, 22],
      "circle-stroke-width": 2, "circle-stroke-color": "#ffffff" } });
  map.addLayer({ id: points, type: "circle", source: pointSource, filter: ["!", ["has", "point_count"]],
    paint: { "circle-color": ["match", ["get", "confidence"], "documented", "#174735", "disputed", "#8a3328", "#735a26"],
      "circle-radius": 6, "circle-stroke-width": 2, "circle-stroke-color": "#ffffff" } });
  map.addLayer({ id: "studio-location-preview-fill", type: "fill", source: previewSource, filter: ["==", ["geometry-type"], "Polygon"],
    paint: { "fill-color": "#ae7223", "fill-opacity": 0.15 } });
  map.addLayer({ id: "studio-location-preview-line", type: "line", source: previewSource,
    paint: { "line-color": "#92591a", "line-width": 2, "line-dasharray": [2, 2] } });
  map.addLayer({ id: "studio-location-preview-point", type: "circle", source: previewSource, filter: ["==", ["geometry-type"], "Point"],
    paint: { "circle-color": ["match", ["get", "kind"], "modern", "#2a627f", "historical", "#164735", "#92591a"],
      "circle-radius": 9, "circle-stroke-width": 2, "circle-stroke-color": "#ffffff" } });

  return {
    setLocations(records: Location[]) {
      const pointFeatures: Feature[] = [];
      const areaFeatures: Feature[] = [];
      for (const { id, geometry, confidence } of records) {
        if (geometry?.type === "Point") pointFeatures.push(feature(geometry, { id, confidence }));
        if (geometry?.type === "Polygon") areaFeatures.push(feature(geometry, { id }));
      }
      map.getSource<GeoJSONSource>(pointSource)?.setData(collection(pointFeatures));
      map.getSource<GeoJSONSource>(areaSource)?.setData(collection(areaFeatures));
    },
    setPreview(overlays: LocationOverlay[], vertices: Position[]) {
      const items = overlays.map(({ geometry, kind }) => feature(geometry, { kind }));
      if (vertices.length > 1) items.push(feature({ type: "LineString", coordinates: vertices }));
      for (const coordinates of vertices) items.push(feature({ type: "Point", coordinates }));
      map.getSource<GeoJSONSource>(previewSource)?.setData(collection(items));
    },
    async locationsAt([x, y]: [number, number]): Promise<string[]> {
      const rendered = map.queryRenderedFeatures([[x - 10, y - 10], [x + 10, y + 10]], { layers: [clusters, points, areas] });
      const cluster = rendered.find(item => item.layer.id === clusters);
      if (cluster) {
        const source = map.getSource<GeoJSONSource>(pointSource);
        const leaves = await source?.getClusterLeaves(Number(cluster.properties.cluster_id), 50, 0) ?? [];
        return [...new Set(leaves.map(item => String(item.properties?.id)))];
      }
      return [...new Set(rendered.flatMap(item => typeof item.properties.id === "string" ? [item.properties.id] : []))];
    },
  };
}

export function locationRadius([longitude, latitude]: Position, meters: number): LocationOverlay | undefined {
  const radians = Math.PI / 180;
  const lat = latitude * radians;
  const distance = meters / 6_371_000;
  if (distance > Math.PI / 2 || Math.abs(lat) + distance >= Math.PI / 2) return;
  const ring = Array.from({ length: 48 }, (_, index): Position => {
    const bearing = index * Math.PI / 24;
    const y = Math.asin(Math.sin(lat) * Math.cos(distance) + Math.cos(lat) * Math.sin(distance) * Math.cos(bearing));
    const x = Math.atan2(Math.sin(bearing) * Math.sin(distance) * Math.cos(lat), Math.cos(distance) - Math.sin(lat) * Math.sin(y));
    return [longitude + x / radians, y / radians];
  });
  if (ring.some(([x]) => Math.abs(x) > 180)) return;
  return { kind: "uncertainty", geometry: { type: "Polygon", coordinates: [[...ring, ring[0]]] } };
}
