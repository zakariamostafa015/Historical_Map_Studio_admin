import type { Position } from "./data-values";
import { historicalDateStart, stepHistoricalYear, type HistoricalYearSpan } from "./historical-year";
import { documentedRouteStops, stopAnchorKey, type StopAnchor, type StopEvent } from "./route-stop-events";
import { distanceMeters, endpointMatches, legDisplayConfidence, routeIndex, routeLegs, sameRoutePosition, type Route } from "./routes";
import type { StudioDataset } from "./studio-data";
import type { TimelineView } from "./timeline";

type Path = { points: Position[]; distances: number[] };
export type JourneyStop = { id: string; name: string; citationIds: string[]; confidence: Route["confidence"] };
type StageContent = { segmentId: string } & (
  | { kind: "draw"; path: Path; firstVertex: number; lastVertex: number }
  | ({ kind: "stop"; position?: { point: Position; direction: [Position, Position] }; events?: StopEvent[] } & JourneyStop)
  | { kind: "gap"; from?: string; to?: string }
);
type Stage = { start: number; end: number } & StageContent;
export type RouteSample = {
  status: "upcoming" | "active" | "completed";
  ends: Map<string, { vertex: number; point?: Position }>;
  marker?: { segmentId: string; point: Position; direction: [Position, Position]; stopped?: boolean };
  stage?: Extract<Stage, { kind: "stop" | "gap" }>;
  currentStop?: JourneyStop;
  nextStop?: JourneyStop;
  activeSegment?: string;
};
type Track = { route: Route; stages: Stage[]; duration: number; origin?: JourneyStop };
type ScheduledTrack = Track & { start: number };
export type JourneyYear = {
  routes: Route[];
  tracks: ScheduledTrack[];
  staticRouteIds: ReadonlySet<string>;
  events: TimelineView["events"];
  stopEvents: Map<string, TimelineView["events"][number]>;
  steps: number[];
  duration: number;
};
export type JourneyCursor = { year: number; elapsed: number; completed: ReadonlySet<string>; status: "playing" | "paused" | "ended"; replay: boolean };
export const storyInterval = 3_000;

