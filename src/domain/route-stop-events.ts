import type { DataIssue } from "./data-validation";
import { datesDisjoint } from "./historical-year";
import { routeIndex, routeLegs, type Route, type RouteIndex } from "./routes";
import type { StudioDataset, StudioRecord } from "./studio-data";

export type StopEvent = StudioRecord<"route-stop-event-links">;
export type StopAnchor = { segmentId: string; locationId: string } & (
  { stopKind: "start" | "end" } | { stopKind: "waypoint"; waypointId: string }
);

export function stopAnchorKey(anchor: StopAnchor) {
  return [anchor.segmentId, anchor.locationId, anchor.stopKind, "waypointId" in anchor ? anchor.waypointId : ""].join("/");
}

export function documentedRouteStops(route: Route, index: RouteIndex) {
  const stops: { anchor: StopAnchor; citationIds: string[]; legNumber: number }[] = [];
  routeLegs(route, index).forEach(({ segment, waypoints }, legIndex) => {
    const add = (anchor: StopAnchor, citationIds: string[]) => {
      if (citationIds.length && index.places.has(anchor.locationId)) stops.push({ anchor, citationIds, legNumber: legIndex + 1 });
    };
    if (segment.confidence === "documented") {
      add({ segmentId: segment.id, stopKind: "start", locationId: segment.startLocationId }, segment.citationIds);
    }
    for (const point of waypoints.slice(1, -1)) {
      if (point.locationId && point.confidence === "documented") {
        add({ segmentId: segment.id, stopKind: "waypoint", locationId: point.locationId, waypointId: point.id }, point.citationIds);
      }
    }
    if (segment.confidence === "documented") {
      add({ segmentId: segment.id, stopKind: "end", locationId: segment.endLocationId }, segment.citationIds);
    }
  });
  return stops;
}

export function stopEventIssues(rows: StudioDataset["collections"]): DataIssue[] {
  const links = rows["route-stop-event-links"] ?? [];
  if (!links.length) return [];
  const index = routeIndex(rows);
  const routes = new Map(rows.routes.map(route => [route.id, route]));
  const events = new Map(rows.events.map(event => [event.id, event]));
  const stopsByRoute = new Map<string, Set<string>>();
  return links.flatMap(link => {
    const route = routes.get(link.routeId);
    if (!route) return [];
    const issues: DataIssue[] = [];
    let stops = stopsByRoute.get(route.id);
    if (!stops) {
      stops = new Set(documentedRouteStops(route, index).map(({ anchor }) => stopAnchorKey(anchor)));
      stopsByRoute.set(route.id, stops);
    }
    if (!stops.has(stopAnchorKey(link))) issues.push({ collection: "route-stop-event-links", recordId: link.id,
      path: ["segmentId"], code: "invalid_journey_stop", message: "Choose a cited, documented stop occurrence on this journey." });
    const event = events.get(link.eventId);
    if (event && route.date.calendar === event.date.calendar && datesDisjoint(route.date, event.date)) {
      issues.push({ collection: "route-stop-event-links", recordId: link.id,
        path: ["eventId"], code: "disjoint_stop_event_dates", message: "The recorded event and journey dates do not overlap." });
    }
    return issues;
  });
}
