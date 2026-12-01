import type { Position } from "../domain/data-values";
import { canonicalJson } from "../domain/data-transfer";
import { recordSchemas, type StudioDataset } from "../domain/studio-data";
import { cameraBounds } from "../map/map-config";
import type { PlaceCandidate } from "../services/places/search";
import { recordInputError } from "../services/studio/data-error";
import {
  applyLocationUpdate, gazetteerEvidence, newLocation, readDecimal, readLocationPoint, readLocationPolygon,
  type Location, type LocationAlias, type LocationEvidence, type LocationSourceDraft,
} from "./location-draft";

export type CoordinateFields = { longitude: string; latitude: string };
export type MapTarget = "point" | "modern" | "area" | "uncertainty";

export type LocationForm = {
  record: Location;
  aliases: LocationAlias[];
  evidence: LocationEvidence[];
  sourceDraft?: LocationSourceDraft;
  shape: "unknown" | "point" | "area";
  point: CoordinateFields;
  area: string;
  radius: string;
  uncertainty: string;
  modernEnabled: boolean;
  modernPoint: CoordinateFields;
  candidate?: PlaceCandidate;
  drawn?: { target: "area" | "uncertainty"; vertices: Position[] };
  dirty: boolean;
};

function coordinateFields(coordinates?: Position): CoordinateFields {
  return { longitude: coordinates ? String(coordinates[0]) : "", latitude: coordinates ? String(coordinates[1]) : "" };
}

export function createLocationForm(dataset: StudioDataset, existing?: Location): LocationForm {
  const record = existing ?? newLocation();
  return {
    record, aliases: dataset.collections["location-names"].filter(alias => alias.locationId === record.id), evidence: [],
    shape: record.geometry?.type === "Point" ? "point" : record.geometry ? "area" : "unknown",
    point: coordinateFields(record.geometry?.type === "Point" ? record.geometry.coordinates : undefined),
    area: record.geometry?.type === "Polygon" ? JSON.stringify(record.geometry) : "",
    radius: record.uncertaintyRadiusMeters === null ? "" : String(record.uncertaintyRadiusMeters),
    uncertainty: record.uncertaintyArea ? JSON.stringify(record.uncertaintyArea) : "",
    modernEnabled: !!record.modernReference, modernPoint: coordinateFields(record.modernReference?.centroid?.coordinates), dirty: false,
  };
}

export function acceptModernReference(form: LocationForm, candidate: PlaceCandidate): LocationForm {
  const evidence = gazetteerEvidence(candidate);
  return {
    ...form, dirty: true, modernEnabled: true, modernPoint: coordinateFields(candidate.position),
    record: { ...form.record, modernReference: { name: candidate.name, centroid: null, citationIds: [evidence.citation.id] } },
    evidence: [...form.evidence.filter(row => row.citation.id !== evidence.citation.id), evidence],
  };
}

export function setMapCoordinate(form: LocationForm, target: MapTarget, coordinates: Position): LocationForm {
  const fields = coordinateFields(coordinates.map(value => Number(value.toFixed(7))) as Position);
  if (target === "point") return { ...form, point: fields, dirty: true };
  if (target === "modern") return setManualModernPoint(form, fields);
  const vertices = form.drawn?.target === target ? form.drawn.vertices : [];
  return { ...form, drawn: { target, vertices: [...vertices, coordinates] } };
}

export function setManualModernPoint(form: LocationForm, modernPoint: CoordinateFields): LocationForm {
  const modern = form.record.modernReference;
  const citationIds = modern?.citationIds.filter(id => !id.startsWith("gazetteer-reference-")) ?? [];
  return {
    ...form, modernPoint, dirty: true,
    record: modern ? { ...form.record, modernReference: { ...modern, citationIds } } : form.record,
  };
}

export function looksReversed(longitude: number, latitude: number): boolean {
  const [west, south, east, north] = cameraBounds;
  const inRegion = (lng: number, lat: number) => lng >= west && lng <= east && lat >= south && lat <= north;
  return !inRegion(longitude, latitude) && inRegion(latitude, longitude);
}

export function formGeometry(form: LocationForm): Location["geometry"] {
  if (form.shape === "area") return readLocationPolygon(form.area) ?? null;
  if (form.shape === "unknown") return null;
  const coordinates = readLocationPoint(form.point.longitude, form.point.latitude);
  return coordinates ? { type: "Point", coordinates } : null;
}

