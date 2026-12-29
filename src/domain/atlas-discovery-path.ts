import type { DiscoveryTarget } from "./discovery";
import { historyLinks, type HistoryLinks } from "./history-links";
import { discoveryKey } from "./discovery";
import type { StudioDataset } from "./studio-data";

export type AtlasDiscoveryStep = {
  id: string;
  target: DiscoveryTarget;
  title: string;
  description?: string;
  locationId?: string;
  citationIds: string[];
};

// A read-only starting point from explicit links in the supplied snapshot.
// Editor-selected Home placements have a separate contract.
export function atlasDiscoveryPath(dataset: StudioDataset, links: HistoryLinks = historyLinks(dataset.collections)) {
  const { citations, sources, routes } = dataset.collections;
  const sourceIds = new Set(sources.map(source => source.id));
  const evidence = new Set(citations.filter(citation => sourceIds.has(citation.sourceId)).map(citation => citation.id));
  const supported = (ids: string[]) => ids.length > 0 && ids.every(id => evidence.has(id));
  const routesById = new Map(routes.filter(route => route.visible && supported(route.citationIds)).map(route => [route.id, route]));
  for (const relation of dataset.collections["route-event-links"]) {
    if (!supported(relation.citationIds)) continue;
    const event = links.events.get(relation.eventId);
    const route = routesById.get(relation.routeId);
    if (!event || !route || !supported(event.citationIds)) continue;
    const eventPlace = links.placesByEvent.get(event.id)?.find(link => link.confidence === "documented" &&
      links.places.has(link.locationId) && supported(link.citationIds));
    const place = eventPlace && links.places.get(eventPlace.locationId);
    const participant = links.participantsByEvent.get(event.id)?.find(link => link.personId === route.personId && supported(link.citationIds));
    const person = participant && links.people.get(participant.personId);
    const steps: AtlasDiscoveryStep[] = [];
    function add(target: DiscoveryTarget, title: string, citationIds: string[], detail: Pick<AtlasDiscoveryStep, "description" | "locationId"> = {}) {
      steps.push({ id: discoveryKey(target), target, title, citationIds: [...new Set(citationIds)], ...detail });
    }
    add({ kind: "event", id: event.id }, event.title.ar, event.citationIds, {
      description: event.summaryCitationIds && supported(event.summaryCitationIds) ? event.summary.ar : undefined,
      locationId: place?.id,
    });
    if (person && participant) add({ kind: "character", id: person.id }, person.name.ar, participant.citationIds);
    if (place && eventPlace) add({ kind: "place", id: place.id }, place.name.ar, eventPlace.citationIds, { locationId: place.id });
    add({ kind: "journey", id: route.id }, route.title.ar, [...relation.citationIds, ...route.citationIds]);
    return { id: route.id, title: event.title.ar, steps, route };
  }
}
