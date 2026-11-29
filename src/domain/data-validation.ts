import { z } from "zod";
import { findAreaIssue, samePosition } from "../lib/geo/validate-area";
import type { Area, DatePoint, HistoricalDate } from "./data-values";
import { resolveLocationAppearance } from "./location-appearance";
import { parseNarrative, safeWebLink } from "./narrative";
import { collectionNames, datasetSchema, isCollectionName, type CollectionName, type StudioDataset, type StudioRecord } from "./studio-data";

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
const recordReferences: Partial<Record<CollectionName, Reference[]>> = {
  maps: [["sourceId", "sources"]],
  "map-styles": [["mapId", "maps"]],
  regions: [["labelStyleId", "label-styles"]],
  locations: [["mediaIds", "media"]],
  "location-names": [["locationId", "locations"]],
  characters: [["mediaIds", "media"], ["biographyCitationIds", "citations"]],
  events: [["mediaIds", "media"], ["regionIds", "regions"], ["summaryCitationIds", "citations"], ["detailCitationIds", "citations"]],
  "event-participants": [["eventId", "events"], ["personId", "characters"]],
  "event-locations": [["eventId", "events"], ["locationId", "locations"]],
  routes: [["personId", "characters"], ["sourceIds", "sources"], ["segmentIds", "route-segments"], ["variantOfRouteId", "routes"]],
  "route-segments": [["routeId", "routes"], ["startLocationId", "locations"], ["endLocationId", "locations"], ["waypointIds", "route-waypoints"]],
  "route-waypoints": [["segmentId", "route-segments"], ["locationId", "locations"]],
  "person-locations": [["personId", "characters"], ["locationId", "locations"]],
  "route-event-links": [["routeId", "routes"], ["eventId", "events"]],
  citations: [["sourceId", "sources"]],
  media: [["sourceId", "sources"]],
  settings: [["defaultMapId", "maps"], ["defaultMapStyleId", "map-styles"], ["defaultLabelStyleId", "label-styles"]],
};

const uniqueRelationships: Partial<Record<CollectionName, string[]>> = {
  "event-participants": ["eventId", "personId", "role"],
  "event-locations": ["eventId", "locationId", "role"],
  "route-event-links": ["routeId", "eventId"],
};

function findCycle(id: string, parents: Map<string, string | undefined>, checked: Set<string>): boolean {
  const path = new Set<string>();
  for (let parent: string | undefined = id; parent && !checked.has(parent); parent = parents.get(parent)) {
    if (path.has(parent)) return true;
    path.add(parent);
  }
  for (const visited of path) checked.add(visited);
  return false;
}

export function validateDatasetShape(input: unknown): DataValidation {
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
    for (const record of collections[name]) {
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
    for (const record of collections[name]) {
      const report = issueFor(name, record.id);
      if (Date.parse(record.updatedAt) < Date.parse(record.createdAt)) report(["updatedAt"], "invalid_date", "Update precedes creation.");
      if ("citationIds" in record) checkReferences("citations", record.citationIds, ["citationIds"], report);
      if ("date" in record) validateDate(record.date, ["date"], report);
      if ("validDuring" in record && record.validDuring) validateDate(record.validDuring, ["validDuring"], report);
      if ("minZoom" in record && record.minZoom > record.maxZoom) report(["maxZoom"], "invalid_range", "Maximum zoom is below minimum zoom.");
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

  const explorerIds = new Set<string>();
  for (const person of collections.characters) {
    const report = issueFor("characters", person.id);
    if (person.explorerId) {
      if (explorerIds.has(person.explorerId)) report(["explorerId"], "duplicate_explorer_id", "Explorer IDs must identify one character.");
      explorerIds.add(person.explorerId);
    }
    if (person.biographyUrl && !safeWebLink(person.biographyUrl)) report(["biographyUrl"], "unsafe_link", "Use an HTTP or HTTPS link.");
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

  const routes = new Map(collections.routes.map((route) => [route.id, route]));
  const segments = new Map(collections["route-segments"].map((segment) => [segment.id, segment]));
  const waypoints = new Map(collections["route-waypoints"].map((waypoint) => [waypoint.id, waypoint]));
  const routeParents = new Map(collections.routes.map((route) => [route.id, route.variantOfRouteId]));
  const checkedParents = new Set<string>();
  for (const route of collections.routes) {
    const report = issueFor("routes", route.id);
    if (findCycle(route.id, routeParents, checkedParents)) report(["variantOfRouteId"], "cyclic_reference", "Route alternatives cannot form a cycle.");
    if (route.interpretation === "illustrative" && !route.explanation) report(["explanation"], "missing_explanation", "Explain the illustrative reconstruction.");
    if (route.allowAnimation && !route.segmentIds.some((id) => segments.get(id)?.status === "drawn")) {
      report(["allowAnimation"], "missing_geometry", "Animation requires a drawn segment.");
    }
    route.segmentIds.forEach((id, index) => {
      const segment = segments.get(id);
      if (segment && (segment.routeId !== route.id || segment.sequence !== index)) {
        report(["segmentIds", index], "invalid_sequence", "Segment ownership and sequence must match the route list.");
      }
    });
  }
  for (const segment of collections["route-segments"]) {
    const report = issueFor("route-segments", segment.id);
    const route = routes.get(segment.routeId);
    if (route && route.segmentIds[segment.sequence] !== segment.id) report(["sequence"], "unlisted_segment", "The route must list this segment at its sequence index.");
    const coordinates = segment.geometry?.coordinates;
    if (segment.status === "undrawn" || route?.interpretation === "stops-only") {
      if (segment.status !== "undrawn" || coordinates || segment.waypointIds.length) {
        report(["geometry"], "unexpected_geometry", "Known-stop gaps have null geometry and no waypoints.");
      }
      continue;
    }
    if (!coordinates || coordinates.some((point, index) => index > 0 && samePosition(point, coordinates[index - 1]))) {
      report(["geometry"], "invalid_geometry", "Drawn segments require a line with distinct consecutive positions.");
    }
    if (coordinates?.length !== segment.waypointIds.length) report(["waypointIds"], "invalid_sequence", "List one waypoint for every position in the line.");
    segment.waypointIds.forEach((id, index) => {
      const waypoint = waypoints.get(id);
      if (waypoint && (waypoint.segmentId !== segment.id || waypoint.sequence !== index || !coordinates?.[index]
          || !samePosition(waypoint.position, coordinates[index]))) {
        report(["waypointIds", index], "invalid_sequence", "Waypoint ownership, order and position must match the segment line.");
      }
    });
  }
  for (const waypoint of collections["route-waypoints"]) {
    const segment = segments.get(waypoint.segmentId);
    if (segment && segment.waypointIds[waypoint.sequence] !== waypoint.id) {
      issueFor("route-waypoints", waypoint.id)(["sequence"], "unlisted_waypoint", "The segment must list this waypoint at its sequence index.");
    }
  }

  return issues.length ? { ok: false, issues } : { ok: true, data: parsed.data };
}
