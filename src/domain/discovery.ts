import type { HistoricalDate } from "./data-values";
import { historicalDateYears, matchingHistoricalYear, type HistoricalYear, type YearMatch } from "./historical-year";
import { roleLabels } from "./history-presentation";
import { normalizeSearchText } from "./search-text";
import type { CollectionName, StudioDataset, StudioRecord } from "./studio-data";
import { citationFields } from "./workbench";

export const discoveryKinds = ["character", "event", "place", "region", "period", "journey", "family"] as const;
export type DiscoveryKind = typeof discoveryKinds[number];
export type DiscoveryTarget = { kind: DiscoveryKind; id: string; claim?: string };
export type DiscoveryOwner = { collection: CollectionName; id: string; field?: string; index?: number };
export type DiscoverySource = { dataset: StudioDataset; scope: "published" | "saved" | "working"; revision?: number };
type Name = { ar: string; en?: string };
type Term = { label: string; normalized: string; owner: DiscoveryOwner; citations: readonly string[]; date?: HistoricalDate; related: boolean };
type Entry = { target: DiscoveryTarget; label: Name; detail?: string; owner: DiscoveryOwner;
  dates: HistoricalDate[]; terms: Term[]; citations: Set<string>; unlocated?: boolean };

export type DiscoveryIndex = { scope: DiscoverySource["scope"]; revision?: number; entries: ReadonlyMap<string, Entry> };
export type DiscoveryResult = { key: string; target: DiscoveryTarget; label: Name; detail?: string; disambiguate: boolean;
  owner: DiscoveryOwner; matched?: string; citations: readonly string[]; dates: readonly HistoricalDate[];
  timing?: YearMatch; unlocated?: boolean };
export const discoveryQueryLimit = 160;
// The discovery windows include shared transition years. They do not narrow recorded dates.
export const discoveryPeriods = [
  { id: "meccan", label: "العهد المكي", first: 610, last: 622 },
  { id: "medinan", label: "العهد المدني", first: 622, last: 632 },
  { id: "abu-bakr", label: "خلافة أبي بكر", first: 632, last: 634 },
  { id: "umar", label: "خلافة عمر", first: 634, last: 644 },
  { id: "uthman", label: "خلافة عثمان", first: 644, last: 656 },
  { id: "ali", label: "خلافة علي", first: 656, last: 661 },
] as const;
export type DiscoveryPeriod = typeof discoveryPeriods[number]["id"];
export type DiscoverySearchState = { query: string; currentOnly: boolean; limit: number; kind?: DiscoveryKind; period?: DiscoveryPeriod };
export const initialDiscoverySearch: DiscoverySearchState = { query: "", currentOnly: false, limit: 24 };

export function discoveryKey({ kind, id, claim }: DiscoveryTarget) {
  return claim ? `${kind}:${id}:${claim}` : `${kind}:${id}`;
}

function addTerms(entry: Entry | undefined, name: Name | string | undefined, owner: DiscoveryOwner, citations: readonly string[] = [],
  { date, related = false }: { date?: HistoricalDate; related?: boolean } = {}) {
  if (!entry || !name) return;
  for (const label of typeof name === "string" ? [name] : [name.ar, name.en]) {
    if (!label) continue;
    const normalized = normalizeSearchText(label);
    if (normalized) entry.terms.push({ label, normalized, owner, citations, date, related });
  }
  for (const id of citations) entry.citations.add(id);
}

