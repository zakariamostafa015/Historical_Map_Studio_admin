import type { StudioDataset } from "./studio-data";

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
    placesByPerson: group(rows["person-locations"], row => row.personId),
    routesByEvent: group(rows["route-event-links"], row => row.eventId),
    eventsByRegion: group(rows.events.flatMap(event => (event.regionIds ?? []).map(regionId => ({ regionId, eventId: event.id }))),
      row => row.regionId),
  };
}

export type HistoryLinks = ReturnType<typeof historyLinks>;

export function relatedEvents(links: HistoryLinks, rows: { eventId: string }[] | undefined) {
  return [...new Set(rows?.map(row => row.eventId))].flatMap(id => links.events.get(id) ?? []);
}
