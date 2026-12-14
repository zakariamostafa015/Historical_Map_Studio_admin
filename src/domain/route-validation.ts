import { samePosition } from "../lib/geo/validate-area";
import type { DataIssue } from "./data-validation";
import { stopEventIssues } from "./route-stop-events";
import { endpointMatches, lineProblem, resolveLeg, routeIndex, sameRoutePosition, type Leg } from "./routes";
import type { StudioDataset } from "./studio-data";

export function routeIssues(rows: StudioDataset["collections"]) {
  const issues: DataIssue[] = [];
  const report = (collection: DataIssue["collection"], recordId: string) =>
    (path: DataIssue["path"], code: string, message: string) => { issues.push({ collection, recordId, path, code, message }); };
  const index = routeIndex(rows);
  const routes = new Map(rows.routes.map(route => [route.id, route]));
  const checkedParents = new Set<string>();
  for (const route of rows.routes) {
    const issue = report("routes", route.id);
    const seen = new Set<string>();
    for (let id: string | undefined = route.id; id && !checkedParents.has(id); id = routes.get(id)?.variantOfRouteId) {
      if (seen.has(id)) {
        issue(["variantOfRouteId"], "cyclic_reference", "Route alternatives cannot form a cycle.");
        break;
      }
      seen.add(id);
    }
    for (const id of seen) checkedParents.add(id);
    const parent = route.variantOfRouteId && routes.get(route.variantOfRouteId);
    if (route.movementContext && parent && parent.personId !== route.personId) {
      issue(["variantOfRouteId"], "invalid_variant", "An alternative must describe the same character’s journey.");
    }
    if (route.interpretation === "illustrative" && !route.explanation) issue(["explanation"], "missing_explanation", "Explain the illustrative reconstruction.");
    let previous: ReturnType<typeof resolveLeg> | undefined;
    let drawn = false;
    route.segmentIds.forEach((id, sequence) => {
      const record = index.segments.get(id);
      if (!record) return;
      if (record.routeId !== route.id || record.sequence !== sequence) {
        issue(["segmentIds", sequence], "invalid_sequence", "Segment ownership and sequence must match the route list.");
      }
      const leg = resolveLeg(record, index);
      drawn ||= !!leg.coordinates;
      if (route.interpretation === "stops-only" && leg.coordinates) {
        report("route-segments", record.id)(["geometry"], "unexpected_geometry", "A stops-only route cannot contain a drawn leg.");
      }
      if (route.movementContext && previous) {
        const last = previous.coordinates?.at(-1);
        const first = leg.coordinates?.[0];
        if (previous.segment.endLocationId !== record.startLocationId || (last && first && !sameRoutePosition(last, first))) {
          issue(["segmentIds", sequence], "disconnected_segment", "Join adjacent legs at the same stop and position, or add an explicit undrawn gap.");
        }
      }
      previous = leg;
    });
    if (route.allowAnimation && !drawn) issue(["allowAnimation"], "missing_geometry", "Animation requires a drawn segment.");
  }

  function validateLeg(leg: Leg, shared: boolean, validateEndpoints: boolean) {
    const issue = report(shared ? "shared-route-legs" : "route-segments", leg.id);
    const positions = leg.geometry?.coordinates;
    if (leg.status !== "drawn") {
      if (positions || leg.waypointIds.length) issue(["geometry"], "unexpected_geometry", "An undrawn or shared reference has no local geometry or waypoints.");
      return;
    }
    const problem = positions && (validateEndpoints ? lineProblem(positions) :
      positions.some((point, i) => i > 0 && samePosition(point, positions[i - 1])) ? "Consecutive positions must be distinct." : undefined);
    if (!positions || problem) issue(["geometry"], "invalid_geometry", problem ?? "Drawn legs require a line.");
    if (positions && validateEndpoints) {
      const endpoints = [["startLocationId", positions[0]], ["endLocationId", positions[positions.length - 1]]] as const;
      for (const [field, point] of endpoints) {
        const place = index.places.get(leg[field]);
        if (place && !endpointMatches(place, point)) issue([field], "endpoint_mismatch", "The line must reach the historical point or area for this stop.");
      }
    }
    if (positions?.length !== leg.waypointIds.length) issue(["waypointIds"], "invalid_sequence", "List one waypoint for every position.");
    leg.waypointIds.forEach((id, i) => {
      const point = index.waypoints.get(id);
      if (point && ((shared ? point.sharedLegId : point.segmentId) !== leg.id || point.sequence !== i ||
        !positions?.[i] || !samePosition(point.position, positions[i]))) {
        issue(["waypointIds", i], "invalid_sequence", "Waypoint ownership, order and position must match the line.");
      }
      const place = point?.locationId ? index.places.get(point.locationId) : undefined;
      if (validateEndpoints && point && place && !endpointMatches(place, point.position)) {
        report("route-waypoints", point.id)(["locationId"], "waypoint_mismatch", "The waypoint is outside its linked historical location.");
      }
    });
  }

  for (const leg of rows["shared-route-legs"]) validateLeg(leg, true, true);
  for (const segment of rows["route-segments"]) {
    const issue = report("route-segments", segment.id);
    const route = routes.get(segment.routeId);
    if (route && route.segmentIds[segment.sequence] !== segment.id) issue(["sequence"], "unlisted_segment", "The route must list this segment in order.");
    if (segment.status === "shared") {
      const shared = segment.sharedLegId && index.shared.get(segment.sharedLegId);
      if (!segment.sharedLegId || !segment.sharedDirection || segment.forkedFrom) {
        issue(["sharedLegId"], "invalid_shared_leg", "Choose a shared leg and direction.");
      }
      if (shared) {
        const reverse = segment.sharedDirection === "reverse";
        if (segment.startLocationId !== shared[reverse ? "endLocationId" : "startLocationId"] ||
          segment.endLocationId !== shared[reverse ? "startLocationId" : "endLocationId"]) {
          issue(["sharedLegId"], "endpoint_mismatch", "The shared leg must use the same stops in the chosen direction.");
        }
      }
    } else if (segment.sharedLegId || segment.sharedDirection) {
      issue(["sharedLegId"], "invalid_shared_leg", "Only shared references may link a reusable leg.");
    }
    if (segment.forkedFrom) {
      const original = index.shared.get(segment.forkedFrom.id);
      if (!original || original.revision < segment.forkedFrom.revision) {
        issue(["forkedFrom"], "invalid_fork", "The original shared leg and saved revision must exist.");
      }
    }
    validateLeg(segment, false, !!route?.movementContext);
  }
  for (const point of rows["route-waypoints"]) {
    const issue = report("route-waypoints", point.id);
    if (!!point.segmentId === !!point.sharedLegId) issue(["segmentId"], "invalid_owner", "Use exactly one waypoint owner.");
    const leg = point.segmentId ? index.segments.get(point.segmentId) : point.sharedLegId ? index.shared.get(point.sharedLegId) : undefined;
    if (leg && leg.waypointIds[point.sequence] !== point.id) issue(["sequence"], "unlisted_waypoint", "The leg must list this waypoint in order.");
  }
  return [...issues, ...stopEventIssues(rows)];
}
