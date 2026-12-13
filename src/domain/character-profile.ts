import { historyLinks, type HistoryLinks } from "./history-links";
import type { StudioDataset } from "./studio-data";

export function projectCharacter(dataset: StudioDataset, id: string, links: HistoryLinks = historyLinks(dataset.collections)) {
  const person = links.people.get(id);
  if (!person) return;
  const participantRows = links.participantsByPerson.get(id) ?? [];
  const rolesByEvent = Map.groupBy(participantRows, role => role.eventId);
  const events = [...rolesByEvent].flatMap(([eventId, roles]) => {
    const event = links.events.get(eventId);
    return event ? [{ event, roles }] : [];
  });
  const stays = (links.placesByPerson.get(id) ?? []).flatMap(stay => {
    const place = links.places.get(stay.locationId);
    return place ? [{ place, stay }] : [];
  });
  return { person, events, stays, journeys: dataset.collections.routes.filter(route => route.visible && route.personId === id) };
}

export type CharacterProjection = NonNullable<ReturnType<typeof projectCharacter>>;
