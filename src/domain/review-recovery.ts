import type { RecordDiff } from "./data-transfer";
import { recordDependencies } from "./dataset-maintenance";
import type { CollectionName, StudioDataset } from "./studio-data";

// Derived review/recovery projections for UX-11. Nothing here persists:
// every value names the revision it was derived from so the editor can
// identify scope and effect before acting, and decisions stay bound to
// the exact saved revision the workspace already enforces.

export type DependentRecord = { collection: CollectionName; id: string };

// Records that reference the reviewed record in the saved snapshot.
// Deletion impact already used this; UX-11 shows it for every change so
// a source, citation or media edit names what depends on it.
export function dependentRecords(
  dataset: StudioDataset, collection: CollectionName, id: string,
): DependentRecord[] {
  return recordDependencies(dataset, collection, id)
    .filter(link => link.collection !== collection || link.id !== id)
    .sort((a, b) => a.collection.localeCompare(b.collection) || a.id.localeCompare(b.id));
}

export type ImportPreviewSummary = {
  added: number;
  byCollection: { collection: CollectionName; count: number }[];
};

// Imports only ever add records: an existing ID with different content
// is refused during preview, so the diff is additions only.
export function importPreviewSummary(diff: readonly RecordDiff[]): ImportPreviewSummary {
  const counts = new Map<CollectionName, number>();
  for (const change of diff) counts.set(change.collection, (counts.get(change.collection) ?? 0) + 1);
  return {
    added: diff.length,
    byCollection: [...counts.entries()]
      .map(([collection, count]): { collection: CollectionName; count: number } =>
        ({ collection, count }))
      .sort((a, b) => a.collection.localeCompare(b.collection)),
  };
}

// The browser hands over a bare file name, but the import surface still
// refuses anything that is not a plain .json name so a crafted name can
// never be echoed back as a path or download target.
export function safeImportFilename(name: string): boolean {
  return name.length > 5 && name.length <= 200 && name.toLowerCase().endsWith(".json") &&
    !/[\\/\0-\x1f\x7f]/.test(name) && !name.startsWith(".") && name.trim() === name;
}

export type RestoreHistoryEntry = {
  revision: number;
  operation: string;
  at: string;
  draftRevision: number;
  publishedRevision: number;
  changedRecords: number;
};

export type DraftRestoreOption = {
  revision: number;
  operation?: string;
  at?: string;
  changedRecords?: number;
};

// Earlier saved-draft revisions that can be restored into a new draft,
// newest first, with the history entry that produced each one when the
// workspace still records it. Revision 0 is the seed snapshot.
export function draftRestoreOptions(
  history: readonly RestoreHistoryEntry[] | undefined, currentDraftRevision: number,
): DraftRestoreOption[] {
  const revisions = [...new Set([...(history?.map(entry => entry.draftRevision) ?? []), 0])]
    .filter(value => value < currentDraftRevision)
    .sort((a, b) => b - a);
  return revisions.map(revision => {
    const entry = history?.find(row => row.draftRevision === revision && row.revision === revision) ??
      history?.filter(row => row.draftRevision === revision).at(-1);
    return { revision, operation: entry?.operation, at: entry?.at,
      changedRecords: entry?.changedRecords };
  });
}

export type PublicationStatus = "current" | "update-failed" | "unavailable";

// Visitor truthfulness: a failed refresh keeps showing the last
// publication and must say so; only a first-load failure is unavailable.
export function publicationStatus(
  publication: { revision: number } | null | undefined, failed: boolean,
): PublicationStatus {
  if (!failed) return "current";
  return publication ? "update-failed" : "unavailable";
}

export type ReleaseBlockers = {
  pendingReviews: number;
  evidenceIssues: number;
  scopeBlockers: number;
  total: number;
};

export function releaseBlockers(
  pendingReviews: number, evidenceIssues: number, scopeBlockers: number,
): ReleaseBlockers {
  return { pendingReviews, evidenceIssues, scopeBlockers,
    total: pendingReviews + evidenceIssues + scopeBlockers };
}
