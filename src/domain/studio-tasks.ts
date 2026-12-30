import type { CollectionName, StudioDataset } from "./studio-data";

// UX-10: the unified Studio task summary. Counts always name their scope
// (the working copy) and the caller names the saved/published revisions
// beside them, so a nontechnical editor can tell which version a number
// describes. The next action is derived only from real workspace state:
// no invented assignments, accounts or activity.

export const dashboardCollections = [
  "characters", "events", "locations", "regions", "routes", "sources", "citations", "media",
] as const satisfies readonly CollectionName[];

export type StudioTaskInput = {
  loadError: boolean;
  conflict: boolean;
  parkedEditors: number;
  validationIssues: number;
  pendingReviews: number;
  /** Working-copy changes not yet added to the saved draft. */
  unsavedChanges: boolean;
  /** Saved draft differs from the published revision. */
  savedUnpublished: number;
  writable: boolean;
};

export type StudioNextTask =
  | "reload" | "resolve-conflict" | "resume-parked" | "fix-issues"
  | "review" | "save-draft" | "publish-review" | "browse-records";

export function studioNextTask(input: StudioTaskInput): StudioNextTask {
  if (input.loadError) return "reload";
  if (input.conflict) return "resolve-conflict";
  if (input.parkedEditors > 0) return "resume-parked";
  if (input.validationIssues > 0) return "fix-issues";
  if (input.pendingReviews > 0) return "review";
  if (input.unsavedChanges) return "save-draft";
  if (input.writable && input.savedUnpublished > 0) return "publish-review";
  return "browse-records";
}

export function dashboardCounts(dataset: StudioDataset) {
  return dashboardCollections.map(collection => ({
    collection, count: dataset.collections[collection].length,
  }));
}
