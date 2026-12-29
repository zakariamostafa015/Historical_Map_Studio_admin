import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { Position } from "../domain/data-values";
import { resolveLocationAppearance, type HistoricalLocation, type LocationStyleSettings } from "../domain/location-appearance";
import { locationGlyph } from "./location-glyph";

type Polygon = Extract<NonNullable<HistoricalLocation["geometry"]>, { type: "Polygon" }>;
export type LocationOverlay = { geometry: NonNullable<HistoricalLocation["geometry"]>; kind: "historical" | "modern" | "uncertainty" | "previous" };

export function collection(features: Feature[]): FeatureCollection {
  return { type: "FeatureCollection", features };
}

export function feature(geometry: Geometry, properties: Feature["properties"] = {}, id?: string): Feature {
  return { type: "Feature", geometry, properties, ...(id === undefined ? {} : { id }) };
}

// Intersect horizontal slices with all rings. Odd/even intervals keep the
// presentation anchor inside concave outlines and outside holes.
export function polygonLabelAnchor({ coordinates }: Polygon): Position | undefined {
  let south = Infinity;
  let north = -Infinity;
  const vertexLatitudes = new Set<number>();
  for (const ring of coordinates) for (const [, latitude] of ring) {
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
    vertexLatitudes.add(latitude);
  }
  let bestWidth = 0;
  let anchor: Position | undefined;
  function checkSlice(y: number) {
    if (vertexLatitudes.has(y)) return;
    const crossings: number[] = [];
    for (const ring of coordinates) {
      for (let index = 1; index < ring.length; index++) {
        const [x1, y1] = ring[index - 1];
        const [x2, y2] = ring[index];
        if ((y1 > y) !== (y2 > y)) crossings.push(x1 + (x2 - x1) * (y - y1) / (y2 - y1));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let index = 0; index + 1 < crossings.length; index += 2) {
      const [left, right] = [crossings[index], crossings[index + 1]];
      if (right - left > bestWidth) {
        bestWidth = right - left;
        anchor = [(right + left) / 2, y];
      }
    }
  }
  for (const fraction of [0.5, 0.25, 0.75, 0.125, 0.875, 0.375, 0.625]) {
    checkSlice(south + (north - south) * fraction);
  }
  if (!anchor) {
    const levels = [...vertexLatitudes].sort((a, b) => a - b);
    let gap = 0;
    let slice = south;
    for (let index = 1; index < levels.length; index++) {
      const difference = levels[index] - levels[index - 1];
      if (difference > gap) {
        gap = difference;
        slice = levels[index - 1] + gap / 2;
      }
    }
    checkSlice(slice);
  }
  return anchor;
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

export function locationFeatures(records: HistoricalLocation[], styles?: LocationStyleSettings, showLabels = true) {
  const points: Feature[] = [];
  const areas: Feature[] = [];
  const uncertainty: Feature[] = [];
  const labels: LocationLabel[] = [];
  const markers = new Map<string, { point: Feature; style: ReturnType<typeof resolveLocationAppearance>["marker"] }>();
  for (const record of records) {
    const { id, geometry, name, accuracy, confidence } = record;
    if (!geometry) continue;
    const { marker, label } = resolveLocationAppearance(styles, record.featureType, record.appearance);
    const meaning = accuracy === "disputed" || confidence === "disputed" ? "disputed" :
      accuracy === "approximate" || confidence === "approximate" ? "approximate" : confidence;
    const visible = marker.visible && marker.opacity > 0;
    const labelVisible = showLabels && label.visible && label.opacity > 0 && !!name.ar.trim() && label.minZoom <= label.maxZoom;
    if (geometry.type === "Point" && (visible || labelVisible)) {
      const point = feature(geometry, { id, meaning, shape: marker.shape, glyph: locationGlyph(record.featureType), color: marker.color, size: marker.size,
        opacity: visible ? marker.opacity : 0, outlineColor: marker.outlineColor, outlineWidth: marker.outlineWidth,
        selectable: visible }, id);
      points.push(point);
      if (visible) markers.set(id, { point, style: marker });
    }
    if (geometry.type === "Polygon" && visible) areas.push(feature(geometry, { id, meaning, color: marker.color, opacity: marker.opacity }, id));
    if (visible && record.uncertaintyArea) uncertainty.push(feature(record.uncertaintyArea, { id, meaning }, `${id}-area`));
    if (visible && geometry.type === "Point" && record.uncertaintyRadiusMeters) {
      const radius = locationRadius(geometry.coordinates, record.uncertaintyRadiusMeters);
      if (radius) uncertainty.push(feature(radius.geometry, { id, meaning }, `${id}-radius`));
    }
    if (labelVisible) {
      const anchor = geometry.type === "Point" ? geometry.coordinates : polygonLabelAnchor(geometry);
      if (anchor) labels.push({ id, name, anchor, point: geometry.type === "Point", style: label });
    }
  }
  labels.sort((a, b) => b.style.priority - a.style.priority || a.id.localeCompare(b.id, "en"));
  return { points: collection(points), areas: collection(areas), uncertainty: collection(uncertainty), labels, markers };
}

export type LocationLabel = {
  id: string;
  name: HistoricalLocation["name"];
  anchor: Position;
  point: boolean;
  style: ReturnType<typeof resolveLocationAppearance>["label"];
};
