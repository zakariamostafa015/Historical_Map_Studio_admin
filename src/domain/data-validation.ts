import { z } from "zod";
import { homeCurationCollection } from "./home-curation-schema";
import { atlasCameraProblem } from "./atlas-display";
import { biographyLines, profileCitationFields } from "./biography";
import { findAreaIssue } from "../lib/geo/validate-area";
import { relationshipIssues } from "./genealogy";
import type { Area, DatePoint, HistoricalDate } from "./data-values";
import { resolveLocationAppearance } from "./location-appearance";
import { parseNarrative, safeWebLink } from "./narrative";
import { routeIssues } from "./route-validation";
import { bindingCollection, collectionNames, collectionRecords, datasetSchema, eventRelationCollection, isCollectionName, relationshipCollection, routeStopEventCollection,
  type CollectionName, type StudioDataset, type StudioRecord } from "./studio-data";

export type DataIssue = {
  collection: CollectionName | null;
  recordId: string | null;
  path: (string | number)[];
  code: string;
  message: string;
};

export type DataValidation = { ok: true; data: StudioDataset } | { ok: false; issues: DataIssue[] };
type Report = (path: DataIssue["path"], code: string, message: string) => void;

function asObject(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
}

function structuralIssues(input: unknown, error: z.ZodError): DataIssue[] {
  const collections = asObject(asObject(input)?.collections);
  return error.issues.map((issue) => {
    const path = issue.path.map((part) => typeof part === "symbol" ? String(part) : part);
    const [, key, index] = path;
    if (path[0] !== "collections" || typeof key !== "string" || !isCollectionName(key)) {
      return { collection: null, recordId: null, path, code: issue.code, message: issue.message };
    }
    const rows = collections?.[key];
    const candidateId = Array.isArray(rows) && typeof index === "number" ? asObject(rows[index])?.id : undefined;
    return { collection: key, recordId: typeof candidateId === "string" ? candidateId : null,
      path: path.slice(typeof candidateId === "string" ? 3 : 2), code: issue.code, message: issue.message };
  });
}

type Calendar = "gregorian" | "hijri";

