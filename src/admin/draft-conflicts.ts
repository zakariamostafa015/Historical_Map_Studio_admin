import { canonicalJson, type RecordDiff } from "../domain/data-transfer";
import { bindingCollection, collectionRecords, eventRelationCollection, routeStopEventCollection, type StudioDataset, type StudioRecord } from "../domain/studio-data";
import { homeCurationCollection, type HomeCuration, type HomePlacement, type HomeStep } from "../domain/home-curation-schema";

type ReviewItem = RecordDiff & { latest: StudioRecord | null; blocked: boolean; overlapping: boolean; fields: string[] };

function plainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function equal(a: unknown, b: unknown) {
  return canonicalJson(a) === canonicalJson(b);
}

function merge(before: unknown, after: unknown, latest: unknown): unknown {
  if (equal(before, after)) return latest;
  if (!plainObject(after) || !plainObject(latest) || (before !== undefined && !plainObject(before))) return after;
  const base = before ?? {};
  const merged = { ...latest };
  for (const key of new Set([...Object.keys(base), ...Object.keys(after)])) {
    const value = merge(base[key], after[key], latest[key]);
    if (value === undefined) delete merged[key];
    else merged[key] = value;
  }
  return merged;
}

function overlaps(before: unknown, after: unknown, latest: unknown): boolean {
  if (equal(before, after) || equal(before, latest) || equal(after, latest)) return false;
  if (!plainObject(before) || !plainObject(after) || !plainObject(latest)) return true;
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].some(key =>
    overlaps(before[key], after[key], latest[key]),
  );
}

function changeBase({ before, after, collection }: RecordDiff) {
  if (before) return before;
  return collection === "settings" && after ? Object.fromEntries(Object.entries(after).filter(([key]) =>
    !["mapStyleIdsByMode", "defaultLabelStyleId", "locationAppearance"].includes(key),
  )) : undefined;
}

function changedFields(before: unknown, after: unknown, path: string[] = []): string[] {
  if (equal(before, after)) return [];
  if (plainObject(before) && plainObject(after)) {
    return [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap(key =>
      changedFields(before[key], after[key], [...path, key]),
    );
  }
  return path.length ? [path.join(".")] : [];
}

type Ordered<T> = { order: string[]; byId: Record<string, T> };
type CurationItem = Exclude<HomePlacement, { kind: "path" }> |
  (Omit<Extract<HomePlacement, { kind: "path" }>, "steps"> & { steps: Ordered<HomeStep> });
type CurationFields = Omit<HomeCuration, "items"> & { items: Ordered<CurationItem> };

function ordered<T extends { id: string }>(rows: T[]): Ordered<T> {
  return { order: rows.map(row => row.id), byId: Object.fromEntries(rows.map(row => [row.id, row])) };
}

function curationFields(record: StudioRecord | null): CurationFields | undefined {
  if (!record || !("items" in record)) return;
  return { ...record, items: ordered(record.items.map(item =>
    item.kind === "path" ? { ...item, steps: ordered(item.steps) } : item)) };
}

function curationRecord(record: CurationFields): HomeCuration {
  return { ...record, items: record.items.order.map(id => {
    const item = record.items.byId[id];
    return item.kind === "path" ? { ...item, steps: item.steps.order.map(step => item.steps.byId[step]) } : item;
  }) };
}

export function reviewDraftChanges(changes: RecordDiff[], dataset: StudioDataset): ReviewItem[] {
  return changes.map(change => {
    const { collection, id, before, after } = change;
    const latest = collectionRecords(dataset, collection).find(record => record.id === id) ?? null;
    const newSettings = collection === "settings" && !before && after && latest?.id === after.id;
    const home = collection === homeCurationCollection;
    const base = home ? curationFields(before) : changeBase(change);
    const nextValue = home ? curationFields(after) : after;
    const latestValue = home ? curationFields(latest) : latest;
    return {
      ...change, latest,
      blocked: (collection === bindingCollection && dataset.schemaVersion === 1) ||
        (collection === eventRelationCollection && dataset.schemaVersion < 5) ||
        (collection === routeStopEventCollection && dataset.schemaVersion < 6) ||
        (home && dataset.schemaVersion !== 7) ||
        (collection === "characters" && dataset.schemaVersion < 3 && !!after && "profile" in after && !!after.profile) ||
        (before ? !latest || (!after && !equal(before, latest)) : (!!latest && !newSettings) ||
          (collection === "settings" && !latest && dataset.collections.settings.length > 0)),
      overlapping: !!latest && overlaps(base, nextValue, latestValue),
      fields: changedFields(base, nextValue),
    };
  });
}

export function reapplyDraftChanges(dataset: StudioDataset, changes: ReviewItem[], useWorkingCuration = false) {
  const result = structuredClone(dataset);
  for (const change of changes) {
    const { collection, id, after, latest } = change;
    const records = collectionRecords(result, collection);
    if (!latest && after) records.push(after);
    if (latest && after) {
      const index = records.findIndex(record => record.id === id);
      records[index] = collection === homeCurationCollection
        ? (change.overlapping && useWorkingCuration ? after : curationRecord(
          merge(curationFields(change.before), curationFields(after), curationFields(latest)) as CurationFields))
        : merge(changeBase(change), after, latest) as StudioRecord;
    }
    if (latest && !after) records.splice(records.findIndex(record => record.id === id), 1);
  }
  return result;
}

export function upsertStudioRecord<K extends "maps" | "map-styles" | "label-styles" | "settings">(
  dataset: StudioDataset, collection: K, record: StudioRecord<K>,
): StudioDataset {
  const records: StudioRecord[] = dataset.collections[collection];
  const exists = records.some(item => item.id === record.id);
  return {
    ...dataset,
    collections: {
      ...dataset.collections,
      [collection]: exists ? records.map(item => item.id === record.id ? record : item) : [...records, record],
    },
  };
}
