import { z } from "zod";
import { position, stableId, webUrl } from "../src/domain/data-values";

const ids = z.array(stableId);
const confidence = z.enum(["verified", "approximate", "disputed", "unknown"]);
const calendar = z.enum(["hijri", "gregorian"]);
const year = z.int().refine(value => value !== 0);
const datePoint = z.discriminatedUnion("precision", [
  z.strictObject({ precision: z.literal("unknown"), year: z.null(), month: z.null(), day: z.null() }),
  z.strictObject({ precision: z.literal("year"), year, month: z.null(), day: z.null() }),
  z.strictObject({ precision: z.literal("month"), year, month: z.int().min(1).max(12), day: z.null() }),
  z.strictObject({ precision: z.literal("day"), year, month: z.int().min(1).max(12), day: z.int().min(1).max(31) }),
]);
const date = z.strictObject({ calendar, start: datePoint, end: datePoint.nullable(), approximate: z.boolean() });
export type LegacyDate = z.infer<typeof date>;
const notes = z.string().nullable();
const evidence = { id: stableId, confidence, sourceIds: ids, notes };

export const legacyInputSchemas = {
  persons: z.strictObject({ ...evidence, name: z.string(), titles: z.array(z.string()), isPrincipal: z.boolean(),
    birth: date, death: date, biography: z.json().nullable(), mediaIds: ids }),
  relationships: z.strictObject({ ...evidence, parentId: stableId, childId: stableId, type: z.enum(["father", "mother"]) }),
  "genealogy-configurations": z.strictObject({ id: stableId, personId: stableId, rootPersonIds: ids, notes }),
  locations: z.strictObject({ ...evidence, name: z.string(), description: z.string(),
    type: z.enum(["city", "settlement", "cave", "mountain", "battlefield", "other"]),
    coordinates: position.nullable(), coordinateSourceIds: ids, coordinateAccuracy: confidence }),
  events: z.strictObject({ ...evidence, title: z.string(), description: z.string(), date,
    category: z.enum(["birth", "death", "migration", "battle", "conquest", "pilgrimage", "marriage", "political", "religious", "other"]),
    locationIds: ids, relatedEventIds: ids, mediaIds: ids }),
  "event-participants": z.strictObject({ ...evidence, eventId: stableId, personId: stableId, role: z.string() }),
  "person-locations": z.strictObject({ ...evidence, personId: stableId, locationId: stableId, date, description: z.string() }),
  routes: z.strictObject({ ...evidence, personId: stableId, title: z.string(), startLocationId: stableId, endLocationId: stableId,
    coordinates: z.array(position), date, eventIds: ids }),
  sources: z.strictObject({ id: stableId, title: z.string(), author: z.string().nullable(), locator: z.string(),
    url: webUrl, accessedOn: z.iso.date(), notes }),
  media: z.strictObject({ id: stableId, title: z.string(), kind: z.enum(["image", "audio", "video"]), url: webUrl,
    attribution: z.string(), license: z.string(), sourceIds: ids }),
  settings: z.strictObject({ maxComparedPersons: z.int().positive(), defaultYear: year, defaultCalendar: calendar,
    defaultTimelineMode: z.enum(["historical-progress", "year-snapshot"]) }),
};

const richNode = z.strictObject({ type: z.string(), text: z.string().optional(), attrs: z.record(z.string(), z.json()).optional(),
  marks: z.array(z.json()).optional(), content: z.array(z.json()).optional() });

export function inspectLegacyBiography(biography: unknown) {
  const anchors: { path: string; sourceId: string }[] = [];
  const findings: { path: string; detail: string }[] = [];
  function visit(raw: unknown, path: string, depth: number) {
    if (depth > 32) throw new Error(`${path}: biography exceeds the supported depth`);
    const node = richNode.parse(raw);
    if (node.type === "sourceReference") {
      const sourceId = stableId.parse(node.attrs?.sourceId);
      anchors.push({ path, sourceId });
    } else if (!["doc", "paragraph", "text"].includes(node.type) || node.attrs || node.marks?.length) {
      findings.push({ path, detail: `Preserve ${node.type} and its formatting for biography compatibility review.` });
    }
    node.content?.forEach((child, index) => visit(child, `${path}/content/${index}`, depth + 1));
  }
  if (biography !== null) visit(biography, "/biography", 0);
  return { anchors, findings };
}