export function journeyTracks(collections: StudioDataset["collections"], preview = false) {
  const index = routeIndex(collections);
  const knownCitations = new Set(collections.citations.map(row => row.id));
  const cited = (ids: string[] | undefined) => ids?.some(id => knownCitations.has(id));
  const eventIdsByRoute = new Map<string, Set<string>>();
  for (const link of collections["route-event-links"]) {
    if (!cited(link.citationIds)) continue;
    const events = eventIdsByRoute.get(link.routeId) ?? new Set();
    events.add(link.eventId);
    eventIdsByRoute.set(link.routeId, events);
  }
  const placesByEvent = new Map<string, Map<string, string[]>>();
  for (const row of collections["event-locations"]) {
    if (!cited(row.citationIds)) continue;
    const places = placesByEvent.get(row.eventId) ?? new Map<string, string[]>();
    places.set(row.locationId, [...places.get(row.locationId) ?? [], ...row.citationIds]);
    placesByEvent.set(row.eventId, places);
  }
  const tracks = new Map<string, Track>();
  const stopLinks = new Map<string, StopEvent[]>();
  for (const link of collections["route-stop-event-links"] ?? []) {
    if (!cited(link.citationIds)) continue;
    const links = stopLinks.get(link.routeId) ?? [];
    links.push(link);
    stopLinks.set(link.routeId, links);
  }
  for (const route of collections.routes) {
    if (route.date.certainty === "unknown" || !cited(route.citationIds)) continue;
    const animate = route.allowAnimation || preview;
    const associations = stopLinks.get(route.id);
    // Stops-only journeys step through cited stops and undrawn gaps as text;
    // no marker is animated for them, so allowAnimation does not gate them.
    if (!animate && !associations?.length && route.interpretation !== "stops-only") continue;
    const legs = routeLegs(route, index);
    const stages: Stage[] = [];
    let elapsed = 0;
    let previousEnd: Position | undefined;
    let origin: JourneyStop | undefined;
    function append(stage: StageContent, ms: number) {
      stages.push({ ...stage, start: elapsed, end: elapsed + ms });
      elapsed += ms;
    }
    const eventPlaces = new Map<string, string[]>();
    for (const id of eventIdsByRoute.get(route.id) ?? []) for (const [placeId, citations] of placesByEvent.get(id) ?? []) {
      eventPlaces.set(placeId, [...eventPlaces.get(placeId) ?? [], ...citations]);
    }
    function documentedStop(place: ReturnType<typeof index.places.get>, point: Position, references: string[]) {
      if (!place || !endpointMatches(place, point)) return;
      const evidence = [...eventPlaces.get(place.id) ?? [], ...references].filter(id => knownCitations.has(id));
      if (evidence.length) return { id: place.id, name: place.name.ar, confidence: "documented" as const,
        citationIds: [...new Set([...evidence, ...place.citationIds])] };
    }
    const anchors = new Map<string, { stop: JourneyStop; events: StopEvent[] }>();
    if (associations) {
      const candidates = new Map(documentedRouteStops(route, index).map(stop => [stopAnchorKey(stop.anchor), stop]));
      for (const link of associations) {
        const key = stopAnchorKey(link);
        const candidate = candidates.get(key);
        if (!candidate) continue;
        const place = index.places.get(link.locationId)!;
        const entry = anchors.get(key) ?? { stop: { id: place.id, name: place.name.ar, confidence: "documented" as const,
          citationIds: candidate.citationIds }, events: [] };
        entry.events.push(link);
        anchors.set(key, entry);
      }
    }
    function showStop(segmentId: string, stop: JourneyStop, events?: StopEvent[], position?: { point: Position; direction: [Position, Position] }) {
      const previous = stages.at(-1);
      if (previous?.kind === "stop" && previous.id === stop.id && previous.segmentId !== segmentId) {
        previous.citationIds = [...new Set([...previous.citationIds, ...stop.citationIds])];
        if (events?.length) {
          previous.events = [...previous.events ?? [], ...events];
          previous.end = Math.max(previous.end, previous.start + storyInterval);
          elapsed = previous.end;
        }
        return;
      }
      append({ kind: "stop", segmentId, ...stop, events, position }, events?.length ? storyInterval : 1_500);
    }
    const anchored = (anchor: StopAnchor) => anchors.get(stopAnchorKey(anchor));
    // A cited leg endpoint is a named stop even when the interval before it
    // is undrawn or the endpoint confidence is only approximate; the stop
    // carries that confidence instead of claiming documentation.
    function citedStop(leg: (typeof legs)[number], place: ReturnType<typeof index.places.get>) {
      if (!place || !cited(leg.record.citationIds) && !cited(leg.segment.citationIds)) return;
      const citationIds = [...leg.segment.citationIds, ...leg.record.citationIds, ...place.citationIds]
        .filter(id => knownCitations.has(id));
      if (!citationIds.length) return;
      return { id: place.id, name: place.name.ar, confidence: legDisplayConfidence(route, leg),
        citationIds: [...new Set(citationIds)] };
    }
    for (const [legIndex, leg] of legs.entries()) {
      const { segment, record, coordinates, waypoints } = leg;
      const segmentId = segment.id;
      const from = index.places.get(segment.startLocationId);
      const to = index.places.get(segment.endLocationId);
      const startStop = anchored({ segmentId, stopKind: "start", locationId: segment.startLocationId });
      const endStop = anchored({ segmentId, stopKind: "end", locationId: segment.endLocationId });
      const drawable = coordinates && coordinates.length >= 2 && cited(record.citationIds);
      if (!animate || !drawable) {
        if (startStop) showStop(segmentId, startStop.stop, startStop.events);
        else if (legIndex === 0) { const departure = citedStop(leg, from); if (departure) showStop(segmentId, departure); }
        if (coordinates) for (const point of waypoints.slice(1, -1)) {
          if (!point.locationId) continue;
          const stop = anchored({ segmentId, stopKind: "waypoint", waypointId: point.id, locationId: point.locationId });
          if (stop) showStop(segmentId, stop.stop, stop.events);
        }
        if (drawable) {
          if (endStop) showStop(segmentId, endStop.stop, endStop.events);
          else { const arrival = citedStop(leg, to); if (arrival) showStop(segmentId, arrival); }
          continue;
        }
        append({ kind: "gap", segmentId, from: from?.name.ar, to: to?.name.ar }, 1_350);
        if (endStop) showStop(segmentId, endStop.stop, endStop.events);
        else { const arrival = citedStop(leg, to); if (arrival) showStop(segmentId, arrival); }
        previousEnd = undefined;
        continue;
      }
      if (previousEnd && !sameRoutePosition(previousEnd, coordinates[0])) {
        append({ kind: "gap", segmentId, from: from?.name.ar }, 1_350);
      }
      previousEnd = coordinates.at(-1);
      const endpointCitations = segment.confidence === "documented" ? segment.citationIds : [];
      if (!stages.length) origin = documentedStop(from, coordinates[0], endpointCitations);
      if (startStop) showStop(segmentId, startStop.stop, startStop.events,
        { point: coordinates[0], direction: [coordinates[0], coordinates[1]] });
      const last = coordinates.length - 1;
      let start = 0;
      for (let vertex = 1; vertex <= last; vertex++) {
        const waypoint = waypoints[vertex];
        const place = vertex === last ? to : waypoint?.locationId ? index.places.get(waypoint.locationId) : undefined;
        const explicit = vertex === last ? endStop : waypoint?.locationId ? anchored({ segmentId, stopKind: "waypoint",
          waypointId: waypoint.id, locationId: waypoint.locationId }) : undefined;
        const stop = explicit?.stop ??
          documentedStop(place, coordinates[vertex], vertex === last ? endpointCitations : waypoint?.citationIds ?? []);
        if (!stop && vertex !== last) continue;
        const points = coordinates.slice(start, vertex + 1);
        const distances = [0];
        for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + distanceMeters(points[i - 1], points[i]));
        const length = distances.at(-1) ?? 0;
        if (length > 0) {
          append({ kind: "draw", segmentId, path: { points, distances }, firstVertex: start, lastVertex: vertex },
            Math.min(7_000, Math.max(1_200, length * 0.035)));
        }
        if (stop) showStop(segmentId, stop, explicit?.events,
          { point: coordinates[vertex], direction: [coordinates[vertex - 1], coordinates[vertex]] });
        start = vertex;
      }
    }
    if (stages.some(stage => stage.kind === "draw" || stage.kind === "stop")) {
      tracks.set(route.id, { route, stages, duration: elapsed, origin });
    }
  }
  return tracks;
}

