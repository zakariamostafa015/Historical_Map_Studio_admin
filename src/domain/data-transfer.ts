import type { DataIssue, DataValidation } from "./data-validation";
import { validateDataset, validateDatasetShape } from "./data-validation";
import { homeCurationCollection } from "./home-curation-schema";
import { bindingCollection, collectionNames, collectionRecords, eventRelationCollection, relationshipCollection, routeStopEventCollection, snapshotCollections,
  type CollectionName, type SnapshotVersion, type StudioDataset, type StudioRecord } from "./studio-data";

function idOrder(a: StudioRecord, b: StudioRecord): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function canonicalJson(value: unknown, indent = 2): string {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return item;
    return Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  }, indent) + "\n";
}

export function parseDatasetJson(source: string): DataValidation {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return { ok: false, issues: [{ collection: null, recordId: null, path: [], code: "invalid_json", message: "The file is not valid JSON." }] };
  }
  return validateDataset(parsed);
}

export function serializeDataset(dataset: StudioDataset): string {
  if ((dataset.schemaVersion >= 2) !== (dataset.collections[bindingCollection] !== undefined)) {
    throw new Error("The identity binding collection must match the snapshot version.");
  }
  if ((dataset.schemaVersion >= 4) !== (dataset.collections[relationshipCollection] !== undefined)) {
    throw new Error("The relationship claims collection must match the snapshot version.");
  }
  if ((dataset.schemaVersion >= 5) !== (dataset.collections[eventRelationCollection] !== undefined)) {
    throw new Error("The event relations collection must match the snapshot version.");
  }
  if ((dataset.schemaVersion >= 6) !== (dataset.collections[routeStopEventCollection] !== undefined)) {
    throw new Error("The route stop event links collection must match the snapshot version.");
  }
  if ((dataset.schemaVersion >= 7) !== (dataset.collections[homeCurationCollection] !== undefined)) {
    throw new Error("The Home curation collection must match the snapshot version.");
  }
  const names = snapshotCollections(dataset.schemaVersion);
  const collections = Object.fromEntries(names.map((name) => [
    name, [...collectionRecords(dataset, name)].sort(idOrder),
  ]));
  return canonicalJson({ schemaVersion: dataset.schemaVersion, collections });
}

export type RecordDiff = {
  collection: CollectionName;
  id: string;
  before: StudioRecord | null;
  after: StudioRecord | null;
};

export function recordContent(record: StudioRecord, omit: readonly string[] = []) {
  return Object.fromEntries(Object.entries(record).filter(([field]) =>
    field !== "revision" && field !== "createdAt" && field !== "updatedAt" && !omit.includes(field),
  ));
}

function compareDatasets(before: StudioDataset, after: StudioDataset, value: (record: StudioRecord) => unknown): RecordDiff[] {
  const changes: RecordDiff[] = [];
  for (const collection of collectionNames) {
    const current = new Map(collectionRecords(before, collection).map((record) => [record.id, record]));
    const next = new Map(collectionRecords(after, collection).map((record) => [record.id, record]));
    const ids = new Set([...current.keys(), ...next.keys()]);
    for (const id of [...ids].sort()) {
      const before = current.get(id) ?? null;
      const after = next.get(id) ?? null;
      if (!before || !after || canonicalJson(value(before)) !== canonicalJson(value(after))) {
        changes.push({ collection, id, before, after });
      }
    }
  }
  return changes;
}

export function datasetDiff(before: StudioDataset, after: StudioDataset): RecordDiff[] {
  return compareDatasets(before, after, record => record);
}

// Publication compares content while retaining the full records for review.
export function datasetContentDiff(before: StudioDataset, after: StudioDataset): RecordDiff[] {
  return compareDatasets(before, after, recordContent);
}

export type ImportPreview =
  | { ok: true; data: StudioDataset; diff: RecordDiff[] }
  | { ok: false; issues: DataIssue[] };

export function upgradeSnapshot(dataset: StudioDataset, target: Exclude<SnapshotVersion, 1> = 2) {
  const current = structuredClone(dataset.collections);
  const collections = { ...current, [bindingCollection]: current[bindingCollection] ?? [] };
  const schemaVersion = dataset.schemaVersion > target ? dataset.schemaVersion : target;
  if (schemaVersion >= 4) collections[relationshipCollection] ??= [];
  if (schemaVersion >= 5) collections[eventRelationCollection] ??= [];
  if (schemaVersion >= 6) collections[routeStopEventCollection] ??= [];
  if (schemaVersion >= 7) collections[homeCurationCollection] ??= [];
  return { schemaVersion, collections };
}

export function previewImport(base: StudioDataset, input: unknown): ImportPreview {
  // Validate imports against the resulting dataset so a new record may reference
  // an existing record omitted from the file.
  const incoming = validateDatasetShape(input);
  if (!incoming.ok) return incoming;
  const version = incoming.data.schemaVersion;
  const merged = version === 1 ? structuredClone(base) : upgradeSnapshot(base, version);
  const issues: DataIssue[] = [];
  for (const collection of collectionNames) {
    const existing = new Map(collectionRecords(base, collection).map((record) => [record.id, record]));
    const seen = new Set<string>();
    const destination = collectionRecords(merged, collection);
    for (const record of collectionRecords(incoming.data, collection)) {
      const previous = existing.get(record.id);
      if (seen.has(record.id)) {
        issues.push({ collection, recordId: record.id, path: ["id"], code: "duplicate_id", message: "The import repeats this ID." });
      } else if (previous && canonicalJson(previous) !== canonicalJson(record)) {
        issues.push({ collection, recordId: record.id, path: ["id"], code: "conflicting_id", message: "The existing ID contains different data." });
      } else if (!previous) {
        destination.push(record);
      }
      seen.add(record.id);
    }
  }
  if (issues.length) return { ok: false, issues };
  const checked = validateDataset(merged);
  return checked.ok ? { ...checked, diff: datasetDiff(base, checked.data) } : checked;
}