export const emptyModernReference: NonNullable<Location["modernReference"]> = { name: { ar: "" }, centroid: null, citationIds: [] };

export function materializeLocation(dataset: StudioDataset, form: LocationForm): StudioDataset {
  function invalid(path: string[], message: string): never {
    throw recordInputError("locations", form.record.id, [{ path, message, code: "invalid_location" }], message);
  }
  const geometry = formGeometry(form);
  const geometryChanged = canonicalJson(geometry) !== canonicalJson(form.record.geometry);
  if (form.shape === "point" && !geometry) invalid(["geometry", "coordinates"], "أدخل خط طول وعرض صالحين بالترتيب الموضح.");
  if (form.shape === "area" && !geometry) invalid(["geometry", "coordinates"], "أدخل مضلعًا مغلقًا وصالحًا للموقع.");
  const area = form.uncertainty.trim() ? readLocationPolygon(form.uncertainty) : null;
  if (area === undefined) throw new Error("أدخل مضلع عدم يقين مغلقًا وصالحًا.");
  const radius = form.radius.trim() ? readDecimal(form.radius) : null;
  if (radius === undefined || (radius !== null && radius <= 0)) throw new Error("أدخل نصف قطر موجبًا بالأمتار.");
  if (radius !== null && geometry?.type !== "Point" && (geometryChanged || radius !== form.record.uncertaintyRadiusMeters)) {
    throw new Error("حدّد نقطة تاريخية لقياس نصف القطر منها، أو استخدم مساحة عدم يقين.");
  }
  const { longitude, latitude } = form.modernPoint;
  const modernCoordinates = form.modernEnabled && (longitude.trim() || latitude.trim()) ? readLocationPoint(longitude, latitude) : null;
  if (modernCoordinates === undefined) throw new Error("أدخل خط طول وعرض صالحين للنقطة المرجعية الحديثة.");
  const modern = form.record.modernReference ?? emptyModernReference;
  const provenance = form.record.coordinateProvenance;
  const existing = dataset.collections.locations.find(location => location.id === form.record.id);
  const accuracyChanged = form.record.accuracy !== existing?.accuracy;
  if (geometry && !provenance?.description.trim()) invalid(["coordinateProvenance", "description"], "صف مصدر الإحداثيات التاريخية.");
  if (geometry && (geometryChanged || accuracyChanged) && form.record.accuracy === "unknown") throw new Error("حدّد دقة الهندسة التاريخية.");
  const modernCitationIds = form.modernEnabled ? modern.citationIds : [];
  const modernOnly = (id: string) => id.startsWith("gazetteer-reference-") &&
    (modernCitationIds.includes(id) || form.evidence.some(entry => entry.citation.id === id && entry.source?.id.startsWith("gazetteer-")) ||
      dataset.collections.citations.some(citation => citation.id === id && citation.sourceId.startsWith("gazetteer-")));
  if (geometry && provenance?.citationIds.some(modernOnly)) throw new Error("اختر استشهادًا تاريخيًا مستقلًا عن دليل الأماكن الحديثة.");
  if (geometry && (geometryChanged || accuracyChanged) && form.record.accuracy === "precise" && !provenance?.citationIds.length) {
    throw new Error("اربط الإحداثيات التاريخية الدقيقة باستشهاد يوضح موضعها.");
  }
  const parsed = recordSchemas.locations.safeParse({
    ...form.record, geometry, accuracy: geometry ? form.record.accuracy : "unknown",
    uncertaintyRadiusMeters: radius, uncertaintyArea: area,
    modernReference: form.modernEnabled ? { ...modern, centroid: modernCoordinates ? { type: "Point", coordinates: modernCoordinates } : null } : null,
    coordinateProvenance: provenance?.description.trim() ? provenance : null,
  });
  if (!parsed.success) throw recordInputError("locations", form.record.id, parsed.error.issues);
  const aliases = form.aliases.map(alias => ({ ...alias, name: alias.name.trim() }));
  for (const alias of aliases) {
    const result = recordSchemas["location-names"].safeParse(alias);
    if (!result.success) throw recordInputError("location-names", alias.id, result.error.issues, "أكمل الاسم البديل ولغته ونظام كتابته.");
  }
  return applyLocationUpdate(dataset, { location: parsed.data, aliases, evidence: form.evidence });
}
