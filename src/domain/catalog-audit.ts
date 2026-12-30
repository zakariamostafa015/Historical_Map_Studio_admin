import { dateInPeriod, discoveryPeriods, type DiscoveryPeriod } from "./historical-period";
import { historicalDateYears } from "./historical-year";
import { collectionNames, collectionRecords, type CollectionName, type StudioDataset } from "./studio-data";

// UX-12 catalog audit: derived projections only. The audit reconciles the
// one canonical dataset across the six periods and separates sourced,
// linked coverage from genuine gaps. It never invents a record, a date, a
// participant or a locator: anything the data cannot support is reported
// as an explicit gap for the owner to research, not filled in.

export type AuditRef = { collection: CollectionName; id: string; detail?: string };

export type PeriodAudit = {
  period: DiscoveryPeriod;
  label: string;
  first: number;
  last: number;
  eventIds: string[];
  peopleIds: string[];
  placeIds: string[];
  journeyIds: string[];
  citationIds: string[];
  sourceIds: string[];
  disputedEventIds: string[];
  approximateEventIds: string[];
  unlocatedEventIds: string[];
  eventsWithoutParticipants: string[];
  eventsWithoutPlaces: string[];
  mediaIds: string[];
};

export type WalkthroughStep = {
  kind: "person" | "event" | "place" | "journey" | "kinship" | "citation" | "gap";
  collection?: CollectionName;
  id?: string;
  detail: string;
};

export type PeriodWalkthrough = {
  period: DiscoveryPeriod;
  label: string;
  fromPerson: WalkthroughStep[];
  fromEvent: WalkthroughStep[];
};

const preciseLocatorKinds = new Set(["page", "narration", "archive-id", "dataset-version"]);
const privateLabelPattern = /(^|[-_])(qa|test|demo|probe|illustrative|fixture|sample)([-_]|$)/i;

function citationIdsOf(record: object): string[] {
  // Citation lists also live nested (biography profile, coordinate
  // provenance, modern reference, narrative passages, home steps).
  const ids: string[] = [];
  const walk = (value: unknown, key: string) => {
    if (Array.isArray(value)) {
      if (/citation/i.test(key)) {
        ids.push(...value.filter((item): item is string => typeof item === "string"));
      }
      for (const item of value) walk(item, key);
    } else if (value && typeof value === "object") {
      for (const [childKey, child] of Object.entries(value)) walk(child, childKey);
    }
  };
  walk(record, "");
  return ids;
}

export function periodAudits(dataset: StudioDataset): PeriodAudit[] {
  const rows = dataset.collections;
  const places = new Map(rows.locations.map(place => [place.id, place]));
  const citations = new Map(rows.citations.map(citation => [citation.id, citation]));
  return discoveryPeriods.map(period => {
    const events = rows.events.filter(event => dateInPeriod(event.date, period));
    const eventIds = new Set(events.map(event => event.id));
    const participants = rows["event-participants"].filter(row => eventIds.has(row.eventId));
    const eventPlaces = rows["event-locations"].filter(row => eventIds.has(row.eventId));
    const journeys = rows.routes.filter(route => dateInPeriod(route.date, period));
    const citationIds = new Set<string>();
    for (const record of [...events, ...participants, ...eventPlaces, ...journeys]) {
      for (const id of citationIdsOf(record)) citationIds.add(id);
    }
    const sourceIds = new Set([...citationIds].flatMap(id => citations.get(id)?.sourceId ?? []));
    return {
      period: period.id, label: period.label, first: period.first, last: period.last,
      eventIds: events.map(event => event.id),
      peopleIds: [...new Set(participants.map(row => row.personId))],
      placeIds: [...new Set(eventPlaces.map(row => row.locationId))],
      journeyIds: journeys.map(route => route.id),
      citationIds: [...citationIds],
      sourceIds: [...sourceIds],
      disputedEventIds: events.filter(event => event.confidence === "disputed" || event.date.certainty === "disputed")
        .map(event => event.id),
      approximateEventIds: events.filter(event => event.confidence === "approximate" || event.date.certainty === "approximate")
        .map(event => event.id),
      unlocatedEventIds: events.filter(event => {
        const linked = eventPlaces.filter(row => row.eventId === event.id);
        return linked.length > 0 && !linked.some(row => places.get(row.locationId)?.geometry);
      }).map(event => event.id),
      eventsWithoutParticipants: events.filter(event => !participants.some(row => row.eventId === event.id))
        .map(event => event.id),
      eventsWithoutPlaces: events.filter(event => !eventPlaces.some(row => row.eventId === event.id))
        .map(event => event.id),
      mediaIds: [...new Set(events.flatMap(event => event.mediaIds ?? []))],
    };
  });
}

