import { position, type Position } from "../domain/data-values";
import { endpointMatches, routeIndex, routeLegs, sameRoutePosition, type Location, type Route,
  type RouteSegment, type RouteWaypoint, type SharedLeg } from "../domain/routes";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import type { StopAnchor, StopEvent } from "../domain/route-stop-events";
import { newRecordMetadata, readDecimal, unknownDate } from "./location-draft";

export type VertexForm = { record: RouteWaypoint; fields: [string, string] };
type LegForm<T> = { record: T; vertices: VertexForm[] };
export type SegmentForm = LegForm<RouteSegment>;
export type SharedLegForm = LegForm<SharedLeg>;
export type RouteForm = {
  route: Route;
  legs: SegmentForm[];
  shared: SharedLegForm[];
  links: StudioRecord<"route-event-links">[];
  stopLinks: StopEvent[];
};
export type RouteMapTarget = { legId: string; vertexId?: string };

function id(kind: string) { return `${kind}-${crypto.randomUUID()}`; }

export function makeRouteForm(dataset: StudioDataset, route?: Route): RouteForm {
  if (route) {
    const index = routeIndex(dataset.collections);
    return { route, legs: routeLegs(route, index).map(leg => ({
      record: leg.segment, vertices: leg.shared ? [] : leg.waypoints.map(vertexForm),
    })), shared: [], links: dataset.collections["route-event-links"].filter(link => link.routeId === route.id),
      stopLinks: (dataset.collections["route-stop-event-links"] ?? []).filter(link => link.routeId === route.id) };
  }
  return { route: { ...newRecordMetadata(id("route")), title: { ar: "" }, personId: "", date: unknownDate, sourceIds: [],
    citationIds: [], participationCitationIds: [], movementContext: { ar: "" }, confidence: "unknown",
    interpretation: "stops-only", visible: true, allowAnimation: false, segmentIds: [] },
  legs: [], shared: [], links: [], stopLinks: [] };
}

function vertexForm(record: RouteWaypoint): VertexForm {
  return { record, fields: [String(record.position[0]), String(record.position[1])] };
}

export function newVertex(point?: Position, locationId?: string): VertexForm {
  const record = { ...newRecordMetadata(id("vertex")), sequence: 0, confidence: "unknown" as const, citationIds: [],
    position: point ?? [0, 0] as Position, locationId };
  return point ? vertexForm(record) : { record, fields: ["", ""] };
}

export function vertexPosition(vertex: VertexForm): Position | undefined {
  const numbers = vertex.fields.map(value => /^[-+]?\d+(?:\.\d+)?e[-+]?\d+$/i.test(value) ? Number(value) : readDecimal(value));
  const result = position.safeParse(numbers);
  return result.success ? result.data : undefined;
}

export function newSegment(form: RouteForm, startLocationId = form.legs.at(-1)?.record.endLocationId ?? "",
  endLocationId = "", points?: Position[]): SegmentForm {
  return { record: { ...newRecordMetadata(id("leg")), routeId: form.route.id, sequence: 0, startLocationId, endLocationId,
    confidence: "unknown", citationIds: [], travelMode: "unknown", status: points ? "drawn" : "undrawn",
    geometry: null, waypointIds: [] }, vertices: points?.map(point => newVertex(point)) ?? [] };
}

export function newRouteEvent(form: RouteForm): StudioRecord<"route-event-links"> {
  return { ...newRecordMetadata(id("route-event")), routeId: form.route.id, eventId: "", citationIds: [] };
}

export function newStopEvent(form: RouteForm, anchor: StopAnchor): StopEvent {
  return { ...newRecordMetadata(id("stop-event")), routeId: form.route.id, eventId: "", citationIds: [],
    confidence: "documented", ...anchor };
}

export function editSharedLeg(dataset: StudioDataset, leg: SharedLeg): SharedLegForm {
  const index = routeIndex(dataset.collections);
  return { record: leg, vertices: leg.waypointIds.flatMap(id => {
    const point = index.waypoints.get(id);
    return point ? [vertexForm(point)] : [];
  }) };
}

export function linkSharedLeg(segment: SegmentForm, leg: SharedLeg, reverse = false): SegmentForm {
  return { record: { ...segment.record, status: "shared", sharedLegId: leg.id, sharedDirection: reverse ? "reverse" : "forward",
    startLocationId: reverse ? leg.endLocationId : leg.startLocationId, endLocationId: reverse ? leg.startLocationId : leg.endLocationId,
    geometry: null, waypointIds: [], forkedFrom: undefined }, vertices: [] };
}

