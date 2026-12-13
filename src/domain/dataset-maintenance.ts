import { canonicalJson, datasetContentDiff, recordContent, type RecordDiff } from "./data-transfer";
import { recordReferences, validateDataset } from "./data-validation";
import { publicationEvidence } from "./editorial";
import { datesDisjoint } from "./historical-year";
import { historyLinks } from "./history-links";
import { bindingCollection, collectionNames, collectionRecords, type CollectionName, type StudioDataset, type StudioRecord } from "./studio-data";
import { evidenceUses } from "./workbench";

export function recordDependencies(dataset: StudioDataset, collection: CollectionName, id: string) {
  const uses = new Map<string, { collection: CollectionName; id: string }>();
  function add(name: CollectionName, key: string) { uses.set(`${name}/${key}`, { collection: name, id: key }); }
  for (const name of collectionNames) {
    const fields = recordReferences[name]?.filter(([, target]) => target === collection) ?? [];
    if (!fields.length) continue;
    for (const record of collectionRecords(dataset, name)) {
      const values = record as Record<string, unknown>;
      if (fields.some(([key]) => values[key] === id || Array.isArray(values[key]) && values[key].includes(id))) add(name, record.id);
    }
  }
  for (const binding of collectionRecords(dataset, bindingCollection)) {
    if ([binding.primary, ...binding.dependents].some(target => target.collection === collection && target.id === id)) {
      add(bindingCollection, binding.id);
    }
  }
  if (collection === "sources" || collection === "citations") {
    for (const use of evidenceUses(dataset, collection, new Set([id])).get(id) ?? []) add(use.collection, use.id);
  }
  return [...uses.values()];
}

export function previewLocationMerge(dataset: StudioDataset, keepId: string, removeId: string) {
  if (keepId === removeId || ![keepId, removeId].every(id => dataset.collections.locations.some(record => record.id === id))) return;
  const candidate = structuredClone(dataset);
  const rows = candidate.collections;
  rows.locations = rows.locations.filter(row => row.id !== removeId);
  rows["editorial-reviews"] = rows["editorial-reviews"].filter(row => row.collection !== "locations" || row.recordId !== removeId);
  for (const d of recordDependencies(dataset, "locations", removeId)) {
    const records = collectionRecords(candidate, d.collection);
    const point = records.findIndex(record => record.id === d.id);
    const fields = recordReferences[d.collection]?.filter(([, target]) => target === "locations") ?? [];
    const before = records[point] as StudioRecord & Record<string, unknown>;
    for (const [field] of fields) if (before[field] === removeId) before[field] = keepId;
    if (!(["location-names", "event-locations", "person-locations"] as CollectionName[]).includes(d.collection)) continue;
    const fingerprint = (record: StudioRecord) => canonicalJson(recordContent(record, ["id", "editorialStatus"]));
    if (records.some((record, index) => index !== point && fingerprint(record) === fingerprint(before))) records.splice(point, 1);
  }
  const validation = validateDataset(candidate);
  return validation.ok ? { ok: true as const, dataset: validation.data, changes: datasetContentDiff(dataset, validation.data) }
    : { ok: false as const, issues: validation.issues };
}

export function previewRouteVisibility(dataset: StudioDataset, ids: ReadonlySet<string>, visible: boolean) {
  const candidate: StudioDataset = { ...dataset, collections: { ...dataset.collections,
    routes: dataset.collections.routes.map(route => ids.has(route.id) && route.visible !== visible ? { ...route, visible } : route) } };
  return { dataset: candidate, changes: datasetContentDiff(dataset, candidate) };
}

type Gap = { collection: CollectionName; id: string; detail?: string };

export function datasetCompleteness(dataset: StudioDataset, now: number) {
  const rows = dataset.collections;
  const links = historyLinks(rows);
  const peopleWithRoutes = new Set(rows.routes.map(route => route.personId));
  const routeById = new Map(rows.routes.map(route => [route.id, route]));
  const conflicts: Gap[] = [];
  function conflict(collection: CollectionName, id: string, left: StudioRecord<"events">["date"],
    right: StudioRecord<"events">["date"] | undefined, detail: string) {
    if (right && datesDisjoint(left, right)) conflicts.push({ collection, id, detail });
  }
  for (const link of rows["route-event-links"]) {
    const route = routeById.get(link.routeId);
    const event = links.events.get(link.eventId);
    if (route && event) conflict("events", event.id, event.date, route.date, route.title.ar);
  }
  for (const event of rows.events) {
    for (const id of event.regionIds ?? []) {
      const region = links.regions.get(id);
      if (region) conflict("events", event.id, event.date, region.validDuring, region.name.ar);
    }
  }
  for (const route of rows.routes) {
    for (const id of route.regionIds ?? []) {
      const region = links.regions.get(id);
      if (region) conflict("routes", route.id, route.date, region.validDuring, region.name.ar);
    }
  }
  for (const link of rows["event-locations"]) {
    const event = links.events.get(link.eventId);
    const place = links.places.get(link.locationId);
    if (event && place) conflict("events", event.id, event.date, place.validDuring, place.name.ar);
  }
  for (const link of rows["person-locations"]) {
    const place = links.places.get(link.locationId);
    if (place) conflict("person-locations", link.id, link.date, place.validDuring, place.name.ar);
  }
  const allClaims: RecordDiff[] = collectionNames.flatMap(collection => collectionRecords(dataset, collection)
    .map(after => ({ collection, id: after.id, before: null, after })));
  const evidence = publicationEvidence(allClaims, dataset, dataset);
  const gaps = [...evidence.locations, ...evidence.workbench, ...evidence.regions, ...evidence.routes];
  const citedSources = new Set(rows.citations.map(citation => citation.sourceId));
  const cutoff = now - 365 * 24 * 60 * 60 * 1000;
  return {
    noRoutes: rows.characters.filter(person => !peopleWithRoutes.has(person.id)).map(({ id }): Gap => ({ collection: "characters", id })),
    noMappedPlace: rows.events.filter(event => !links.placesByEvent.get(event.id)?.some(link => links.places.get(link.locationId)?.geometry))
      .map(({ id }): Gap => ({ collection: "events", id })),
    unmapped: rows.locations.filter(place => !place.geometry).map(({ id }): Gap => ({ collection: "locations", id })),
    conflicts,
    missingEvidence: gaps.flatMap(({ collection, recordId, path }): Gap[] => collection && recordId
      ? [{ collection, id: recordId, detail: path.join(" / ") }] : []),
    stale: rows.sources.filter(source => citedSources.has(source.id) && (!source.lastCheckedAt || Date.parse(source.lastCheckedAt) < cutoff))
      .map(({ id, lastCheckedAt }): Gap => ({ collection: "sources", id, detail: lastCheckedAt?.slice(0, 10) })),
  };
}
