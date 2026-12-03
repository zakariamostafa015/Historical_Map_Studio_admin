import type { Area, Position } from "../domain/data-values";
import { regionEvidenceIssues } from "../domain/location-publication";
import type { Region } from "../domain/regions";
import { recordSchemas, type StudioDataset } from "../domain/studio-data";
import { findAreaIssue } from "../lib/geo/validate-area";
import { recordInputError } from "../services/studio/data-error";
import { newRecordMetadata, readLocationPoint, unknownDate, type LocationEvidence, type LocationSourceDraft } from "./location-draft";
import type { CoordinateFields } from "./location-form";

export type RingFields = { vertices: CoordinateFields[]; closed: boolean };
export type RingIndex = { part: number; ring: number };
export type RegionMapTarget = { kind: "anchor" } | ({ kind: "append" } & RingIndex) |
  ({ kind: "move"; vertex: number } & RingIndex);
export type RegionForm = {
  record: Region;
  anchor: CoordinateFields;
  polygons: RingFields[][];
  evidence: LocationEvidence[];
  sourceDraft?: LocationSourceDraft;
  dirty: boolean;
  restoredRevision?: number;
};

export function coordinateFields(point?: Position): CoordinateFields {
  return { longitude: point ? String(point[0]) : "", latitude: point ? String(point[1]) : "" };
}

export function readRegionCoordinate({ longitude, latitude }: CoordinateFields) {
  return readLocationPoint(longitude, latitude);
}

export const emptyRing = (): RingFields => ({ vertices: [], closed: false });

export function createRegionForm(region?: Region): RegionForm {
  const record = region ?? {
    ...newRecordMetadata(`region-${crypto.randomUUID()}`), name: { ar: "" }, citationIds: [], confidence: "unknown",
    validDuring: unknownDate, alternateNames: [], geometry: null, labelAnchor: null, minZoom: 2, maxZoom: 7, softBorder: true,
  };
  const shape = record.geometry;
  const parts = shape?.type === "MultiPolygon" ? shape.coordinates : shape ? [shape.coordinates] : [];
  return { record, anchor: coordinateFields(record.labelAnchor?.coordinates),
    polygons: parts.map(polygon => polygon.map(ring => ({ vertices: ring.slice(0, -1).map(coordinateFields), closed: true }))),
    evidence: [], dirty: false };
}

export function newRegionPeriod(record: Region) {
  const form = createRegionForm();
  form.record = {
    ...form.record, name: record.name, regionGroupId: record.regionGroupId ?? record.id,
    minZoom: record.minZoom, maxZoom: record.maxZoom, labelStyleId: record.labelStyleId, appearance: record.appearance,
  };
  return form;
}

export function changeRing(form: RegionForm, { part, ring }: RingIndex, change: (value: RingFields) => RingFields): RegionForm {
  return { ...form, polygons: form.polygons.map((polygon, index) =>
    index === part ? polygon.map((value, offset) => offset === ring ? change(value) : value) : polygon), dirty: true };
}

function ringCoordinates(ring: RingFields) {
  const points = ring.vertices.map(readRegionCoordinate);
  if (points.length < 3 || points.some(point => !point)) return undefined;
  const vertices = points as Position[];
  return [...vertices, vertices[0]];
}

export function ringCanClose(ring: RingFields) {
  const coordinates = ringCoordinates(ring);
  return !!coordinates && !findAreaIssue({ type: "Polygon", coordinates: [coordinates] });
}

export function moveRegionPoint(form: RegionForm, target: RegionMapTarget, point: Position): RegionForm {
  const fields = coordinateFields(point.map(value => Number(value.toFixed(7))) as Position);
  if (target.kind === "anchor") return { ...form, anchor: fields, dirty: true };
  return changeRing(form, target, ring => target.kind === "append"
    ? { vertices: [...ring.vertices, fields], closed: false }
    : { ...ring, vertices: ring.vertices.map((vertex, index) => index === target.vertex ? fields : vertex) });
}

