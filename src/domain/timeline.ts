import type { HistoricalDate } from "./data-values";
import { historicalDateYears, type HistoricalCalendar, type HistoricalYear, type HistoricalYearSpan } from "./historical-year";
import { dateInPeriod, discoveryPeriods, type DiscoveryPeriod } from "./historical-period";
import { historyLinks } from "./history-links";
import { matchingRegions, regionEraKey, type RegionFilters } from "./regions";
import { routeIndex, routeLegs, type Route } from "./routes";
import type { StudioDataset, StudioRecord } from "./studio-data";

export type TimelineMode = StudioRecord<"settings">["timelineMode"];
export type TimelineFilters = RegionFilters & {
  period?: DiscoveryPeriod;
  personId?: string;
  personIds?: readonly string[];
  sharedEventsOnly?: boolean;
  category?: string;
  routeId?: string;
  routeConfidence?: Route["confidence"];
};
export type TimelineTime = "current" | "earlier" | "overview" | "undated";
export type TimelineEntry<T> = { record: T; time: TimelineTime; estimated: boolean; years?: HistoricalYearSpan };

function knownDate(date?: HistoricalDate) {
  return date && date.certainty !== "unknown" ? date : undefined;
}

export function timelineTiming(date: HistoricalDate | undefined, year: HistoricalYear | undefined, mode: TimelineMode, calendar: HistoricalCalendar) {
  const known = knownDate(date);
  const years = known && historicalDateYears(known, calendar);
  if (!years) return { time: "undated", estimated: false } as const;
  if (!year) return { time: "overview", estimated: false, years } as const;
  if (year.year < years.first || (year.year > years.last && mode === "year-snapshot")) return;
  return { time: year.year > years.last ? "earlier" : "current", estimated: date?.calendar !== calendar, years } as const;
}

export function timelineIndex(collections: StudioDataset["collections"], previewRouteId?: string) {
  const links = historyLinks(collections);
  const index = routeIndex(collections);
  const routes = collections.routes.filter(route => route.visible || route.id === previewRouteId);
  const stopEventIds = new Set((collections["route-stop-event-links"] ?? []).filter(link => link.citationIds.length).map(link => link.eventId));
  const stopsByRoute = new Map(routes.map(route => [route.id, [...new Set(routeLegs(route, index).flatMap(leg => [
    leg.segment.startLocationId, leg.segment.endLocationId, ...leg.waypoints.flatMap(point => point.locationId ?? []),
  ]))]]));
  const relatedDatedPlaceIds = new Set<string>();
  for (const event of collections.events) {
    if (knownDate(event.date)) for (const row of links.placesByEvent.get(event.id) ?? []) relatedDatedPlaceIds.add(row.locationId);
  }
  for (const route of routes) {
    if (knownDate(route.date)) for (const id of stopsByRoute.get(route.id) ?? []) relatedDatedPlaceIds.add(id);
  }
  for (const row of collections["person-locations"]) if (knownDate(row.date)) relatedDatedPlaceIds.add(row.locationId);
  const dates = [collections.events.map(row => row.date), routes.map(row => row.date),
    collections["person-locations"].map(row => row.date), collections.locations.map(row => row.validDuring),
    collections.regions.map(row => row.validDuring)].flat().flatMap(date => knownDate(date) ?? []);
  return { collections, links, routes, stopsByRoute, stopEventIds, relatedDatedPlaceIds, dates };
}

export function timelineBounds(dates: HistoricalDate[], calendar: HistoricalCalendar) {
  let bounds: HistoricalYearSpan | undefined;
  for (const date of dates) {
    const span = knownDate(date) && historicalDateYears(date, calendar);
    if (!span) continue;
    bounds = bounds ? { first: Math.min(bounds.first, span.first), last: Math.max(bounds.last, span.last) } : span;
  }
  return bounds;
}