export function planJourneyYear(view: TimelineView, tracks: ReturnType<typeof journeyTracks>, completed: ReadonlySet<string>): JourneyYear {
  const eligible = view.routes.flatMap(({ record, time }) => {
    const track = tracks.get(record.id);
    return time === "current" && track && !completed.has(record.id) ? [track] : [];
  }).sort((a, b) => historicalDateStart(a.route.date) - historicalDateStart(b.route.date) || a.route.id.localeCompare(b.route.id, "en"));
  const nextByPerson = new Map<string, number>();
  const active = eligible.map(track => {
    const start = nextByPerson.get(track.route.personId) ?? 0;
    nextByPerson.set(track.route.personId, start + track.duration + 650);
    return { ...track, start };
  });
  const staticRouteIds = new Set(view.routes.filter(({ record, time }) => time === "earlier" || completed.has(record.id))
    .map(({ record }) => record.id));
  const events = view.events.filter(entry => entry.time === "current");
  const stopEvents = new Map(view.stopEvents.map(entry => [entry.record.id, entry]));
  const duration = active.reduce((end, track) => Math.max(end, track.start + track.duration),
    Math.max(storyInterval, events.length * storyInterval));
  const steps = new Set([0, duration]);
  events.forEach((_, index) => steps.add(index * storyInterval));
  for (const track of active) {
    steps.add(track.start);
    for (const stage of track.stages) if (stage.kind !== "draw") steps.add(track.start + stage.start);
  }
  return { tracks: active, routes: view.routes.map(entry => entry.record), staticRouteIds, events, stopEvents,
    steps: [...steps].sort((a, b) => a - b), duration };
}

export function sampleJourney(plan: JourneyYear, elapsed: number) {
  const routes = new Map<string, RouteSample>();
  for (const { route, stages, start, duration, origin } of plan.tracks) {
    const position = elapsed - start;
    const nextStop = stages.find((stage): stage is Extract<Stage, { kind: "stop" }> =>
      stage.kind === "stop" && stage.start > position);
    const sample: RouteSample = {
      status: position < 0 ? "upcoming" : position < duration ? "active" : "completed",
      ends: new Map(), currentStop: position >= 0 ? origin : undefined,
      nextStop,
    };
    for (const stage of stages) {
      if (position < stage.start) break;
      if (stage.kind === "draw") {
        if (position >= stage.end) {
          sample.ends.set(stage.segmentId, { vertex: stage.lastVertex });
          continue;
        }
        const { points, distances } = stage.path;
        const target = (position - stage.start) / (stage.end - stage.start) * distances[distances.length - 1];
        const nextPoint = distances.findIndex(distance => distance > target);
        const next = nextPoint === -1 ? points.length - 1 : nextPoint;
        const [a, b] = [points[next - 1], points[next]];
        const fraction = (target - distances[next - 1]) / (distances[next] - distances[next - 1]);
        const point: Position = [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
        sample.ends.set(stage.segmentId, { vertex: stage.firstVertex + next - 1, point: fraction > 0 ? point : undefined });
        sample.marker = { segmentId: stage.segmentId, point, direction: [a, b] };
      } else if (position < stage.end) {
        sample.stage = stage;
        if (stage.kind === "stop") {
          sample.currentStop = stage;
          if (stage.position) sample.marker = { segmentId: stage.segmentId, ...stage.position, stopped: true };
        }
      } else {
        if (stage.kind === "stop") sample.currentStop = stage;
        continue;
      }
      sample.activeSegment = stage.segmentId;
      break;
    }
    routes.set(route.id, sample);
  }
  return routes;
}

export function startJourney(year: number, replay = false): JourneyCursor {
  return { year, elapsed: 0, status: "playing", replay, completed: new Set() };
}

export function tickJourney(cursor: JourneyCursor, plan: JourneyYear, elapsed: number, bounds: HistoricalYearSpan): JourneyCursor {
  if (cursor.status !== "playing") return cursor;
  const nextTime = cursor.elapsed + elapsed;
  if (nextTime < plan.duration) return { ...cursor, elapsed: nextTime };
  if (cursor.replay || cursor.year >= bounds.last) {
    return { ...cursor, elapsed: plan.duration, status: cursor.replay ? "paused" : "ended", replay: false };
  }
  const completed = new Set(cursor.completed);
  for (const { route } of plan.tracks) completed.add(route.id);
  return { ...cursor, elapsed: 0, year: stepHistoricalYear(cursor.year, 1), completed };
}