function preciseCitation(dataset: StudioDataset, ids: readonly string[]) {
  const citations = new Map(dataset.collections.citations.map(citation => [citation.id, citation]));
  const sources = new Map(dataset.collections.sources.map(source => [source.id, source]));
  const ranked = ids.flatMap(id => citations.get(id) ?? [])
    .sort((a, b) => Number(preciseLocatorKinds.has(b.locator.kind)) - Number(preciseLocatorKinds.has(a.locator.kind)));
  const citation = ranked[0];
  if (!citation) return undefined;
  return { citation, source: sources.get(citation.sourceId) };
}

/**
 * One linked walkthrough per period from a person and from an event:
 * person/event → relatives or explicit gap → location or explicit gap →
 * journey or explicit gap → precise source locator. Steps only follow
 * stored links; a missing link is a named gap, never a guessed hop.
 */
export function periodWalkthroughs(dataset: StudioDataset): PeriodWalkthrough[] {
  const rows = dataset.collections;
  const people = new Map(rows.characters.map(person => [person.id, person]));
  const places = new Map(rows.locations.map(place => [place.id, place]));
  const events = new Map(rows.events.map(event => [event.id, event]));
  return periodAudits(dataset).map(audit => {
    const eventStep = (eventId: string): WalkthroughStep[] => {
      const event = events.get(eventId)!;
      const steps: WalkthroughStep[] = [{ kind: "event", collection: "events", id: event.id, detail: event.title.ar }];
      const linked = rows["event-locations"].filter(row => row.eventId === event.id);
      const place = linked.flatMap(row => places.get(row.locationId) ?? [])[0];
      steps.push(place
        ? { kind: "place", collection: "locations", id: place.id,
            detail: place.geometry ? place.name.ar : `${place.name.ar} · الموضع غير معروف` }
        : { kind: "gap", detail: "لا موقع مرتبط بهذا الحدث في البيانات" });
      const journey = collectionRecords(dataset, "route-event-links").find(row => row.eventId === event.id);
      const route = journey && rows.routes.find(row => row.id === journey.routeId);
      steps.push(route
        ? { kind: "journey", collection: "routes", id: route.id, detail: route.title.ar }
        : { kind: "gap", detail: "لا رحلة مرتبطة بهذا الحدث في البيانات" });
      const evidence = preciseCitation(dataset, citationIdsOf(event));
      steps.push(evidence
        ? { kind: "citation", collection: "citations", id: evidence.citation.id,
            detail: `${evidence.source?.title.ar ?? evidence.citation.sourceId} · ${evidence.citation.locator.value}` }
        : { kind: "gap", detail: "لا استشهاد مرتبط بهذا الحدث" });
      return steps;
    };
    const fromEvent = audit.eventIds.length ? eventStep(audit.eventIds[0])
      : [{ kind: "gap" as const, detail: "لا أحداث في هذه الفترة" }];
    const personId = audit.peopleIds[0];
    const fromPerson: WalkthroughStep[] = [];
    if (!personId) {
      fromPerson.push({ kind: "gap", detail: "لا مشاركون موثّقون في أحداث هذه الفترة" });
    } else {
      const person = people.get(personId)!;
      fromPerson.push({ kind: "person", collection: "characters", id: person.id, detail: person.name.ar });
      const claim = collectionRecords(dataset, "relationship-claims").find(row => row.fromPersonId === personId || row.toPersonId === personId);
      const relative = claim && people.get(claim.fromPersonId === personId ? claim.toPersonId : claim.fromPersonId);
      fromPerson.push(claim && relative
        ? { kind: "kinship", collection: "characters", id: relative.id, detail: relative.name.ar }
        : { kind: "gap", detail: "لا قرابة موثّقة لهذه الشخصية في البيانات" });
      const participation = rows["event-participants"]
        .find(row => row.personId === personId && audit.eventIds.includes(row.eventId));
      if (participation) fromPerson.push(...eventStep(participation.eventId));
      else fromPerson.push({ kind: "gap", detail: "لا حدث مرتبط بهذه الشخصية في الفترة" });
    }
    return { period: audit.period, label: audit.label, fromPerson, fromEvent };
  });
}

