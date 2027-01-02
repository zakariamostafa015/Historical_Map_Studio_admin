import { z } from "zod";
import { atlasDisplaySchema } from "./atlas-display";
import { characterProfileSchema } from "./biography";
import { homeCurationCollection, homeCurationSchema, homeUseSchema } from "./home-curation-schema";
import { locationAppearanceSchema, locationStyleSettingsSchema } from "./location-appearance";
import {
  bounds, color, confidence, editorialStatus, historicalDate, ids, language, line, localized,
  metadata, multiPolygon, opacity, point, polygon, position, positive, schemaVersion, stableId,
  text, timestamp, webUrl, zoom,
} from "./data-values";

const evidence = { editorialStatus, citationIds: ids };
const historical = { ...evidence, confidence };
const visibleFrom = { minZoom: zoom, maxZoom: zoom };
const sequence = z.int().nonnegative();
export const routeInterpretations = ["documented", "approximate", "disputed", "illustrative", "stops-only"] as const;
export const routeTravelModes = ["land", "sea", "unknown"] as const;
const leg = {
  ...metadata, ...historical, startLocationId: stableId, endLocationId: stableId,
  geometry: line.nullable(), waypointIds: ids,
  explanation: localized.optional(), travelMode: z.enum(routeTravelModes).optional(),
};

