import { polygon, position, type HistoricalDate, type Position } from "../domain/data-values";
import type { CollectionName, StudioDataset, StudioRecord } from "../domain/studio-data";
import { findAreaIssue } from "../lib/geo/validate-area";
import { normalizePlaceName, type PlaceCandidate } from "../services/places/search";

export type Location = StudioRecord<"locations">;
export type LocationAlias = StudioRecord<"location-names">;
export type LocationPolygon = Extract<NonNullable<Location["geometry"]>, { type: "Polygon" }>;
export type LocationEvidence = { source?: StudioRecord<"sources">; citation: StudioRecord<"citations"> };
export type LocationSourceDraft = {
  sourceId: string; title: string; rights: string; url: string; claim: string; locator: string;
  kind: StudioRecord<"citations">["locator"]["kind"];
  target: "location" | "history" | "modern";
};
export const unknownDate = { kind: "unknown", calendar: null, originalText: null, certainty: "unknown" } satisfies HistoricalDate;

export function newRecordMetadata(id: string, now: string = new Date().toISOString()) {
  return { id, schemaVersion: 1 as const, createdAt: now, updatedAt: now, revision: 1, editorialStatus: "draft" as const };
}

export function newLocation(): Location {
  return {
    ...newRecordMetadata(`location-${crypto.randomUUID()}`), name: { ar: "" }, featureType: "city", citationIds: [],
    confidence: "unknown", geometry: null, modernReference: null, coordinateProvenance: null,
    accuracy: "unknown", uncertaintyRadiusMeters: null, uncertaintyArea: null,
  };
}

export function readDecimal(value: string): number | undefined {
  const normalized = value.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/٫/g, ".").replace(/−/g, "-");
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return;
  const number = Number(normalized);
  if (Number.isFinite(number)) return number;
}

export function readLocationPoint(longitude: string, latitude: string): Position | undefined {
  const parsed = position.safeParse([readDecimal(longitude), readDecimal(latitude)]);
  if (parsed.success && parsed.data.some(value => value !== 0)) return parsed.data;
}

export function readLocationPolygon(raw: string): LocationPolygon | undefined {
  try {
    const parsed = polygon.safeParse(JSON.parse(raw));
    if (parsed.success && !findAreaIssue(parsed.data)) return parsed.data;
  } catch { /* JSON input can be incomplete. */ }
}

export function gazetteerEvidence(candidate: PlaceCandidate, now?: string): LocationEvidence {
  const sourceId = `gazetteer-${candidate.source.id}`;
  return {
    source: {
      ...newRecordMetadata(sourceId, now), kind: "dataset", title: { ar: candidate.source.name },
      authors: [], url: candidate.source.url, rights: candidate.source.license,
    },
    citation: {
      ...newRecordMetadata(`gazetteer-reference-${candidate.id}`, now), sourceId,
      claim: { ar: `النقطة المرجعية الحديثة: ${candidate.name.ar}` },
      locator: { kind: "archive-id", value: candidate.id }, url: candidate.recordUrl,
      notes: [candidate.uncertainty, candidate.supportingUrl].filter(Boolean).join(" · "),
    },
  };
}

type LocationUpdate = { location: Location; aliases: LocationAlias[]; evidence: LocationEvidence[] };

export function applyLocationUpdate(dataset: StudioDataset, update: LocationUpdate): StudioDataset {
  const { location, aliases, evidence } = update;
  const before = dataset.collections;
  const referenced = new Set([...location.citationIds, ...(location.modernReference?.citationIds ?? []),
    ...(location.coordinateProvenance?.citationIds ?? []), ...aliases.flatMap(alias => alias.citationIds)]);
  const sources = new Map(before.sources.map(record => [record.id, record]));
  const citations = new Map(before.citations.map(record => [record.id, record]));
  for (const { source, citation } of evidence) {
    if (!referenced.has(citation.id)) continue;
    const existingSource = source && sources.get(source.id);
    const existingCitation = citations.get(citation.id);
    if ((source && existingSource && (source.url !== existingSource.url || source.rights !== existingSource.rights)) ||
        (existingCitation && (citation.sourceId !== existingCitation.sourceId || citation.url !== existingCitation.url ||
          citation.locator.value !== existingCitation.locator.value))) {
      throw new Error("يوجد سجل مصدر مختلف بالمعرّف نفسه.");
    }
    if (source && !existingSource) sources.set(source.id, source);
    if (!existingCitation) citations.set(citation.id, citation);
  }
  const names = new Map(aliases.map(alias => [alias.id, alias]));
  const locationNames = before["location-names"].flatMap(alias => {
    if (alias.locationId !== location.id) return [alias];
    const updated = names.get(alias.id);
    names.delete(alias.id);
    return updated ? [updated] : [];
  });
  const locations = before.locations.some(record => record.id === location.id)
    ? before.locations.map(record => record.id === location.id ? location : record) : [...before.locations, location];
  return { ...dataset, collections: { ...before, locations, "location-names": [...locationNames, ...names.values()],
    sources: [...sources.values()], citations: [...citations.values()] } };
}

function withinOneHundredMeters([lngA, latA]: Position, [lngB, latB]: Position): boolean {
  const radians = Math.PI / 180;
  const haversine = Math.sin((latB - latA) * radians / 2) ** 2 +
    Math.cos(latA * radians) * Math.cos(latB * radians) * Math.sin((lngB - lngA) * radians / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, haversine))) <= 100;
}

export function findLocationDuplicates(dataset: StudioDataset, location: Location, aliases: LocationAlias[]) {
  const namesById = new Map<string, string[]>();
  for (const alias of dataset.collections["location-names"]) {
    const names = namesById.get(alias.locationId) ?? [];
    names.push(alias.name);
    namesById.set(alias.locationId, names);
  }
  const names = new Set([location.name.ar, location.name.en ?? "", ...aliases.map(alias => alias.name)]
    .map(normalizePlaceName).filter(Boolean));
  return dataset.collections.locations.flatMap(record => {
    if (record.id === location.id) return [];
    const sameName = [record.name.ar, record.name.en ?? "", ...(namesById.get(record.id) ?? [])]
      .some(name => names.has(normalizePlaceName(name)));
    const nearby = record.featureType === location.featureType && record.geometry?.type === "Point" &&
      location.geometry?.type === "Point" && withinOneHundredMeters(location.geometry.coordinates, record.geometry.coordinates);
    return sameName || nearby ? [{ record, sameName, nearby }] : [];
  }).sort((a, b) => Number(b.sameName) - Number(a.sameName) || a.record.id.localeCompare(b.record.id, "en"));
}

export function locationMergeReferences(dataset: StudioDataset, first: string, second: string) {
  const { collections } = dataset;
  const matches = (value?: string) => value === first || value === second;
  const group = <K extends CollectionName>(collection: K, records: { id: string }[]) =>
    records.map(({ id }) => ({ collection, id }));
  return [
    ...group("location-names", collections["location-names"].filter(record => matches(record.locationId))),
    ...group("event-locations", collections["event-locations"].filter(record => matches(record.locationId))),
    ...group("person-locations", collections["person-locations"].filter(record => matches(record.locationId))),
    ...group("route-segments", collections["route-segments"].filter(record => matches(record.startLocationId) || matches(record.endLocationId))),
    ...group("shared-route-legs", collections["shared-route-legs"].filter(record => matches(record.startLocationId) || matches(record.endLocationId))),
    ...group("route-waypoints", collections["route-waypoints"].filter(record => matches(record.locationId))),
    ...group("editorial-reviews", collections["editorial-reviews"].filter(record => record.collection === "locations" && matches(record.recordId))),
  ];
}
