import { containsPosition, samePosition } from "../lib/geo/validate-area";
import type { Position } from "./data-values";
import { matchingHistoricalYear } from "./historical-year";
import { matchingRegions, type RegionFilters } from "./regions";
import type { CollectionName, StudioDataset, StudioRecord } from "./studio-data";

export type Route = StudioRecord<"routes">;
export type RouteSegment = StudioRecord<"route-segments">;
export type SharedLeg = StudioRecord<"shared-route-legs">;
export type RouteWaypoint = StudioRecord<"route-waypoints">;
export type Leg = RouteSegment | SharedLeg;
export type Location = StudioRecord<"locations">;

export const illustrativeRouteWarning = "مسار تصوري للتوضيح، وليس طريقًا تاريخيًا موثقًا";
export const routeInterpretationNames = {
  documented: "مسار موثّق", approximate: "إعادة بناء تقريبية", disputed: "مسار مختلف عليه",
  illustrative: "مسار تصوري", "stops-only": "محطات معروفة دون خط سير",
};
export const travelModeNames = { land: "بري", sea: "بحري", unknown: "غير معروف" };

export function isRouteContent(collection: CollectionName) {
  return collection === "routes" || collection === "route-segments" || collection === "shared-route-legs"
    || collection === "route-waypoints" || collection === "route-event-links" || collection === "route-stop-event-links";
}

export function routeIndex(rows: StudioDataset["collections"]) {
  return {
    segments: new Map(rows["route-segments"].map(leg => [leg.id, leg])),
    shared: new Map(rows["shared-route-legs"].map(leg => [leg.id, leg])),
    waypoints: new Map(rows["route-waypoints"].map(point => [point.id, point])),
    places: new Map(rows.locations.map(place => [place.id, place])),
  };
}

export type RouteIndex = ReturnType<typeof routeIndex>;

export function resolveLeg(segment: RouteSegment, index: RouteIndex) {
  const shared = segment.sharedLegId ? index.shared.get(segment.sharedLegId) : undefined;
  const record = shared ?? segment;
  const reverse = !!shared && segment.sharedDirection === "reverse";
  const coordinates = record.geometry?.coordinates;
  return {
    segment, shared, record, reverse, coordinates: reverse ? coordinates?.slice().reverse() : coordinates,
    waypoints: (reverse ? record.waypointIds.slice().reverse() : record.waypointIds).flatMap(id => index.waypoints.get(id) ?? []),
  };
}

export function legDisplayConfidence(route: Route, leg: ReturnType<typeof resolveLeg>): Route["confidence"] {
  const confidence = new Set<string>([route.interpretation, route.confidence, leg.segment.confidence, leg.record.confidence]);
  return (["illustrative", "disputed", "approximate", "unknown"] as const).find(value => confidence.has(value)) ?? "documented";
}

export function routeLegs(route: Route, index: RouteIndex) {
  return route.segmentIds.flatMap(id => {
    const segment = index.segments.get(id);
    return segment ? [resolveLeg(segment, index)] : [];
  });
}

export function endpointMatches(place: Location, point: Position): boolean {
  const geometry = place.geometry;
  if (!geometry) return false;
  return (place.uncertaintyArea && containsPosition(place.uncertaintyArea, point)) ||
    (geometry.type === "Polygon" ? containsPosition(geometry, point)
      : distanceMeters(geometry.coordinates, point) <= Math.max(100, place.uncertaintyRadiusMeters ?? 0));
}

export function distanceMeters(a: Position, b: Position) {
  const rad = Math.PI / 180;
  const halfLat = (b[1] - a[1]) * rad / 2;
  const halfLon = (b[0] - a[0]) * rad / 2;
  const haversine = Math.sin(halfLat) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(halfLon) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

export function sameRoutePosition(a: Position, b: Position) {
  return samePosition(a, b) || (Math.abs(a[0] - b[0]) === 360 && a[1] === b[1]);
}

export function lineProblem(coordinates: Position[]) {
  if (coordinates.length < 2) return "Use at least two distinct positions.";
  for (let i = 1; i < coordinates.length; i++) {
    if (sameRoutePosition(coordinates[i - 1], coordinates[i])) return "Consecutive positions must be distinct.";
    if (Math.abs(coordinates[i - 1][0] - coordinates[i][0]) > 180) return "Split the line at the antimeridian.";
  }
}

export function routeMatch(route: Route, regions: StudioDataset["collections"]["regions"], filters: RegionFilters) {
  const time = filters.year ? route.date.certainty === "unknown" ? "unknown" : matchingHistoricalYear(route.date, filters.year) : undefined;
  const eraRegions = filters.era ? regions.filter(region => route.regionIds?.includes(region.id)) : [];
  const eraMatches = !filters.era || matchingRegions(eraRegions, filters).length > 0;
  return { time, matches: eraMatches && time !== "outside" && time !== "unknown" };
}