export type CatalogAudit = {
  totals: { collection: CollectionName; count: number; distinctIds: number }[];
  duplicateIds: AuditRef[];
  duplicateNames: AuditRef[];
  missingEndpoints: AuditRef[];
  uncitedRecords: AuditRef[];
  unusedCitations: AuditRef[];
  uncitedSources: AuditRef[];
  broadLocators: AuditRef[];
  preciseLocatorCount: number;
  inventedPrecision: AuditRef[];
  licenseRestrictions: AuditRef[];
  mediaWithoutAttribution: AuditRef[];
  stopsOnlyJourneys: AuditRef[];
  undrawnLegs: number;
  periodsWithoutJourneys: DiscoveryPeriod[];
  peopleWithoutEvents: AuditRef[];
  peopleWithoutKinship: AuditRef[];
  peopleWithoutJourney: AuditRef[];
  peopleWithoutPlace: AuditRef[];
  eventsWithoutParticipants: AuditRef[];
  eventsWithoutPlaces: AuditRef[];
  eventsWithoutMedia: AuditRef[];
  privateLabels: AuditRef[];
  editorialStatuses: { status: string; count: number }[];
  emptyHijriYears: number[];
  linkedPaths: number;
};

export function catalogAudit(dataset: StudioDataset): CatalogAudit {
  const rows = dataset.collections;
  const idsOf = (collection: CollectionName) =>
    new Set(collectionRecords(dataset, collection).map(record => record.id));
  const totals: CatalogAudit["totals"] = collectionNames.map(collection => {
    const records = collectionRecords(dataset, collection);
    return { collection, count: records.length, distinctIds: idsOf(collection).size };
  });
  const duplicateIds: AuditRef[] = totals.filter(row => row.count !== row.distinctIds)
    .map(row => ({ collection: row.collection, id: row.collection, detail: `${row.count - row.distinctIds}` }));

  const nameOwners = new Map<string, AuditRef[]>();
  const named: [CollectionName, { id: string; name?: { ar: string }; title?: { ar: string } }[]][] = [
    ["characters", rows.characters], ["locations", rows.locations], ["events", rows.events],
  ];
  for (const [collection, records] of named) {
    for (const record of records) {
      const name = record.name?.ar ?? record.title?.ar;
      if (!name) continue;
      nameOwners.set(name, [...(nameOwners.get(name) ?? []), { collection, id: record.id, detail: name }]);
    }
  }
  const duplicateNames = [...nameOwners.values()].filter(owners => owners.length > 1).flat();

  const missingEndpoints: AuditRef[] = [];
  const endpoint = (collection: CollectionName, id: string, target: CollectionName, targetId: string) => {
    if (!idsOf(target).has(targetId)) missingEndpoints.push({ collection, id, detail: `${target}/${targetId}` });
  };
  for (const row of rows["event-participants"]) {
    endpoint("event-participants", row.id, "events", row.eventId);
    endpoint("event-participants", row.id, "characters", row.personId);
  }
  for (const row of rows["event-locations"]) {
    endpoint("event-locations", row.id, "events", row.eventId);
    endpoint("event-locations", row.id, "locations", row.locationId);
  }
  for (const row of rows["person-locations"]) {
    endpoint("person-locations", row.id, "characters", row.personId);
    endpoint("person-locations", row.id, "locations", row.locationId);
  }
  for (const row of collectionRecords(dataset, "event-relations")) {
    endpoint("event-relations", row.id, "events", row.fromEventId);
    endpoint("event-relations", row.id, "events", row.toEventId);
  }
  for (const row of collectionRecords(dataset, "relationship-claims")) {
    endpoint("relationship-claims", row.id, "characters", row.fromPersonId);
    endpoint("relationship-claims", row.id, "characters", row.toPersonId);
  }
  for (const row of collectionRecords(dataset, "route-event-links")) {
    endpoint("route-event-links", row.id, "routes", row.routeId);
    endpoint("route-event-links", row.id, "events", row.eventId);
  }
  for (const row of collectionRecords(dataset, "route-stop-event-links")) {
    endpoint("route-stop-event-links", row.id, "routes", row.routeId);
    endpoint("route-stop-event-links", row.id, "events", row.eventId);
    endpoint("route-stop-event-links", row.id, "locations", row.locationId);
  }
  for (const row of rows.citations) endpoint("citations", row.id, "sources", row.sourceId);
  for (const row of rows.media) endpoint("media", row.id, "sources", row.sourceId);
  for (const row of rows.routes) endpoint("routes", row.id, "characters", row.personId);
  const citationIds = idsOf("citations");
  for (const collection of collectionNames) {
    if (collection === "citations") continue;
    for (const record of collectionRecords(dataset, collection)) {
      for (const id of citationIdsOf(record)) {
        if (!citationIds.has(id)) missingEndpoints.push({ collection, id: record.id, detail: `citations/${id}` });
      }
    }
  }

  const citedCollections: CollectionName[] = ["characters", "events", "locations", "routes", "media",
    "event-participants", "event-locations", "person-locations", "event-relations", "relationship-claims",
    "route-event-links", "route-stop-event-links", "regions"];
  const uncitedRecords: AuditRef[] = citedCollections.flatMap(collection =>
    collectionRecords(dataset, collection)
      .filter(record => citationIdsOf(record).length === 0)
      .map(record => ({ collection, id: record.id })));
  const usedCitations = new Set(collectionNames.filter(name => name !== "citations")
    .flatMap(name => collectionRecords(dataset, name).flatMap(record => citationIdsOf(record))));
  const unusedCitations = rows.citations.filter(citation => !usedCitations.has(citation.id))
    .map(citation => ({ collection: "citations" as const, id: citation.id }));
  const citedSources = new Set(rows.citations.map(citation => citation.sourceId));
  const uncitedSources = rows.sources.filter(source => !citedSources.has(source.id))
    .map(source => ({ collection: "sources" as const, id: source.id }));
  const broadLocators = rows.citations.filter(citation => !preciseLocatorKinds.has(citation.locator.kind))
    .map(citation => ({ collection: "citations" as const, id: citation.id,
      detail: `${citation.locator.kind} · ${citation.locator.value}` }));

  const inventedPrecision: AuditRef[] = [];
  const datePrecision = (collection: CollectionName, id: string, date: { kind: string; certainty?: string;
    date?: { precision: string }; start?: { precision: string }; end?: { precision: string } } | undefined) => {
    if (!date || date.kind === "unknown" || date.certainty === "stated") return;
    const precisions = [date.date?.precision, date.start?.precision, date.end?.precision];
    if (precisions.some(precision => precision === "day" || precision === "month")) {
      inventedPrecision.push({ collection, id, detail: `${date.certainty} · ${precisions.filter(Boolean).join("/")}` });
    }
  };
  for (const event of rows.events) datePrecision("events", event.id, event.date);
  for (const route of rows.routes) datePrecision("routes", route.id, route.date);
  for (const place of rows.locations) {
    datePrecision("locations", place.id, place.validDuring);
    if (place.geometry?.type === "Point" && place.accuracy !== "precise") {
      const decimals = place.geometry.coordinates.map(value =>
        (String(value).split(".")[1] ?? "").length);
      if (Math.max(...decimals) > 4) {
        inventedPrecision.push({ collection: "locations", id: place.id,
          detail: `${place.accuracy} · ${place.geometry.coordinates.join(", ")}` });
      }
    }
  }

  const licenseRestrictions: AuditRef[] = [
    ...rows.media.filter(media => media.restrictions.trim())
      .map(media => ({ collection: "media" as const, id: media.id, detail: media.rights })),
    ...rows.sources.filter(source => /لا يعاد|لا تُفترض|محمي|No source text|Crown copyright|ODbL|Open Database/i.test(source.rights))
      .map(source => ({ collection: "sources" as const, id: source.id, detail: source.rights })),
  ];
  const mediaWithoutAttribution = rows.media.filter(media => !media.attribution.trim() || !media.rights.trim())
    .map(media => ({ collection: "media" as const, id: media.id }));

  const peopleInEvents = new Set(rows["event-participants"].map(row => row.personId));
  const peopleInKinship = new Set(collectionRecords(dataset, "relationship-claims").flatMap(row => [row.fromPersonId, row.toPersonId]));
  const peopleWithJourney = new Set(rows.routes.map(route => route.personId));
  const peopleWithPlace = new Set(rows["person-locations"].map(row => row.personId));
  const personGap = (known: ReadonlySet<string>) => rows.characters
    .filter(person => !known.has(person.id))
    .map(person => ({ collection: "characters" as const, id: person.id, detail: person.name.ar }));
  const eventsWithParticipants = new Set(rows["event-participants"].map(row => row.eventId));
  const eventsWithPlaces = new Set(rows["event-locations"].map(row => row.eventId));

  const privateLabels: AuditRef[] = [];
  for (const collection of collectionNames) {
    for (const record of collectionRecords(dataset, collection)) {
      const title = (record as { title?: { ar?: string }; name?: { ar?: string } }).title?.ar
        ?? (record as { name?: { ar?: string } }).name?.ar ?? "";
      if (privateLabelPattern.test(record.id) || /اختبار|توضيحي|QA/i.test(title)) {
        privateLabels.push({ collection, id: record.id, detail: title || record.id });
      }
    }
  }
  const statusCounts = new Map<string, number>();
  for (const collection of collectionNames) {
    for (const record of collectionRecords(dataset, collection)) {
      const status = (record as { editorialStatus?: string }).editorialStatus ?? "—";
      statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);
    }
  }

  const coveredHijri = new Set<number>();
  for (const event of rows.events) {
    const years = historicalDateYears(event.date, "hijri");
    if (!years) continue;
    for (let year = Math.max(1, years.first); year <= Math.min(40, years.last); year++) coveredHijri.add(year);
  }
  const emptyHijriYears = Array.from({ length: 40 }, (_, index) => index + 1)
    .filter(year => !coveredHijri.has(year));

  const audits = periodAudits(dataset);
  return {
    totals, duplicateIds, duplicateNames, missingEndpoints, uncitedRecords, unusedCitations,
    uncitedSources, broadLocators,
    preciseLocatorCount: rows.citations.length - broadLocators.length,
    inventedPrecision, licenseRestrictions, mediaWithoutAttribution,
    stopsOnlyJourneys: rows.routes.filter(route => route.interpretation === "stops-only" || !route.allowAnimation)
      .map(route => ({ collection: "routes" as const, id: route.id, detail: route.title.ar })),
    undrawnLegs: rows["route-segments"].filter(leg => leg.geometry === null).length
      + rows["shared-route-legs"].filter(leg => leg.geometry === null).length,
    periodsWithoutJourneys: audits.filter(audit => audit.journeyIds.length === 0).map(audit => audit.period),
    peopleWithoutEvents: personGap(peopleInEvents),
    peopleWithoutKinship: personGap(peopleInKinship),
    peopleWithoutJourney: personGap(peopleWithJourney),
    peopleWithoutPlace: personGap(peopleWithPlace),
    eventsWithoutParticipants: rows.events.filter(event => !eventsWithParticipants.has(event.id))
      .map(event => ({ collection: "events" as const, id: event.id, detail: event.title.ar })),
    eventsWithoutPlaces: rows.events.filter(event => !eventsWithPlaces.has(event.id))
      .map(event => ({ collection: "events" as const, id: event.id, detail: event.title.ar })),
    eventsWithoutMedia: rows.events.filter(event => !(event.mediaIds?.length))
      .map(event => ({ collection: "events" as const, id: event.id, detail: event.title.ar })),
    privateLabels,
    editorialStatuses: [...statusCounts].map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count),
    emptyHijriYears,
    linkedPaths: rows["event-participants"].length + rows["event-locations"].length
      + rows["person-locations"].length + collectionRecords(dataset, "event-relations").length
      + collectionRecords(dataset, "relationship-claims").length + collectionRecords(dataset, "route-event-links").length
      + collectionRecords(dataset, "route-stop-event-links").length,
  };
}
