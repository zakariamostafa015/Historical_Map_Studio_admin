import assert from "node:assert/strict";
import { datasetContentDiff } from "../../src/domain/data-transfer";
import { publicationEvidence } from "../../src/domain/editorial";
import type { StudioWorkspace } from "../../src/services/studio/workspace";

export async function reviewAndPublish(store: StudioWorkspace, appearanceOnly?: true) {
  const [draft, published] = await Promise.all([store.read("draft"), store.read("published")]);
  const changes = datasetContentDiff(published.dataset, draft.dataset);
  const targets = publicationEvidence(changes, published.dataset, draft.dataset).items.map(({ target }) => target);
  const reviewer = "مراجع الاختبار";
  const submitted = await store.run({ operation: "review", baseRevision: draft.workspaceRevision, decision: "submit", reviewer, targets });
  assert.ok("dataset" in submitted);
  const approved = await store.run({ operation: "review", baseRevision: submitted.workspaceRevision, decision: "approve", reviewer, targets,
    checklistConfirmed: true });
  assert.ok("dataset" in approved);
  const release = await store.run({ operation: "publish", baseRevision: approved.workspaceRevision, appearanceOnly });
  assert.ok("dataset" in release);
  return release;
}
