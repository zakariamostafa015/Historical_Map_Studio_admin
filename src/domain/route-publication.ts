import { canonicalJson, datasetContentDiff, type RecordDiff } from "./data-transfer";
import type { DataIssue } from "./data-validation";
import { routeIndex, routeLegs } from "./routes";
import type { StudioDataset } from "./studio-data";

export type SharedLegConfirmation = {
  legId: string;
  usages: { routeId: string; personId: string; segmentId: string }[];
};

export function sharedLegImpacts(before: StudioDataset, after: StudioDataset): SharedLegConfirmation[] {
  const changed = new Set<string>();
  const existing = new Set(before.collections["shared-route-legs"].map(leg => leg.id));
  for (const change of datasetContentDiff(before, after)) {
    if (change.collection === "shared-route-legs" && existing.has(change.id)) changed.add(change.id);
    if (change.collection === "route-waypoints") {
      for (const point of [change.before, change.after]) {
        if (point && "sharedLegId" in point && point.sharedLegId && existing.has(point.sharedLegId)) {
          changed.add(point.sharedLegId);
        }
      }
    }
  }
  const uses = new Map([...changed].map(id => [id, new Map<string, SharedLegConfirmation["usages"][number]>()]));
  for (const { collections } of [before, after]) {
    const people = new Map(collections.routes.map(route => [route.id, route.personId]));
    for (const segment of collections["route-segments"]) {
      if (!segment.sharedLegId) continue;
      const personId = people.get(segment.routeId);
      if (!personId) continue;
      const use = { routeId: segment.routeId, personId, segmentId: segment.id };
      uses.get(segment.sharedLegId)?.set(canonicalJson(use), use);
    }
  }
  return [...uses.keys()].sort().map(legId => {
    const rows = uses.get(legId)!;
    return { legId, usages: [...rows.keys()].sort().map(key => rows.get(key)!) };
  });
}

export function routePublicationIssues(changes: RecordDiff[], dataset: StudioDataset, approved?: ReadonlySet<string>): DataIssue[] {
  const issues: DataIssue[] = [];
  const { collections } = dataset;
  const index = routeIndex(collections);
  const reviews = approved ?? new Set(collections["editorial-reviews"].filter(review => review.editorialStatus === "approved")
    .map(review => `${review.collection}/${review.recordId}/${review.recordRevision}`));
  const changedWaypoints = new Set(changes.filter(change => change.collection === "route-waypoints").map(change => change.id));
  const changedLegs = new Set(changes.filter(change => change.collection === "route-segments" ||
    change.collection === "shared-route-legs").map(change => `${change.collection}/${change.id}`));
  const changedRoutes = new Set(changes.filter(change => change.collection === "routes").map(change => change.id));
  const changedStopEvents = new Set(changes.filter(change => change.collection === "route-stop-event-links").map(change => change.id));

  for (const { collection, id, before, after } of changes) {
    if (!after) continue;
    const changed = (...keys: string[]) => !before || keys.some(key =>
      canonicalJson((before as Record<string, unknown>)[key]) !== canonicalJson((after as Record<string, unknown>)[key]));
    function require(value: unknown, field: string, message: string) {
      if (!value) issues.push({ collection, recordId: id, path: [field], code: "missing_route_evidence", message });
    }
    if (collection === "routes" && "interpretation" in after) {
      if (before && changed("personId")) {
        const retained = (collections["route-stop-event-links"] ?? []).filter(link => link.routeId === id && !changedStopEvents.has(link.id));
        require(!retained.length, "personId", "Correct or retire the stop event associations before changing this journey’s traveler.");
      }
      if (after.interpretation === "illustrative" || after.confidence === "illustrative") {
        require(after.explanation, "explanation", "Explain the illustrative reconstruction.");
        if (!reviews.has(`${collection}/${id}/${after.revision}`)) {
          issues.push({ collection, recordId: id, path: ["editorialStatus"], code: "missing_route_review",
            message: "Approve this saved illustrative revision." });
        }
      }
      if (after.variantOfRouteId && after.interpretation === "disputed" && changed("interpretation", "variantOfRouteId", "explanation")) {
        require(after.explanation, "explanation", "Describe the evidence for this alternative interpretation.");
      }
    } else if (collection === "route-stop-event-links" && "eventId" in after) {
      require(after.citationIds.length, "citationIds", "Cite the evidence that places this event at this specific stop.");
    } else if ((collection === "route-segments" || collection === "shared-route-legs" || collection === "route-event-links") &&
      "citationIds" in after) {
      require(after.citationIds.length, "citationIds", "Cite the leg, known stops, use of a shared leg, or event association.");
    }
  }
  for (const route of collections.routes) {
    const legs = routeLegs(route, index);
    const affected = changedRoutes.has(route.id) || legs.some(({ record, shared, segment }) =>
      changedLegs.has(`route-segments/${segment.id}`) || shared && changedLegs.has(`shared-route-legs/${shared.id}`) ||
      record.waypointIds.some(id => changedWaypoints.has(id)));
    if (!affected) continue;
    const geometryCitations = new Set(legs.filter(leg => leg.coordinates).flatMap(leg => leg.record.citationIds));
    function require(value: unknown, field: string, message: string) {
      if (!value) issues.push({ collection: "routes", recordId: route.id, path: [field], code: "missing_route_evidence", message });
    }
    require(route.movementContext, "movementContext", "Record the context for this journey.");
    require(legs.length, "segmentIds", "Add at least one leg before publishing the journey.");
    require(route.citationIds.length, "citationIds", "Cite the journey context and date.");
    require(route.participationCitationIds?.length && !route.participationCitationIds.some(citation => geometryCitations.has(citation)),
      "participationCitationIds", "Cite this character’s participation separately from geometry.");
  }
  for (const [collection, legs] of [["route-segments", collections["route-segments"]], ["shared-route-legs", collections["shared-route-legs"]]] as const) {
    for (const leg of legs) {
      const route = "routeId" in leg && collections.routes.find(item => item.id === leg.routeId);
      if (!leg.geometry && leg.status !== "shared" || (!changedLegs.has(`${collection}/${leg.id}`) && !leg.waypointIds.some(id => changedWaypoints.has(id)) &&
        !(route && changedRoutes.has(route.id)))) continue;
      if (leg.confidence !== "illustrative" && (leg.status === "shared" || !route ||
        route.interpretation !== "illustrative" && route.confidence !== "illustrative")) continue;
      if (!leg.explanation) issues.push({ collection, recordId: leg.id, path: ["explanation"],
        code: "missing_route_evidence", message: "Add a research note for this illustrative leg." });
      if (!reviews.has(`${collection}/${leg.id}/${leg.revision}`)) issues.push({ collection, recordId: leg.id,
        path: ["editorialStatus"], code: "missing_route_review", message: "Approve this saved illustrative leg revision." });
    }
  }
  return issues;
}
