import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { projectComparison } = require(resolve(".tools/tests/src/domain/character-comparison.js"));
const { publicationEvidence } = require(resolve(".tools/tests/src/domain/editorial.js"));
const { datasetContentDiff, serializeDataset } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
const { StudioWorkspace } = require(resolve(".tools/tests/src/services/studio/workspace.js"));
const { assertAtlasDemoOperation } = require(resolve(".tools/tests/src/services/studio/atlas-demo.js"));
const output = process.argv[2];
assert.ok(output);
const path = "docs/product-reimagining/ux-04/data/atlas-demo-v7.json";
const seed = validateDataset(JSON.parse(await readFile(path, "utf8")));
assert.equal(seed.ok, true);
assert.equal(seed.data.schemaVersion, 7);
const roleId = "ux07-uthman-siege-ali";
const collection = "event-participants";
const roster = ["uthman-ibn-affan", "ali-ibn-abi-talib", "hasan-ibn-ali"];
const period = { mode: "historical-progress", calendar: "hijri" };
const byId = snapshot => snapshot.dataset.collections[collection].find(row => row.id === roleId);
const result = snapshot => projectComparison(snapshot.dataset, roster, period).events.find(row => row.record.id === "event-uthman-siege");
const fingerprint = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");

const temp = await realpath(tmpdir());
const root = await realpath(await mkdtemp(join(temp, "hms-ux07-private-")));
assert.equal(dirname(root), temp);
assert.match(basename(root), /^hms-ux07-private-[a-zA-Z0-9]+$/u);
const workspace = new StudioWorkspace(root, seed.data);
const runs = [];

async function run(input) {
  assert.ok(input.operation === "edit" || input.operation === "review");
  assertAtlasDemoOperation(input);
  const outcome = await workspace.run(input, 7);
  assert.ok("dataset" in outcome);
  runs.push({ operation: input.operation, decision: input.decision, workspaceRevision: outcome.workspaceRevision,
    draftRevision: outcome.revision });
  return outcome;
}

function edit(base, record) {
  return run({ operation: "edit", baseRevision: base.workspaceRevision,
    changes: [{ kind: "upsert", collection, id: roleId, expectedRevision: byId(base).revision, record }] });
}

function review(base, target, decision, details) {
  return run({ operation: "review", baseRevision: base.workspaceRevision,
    reviewer: "مراجع التحقق المحلي", targets: [target], decision, ...details });
}

try {
  const published = await workspace.read("published");
  const baseline = await workspace.read("draft");
  const original = byId(baseline);
  assert.ok(original?.citationIds.length);
  const missing = await edit(baseline, { ...original, citationIds: [] });
  const issues = draft => publicationEvidence(datasetContentDiff(published.dataset, draft.dataset), published.dataset, draft.dataset);
  assert.ok(issues(missing).workbench.some(issue => issue.recordId === roleId && issue.code === "missing_workbench_evidence"));
  const target = { kind: "upsert", collection, id: roleId, revision: byId(missing).revision };
  const submitted = await review(missing, target, "submit");
  const rejected = await review(submitted, target, "reject", { notes: "موضع الاستشهاد مطلوب لهذا الدور." });
  const corrected = await edit(rejected, { ...original, role: "associated" });
  assert.notEqual(byId(corrected).revision, target.revision);
  await assert.rejects(review(corrected, target, "submit"), { code: "stale_record" });
  assert.equal(issues(corrected).workbench.length, 0);
  const exact = { ...target, revision: byId(corrected).revision };
  const resubmitted = await review(corrected, exact, "submit");
  const approved = await review(resubmitted, exact, "approve", { checklistConfirmed: true });
  assert.equal(approved.reviews.find(row => row.target.id === roleId).status, "approved");
  assert.equal(result(approved).participants.find(row => row.id === roleId).role, "associated");
  assert.throws(() => assertAtlasDemoOperation({ operation: "publish" }), { code: "read_only" });
  assert.throws(() => assertAtlasDemoOperation({ operation: "rollback-publication" }), { code: "read_only" });
  const stillPublished = await workspace.read("published");
  assert.equal(result(stillPublished).participants.find(row => row.id === roleId).role, original.role);
  assert.equal(stillPublished.revision, published.revision);
  assert.equal(fingerprint(stillPublished), fingerprint(published));
  await writeFile(output, JSON.stringify({ adapter: "isolated v7 JSON workspace", runs, missingEvidenceRejected: true,
    staleTargetBlocked: true, exactReview: approved.reviews.find(row => row.target.id === roleId).target,
    publicationRevision: stillPublished.revision, publicationFingerprint: fingerprint(stillPublished), releaseDenied: true }, null, 2) + "\n");
} finally {
  await rm(root, { recursive: true, force: true });
}