function copyVertex(vertex: VertexForm): VertexForm {
  return { ...vertex, record: { ...vertex.record, ...newRecordMetadata(id("vertex")) } };
}

export function promoteSegment(segment: SegmentForm, title: SharedLeg["title"]): SharedLegForm {
  const { startLocationId, endLocationId, confidence, citationIds, explanation, travelMode } = segment.record;
  return { record: { ...newRecordMetadata(id("shared-leg")), title, status: segment.record.status === "drawn" ? "drawn" : "undrawn",
    startLocationId, endLocationId, confidence, citationIds, explanation, travelMode, geometry: null, waypointIds: [] },
  vertices: segment.vertices.map(copyVertex) };
}

export function forkSegment(segment: SegmentForm, shared: SharedLegForm, savedRevision?: number): SegmentForm {
  const { confidence, citationIds, explanation, travelMode, status } = shared.record;
  const vertices = shared.vertices.map(copyVertex);
  const confidenceLevels = ["illustrative", "disputed", "approximate", "unknown", "documented"] as const;
  const forkConfidence = confidenceLevels.find(level => level === confidence || level === segment.record.confidence) ?? confidence;
  return { record: { ...segment.record, status, confidence: forkConfidence, citationIds: [...new Set([...citationIds, ...segment.record.citationIds])],
    explanation: combinedNotes(explanation, segment.record.explanation), travelMode, sharedLegId: undefined, sharedDirection: undefined,
    forkedFrom: savedRevision === undefined ? undefined : { id: shared.record.id, revision: savedRevision } },
  vertices: segment.record.sharedDirection === "reverse" ? vertices.reverse() : vertices };
}

function combinedNotes(...notes: (RouteSegment["explanation"] | undefined)[]) {
  const ar = [...new Set(notes.flatMap(note => note?.ar || []))].join("\n");
  const en = [...new Set(notes.flatMap(note => note?.en || []))].join("\n");
  return ar ? { ar, en: en || undefined } : undefined;
}

export function reverseSegment(leg: SegmentForm): SegmentForm {
  const { startLocationId, endLocationId, sharedDirection } = leg.record;
  return { record: { ...leg.record, startLocationId: endLocationId, endLocationId: startLocationId,
    sharedDirection: sharedDirection === "forward" ? "reverse" : sharedDirection === "reverse" ? "forward" : undefined },
  vertices: leg.vertices.slice().reverse() };
}

export function reverseRoute(form: RouteForm): RouteForm {
  return { ...form, legs: form.legs.slice().reverse().map(reverseSegment) };
}

export function splitSegment(form: RouteForm, index: number, vertexIndex: number, place: Location) {
  const leg = form.legs[index];
  if (leg.record.status !== "drawn" || vertexIndex <= 0 || vertexIndex >= leg.vertices.length - 1) return;
  const point = vertexPosition(leg.vertices[vertexIndex]);
  if (!point || !endpointMatches(place, point)) return;
  const split = { ...leg.vertices[vertexIndex], record: { ...leg.vertices[vertexIndex].record, locationId: place.id } };
  const first = { record: { ...leg.record, endLocationId: place.id }, vertices: [...leg.vertices.slice(0, vertexIndex), split] };
  const next = { record: { ...leg.record, ...newRecordMetadata(id("leg")), startLocationId: place.id },
    vertices: [copyVertex(split), ...leg.vertices.slice(vertexIndex + 1)] };
  return { ...form, legs: [...form.legs.slice(0, index), first, next, ...form.legs.slice(index + 1)] };
}

export function mergeSegments(form: RouteForm, index: number) {
  const first = form.legs[index];
  const second = form.legs[index + 1];
  if (!second || first.record.status !== "drawn" || second.record.status !== "drawn" ||
    first.record.endLocationId !== second.record.startLocationId || first.record.confidence !== second.record.confidence ||
    first.record.travelMode !== second.record.travelMode || first.record.forkedFrom?.id !== second.record.forkedFrom?.id ||
    first.record.forkedFrom?.revision !== second.record.forkedFrom?.revision) return;
  const lastVertex = first.vertices.at(-1);
  const nextVertex = second.vertices[0];
  if (!lastVertex || !nextVertex) return;
  const last = vertexPosition(lastVertex);
  const next = vertexPosition(nextVertex);
  if (!last || !next || !sameRoutePosition(last, next)) return;
  const joint = { ...lastVertex, record: { ...lastVertex.record,
    locationId: first.record.endLocationId, citationIds: [...new Set([...lastVertex.record.citationIds, ...nextVertex.record.citationIds])] } };
  const merged = { record: { ...first.record, endLocationId: second.record.endLocationId,
    explanation: combinedNotes(first.record.explanation, second.record.explanation),
    citationIds: [...new Set([...first.record.citationIds, ...second.record.citationIds])] },
  vertices: [...first.vertices.slice(0, -1), joint, ...second.vertices.slice(1)] };
  return { ...form, legs: [...form.legs.slice(0, index), merged, ...form.legs.slice(index + 2)] };
}

