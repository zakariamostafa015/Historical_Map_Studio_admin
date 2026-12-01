import type { Position } from "../domain/data-values";
import { displayRegionBoundary, type RegionMatch } from "../domain/regions";
import type { StudioRecord } from "../domain/studio-data";
import { collection, feature, polygonLabelAnchor } from "./location-features";

export type RegionLabel = {
  id: string;
  name: RegionMatch["record"]["name"];
  illustrativeAnchor?: boolean;
  anchor: Position;
  style: {
    color: string; size: number; fontWeight: number; opacity: number; haloColor: string; haloWidth: number;
    minZoom: number; maxZoom: number; collision: "avoid" | "allow"; alignment: "start" | "center" | "end";
  };
  priority: number;
};

export function regionFeatures(matches: RegionMatch[], styles: StudioRecord<"label-styles">[]) {
  const boundaries = [];
  const labels: RegionLabel[] = [];
  const stylesById = new Map(styles.map(style => [style.id, style]));
  for (const { record, time, naming: { name } } of matches) {
    const { id, appearance, labelStyleId } = record;
    const geometry = displayRegionBoundary(record);
    const illustrative = !!geometry && !!record.illustrativeBoundary;
    const disputed = record.confidence === "disputed" || record.validDuring.certainty === "disputed";
    const approximate = record.confidence === "approximate" || record.validDuring.certainty === "approximate" || time === "estimated";
    if (geometry) {
      const treatment = illustrative ? "illustrative" : disputed ? "disputed" : approximate ? "approximate" : "documented";
      // Distinct visual treatment survives user-supplied colors and dash preferences.
      const dash = treatment === "illustrative" ? appearance?.dash ?? "dotted" :
        treatment === "disputed" ? "dotted" : treatment === "approximate" ? "dashed" : appearance?.dash ?? "soft";
      boundaries.push(feature(geometry, { regionId: id, treatment, dash, minZoom: record.minZoom, maxZoom: record.maxZoom,
        fill: appearance?.fill ?? (disputed ? "#9c4f2e" : "#536856"),
        fillOpacity: appearance?.fillOpacity ?? (disputed ? 0.09 : 0.1),
        border: appearance?.border ?? (disputed ? "#842f25" : "#3f5743"),
        borderOpacity: appearance?.borderOpacity ?? 0.55 }, id));
    }
    const label = labelStyleId ? stylesById.get(labelStyleId) : undefined;
    const polygon = geometry?.type === "Polygon" ? geometry : geometry && { type: "Polygon" as const, coordinates: geometry.coordinates[0] };
    const anchor = record.labelAnchor?.coordinates ?? (polygon && polygonLabelAnchor(polygon));
    if (!anchor || !name.ar.trim()) continue;
    const opacity = appearance?.labelOpacity ?? label?.opacity ?? 0.64;
    const minZoom = Math.max(record.minZoom, label?.minZoom ?? 0);
    const maxZoom = Math.min(record.maxZoom, label?.maxZoom ?? 24);
    if (!opacity || minZoom > maxZoom) continue;
    const mapName = illustrative ? { ar: `${name.ar} · توضيحي`, en: `${name.en ?? name.ar} · Illustrative` } : name;
    labels.push({ id, name: mapName, anchor, illustrativeAnchor: illustrative && !record.labelAnchor, priority: label?.priority ?? 0, style: {
      color: appearance?.labelColor ?? label?.color ?? "#3c4234", size: appearance?.labelSize ?? label?.size ?? 32,
      opacity, minZoom, maxZoom, fontWeight: label?.fontWeight ?? 600,
      haloColor: label?.haloColor ?? "#fff8e3", haloWidth: label?.haloWidth ?? 1.2,
      collision: appearance?.collision ?? label?.collision ?? "avoid", alignment: label?.alignment ?? "center",
    } });
  }
  labels.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id, "en"));
  return { boundaries: collection(boundaries), labels };
}

export type RegionDrawing = { paths: Position[][]; anchor?: Position };

export function regionDrawingFeatures({ paths, anchor }: RegionDrawing) {
  const lines = paths.filter(path => path.length > 1).map(coordinates => feature({ type: "LineString", coordinates }));
  const points = [...paths.flat(), ...(anchor ? [anchor] : [])].map(coordinates => feature({ type: "Point", coordinates }));
  return collection([...lines, ...points]);
}