// The keys are also the canonical filenames and the write allowlist.
const v1RecordSchemas = {
  maps: z.strictObject({
    ...metadata, ...evidence, mode: z.enum(["historical", "reference"]), label: localized,
    tileTemplate: text, bounds, ...visibleFrom, cameraBounds: bounds, nativeDetailZoom: zoom,
    attribution: text, attributionUrl: webUrl, license: text, sourceId: stableId,
  }),
  "map-styles": z.strictObject({
    ...metadata, editorialStatus, name: localized, mapId: stableId,
    raster: z.strictObject({ brightnessMin: opacity, brightnessMax: opacity, contrast: z.number().min(-1).max(1),
      saturation: z.number().min(-1).max(1), hueRotate: z.number().min(-360).max(360), opacity }),
    overlayTint: z.strictObject({ color, opacity }).optional(),
    seaTint: z.strictObject({ color, opacity }).nullable(),
    region: z.strictObject({ fill: color, border: color, fillOpacity: opacity, borderOpacity: opacity, softBorder: z.boolean() }),
    layers: z.array(z.strictObject({ id: stableId, visible: z.boolean() })),
  }),
  "label-styles": z.strictObject({
    ...metadata, editorialStatus, name: localized, fontFamily: text, fontWeight: z.int().min(100).max(900),
    size: positive, color, opacity, haloColor: color, haloWidth: z.number().nonnegative(), ...visibleFrom,
    priority: z.int(), language, alignment: z.enum(["start", "center", "end"]), collision: z.enum(["avoid", "allow"]),
  }),
  regions: z.strictObject({
    ...metadata, ...historical, name: localized, era: localized.optional(), validDuring: historicalDate,
    regionGroupId: stableId.optional(), notes: localized.optional(),
    alternateNames: z.array(z.strictObject({ name: localized, validDuring: historicalDate, citationIds: ids,
      explanation: localized.optional(), preferredForDisplay: z.boolean().optional() })),
    geometry: z.union([polygon, multiPolygon]).nullable(), labelAnchor: point.nullable(),
    ...visibleFrom, softBorder: z.boolean(), labelStyleId: stableId.optional(),
    boundaryEvidence: z.strictObject({ citationIds: ids.min(1), explanation: localized }).optional(),
    illustrativeBoundary: z.strictObject({ contextCitationIds: ids.min(1), explanation: localized }).optional(),
    appearance: z.strictObject({
      fill: color.optional(), fillOpacity: opacity.optional(), border: color.optional(), borderOpacity: opacity.optional(),
      dash: z.enum(["soft", "dashed", "dotted"]).optional(),
      labelColor: color.optional(), labelOpacity: opacity.optional(), labelSize: z.number().min(12).max(72).optional(),
      collision: z.enum(["avoid", "allow"]).optional(),
    }).optional(),
  }),
  locations: z.strictObject({
    ...metadata, ...historical, name: localized, featureType: stableId, geometry: z.union([point, polygon]).nullable(),
    modernReference: z.strictObject({ name: localized, centroid: point.nullable(), citationIds: ids }).nullable(),
    coordinateProvenance: z.strictObject({ description: text, citationIds: ids }).nullable(),
    accuracy: z.enum(["precise", "approximate", "disputed", "unknown"]),
    uncertaintyRadiusMeters: positive.nullable(), uncertaintyArea: polygon.nullable(),
    validDuring: historicalDate.optional(), notes: localized.optional(), mediaIds: ids.optional(),
    appearance: locationAppearanceSchema.optional(),
  }),
  "location-names": z.strictObject({
    ...metadata, ...evidence, locationId: stableId, name: text, language: text, script: text, validDuring: historicalDate,
  }),
  characters: z.strictObject({
    ...metadata, ...evidence, name: localized, color, explorerId: stableId.optional(), aliases: z.array(localized),
    biography: localized.optional(), biographyUrl: webUrl.optional(), biographyCitationIds: ids.optional(), mediaIds: ids.optional(),
  }),
  events: z.strictObject({
    ...metadata, ...historical, title: localized, summary: localized, detail: localized.optional(),
    category: stableId, date: historicalDate, mediaIds: ids.optional(), regionIds: ids.optional(),
    summaryCitationIds: ids.optional(), detailCitationIds: ids.optional(),
    narrative: z.array(z.strictObject({ id: stableId, heading: localized.optional(), body: localized,
      citationIds: ids })).optional(),
    readings: z.strictObject({
      verses: z.array(z.strictObject({ reference: text, text })).optional(),
      hadith: z.array(z.strictObject({ reference: text, text })).optional(),
      poetry: z.array(z.strictObject({ reference: text, text })).optional(),
      sourceTexts: z.array(z.strictObject({ sourceId: stableId, locator: text, text })).optional(),
    }).optional(),
  }),
  "event-participants": z.strictObject({ ...metadata, ...evidence, eventId: stableId, personId: stableId, role: stableId }),
  "event-locations": z.strictObject({ ...metadata, ...historical, eventId: stableId, locationId: stableId, role: stableId }),
  routes: z.strictObject({
    ...metadata, ...historical, personId: stableId, title: localized, date: historicalDate, sourceIds: ids,
    interpretation: z.enum(routeInterpretations),
    variantOfRouteId: stableId.optional(), explanation: localized.optional(), visible: z.boolean(),
    allowAnimation: z.boolean(), segmentIds: ids, movementContext: localized.optional(),
    participationCitationIds: ids.optional(), regionIds: ids.optional(),
  }),
  "route-segments": z.strictObject({
    ...leg, routeId: stableId, sequence, status: z.enum(["drawn", "undrawn", "shared"]),
    sharedLegId: stableId.optional(), sharedDirection: z.enum(["forward", "reverse"]).optional(),
    forkedFrom: z.strictObject({ id: stableId, revision: metadata.revision }).optional(),
  }),
  "shared-route-legs": z.strictObject({ ...leg, title: localized, status: z.enum(["drawn", "undrawn"]) }),
  "route-waypoints": z.strictObject({
    ...metadata, ...historical, segmentId: stableId.optional(), sharedLegId: stableId.optional(),
    sequence, position, locationId: stableId.optional(),
  }),
  "person-locations": z.strictObject({
    ...metadata, ...historical, personId: stableId, locationId: stableId, role: stableId, date: historicalDate,
  }),
  "route-event-links": z.strictObject({ ...metadata, ...evidence, routeId: stableId, eventId: stableId }),
  sources: z.strictObject({
    ...metadata, editorialStatus, kind: z.enum(["book", "article", "primary-text", "archive", "dataset", "website", "map"]),
    title: localized, authors: z.array(text), publisher: text.optional(), publicationDate: text.optional(),
    edition: text.optional(), url: webUrl.optional(), rights: text, attribution: text.optional(),
    lastCheckedAt: timestamp.optional(), notes: text.optional(),
  }),
  citations: z.strictObject({
    ...metadata, editorialStatus, sourceId: stableId, claim: localized,
    locator: z.strictObject({ kind: z.enum(["page", "section", "narration", "archive-id", "dataset-version", "url"]), value: text }),
    url: webUrl.optional(), quote: z.string().max(500).optional(), notes: text.optional(),
  }),
  media: z.strictObject({
    ...metadata, ...evidence, kind: z.enum(["image", "audio", "video", "document"]), title: localized,
    url: webUrl, sourceId: stableId, rights: text, attribution: text, restrictions: text, allowPublicLink: z.boolean().optional(),
  }),
  "editorial-reviews": z.strictObject({
    ...metadata, ...evidence,
    collection: z.enum(["maps", "map-styles", "label-styles", "regions", "locations", "location-names", "characters", "events",
      "event-participants", "event-locations", "routes", "route-segments", "shared-route-legs", "route-waypoints", "person-locations",
      "route-event-links", "sources", "citations", "media", "settings"]),
    recordId: stableId, recordRevision: metadata.revision, reviewer: text, notes: text,
  }),
  settings: z.strictObject({
    ...metadata, editorialStatus, defaultMapId: stableId, defaultMapStyleId: stableId.optional(),
    mapStyleIdsByMode: z.strictObject({ historical: stableId.optional(), reference: stableId.optional() }).optional(),
    defaultLabelStyleId: stableId.optional(), language, calendar: z.enum(["hijri", "gregorian"]),
    locationAppearance: locationStyleSettingsSchema.optional(),
    atlasDisplay: atlasDisplaySchema.optional(),
    timelineMode: z.enum(["historical-progress", "year-snapshot"]),
  }),
};

