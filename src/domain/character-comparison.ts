import { stableId } from "./data-values";
import { closestRosterAncestors, genealogyIndex } from "./genealogy";
import type { HistoricalCalendar, HistoricalYear } from "./historical-year";
import { historyLinks } from "./history-links";
import { routeIndex, routeLegs } from "./routes";
import type { StudioDataset } from "./studio-data";
import { timelineTiming, type TimelineMode } from "./timeline";

export const comparisonLimit = 4;
export const comparisonFragment = "#compare=";

export type ComparisonPeriod = { year?: HistoricalYear; mode: TimelineMode; calendar: HistoricalCalendar };

function validComparisonIds(ids: readonly string[]) {
  return [...new Set(ids.filter(id => stableId.safeParse(id).success))];
}

export function comparisonIdsFromHash(hash: string) {
  if (!hash.startsWith(comparisonFragment)) return;
  const value = hash.slice(comparisonFragment.length);
  // Canonical IDs contain only ASCII letters, digits and hyphens.
  return value.length <= 4096 ? validComparisonIds(value.split(",")) : [];
}

export function comparisonHash(ids: readonly string[]) {
  return comparisonFragment + validComparisonIds(ids).slice(0, comparisonLimit).join(",");
}

const byId = <T extends { id: string }>(a: T, b: T) => a.id.localeCompare(b.id, "en");

export function comparisonRoster(people: StudioDataset["collections"]["characters"], requestedIds: readonly string[]) {
  const index = new Map(people.map(person => [person.id, person]));
  const ids = validComparisonIds(requestedIds);
  const available = ids.flatMap(id => index.get(id) ?? []);
  return {
    people: available.slice(0, comparisonLimit),
    unavailable: requestedIds.some(id => !index.has(id)),
    overLimit: available.length > comparisonLimit,
  };
}

export function projectComparison(dataset: StudioDataset, ids: readonly string[], period: ComparisonPeriod) {
  const rows = dataset.collections;
  const people = comparisonRoster(rows.characters, ids).people;
  const selection = new Map(people.map((person, index) => [person.id, index]));
  const links = historyLinks(rows);
  const routes = routeIndex(rows);
  const timeOf = (record: Parameters<typeof timelineTiming>[0]) => timelineTiming(record, period.year, period.mode, period.calendar);
  const comparePeople = <T extends { id: string; personId: string }>(a: T, b: T) =>
    selection.get(a.personId)! - selection.get(b.personId)! || byId(a, b);
  const shared = (records: readonly { personId: string }[]) => new Set(records.map(record => record.personId)).size > 1;

  const roles = people.flatMap(person => (links.participantsByPerson.get(person.id) ?? []).filter(role => !!role.role));
  const events = [...Map.groupBy(roles, role => role.eventId)].flatMap(([id, participants]) => {
    const record = links.events.get(id);
    const timing = record && timeOf(record.date);
    const sites = (links.placesByEvent.get(id) ?? []).flatMap(association => {
      const place = links.places.get(association.locationId);
      return place && place.editorialStatus !== "rejected" ? [{ association, place }] : [];
    });
    return record && timing ? [{ record, timing, participants: participants.toSorted(comparePeople), shared: shared(participants), sites }] : [];
  }).sort((a, b) => (a.timing.years?.first ?? Infinity) - (b.timing.years?.first ?? Infinity) || byId(a.record, b.record));

  const stays = people.flatMap(person => (links.placesByPerson.get(person.id) ?? []).filter(stay => !!stay.role));
  const places = [...Map.groupBy(stays, stay => stay.locationId)].flatMap(([id, associations]) => {
    const record = links.places.get(id);
    if (!record) return [];
    const entries = associations.toSorted(comparePeople).flatMap(stay => {
      const timing = timeOf(stay.date);
      return timing ? [{ stay, timing }] : [];
    });
    return entries.length ? [{ record, shared: shared(entries.map(({ stay }) => stay)),
      dated: entries.filter(({ timing }) => timing.time !== "undated"),
      undated: entries.filter(({ timing }) => timing.time === "undated") }] : [];
  }).sort((a, b) => byId(a.record, b.record));

  const journeys = rows.routes.filter(route => route.visible && selection.has(route.personId)).toSorted(comparePeople).flatMap(record => {
    const timing = timeOf(record.date);
    return timing ? [{ record, timing, legs: routeLegs(record, routes) }] : [];
  });
  const uses = journeys.flatMap(({ record, legs }) => legs.flatMap(({ shared, segment }) =>
    shared && segment.status === "shared" ? [{ leg: shared, segment, route: record, personId: record.personId }] : []));
  const sharedLegs = [...Map.groupBy(uses, use => use.leg.id)].flatMap(([, uses]) =>
    shared(uses) ? [{ record: uses[0].leg, uses }] : []).sort((a, b) => byId(a.record, b.record));

  const family = genealogyIndex(dataset);
  const subjects = [...selection.keys()];
  const direct = [...new Map(subjects.flatMap(id => family.claims.get(id) ?? [])
    .filter(claim => selection.has(claim.fromPersonId) && selection.has(claim.toPersonId))
    .map(claim => [claim.id, claim])).values()];
  const ancestry = closestRosterAncestors(family, subjects);
  const sharedAncestors = ancestry.some(row => selection.has(row.id))
    ? closestRosterAncestors(family, subjects, { aboveRoster: true }) : ancestry;
  return { people, events, places, journeys, sharedLegs, ancestry, sharedAncestors, direct, personById: links.people };
}