export function deriveTimeline(index: ReturnType<typeof timelineIndex>, filters: TimelineFilters, mode: TimelineMode, calendar: HistoricalCalendar) {
  const { collections, links, routes, stopsByRoute, stopEventIds, relatedDatedPlaceIds } = index;
  const { era, year, personId, personIds, sharedEventsOnly, category, routeConfidence, routeId } = filters;
  const period = discoveryPeriods.find(candidate => candidate.id === filters.period);
  const selectedPeople = personIds ? new Set(personIds) : personId ? new Set([personId]) : undefined;
  const matchesPerson = (id: string) => !selectedPeople || selectedPeople.has(id);
  const sharedPeople = sharedEventsOnly ? selectedPeople ?? new Set(links.people.keys()) : undefined;
  function matchesParticipants(eventId: string) {
    const roles = links.participantsByEvent.get(eventId) ?? [];
    if (sharedPeople && sharedPeople.size >= 2) {
      const participants = new Set(roles.map(row => row.personId));
      return [...sharedPeople].every(id => participants.has(id));
    }
    return !selectedPeople || roles.some(row => selectedPeople.has(row.personId));
  }
  const eraRegions = era ? new Set(collections.regions.filter(region => regionEraKey(region.era) === era).map(region => region.id)) : undefined;
  const matchesEra = (ids?: string[]) => !eraRegions || !!ids?.some(id => eraRegions.has(id));
  const inPeriod = (date?: HistoricalDate) => !period || dateInPeriod(date, period);
  const timeOf = (date?: HistoricalDate) => timelineTiming(date, year, mode, calendar);

  function entries<T extends { id: string; date: HistoricalDate }>(records: T[], matches: (record: T) => boolean): TimelineEntry<T>[] {
    const seen = new Set<string>();
    return records.flatMap(record => {
      if (seen.has(record.id) || !inPeriod(record.date) || !matches(record)) return [];
      seen.add(record.id);
      const time = timeOf(record.date);
      return time ? [{ record, ...time }] : [];
    });
  }

  const eventInScope = (event: StudioRecord<"events">) => (!category || event.category === category) && matchesEra(event.regionIds);
  const events = entries(collections.events, event => eventInScope(event) && matchesParticipants(event.id))
    .sort((a, b) => (a.years?.first ?? Infinity) - (b.years?.first ?? Infinity) || a.record.id.localeCompare(b.record.id, "en"));
  const stopEvents = entries(collections.events, event => stopEventIds.has(event.id) && eventInScope(event) &&
    (!sharedEventsOnly || matchesParticipants(event.id)));
  const journeys = entries(routes, route => (!routeId || route.id === routeId) && matchesPerson(route.personId) && matchesEra(route.regionIds) &&
    (!routeConfidence || route.confidence === routeConfidence));
  const associations = entries(collections["person-locations"], row => !era && matchesPerson(row.personId));
  const contextPlaces = new Set<string>();
  const undatedContextPlaces = new Set<string>();
  function addPlaces(ids: Iterable<string>, time: TimelineTime) {
    for (const id of ids) {
      if (!year || time !== "undated") contextPlaces.add(id);
      if (time === "undated") undatedContextPlaces.add(id);
    }
  }
  for (const { record, time } of events) {
    addPlaces((links.placesByEvent.get(record.id) ?? []).map(row => row.locationId), time);
  }
  for (const { record, time } of journeys) {
    addPlaces(stopsByRoute.get(record.id) ?? [], time);
  }
  for (const { record, time } of associations) addPlaces([record.locationId], time);

  const restrictPlaces = !!(era || selectedPeople || category || routeConfidence);
  const locations = collections.locations.filter(record => {
    const time = timeOf(record.validDuring);
    if (restrictPlaces && !contextPlaces.has(record.id)) return false;
    if (period && !inPeriod(record.validDuring) && !contextPlaces.has(record.id)) return false;
    if (!year) return true;
    return time?.time === "undated" ? contextPlaces.has(record.id) : !!time;
  });
  const undatedLocations = collections.locations.filter(record => !knownDate(record.validDuring) && !relatedDatedPlaceIds.has(record.id) &&
    (!restrictPlaces || undatedContextPlaces.has(record.id)));
  const undatedRegions = collections.regions.filter(record => !knownDate(record.validDuring) && (!eraRegions || eraRegions.has(record.id)));
  const regions = matchingRegions(collections.regions.filter(record => inPeriod(record.validDuring) &&
    (!year || knownDate(record.validDuring))), filters);
  return {
    events: events.filter(entry => entry.time !== "undated"),
    undatedEvents: events.filter(entry => entry.time === "undated"),
    stopEvents: stopEvents.filter(entry => entry.time === "current" || entry.time === "undated"),
    routes: journeys.filter(entry => entry.time !== "undated"),
    undatedRoutes: journeys.filter(entry => entry.time === "undated"),
    locations, undatedLocations, regions, undatedRegions,
  };
}

export type TimelineView = ReturnType<typeof deriveTimeline>;
