import type { StudioDataset, StudioRecord } from "./studio-data";

type Collections = StudioDataset["collections"];

function group<T>(rows: readonly T[], key: (row: T) => string) {
  const result = new Map<string, T[]>();
  for (const row of rows) {
    const id = key(row);
    const values = result.get(id);
    if (values) values.push(row);
    else result.set(id, [row]);
  }
  return result;
}

export function historyLinks(rows: Collections) {
  const eventRelations = rows["event-relations"] ?? [];
  return {
    events: new Map(rows.events.map(row => [row.id, row])),
    people: new Map(rows.characters.map(row => [row.id, row])),
    places: new Map(rows.locations.map(row => [row.id, row])),
    regions: new Map(rows.regions.map(row => [row.id, row])),
    participantsByEvent: group(rows["event-participants"], row => row.eventId),
    participantsByPerson: group(rows["event-participants"], row => row.personId),
    placesByEvent: group(rows["event-locations"], row => row.eventId),
    eventsByPlace: group(rows["event-locations"], row => row.locationId),
    peopleByPlace: group(rows["person-locations"], row => row.locationId),
    eventRelationsFrom: group(eventRelations, row => row.fromEventId),
    eventRelationsTo: group(eventRelations, row => row.toEventId),
    placesByPerson: group(rows["person-locations"], row => row.personId),
    routesByEvent: group([...rows["route-event-links"], ...(rows["route-stop-event-links"] ?? [])
      .filter(link => link.citationIds.length)], row => row.eventId),
    eventsByRegion: group(rows.events.flatMap(event => (event.regionIds ?? []).map(regionId => ({ regionId, eventId: event.id }))),
      row => row.regionId),
  };
}

export type HistoryLinks = ReturnType<typeof historyLinks>;

export function relatedEvents(links: HistoryLinks, rows: { eventId: string }[] | undefined) {
  return [...new Set(rows?.map(row => row.eventId))].flatMap(id => links.events.get(id) ?? []);
}

export function relatedEventClaims(links: HistoryLinks, eventId: string) {
  return [...(links.eventRelationsFrom.get(eventId) ?? []), ...(links.eventRelationsTo.get(eventId) ?? [])]
    .toSorted((a, b) => a.id.localeCompare(b.id, "en"));
}

export function placeHistory(links: HistoryLinks, placeId: string, contextEventId?: string) {
  const placeRoles = group(links.eventsByPlace.get(placeId) ?? [], row => row.eventId);
  const events = [...placeRoles].flatMap(([id, roles]) => {
    const event = links.events.get(id);
    return event ? [{ event, roles }] : [];
  });
  const periods = new Map<string, { region: StudioRecord<"regions">; events: StudioRecord<"events">[] }>();
  for (const { event } of events) {
    if (contextEventId && contextEventId !== event.id) continue;
    for (const id of event.regionIds ?? []) {
      const region = links.regions.get(id);
      if (!region) continue;
      const existing = periods.get(id);
      if (existing) existing.events.push(event);
      else periods.set(id, { region, events: [event] });
    }
  }
  const stays = (links.peopleByPlace.get(placeId) ?? []).flatMap(stay => {
    const person = links.people.get(stay.personId);
    return person ? [{ stay, person }] : [];
  });
  return { events, periods: [...periods.values()], stays };
}