function daysInMonth(calendar: Calendar, year: number, month: number): number {
  if (calendar === "hijri") return 30;
  const astronomicalYear = year < 0 ? year + 1 : year;
  const leap = astronomicalYear % 4 === 0 && (astronomicalYear % 100 !== 0 || astronomicalYear % 400 === 0);
  if (month === 2) return leap ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function dateBoundary(point: DatePoint, calendar: Calendar, last: boolean): [number, number, number] {
  const month = point.precision === "year" ? (last ? 12 : 1) : point.month;
  const day = point.precision === "day" ? point.day : (last ? daysInMonth(calendar, point.year, month) : 1);
  return [point.year, month, day];
}

function validateDate(date: HistoricalDate, base: DataIssue["path"], report: Report): void {
  if (date.kind === "unknown") return;
  function validatePoint(point: DatePoint, calendar: Calendar, path: DataIssue["path"]) {
    if (point.precision === "day" && point.day > daysInMonth(calendar, point.year, point.month)) {
      report([...path, "day"], "invalid_date", "The day is outside this calendar month.");
    }
  }
  function validateRange(start: DatePoint, end: DatePoint, calendar: Calendar, path: DataIssue["path"]) {
    validatePoint(start, calendar, [...path, "start"]);
    validatePoint(end, calendar, [...path, "end"]);
    const [startYear, startMonth, startDay] = dateBoundary(start, calendar, false);
    const [endYear, endMonth, endDay] = dateBoundary(end, calendar, true);
    const order = startYear - endYear || startMonth - endMonth || startDay - endDay;
    if (order > 0) report([...path, "end"], "invalid_range", "The inclusive range ends before it starts.");
  }
  if (date.kind === "point") validatePoint(date.date, date.calendar, [...base, "date"]);
  else validateRange(date.start, date.end, date.calendar, base);
  if (date.estimatedOverlap) {
    const { start, end, calendar } = date.estimatedOverlap;
    const path = [...base, "estimatedOverlap"];
    if (calendar === date.calendar) report([...path, "calendar"], "invalid_calendar", "Use the other calendar for an estimated overlap.");
    validateRange(start, end, calendar, path);
  }
}

type Reference = [field: string, target: CollectionName];
export const recordReferences: Partial<Record<CollectionName, Reference[]>> = {
  maps: [["sourceId", "sources"]],
  "map-styles": [["mapId", "maps"]],
  regions: [["labelStyleId", "label-styles"]],
  locations: [["mediaIds", "media"]],
  "location-names": [["locationId", "locations"]],
  characters: [["mediaIds", "media"], ["biographyCitationIds", "citations"]],
  [relationshipCollection]: [["fromPersonId", "characters"], ["toPersonId", "characters"]],
  events: [["mediaIds", "media"], ["regionIds", "regions"], ["summaryCitationIds", "citations"], ["detailCitationIds", "citations"]],
  "event-participants": [["eventId", "events"], ["personId", "characters"]],
  "event-locations": [["eventId", "events"], ["locationId", "locations"]],
  [eventRelationCollection]: [["fromEventId", "events"], ["toEventId", "events"]],
  routes: [["personId", "characters"], ["sourceIds", "sources"], ["segmentIds", "route-segments"],
    ["variantOfRouteId", "routes"], ["participationCitationIds", "citations"], ["regionIds", "regions"]],
  "route-segments": [["routeId", "routes"], ["startLocationId", "locations"], ["endLocationId", "locations"],
    ["waypointIds", "route-waypoints"], ["sharedLegId", "shared-route-legs"]],
  "shared-route-legs": [["startLocationId", "locations"], ["endLocationId", "locations"], ["waypointIds", "route-waypoints"]],
  "route-waypoints": [["segmentId", "route-segments"], ["locationId", "locations"], ["sharedLegId", "shared-route-legs"]],
  "person-locations": [["personId", "characters"], ["locationId", "locations"]],
  "route-event-links": [["routeId", "routes"], ["eventId", "events"]],
  [routeStopEventCollection]: [["routeId", "routes"], ["eventId", "events"], ["segmentId", "route-segments"],
    ["locationId", "locations"], ["waypointId", "route-waypoints"]],
  citations: [["sourceId", "sources"]],
  media: [["sourceId", "sources"]],
  settings: [["defaultMapId", "maps"], ["defaultMapStyleId", "map-styles"], ["defaultLabelStyleId", "label-styles"]],
};

const uniqueRelationships: Partial<Record<CollectionName, string[]>> = {
  "event-participants": ["eventId", "personId", "role"],
  "event-locations": ["eventId", "locationId", "role"],
  [eventRelationCollection]: ["fromEventId", "toEventId"],
  "route-event-links": ["routeId", "eventId"],
  [routeStopEventCollection]: ["routeId", "eventId"],
};

export function validateDatasetShape(input: unknown): DataValidation {
  const version = asObject(input)?.schemaVersion;
  if (version !== undefined && !datasetSchema.options.some(schema => schema.shape.schemaVersion.value === version)) {
    return { ok: false, issues: [{ collection: null, recordId: null, path: ["schemaVersion"],
      code: "unsupported_schema_version", message: "Studio supports snapshot versions 1 through 7." }] };
  }
  const parsed = datasetSchema.safeParse(input);
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, issues: structuralIssues(input, parsed.error) };
}