export type V1CollectionName = keyof typeof v1RecordSchemas;
export const v1CollectionNames = Object.keys(v1RecordSchemas) as V1CollectionName[];
export const bindingTargetCollections = v1CollectionNames.filter(name => name !== "settings" && name !== "editorial-reviews");
export const legacyHistoricalCollections = ["persons", "relationships", "sources", "locations", "events", "event-participants",
  "person-locations", "routes", "media"] as const;
export const legacyRecordKeySchema = z.strictObject({ catalog: z.literal("islamic-history-explorer"),
  collection: z.enum(legacyHistoricalCollections), id: stableId });
export const bindingTargetSchema = z.strictObject({ collection: z.enum(bindingTargetCollections), id: stableId });
export const bindingCollection = "external-identity-bindings";
export const identityBindingSchema = z.strictObject({
  ...metadata, schemaVersion: z.literal(2), ...evidence, citationIds: ids.min(1),
  source: legacyRecordKeySchema, primary: bindingTargetSchema, dependents: z.array(bindingTargetSchema), rationale: text,
});

const characterV3 = v1RecordSchemas.characters.extend({ profile: characterProfileSchema.optional() });
export const relationshipCollection = "relationship-claims";
const familyClaim = {
  ...metadata, ...evidence, confidence: z.enum(["documented", "approximate", "disputed", "unknown"]),
  fromPersonId: stableId, toPersonId: stableId, validDuring: historicalDate.optional(),
  originalText: text.optional(), disputeId: stableId.optional(),
};
const relationshipClaimSchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...familyClaim, kind: z.literal("parentage"), parentRole: z.enum(["father", "mother"]).optional() }),
  z.strictObject({ ...familyClaim, kind: z.literal("spouse") }),
]);
export const eventRelationCollection = "event-relations";
const eventRelationSchema = z.strictObject({
  ...metadata, ...evidence, fromEventId: stableId, toEventId: stableId, originalText: text.optional(),
});
export const routeStopEventCollection = "route-stop-event-links";
const stopEvent = {
  ...metadata, ...evidence, routeId: stableId, eventId: stableId, segmentId: stableId, locationId: stableId,
  confidence: z.literal("documented"),
};
const routeStopEventSchema = z.discriminatedUnion("stopKind", [
  z.strictObject({ ...stopEvent, stopKind: z.enum(["start", "end"]) }),
  z.strictObject({ ...stopEvent, stopKind: z.literal("waypoint"), waypointId: stableId }),
]);
const mediaV2 = v1RecordSchemas.media.extend({ schemaVersion: z.literal(2), homeUse: homeUseSchema });
const media = z.discriminatedUnion("schemaVersion", [v1RecordSchemas.media, mediaV2]);
export const recordSchemas = { ...v1RecordSchemas, characters: characterV3, media, [bindingCollection]: identityBindingSchema,
  [relationshipCollection]: relationshipClaimSchema, [eventRelationCollection]: eventRelationSchema,
  [routeStopEventCollection]: routeStopEventSchema, [homeCurationCollection]: homeCurationSchema };