export function newRouteVariant(form: RouteForm): RouteForm {
  const routeId = id("route");
  return { route: { ...form.route, ...newRecordMetadata(routeId), variantOfRouteId: form.route.id,
    interpretation: "disputed", confidence: "disputed", citationIds: [], explanation: undefined,
    title: { ar: `${form.route.title.ar} — رواية بديلة` } },
  legs: form.legs.map(leg => ({ record: { ...leg.record, ...newRecordMetadata(id("leg")), routeId }, vertices: leg.vertices.map(copyVertex) })),
  shared: [], links: form.links.map(link => ({ ...link, ...newRecordMetadata(id("route-event")), routeId })), stopLinks: [] };
}

export function setRouteMapPoint(form: RouteForm, target: RouteMapTarget, point: Position): RouteForm {
  function update<T extends RouteSegment | SharedLeg>(leg: LegForm<T>): LegForm<T> {
    if (leg.record.id !== target.legId || leg.record.status !== "drawn") return leg;
    return { ...leg, vertices: target.vertexId ? leg.vertices.map(vertex => vertex.record.id === target.vertexId ?
      vertexForm({ ...vertex.record, position: point, locationId: undefined }) : vertex) : [...leg.vertices, newVertex(point)] };
  }
  return { ...form, legs: form.legs.map(update), shared: form.shared.map(update) };
}

export function assembleRoute(dataset: StudioDataset, form: RouteForm): StudioDataset {
  const { collections: rows } = dataset;
  const { route, legs, links, shared } = form;
  const oldLegs = new Set(rows["route-segments"].filter(leg => leg.routeId === route.id).map(leg => leg.id));
  const changedShared = new Set(shared.map(leg => leg.record.id));
  const points: RouteWaypoint[] = [];
  function assemble<T extends RouteSegment | SharedLeg>({ record, vertices }: LegForm<T>, owner: "segmentId" | "sharedLegId"): T {
    const coordinates = vertices.map(vertexPosition);
    const geometry = record.status === "drawn" && coordinates.length > 1 && coordinates.every(point => point !== undefined) ?
      { type: "LineString" as const, coordinates } : null;
    const active = geometry ? vertices : [];
    if (geometry) active.forEach((vertex, sequence) => points.push({
      ...vertex.record, segmentId: undefined, sharedLegId: undefined, [owner]: record.id, sequence, position: geometry.coordinates[sequence],
    }));
    return { ...record, geometry, waypointIds: active.map(vertex => vertex.record.id) };
  }
  const nextLegs = legs.map((leg, sequence) => ({ ...assemble(leg, "segmentId"), sequence }));
  const nextShared = shared.map(leg => assemble(leg, "sharedLegId"));
  const stopLinks = rows["route-stop-event-links"]?.filter(link => link.routeId !== route.id).concat(form.stopLinks);
  return { ...dataset, collections: { ...rows,
    routes: [...rows.routes.filter(item => item.id !== route.id),
      { ...route, segmentIds: nextLegs.map(leg => leg.id) }],
    "route-segments": [...rows["route-segments"].filter(leg => !oldLegs.has(leg.id)), ...nextLegs],
    "shared-route-legs": [...rows["shared-route-legs"].filter(leg => !changedShared.has(leg.id)), ...nextShared],
    "route-waypoints": [...rows["route-waypoints"].filter(point =>
      !(point.segmentId && oldLegs.has(point.segmentId) || point.sharedLegId && changedShared.has(point.sharedLegId))), ...points],
    "route-event-links": [...rows["route-event-links"].filter(link => link.routeId !== route.id), ...links],
    ...(stopLinks && { "route-stop-event-links": stopLinks }),
  } };
}