export function buildDiscoveryIndex({ dataset, scope, revision }: DiscoverySource): DiscoveryIndex {
  const entries = new Map<string, Entry>();
  const rows = dataset.collections;
  function add(kind: DiscoveryKind, collection: CollectionName, row: StudioRecord, label: Name,
    field: string, dates: HistoricalDate[] = [], detail?: string, unlocated?: boolean, claim?: string, personId?: string) {
    if (!label.ar.trim() && !label.en?.trim()) return;
    const target = { kind, id: personId ?? row.id, claim };
    const owner: DiscoveryOwner = { collection, id: row.id, field };
    const citations = citationFields(row).flatMap(({ ids }) => ids);
    const entry: Entry = { target, label, owner, dates, detail, terms: [], citations: new Set(citations), unlocated };
    addTerms(entry, label, owner, citations);
    addTerms(entry, row.id, owner);
    entries.set(discoveryKey(target), entry);
    return entry;
  }
  const entry = (kind: DiscoveryKind, id: string) => entries.get(discoveryKey({ kind, id }));
  for (const row of rows.characters) {
    const dates = [row.profile?.birth?.date, row.profile?.death?.date].flatMap(date => date ? [date] : []);
    const person = add("character", "characters", row, row.name, "name", dates, row.aliases[0]?.ar);
    row.aliases.forEach((alias, index) => addTerms(person, alias, { collection: "characters", id: row.id, field: "aliases", index }, row.citationIds));
  }
  for (const row of rows.events) add("event", "events", row, row.title, "title", [row.date]);
  for (const row of rows.locations) add("place", "locations", row, row.name, "name", row.validDuring ? [row.validDuring] : [], undefined, !row.geometry);
  for (const row of rows["location-names"]) addTerms(entry("place", row.locationId), row.name,
    { collection: "location-names", id: row.id, field: "name" }, row.citationIds, { date: row.validDuring });
  for (const row of rows.regions) {
    const region = add("region", "regions", row, row.name, "name", [row.validDuring], row.era?.ar);
    if (row.era) add("period", "regions", row, row.era, "era", [row.validDuring], row.name.ar);
    row.alternateNames.forEach((alias, index) => addTerms(region, alias.name,
      { collection: "regions", id: row.id, field: "alternateNames", index }, alias.citationIds, { date: alias.validDuring }));
  }
  for (const row of rows.routes) {
    if (!row.visible) continue;
    const traveler = entry("character", row.personId);
    link(add("journey", "routes", row, row.title, "title", [row.date], traveler?.label.ar), traveler,
      { collection: "routes", id: row.id, field: "personId" }, [...row.citationIds, ...(row.participationCitationIds ?? [])]);
  }
  const shared = new Map(rows["shared-route-legs"].map(row => [row.id, row]));
  for (const row of rows["route-segments"]) {
    const journey = entry("journey", row.routeId);
    if (!journey) continue;
    for (const id of [...row.citationIds, ...(row.sharedLegId ? shared.get(row.sharedLegId)?.citationIds ?? [] : [])]) journey.citations.add(id);
    link(journey, entry("place", row.startLocationId), { collection: "route-segments", id: row.id, field: "startLocationId" }, row.citationIds);
    link(journey, entry("place", row.endLocationId), { collection: "route-segments", id: row.id, field: "endLocationId" }, row.citationIds);
  }
  for (const row of rows["relationship-claims"] ?? []) {
    const parent = entry("character", row.fromPersonId);
    const relative = entry("character", row.toPersonId);
    if (!parent || !relative || (scope === "published" && !row.citationIds.length)) continue;
    const from = parent.label;
    const to = relative.label;
    for (const id of row.citationIds) {
      parent.citations.add(id);
      relative.citations.add(id);
    }
    const role = row.kind === "spouse" ? { ar: "زواج", en: "spouse" } : row.parentRole === "father" ? { ar: "أب", en: "father" }
      : row.parentRole === "mother" ? { ar: "أم", en: "mother" } : { ar: "والد", en: "parent" };
    const label = { ar: `${from.ar} · ${role.ar} · ${to.ar}`, ...(from.en && to.en && { en: `${from.en} · ${role.en} · ${to.en}` }) };
    const claim = add("family", "relationship-claims", row, label, "kind", row.validDuring ? [row.validDuring] : [], undefined, undefined, row.id, row.toPersonId);
    if (claim) for (const name of [from, to, role]) addTerms(claim, name, claim.owner, row.citationIds, { related: true });
  }
  function link(left: Entry | undefined, right: Entry | undefined, owner: DiscoveryOwner, citations: string[], role?: string) {
    if (!left || !right) return;
    addTerms(left, right.label, owner, citations, { related: true });
    addTerms(right, left.label, owner, citations, { related: true });
    if (role) for (const target of [left, right]) {
      addTerms(target, role, owner, citations, { related: true });
      if (Object.hasOwn(roleLabels, role)) addTerms(target, roleLabels[role], owner, citations, { related: true });
    }
  }
  for (const row of rows["event-participants"]) link(entry("event", row.eventId), entry("character", row.personId),
    { collection: "event-participants", id: row.id, field: "role" }, row.citationIds, row.role);
  for (const row of rows["event-locations"]) link(entry("event", row.eventId), entry("place", row.locationId),
    { collection: "event-locations", id: row.id, field: "role" }, row.citationIds, row.role);
  for (const row of rows["person-locations"]) link(entry("character", row.personId), entry("place", row.locationId),
    { collection: "person-locations", id: row.id, field: "role" }, row.citationIds, row.role);
  for (const row of rows["event-relations"] ?? []) link(entry("event", row.fromEventId), entry("event", row.toEventId),
    { collection: "event-relations", id: row.id, field: "toEventId" }, row.citationIds);
  for (const row of [...rows.events, ...rows.routes]) for (const regionId of row.regionIds ?? []) {
    const collection = "personId" in row ? "routes" : "events";
    const record = entry(collection === "routes" ? "journey" : "event", row.id);
    const owner = { collection, id: row.id, field: "regionIds" } as const;
    link(record, entry("region", regionId), owner, row.citationIds);
    link(record, entry("period", regionId), owner, row.citationIds);
  }
  for (const row of rows["route-event-links"]) link(entry("journey", row.routeId), entry("event", row.eventId),
    { collection: "route-event-links", id: row.id, field: "eventId" }, row.citationIds);
  for (const row of rows["route-stop-event-links"] ?? []) {
    if (scope === "published" && !row.citationIds.length) continue;
    const owner = { collection: "route-stop-event-links", id: row.id, field: "eventId" } as const;
    link(entry("journey", row.routeId), entry("event", row.eventId), owner, row.citationIds);
    link(entry("journey", row.routeId), entry("place", row.locationId), owner, row.citationIds);
  }
  return { scope, revision, entries };
}

