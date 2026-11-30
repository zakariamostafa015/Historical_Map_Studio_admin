import type { Position } from "./data-values";
import { stepHistoricalYear, type HistoricalYearSpan } from "./historical-year";
import { distanceMeters, endpointMatches, routeIndex, routeLegs, sameRoutePosition, type Route } from "./routes";
import type { StudioDataset } from "./studio-data";
import type { TimelineView } from "./timeline";

type Path = { points: Position[]; distances: number[] };
type StageContent = { segmentId: string } & (
  | { kind: "draw"; path: Path; firstVertex: number; lastVertex: number }
  | { kind: "stop"; name: string; point: Position; direction: [Position, Position] }
  | { kind: "gap"; from?: string; to?: string }
);
type Stage = { start: number; end: number } & StageContent;
type RouteSample = {
  ends: Map<string, { vertex: number; point?: Position }>;
  marker?: { segmentId: string; point: Position; direction: [Position, Position] };
  stage?: Extract<Stage, { kind: "stop" | "gap" }>;
};
type Track = { route: Route; stages: Stage[] };
export type JourneyYear = {
  routes: Route[];
  tracks: Track[];
  events: TimelineView["events"];
  steps: number[];
  duration: number;
};
export type JourneyCursor = { year: number; elapsed: number; completed: ReadonlySet<string>; status: "playing" | "paused" | "ended"; replay: boolean };
export const storyInterval = 3_000;

export function journeyTracks(collections: StudioDataset["collections"]) {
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
  const placesByEvent = new Map<string, Set<string>>();
  for (const row of collections["event-locations"]) {
    if (!cited(row.citationIds)) continue;
    const places = placesByEvent.get(row.eventId) ?? new Set();
    places.add(row.locationId);
    placesByEvent.set(row.eventId, places);
  }
  const tracks = new Map<string, Track>();
  for (const route of collections.routes) {
    if (!route.allowAnimation || route.date.certainty === "unknown" || !cited(route.citationIds)) continue;
    const legs = routeLegs(route, index);
    const stages: Stage[] = [];
    let elapsed = 0;
    let previousEnd: Position | undefined;
    function append(stage: StageContent, ms: number) {
      stages.push({ ...stage, start: elapsed, end: elapsed + ms });
      elapsed += ms;
    }
    const eventPlaces = new Set([...eventIdsByRoute.get(route.id) ?? []].flatMap(id => [...placesByEvent.get(id) ?? []]));
    for (const { segment, record, coordinates, waypoints } of legs) {
      const segmentId = segment.id;
      const from = index.places.get(segment.startLocationId);
      const to = index.places.get(segment.endLocationId);
      if (!coordinates || coordinates.length < 2 || !cited(record.citationIds)) {
        append({ kind: "gap", segmentId, from: from?.name.ar, to: to?.name.ar }, 1_350);
        previousEnd = undefined;
        continue;
      }
      if (previousEnd && !sameRoutePosition(previousEnd, coordinates[0])) {
        append({ kind: "gap", segmentId, from: from?.name.ar }, 1_350);
      }
      previousEnd = coordinates.at(-1);
      const last = coordinates.length - 1;
      let start = 0;
      for (let vertex = 1; vertex <= last; vertex++) {
        const waypoint = waypoints[vertex];
        const place = vertex === last ? to : waypoint?.locationId ? index.places.get(waypoint.locationId) : undefined;
        const evidenced = place && (eventPlaces.has(place.id) || (
          vertex === last ? segment.confidence === "documented" && cited(segment.citationIds) : cited(waypoint?.citationIds)));
        const stop = evidenced && endpointMatches(place, coordinates[vertex]) ? place.name.ar : undefined;
        if (!stop && vertex !== last) continue;
        const points = coordinates.slice(start, vertex + 1);
        const distances = [0];
        for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + distanceMeters(points[i - 1], points[i]));
        const length = distances.at(-1) ?? 0;
        if (length > 0) {
          append({ kind: "draw", segmentId, path: { points, distances }, firstVertex: start, lastVertex: vertex },
            Math.min(4_000, Math.max(900, length * 0.025)));
          if (stop) append({ kind: "stop", segmentId, name: stop, point: coordinates[vertex],
            direction: [coordinates[vertex - 1], coordinates[vertex]] }, 750);
        }
        start = vertex;
      }
    }
    if (stages.some(stage => stage.kind === "draw")) tracks.set(route.id, { route, stages });
  }
  return tracks;
}

export function planJourneyYear(view: TimelineView, tracks: ReturnType<typeof journeyTracks>, completed: ReadonlySet<string>): JourneyYear {
  const active = view.routes.flatMap(({ record, time }) => {
    const track = tracks.get(record.id);
    return time === "current" && track && !completed.has(record.id) ? [track] : [];
  });
  const events = view.events.filter(entry => entry.time === "current");
  const duration = Math.max(storyInterval, events.length * storyInterval, ...active.map(track => track.stages.at(-1)?.end ?? 0));
  const steps = new Set([0, duration]);
  events.forEach((_, index) => steps.add(index * storyInterval));
  for (const track of active) for (const stage of track.stages) {
    if (stage.kind !== "draw") steps.add(stage.start);
  }
  return { tracks: active, routes: view.routes.map(entry => entry.record), events, steps: [...steps].sort((a, b) => a - b), duration };
}

export function sampleJourney(plan: JourneyYear, elapsed: number) {
  const routes = new Map<string, RouteSample>();
  for (const { route, stages } of plan.tracks) {
    const sample: RouteSample = { ends: new Map() };
    for (const stage of stages) {
      if (elapsed < stage.start) break;
      if (stage.kind === "draw") {
        if (elapsed >= stage.end) {
          sample.ends.set(stage.segmentId, { vertex: stage.lastVertex });
          continue;
        }
        const { points, distances } = stage.path;
        const target = (elapsed - stage.start) / (stage.end - stage.start) * distances[distances.length - 1];
        const nextPoint = distances.findIndex(distance => distance > target);
        const next = nextPoint === -1 ? points.length - 1 : nextPoint;
        const [a, b] = [points[next - 1], points[next]];
        const fraction = (target - distances[next - 1]) / (distances[next] - distances[next - 1]);
        const point: Position = [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
        sample.ends.set(stage.segmentId, { vertex: stage.firstVertex + next - 1, point: fraction > 0 ? point : undefined });
        sample.marker = { segmentId: stage.segmentId, point, direction: [a, b] };
      } else if (elapsed < stage.end) {
        sample.stage = stage;
        if (stage.kind === "stop") sample.marker = { segmentId: stage.segmentId, point: stage.point, direction: stage.direction };
      } else continue;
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