type RecordSchemas = typeof recordSchemas;
export type CollectionName = keyof RecordSchemas;
export type StudioRecord<K extends CollectionName = CollectionName> = z.infer<RecordSchemas[K]>;
export const collectionNames = Object.keys(recordSchemas) as CollectionName[];
export function isCollectionName(name: string): name is CollectionName {
  return Object.hasOwn(recordSchemas, name);
}

const v1Arrays = Object.fromEntries(v1CollectionNames.map((name) => [name, z.array(v1RecordSchemas[name])])) as
  { [K in V1CollectionName]: z.ZodArray<typeof v1RecordSchemas[K]> };

export const versionFileSchema = z.strictObject({ schemaVersion });
export const v1DatasetSchema = z.strictObject({ ...versionFileSchema.shape,
  collections: z.strictObject({ ...v1Arrays, "shared-route-legs": v1Arrays["shared-route-legs"].default([]) }),
});
export const v2DatasetSchema = z.strictObject({ schemaVersion: z.literal(2),
  collections: z.strictObject({ ...v1Arrays, [bindingCollection]: z.array(identityBindingSchema) }),
});
export const v3DatasetSchema = z.strictObject({ schemaVersion: z.literal(3),
  collections: v2DatasetSchema.shape.collections.extend({ characters: z.array(characterV3) }),
});
export const v4DatasetSchema = z.strictObject({ schemaVersion: z.literal(4),
  collections: v3DatasetSchema.shape.collections.extend({ [relationshipCollection]: z.array(relationshipClaimSchema) }),
});
export const v5DatasetSchema = z.strictObject({ schemaVersion: z.literal(5),
  collections: v4DatasetSchema.shape.collections.extend({ [eventRelationCollection]: z.array(eventRelationSchema) }),
});
export const v6DatasetSchema = z.strictObject({ schemaVersion: z.literal(6),
  collections: v5DatasetSchema.shape.collections.extend({ [routeStopEventCollection]: z.array(routeStopEventSchema) }),
});
export const v7DatasetSchema = z.strictObject({ schemaVersion: z.literal(7),
  collections: v6DatasetSchema.shape.collections.extend({
    media: z.array(media), [homeCurationCollection]: z.array(homeCurationSchema).max(1),
  }),
});
export const latestDatasetVersion = 7;
export const datasetSchema = z.discriminatedUnion("schemaVersion", [v1DatasetSchema, v2DatasetSchema, v3DatasetSchema, v4DatasetSchema,
  v5DatasetSchema, v6DatasetSchema, v7DatasetSchema]);
export type SnapshotVersion = z.infer<typeof datasetSchema>["schemaVersion"];
export type StudioDataset = {
  schemaVersion: SnapshotVersion;
  collections: Omit<z.infer<typeof v3DatasetSchema>["collections"], typeof bindingCollection | "media"> &
    { media: StudioRecord<"media">[];
      [bindingCollection]?: StudioRecord<typeof bindingCollection>[];
      [relationshipCollection]?: StudioRecord<typeof relationshipCollection>[];
      [eventRelationCollection]?: StudioRecord<typeof eventRelationCollection>[];
      [routeStopEventCollection]?: StudioRecord<typeof routeStopEventCollection>[];
      [homeCurationCollection]?: StudioRecord<typeof homeCurationCollection>[] };
};

export function snapshotCollections(version: SnapshotVersion): CollectionName[] {
  const names: CollectionName[] = [...v1CollectionNames];
  if (version >= 2) names.push(bindingCollection);
  if (version >= 4) names.push(relationshipCollection);
  if (version >= 5) names.push(eventRelationCollection);
  if (version >= 6) names.push(routeStopEventCollection);
  if (version >= 7) names.push(homeCurationCollection);
  return names;
}

export function collectionRecords<K extends CollectionName>(dataset: StudioDataset, collection: K): StudioRecord<K>[] {
  return (dataset.collections[collection] ?? []) as StudioRecord<K>[];
}
