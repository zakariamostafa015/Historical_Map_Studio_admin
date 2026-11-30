import type { Feature, FeatureCollection, LineString } from "geojson";
import type { Position } from "../domain/data-values";
import { legDisplayConfidence, routeIndex, routeLegs, type Route } from "../domain/routes";
import type { StudioDataset } from "../domain/studio-data";

export type RouteLine = Feature<LineString, { routeId: string; confidence: Route["confidence"]; color: string; offset: number; selected: boolean }>;
export type RouteLines = FeatureCollection<LineString, RouteLine["properties"]>;
export type RouteHandle = { id: string; point: Position; position: number };
export const emptyRouteLines: RouteLines = { type: "FeatureCollection", features: [] };

export function routeFeatures(dataset: StudioDataset, routes: Route[], selected?: string | ReadonlySet<string>,
  offsetRoutes = routes): RouteLines {
  const { collections } = dataset;
  const index = routeIndex(collections);
  const people = new Map(collections.characters.map(person => [person.id, person]));
  const lines = routes.flatMap(route => routeLegs(route, index).flatMap(leg => leg.coordinates ? [{ route, leg, coordinates: leg.coordinates }] : []));
  const groups = new Map<string, string[]>();
  for (const route of offsetRoutes) for (const leg of routeLegs(route, index)) {
    if (!leg.shared || !leg.coordinates) continue;
    const group = groups.get(leg.shared.id) ?? [];
    group.push(leg.segment.id);
    groups.set(leg.shared.id, group);
  }
  for (const group of groups.values()) group.sort();
  const features: RouteLine[] = lines.map(({ route, leg, coordinates }) => {
    const { segment, shared, reverse } = leg;
    const group = shared ? groups.get(shared.id) : undefined;
    const offset = group ? (group.indexOf(segment.id) - (group.length - 1) / 2) * (reverse ? -6 : 6) : 0;
    const confidence = legDisplayConfidence(route, leg);
    return { type: "Feature", id: segment.id, geometry: { type: "LineString", coordinates },
      properties: { routeId: route.id, confidence, color: people.get(route.personId)?.color.slice(0, 7) ?? "#175545",
        offset, selected: typeof selected === "string" ? route.id === selected : selected?.has(route.id) ?? false } };
  });
  return { type: "FeatureCollection", features };
}