export function discoveryEntry(index: DiscoveryIndex, target: DiscoveryTarget) {
  return index.entries.get(discoveryKey(target));
}

function timingFor(dates: HistoricalDate[], year: HistoricalYear | undefined): YearMatch | undefined {
  if (!year) return;
  const matches = dates.map(date => matchingHistoricalYear(date, year));
  if (matches.includes("source")) return "source";
  if (matches.includes("estimated")) return "estimated";
  return !matches.length || matches.includes("unknown") ? "unknown" : "outside";
}

const collator = new Intl.Collator("ar", { numeric: true });

export function searchDiscovery(index: DiscoveryIndex, rawQuery: string,
  options: { year?: HistoricalYear; currentOnly?: boolean; kind?: DiscoveryKind; period?: DiscoveryPeriod } = {}): DiscoveryResult[] {
  if (rawQuery.length > discoveryQueryLimit) return [];
  const query = normalizeSearchText(rawQuery);
  const period = discoveryPeriods.find(row => row.id === options.period);
  if (!query && !options.kind && !period) return [];
  const ranked = [];
  const names = new Map<string, number>();
  for (const [key, entry] of index.entries) {
    if (options.kind && options.kind !== entry.target.kind) continue;
    let rank = 0;
    let match: Term | undefined;
    for (const term of query ? entry.terms : []) {
      const value = term.normalized;
      const strength = value === query ? 3 : value.startsWith(query) ? 2 : value.includes(query) ? 1 : 0;
      const score = strength && strength * 2 + Number(!term.related);
      if (score > rank) { rank = score; match = term; }
    }
    if (query && !match) continue;
    const dates = match?.date && match.date.kind !== "unknown" ? [match.date] : entry.dates;
    if (period && !dates.some(date => {
      const years = historicalDateYears(date, "gregorian");
      return years && years.first <= period.last && years.last >= period.first;
    })) continue;
    const timing = timingFor(dates, options.year);
    if (options.year && options.currentOnly && timing !== "source" && timing !== "estimated") continue;
    const nameKey = `${entry.target.kind}:${normalizeSearchText(entry.label.ar)}`;
    names.set(nameKey, (names.get(nameKey) ?? 0) + 1);
    const { target, label, detail, unlocated } = entry;
    const matched = match?.label === label.ar || match?.label === label.en ? undefined : match?.label;
    ranked.push({ rank, nameKey, result: { key, target, label, detail, dates, unlocated, timing,
      owner: match?.owner ?? entry.owner, matched, citations: match?.citations ?? [...entry.citations] } });
  }
  return ranked.sort((a, b) => b.rank - a.rank || collator.compare(a.result.label.ar, b.result.label.ar)
    || a.result.key.localeCompare(b.result.key, "en"))
    .map(({ nameKey, result }) => ({ ...result, disambiguate: (names.get(nameKey) ?? 0) > 1 }));
}
