// Server-side DTO for the redesign visitor/admin-easy surfaces.
// Reads the single canonical dataset (data/) through the studio seed and
// scopes it to the Meccan/Medinan period (owner decision, DECISIONS.md).
import { studioSeed } from "../services/studio/seed";
import { dateToIndex, isApproximate, type Character, type HistEvent, type Place, type Stop, type VisitorData } from "./model";

type Row = Record<string, unknown>;
const rows = (name: string): Row[] =>
  ((studioSeed.collections as unknown as Record<string, Row[]>)[name] ?? []);
const ar = (v: unknown): string =>
  v && typeof v === "object" ? String((v as Row).ar ?? "") : typeof v === "string" ? v : "";

export function visitorData(): VisitorData {
  const citations = new Map(rows("citations").map(c => [String(c.id), c]));
  const sources = new Map(rows("sources").map(s => [String(s.id), ar(s.title)]));
  const sourceNames = (ids: unknown): string[] => {
    const names = new Set<string>();
    for (const id of Array.isArray(ids) ? ids : []) {
      const citation = citations.get(String(id));
      const title = citation ? sources.get(String(citation.sourceId)) : undefined;
      if (title) names.add(title);
    }
    return [...names];
  };

  const places: Place[] = rows("locations")
    .filter(l => (l.geometry as Row | null)?.coordinates)
    .map(l => {
      const [lng, lat] = (l.geometry as Row).coordinates as [number, number];
      return { id: String(l.id), name: ar(l.name), type: String(l.featureType ?? "place"), lng, lat, note: ar(l.notes) || undefined };
    });
  const placeIds = new Set(places.map(p => p.id));

  const eventPlaces = new Map<string, string[]>();
  for (const link of rows("event-locations")) {
    if (!placeIds.has(String(link.locationId))) continue;
    eventPlaces.set(String(link.eventId), [...(eventPlaces.get(String(link.eventId)) ?? []), String(link.locationId)]);
  }
  const eventPeople = new Map<string, string[]>();
  for (const link of rows("event-participants")) {
    eventPeople.set(String(link.eventId), [...(eventPeople.get(String(link.eventId)) ?? []), String(link.personId)]);
  }

  const events: HistEvent[] = rows("events")
    .map(e => ({ e, index: dateToIndex(e.date) }))
    .filter((x): x is { e: Row; index: number } => x.index !== null)
    .map(({ e, index }) => ({
      id: String(e.id), title: ar(e.title), summary: ar(e.summary), index,
      approximate: isApproximate(e.date),
      placeIds: eventPlaces.get(String(e.id)) ?? [],
      personIds: eventPeople.get(String(e.id)) ?? [],
      sources: sourceNames(e.citationIds),
    }))
    .sort((a, b) => a.index - b.index);

  const scopedPeople = new Set(events.flatMap(e => e.personIds));
  const nasab = new Map<string, string[]>();
  const charName = new Map(rows("characters").map(c => [String(c.id), ar(c.name)]));
  for (const claim of rows("relationship-claims")) {
    const from = charName.get(String(claim.fromPersonId));
    const to = String(claim.toPersonId);
    if (from) nasab.set(to, [...(nasab.get(to) ?? []), from]);
  }
  const characters: Character[] = rows("characters")
    .filter(c => scopedPeople.has(String(c.id)) || String(c.id) === "prophet-muhammad")
    .map(c => ({
      id: String(c.id), name: ar(c.name), bio: ar(c.biography),
      nasab: nasab.get(String(c.id)) ?? [], sources: sourceNames(c.citationIds),
    }));

  // Stops: route segments in sequence, dated by their route; plus event
  // participations at known places. Deduplicated by place+index.
  const stops: Record<string, Stop[]> = {};
  const addStop = (personId: string, stop: Stop) => {
    if (!placeIds.has(stop.placeId)) return;
    const list = stops[personId] ?? [];
    if (!list.some(s => s.placeId === stop.placeId && s.index === stop.index)) list.push(stop);
    stops[personId] = list.sort((a, b) => a.index - b.index);
  };
  const routeById = new Map(rows("routes").map(r => [String(r.id), r]));
  for (const segment of rows("route-segments").sort((a, b) => Number(a.sequence ?? 0) - Number(b.sequence ?? 0))) {
    const route = routeById.get(String(segment.routeId));
    if (!route) continue;
    const index = dateToIndex(route.date);
    if (index === null) continue;
    addStop(String(route.personId), { placeId: String(segment.startLocationId), index, label: ar(route.title), approximate: isApproximate(route.date) });
    addStop(String(route.personId), { placeId: String(segment.endLocationId), index: index + 1, label: ar(route.title), approximate: isApproximate(route.date) });
  }
  for (const event of events) {
    for (const personId of event.personIds) {
      for (const placeId of event.placeIds) {
        addStop(personId, { placeId, index: event.index, label: event.title, approximate: event.approximate });
      }
    }
  }

  const scopedPlaceIds = new Set(events.flatMap(e => e.placeIds));
  return {
    places: places.filter(p => scopedPlaceIds.has(p.id) || ["city", "settlement"].includes(p.type)),
    events, characters, stops,
  };
}