export function validateDataset(input: unknown): DataValidation {
  const parsed = validateDatasetShape(input);
  if (!parsed.ok) return parsed;
  const { collections } = parsed.data;
  const lookup = new Map<CollectionName, Map<string, StudioRecord>>();
  const issues: DataIssue[] = [];
  const issueFor = (collection: CollectionName, recordId: string | null): Report => (path, code, message) => {
    issues.push({ collection, recordId, path, code, message });
  };

  for (const name of collectionNames) {
    const rows = new Map<string, StudioRecord>();
    for (const record of collectionRecords(parsed.data, name)) {
      if (rows.has(record.id)) issueFor(name, record.id)(["id"], "duplicate_id", "Record IDs must be unique within a collection.");
      rows.set(record.id, record);
    }
    lookup.set(name, rows);
  }

  function checkReference(target: CollectionName, id: string, path: DataIssue["path"], report: Report) {
    if (!lookup.get(target)?.has(id)) report(path, "missing_reference", `No ${target} record has ID '${id}'.`);
  }

  function checkReferences(target: CollectionName, ids: string[], path: DataIssue["path"], report: Report) {
    const seen = new Set<string>();
    ids.forEach((id, index) => {
      if (seen.has(id)) report([...path, index], "duplicate_reference", "This reference already appears in the list.");
      else checkReference(target, id, [...path, index], report);
      seen.add(id);
    });
  }

  for (const name of collectionNames) {
    const unique = new Set<string>();
    for (const record of collectionRecords(parsed.data, name)) {
      const report = issueFor(name, record.id);
      if (Date.parse(record.updatedAt) < Date.parse(record.createdAt)) report(["updatedAt"], "invalid_date", "Update precedes creation.");
      if ("citationIds" in record) checkReferences("citations", record.citationIds, ["citationIds"], report);
      if ("date" in record) validateDate(record.date, ["date"], report);
      if ("validDuring" in record && record.validDuring) validateDate(record.validDuring, ["validDuring"], report);
      if ("minZoom" in record && record.minZoom > record.maxZoom) report(["maxZoom"], "invalid_range", "Maximum zoom is below minimum zoom.");
      if ("fromEventId" in record && record.fromEventId === record.toEventId) {
        report(["toEventId"], "self_event_relation", "Choose a different event for this link.");
      }
      const fields = record as Record<string, unknown>;
      for (const [field, target] of recordReferences[name] ?? []) {
        const value = fields[field];
        if (typeof value === "string") checkReference(target, value, [field], report);
        if (Array.isArray(value)) checkReferences(target, value, [field], report);
      }
      const uniqueFields = uniqueRelationships[name];
      if (uniqueFields) {
        const key = JSON.stringify(uniqueFields.map((field) => fields[field]));
        if (unique.has(key)) report(uniqueFields, "duplicate_relationship", "This relationship already exists.");
        unique.add(key);
      }
    }
  }

  issues.push(...relationshipIssues(collectionRecords(parsed.data, relationshipCollection)));

  for (const media of collections.media) {
    if (media.schemaVersion === 2) checkReferences("citations", media.homeUse.citationIds,
      ["homeUse", "citationIds"], issueFor("media", media.id));
  }
  for (const home of collectionRecords(parsed.data, homeCurationCollection)) {
    const report = issueFor(homeCurationCollection, home.id);
    if (new TextEncoder().encode(JSON.stringify(home)).length > 64 * 1024) {
      report(["items"], "curation_too_large", "Home curation must fit within 64 KiB.");
    }
    function copy(value: { citationIds?: string[]; visual?: { kind: string; mediaId?: string } }, path: DataIssue["path"]) {
      checkReferences("citations", value.citationIds ?? [], [...path, "citationIds"], report);
      if (value.visual?.mediaId) checkReference("media", value.visual.mediaId, [...path, "visual", "mediaId"], report);
    }
    const itemIds = new Set<string>();
    home.items.forEach((item, index) => {
      const path = ["items", index];
      if (itemIds.has(item.id)) report([...path, "id"], "duplicate_id", "Use a unique placement ID.");
      itemIds.add(item.id);
      copy(item, path);
      if (item.kind === "record") checkReference(item.target.collection, item.target.id, [...path, "target", "id"], report);
      else {
        const stepIds = new Set<string>();
        item.steps.forEach((step, stepIndex) => {
          const field = [...path, "steps", stepIndex];
          if (stepIds.has(step.id)) report([...field, "id"], "duplicate_id", "Use a unique step ID within the path.");
          stepIds.add(step.id);
          checkReference(step.target.collection, step.target.id, [...field, "target", "id"], report);
          copy(step, field);
        });
      }
    });
  }

  const sourceKeys = new Set<string>();
  for (const record of collectionRecords(parsed.data, bindingCollection)) {
    const report = issueFor(bindingCollection, record.id);
    const key = JSON.stringify([record.source.catalog, record.source.collection, record.source.id]);
    if (sourceKeys.has(key)) report(["source"], "duplicate_external_identity", "This external identity already has a binding.");
    sourceKeys.add(key);
    checkReference(record.primary.collection, record.primary.id, ["primary", "id"], report);
    const targets = new Set([`${record.primary.collection}/${record.primary.id}`]);
    record.dependents.forEach(({ collection, id }, index) => {
      const target = `${collection}/${id}`;
      if (targets.has(target)) report(["dependents", index], "duplicate_reference", "This target already appears in the binding.");
      else checkReference(collection, id, ["dependents", index, "id"], report);
      targets.add(target);
    });
  }

  const explorerIds = new Set<string>();
  for (const settings of collections.settings) {
    if (!settings.atlasDisplay) continue;
    const problem = atlasCameraProblem(settings.atlasDisplay.initialCamera);
    if (problem) issueFor("settings", settings.id)(["atlasDisplay", "initialCamera"], "invalid_atlas_camera", problem);
  }
  for (const person of collectionRecords(parsed.data, "characters")) {
    const report = issueFor("characters", person.id);
    if (person.explorerId) {
      if (explorerIds.has(person.explorerId)) report(["explorerId"], "duplicate_explorer_id", "Explorer IDs must identify one character.");
      explorerIds.add(person.explorerId);
    }
    if (person.biographyUrl && !safeWebLink(person.biographyUrl)) report(["biographyUrl"], "unsafe_link", "Use an HTTP or HTTPS link.");
    for (const { path, ids } of profileCitationFields(person.profile)) checkReferences("citations", ids, path, report);
    for (const field of ["birth", "death"] as const) {
      const life = person.profile?.[field];
      if (life) validateDate(life.date, ["profile", field, "date"], report);
    }
    for (const language of ["ar", "en"] as const) {
      const ids = new Set<string>();
      person.profile?.biography?.[language]?.forEach((block, index) => {
        const blockPath = ["profile", "biography", language, index];
        if (ids.has(block.id)) report([...blockPath, "id"], "duplicate_id", "Biography block IDs must be unique in each language.");
        ids.add(block.id);
        for (const { content, path } of biographyLines(block)) {
          if (!content.some(run => run.kind === "text" && run.text.trim())) {
            report([...blockPath, ...path], "empty_biography_text", "Enter text for this heading, paragraph, quotation or list item.");
          }
          content.forEach((run, position) => {
            if (run.kind === "text" && run.href !== undefined && !safeWebLink(run.href)) {
              report([...blockPath, ...path, position, "href"], "unsafe_link", "Use an HTTP or HTTPS link.");
            }
          });
        }
      });
    }
  }
  for (const event of collections.events) {
    const report = issueFor("events", event.id);
    const sections = new Set<string>();
    event.narrative?.forEach((section, index) => {
      const path = ["narrative", index];
      if (sections.has(section.id)) report([...path, "id"], "duplicate_id", "Narrative section IDs must be unique within the event.");
      sections.add(section.id);
      checkReferences("citations", section.citationIds, [...path, "citationIds"], report);
      for (const language of ["ar", "en"] as const) {
        const body = section.body[language];
        if (body !== undefined && !parseNarrative(body)?.length) report([...path, "body", language], "invalid_narrative",
          "Enter narrative text within the size limit and use HTTP or HTTPS links.");
      }
    });
  }
  function checkArea(area: Area, field: string, report: Report) {
    const issue = findAreaIssue(area);
    if (issue) report([field, "coordinates", ...issue.path], "invalid_geometry", issue.message);
  }

  const mapModes = new Set<string>();
  for (const map of collections.maps) {
    const report = issueFor("maps", map.id);
    if (mapModes.has(map.mode)) report(["mode"], "duplicate_mode", "There can be only one map per mode.");
    mapModes.add(map.mode);
    for (const field of ["bounds", "cameraBounds"] as const) {
      const [west, south, east, north] = map[field];
      if (west >= east || south >= north) report([field], "invalid_bounds", "Use west, south, east, north in that order.");
    }
    if (!map.tileTemplate.match(/^(?:\/(?![\\/])|https:\/\/)/) || /[\\\s]/.test(map.tileTemplate)
        || !["{z}", "{x}", "{y}"].every((token) => map.tileTemplate.includes(token))) {
      report(["tileTemplate"], "invalid_template", "Use a same-origin path or HTTPS XYZ tile template.");
    }
  }
  for (const style of collections["map-styles"]) {
    const report = issueFor("map-styles", style.id);
    if (style.raster.brightnessMin > style.raster.brightnessMax) report(["raster", "brightnessMax"], "invalid_range", "Maximum brightness is below minimum brightness.");
    if (new Set(style.layers.map(({ id }) => id)).size !== style.layers.length) report(["layers"], "duplicate_layer", "Layer IDs must be unique.");
  }
  if (collections.settings.length > 1) issueFor("settings", null)([], "invalid_cardinality", "Use at most one settings record.");
  for (const settings of collections.settings) {
    const styles = settings.locationAppearance;
    if (styles) {
      const report = issueFor("settings", settings.id);
      const global = resolveLocationAppearance({ defaults: styles.defaults }, "").label;
      if (global.minZoom > global.maxZoom) report(["locationAppearance", "defaults", "label", "maxZoom"],
        "invalid_range", "Maximum zoom is below minimum zoom.");
      for (const category of Object.keys(styles.byCategory ?? {})) {
        const label = resolveLocationAppearance(styles, category).label;
        if (label.minZoom > label.maxZoom) report(["locationAppearance", "byCategory", category, "label", "maxZoom"],
          "invalid_range", "Maximum zoom is below minimum zoom.");
      }
    }
    for (const mode of ["historical", "reference"] as const) {
      const id = settings.mapStyleIdsByMode?.[mode];
      if (!id) continue;
      const path = ["mapStyleIdsByMode", mode];
      const report = issueFor("settings", settings.id);
      checkReference("map-styles", id, path, report);
      const style = lookup.get("map-styles")?.get(id);
      if (style && "mapId" in style && collections.maps.find(map => map.id === style.mapId)?.mode !== mode) {
        report(path, "wrong_basemap", "Select an appearance style for this basemap.");
      }
    }
  }

  for (const location of collections.locations) {
    const report = issueFor("locations", location.id);
    if (location.appearance?.label) {
      const label = resolveLocationAppearance(collections.settings[0]?.locationAppearance, location.featureType, location.appearance).label;
      if (label.minZoom > label.maxZoom) report(["appearance", "label", "maxZoom"],
        "invalid_range", "Maximum zoom is below minimum zoom.");
    }
    if (location.geometry?.type === "Polygon") checkArea(location.geometry, "geometry", report);
    if (location.uncertaintyArea) checkArea(location.uncertaintyArea, "uncertaintyArea", report);
    if (location.geometry && !location.coordinateProvenance) report(["coordinateProvenance"], "missing_provenance", "Describe the origin of the historical coordinates.");
    if (!location.geometry && location.accuracy !== "unknown") report(["accuracy"], "invalid_accuracy", "Use unknown accuracy when historical geometry is missing.");
    if (location.modernReference) checkReferences("citations", location.modernReference.citationIds, ["modernReference", "citationIds"], report);
    if (location.coordinateProvenance) checkReferences("citations", location.coordinateProvenance.citationIds, ["coordinateProvenance", "citationIds"], report);
  }
  for (const region of collections.regions) {
    const report = issueFor("regions", region.id);
    if (region.boundaryEvidence) {
      checkReferences("citations", region.boundaryEvidence.citationIds, ["boundaryEvidence", "citationIds"], report);
    }
    if (region.illustrativeBoundary) {
      checkReferences("citations", region.illustrativeBoundary.contextCitationIds, ["illustrativeBoundary", "contextCitationIds"], report);
      if (region.boundaryEvidence) report(["illustrativeBoundary"], "conflicting_boundary_evidence",
        "An illustrative overlay cannot also claim boundary evidence.");
      if (region.geometry && (region.validDuring.kind === "unknown" || region.validDuring.certainty === "unknown")) {
        report(["validDuring"], "missing_boundary_period", "Provide the dated period for the illustrative overlay.");
      }
    }
    if (region.geometry) {
      checkArea(region.geometry, "geometry", report);
      if (!region.softBorder) report(["softBorder"], "invalid_border", "Render historical area outlines as soft boundaries.");
    }
    region.alternateNames.forEach((name, index) => {
      const path = ["alternateNames", index];
      validateDate(name.validDuring, [...path, "validDuring"], report);
      checkReferences("citations", name.citationIds, [...path, "citationIds"], report);
    });
  }
  for (const citation of collections.citations) {
    if (citation.locator.kind === "url" && !safeWebLink(citation.locator.value)) {
      issueFor("citations", citation.id)(["locator", "value"], "invalid_locator", "Provide an HTTP(S) locator URL.");
    }
  }
  for (const review of collections["editorial-reviews"]) {
    const record = lookup.get(review.collection)?.get(review.recordId);
    const report = issueFor("editorial-reviews", review.id);
    checkReference(review.collection, review.recordId, ["recordId"], report);
    if (record && review.recordRevision > record.revision) report(["recordRevision"], "invalid_revision", "The review references a future record revision.");
  }

  for (const issue of routeIssues(collections)) issues.push(issue);

  return issues.length ? { ok: false, issues } : { ok: true, data: parsed.data };
}