export function regionDrawing(form: RegionForm, target?: RegionMapTarget) {
  const rings = target && target.kind !== "anchor"
    ? form.polygons[target.part]?.slice(target.ring, target.ring + 1) ?? []
    : target?.kind === "anchor" ? [] : form.polygons.flat();
  return {
    anchor: readRegionCoordinate(form.anchor),
    paths: rings.map(ring => {
      const points = ring.vertices.flatMap(vertex => {
        const point = readRegionCoordinate(vertex);
        return point ? [point] : [];
      });
      return ring.closed && points.length >= 3 ? [...points, points[0]] : points;
    }),
  };
}

function readRegionArea(form: RegionForm): Area | null {
  if (!form.polygons.length) return null;
  const parts = form.polygons.map(polygon => polygon.map(ring => ring.closed ? ringCoordinates(ring) : undefined));
  for (const [part, rings] of parts.entries()) {
    const invalid = rings.findIndex(ring => ring === undefined);
    if (invalid >= 0) throw new Error(`أغلق الحلقة ${invalid + 1} في الجزء ${part + 1} بعد إدخال ثلاثة رؤوس صالحة على الأقل.`);
  }
  const coordinates = parts as Position[][][];
  const area: Area = coordinates.length === 1 && form.record.geometry?.type !== "MultiPolygon"
    ? { type: "Polygon", coordinates: coordinates[0] } : { type: "MultiPolygon", coordinates };
  const issue = findAreaIssue(area);
  if (issue) throw new Error(`راجع الجزء ${area.type === "Polygon" ? 1 : issue.path[0] + 1}، الحلقة ${issue.path.at(-1)! + 1}. تحقّق من الرؤوس المتكررة وتقاطع الأضلاع واحتواء الفتحات.`);
  return area;
}

export function previewRegion(form: RegionForm): Region {
  // The editable outline is drawn in a separate guide layer until topology is checked.
  const coords = readRegionCoordinate(form.anchor);
  const current = form.record;
  const display = recordSchemas.regions.safeParse({ ...current, geometry: null,
    labelAnchor: coords ? { type: "Point", coordinates: coords } : null });
  let geometry = null;
  try { geometry = readRegionArea(form); } catch { /* Open or unfinished rings can still be edited. */ }
  return display.success ? { ...display.data, geometry } : {
    ...current, geometry: null, labelAnchor: coords ? { type: "Point", coordinates: coords } : null, appearance: undefined,
  };
}

export function materializeRegion(dataset: StudioDataset, form: RegionForm): StudioDataset {
  const coords = readRegionCoordinate(form.anchor);
  if (!coords && (form.anchor.longitude.trim() || form.anchor.latitude.trim())) throw new Error("أدخل خط طول وعرض صالحين لموضع التسمية.");
  const geometry = readRegionArea(form);
  const parsed = recordSchemas.regions.safeParse({
    ...form.record, geometry, labelAnchor: coords ? { type: "Point", coordinates: coords } : null,
  });
  if (!parsed.success) throw recordInputError("regions", form.record.id, parsed.error.issues);
  const record = parsed.data;
  const previous = dataset.collections.regions.find(region => region.id === record.id);
  const issues = regionEvidenceIssues(record, previous);
  if (issues.length) {
    const labels = { citationIds: "استشهادات الإقليم", boundaryEvidence: "مصدر الحدود وفترتها ودرجة الثقة",
      alternateNames: "استشهادات الأسماء الأخرى", illustrativeBoundary: "سياق النطاق التوضيحي" };
    const required = [...new Set(issues.map(issue => labels[issue.path[0] as keyof typeof labels]).filter(Boolean))];
    throw recordInputError("regions", record.id, issues, required.length ? `أكمل ${required.join("، ")}.` : "راجع أدلة الإقليم.");
  }
  const used = new Set([...record.citationIds, ...(record.boundaryEvidence?.citationIds ?? []),
    ...(record.illustrativeBoundary?.contextCitationIds ?? []),
    ...record.alternateNames.flatMap(name => name.citationIds)]);
  const evidence = form.evidence.filter(({ citation }) => used.has(citation.id));
  const { collections } = dataset;
  const regions = previous ? collections.regions.map(row => row.id === record.id ? record : row) : [...collections.regions, record];
  return { ...dataset, collections: { ...collections, regions,
    citations: [...collections.citations, ...evidence.map(row => row.citation)],
    sources: [...collections.sources, ...evidence.flatMap(row => row.source ? [row.source] : [])],
  } };
}
