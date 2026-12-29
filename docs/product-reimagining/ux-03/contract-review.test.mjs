import assert from "node:assert/strict";
import test from "node:test";

// Decision model for T01. No Studio service, filesystem, import, or mutation client is used.
const operations = ["edit", "preview-import", "apply-import", "review", "publish", "rollback", "rollback-publication"];
const legacyFloor = 6;
const nextVersion = 7;
const record = { id: "atlas-home", revision: 4, items: [{ id: "hira-path", steps: ["hira", "hijra"] }] };

function snapshot(version) {
  const dataset = {
    schemaVersion: version,
    collections: {
      events: [{ id: "existing-event", revision: 3 }],
      media: [{ id: "existing-media", schemaVersion: 1, url: "https://public.example/asset" }],
    },
  };
  if (version === nextVersion) {
    dataset.collections["home-curations"] = [structuredClone(record)];
    dataset.collections.media[0].schemaVersion = 2;
    dataset.collections.media[0].homeUse = { embed: true, crop: false, offline: false, citationIds: ["rights-ref"] };
  }
  return dataset;
}

function fixture(draftVersion = 7, publishedVersion = 7, floor = 7) {
  return { writerFloor: floor, revision: 12, draft: snapshot(draftVersion), published: snapshot(publishedVersion),
    decisions: ["review-4"], backups: ["generation-11"], calls: [] };
}

function allowedWriter(raw, workspace) {
  const version = raw === undefined ? legacyFloor : Number(raw);
  const required = Math.max(workspace.writerFloor, workspace.draft.schemaVersion, workspace.published.schemaVersion);
  return version >= required;
}

function proposeDispatch(workspace, request) {
  if (!request.local) return { status: 403, error: "read_only" };
  if (request.writer !== undefined && !/^[67]$/.test(request.writer)) return { status: 400, error: "invalid_dataset_version" };
  if (!allowedWriter(request.writer, workspace)) return { status: 409, error: "unsupported_writer_version" };
  if (!operations.includes(request.operation)) return { status: 400, error: "invalid_operation" };
  if (request.revision !== workspace.revision) return { status: 409, error: "stale_workspace" };
  if (request.operation === "apply-import" && request.inputVersion < workspace.writerFloor) {
    return { status: 409, error: "downgrade_denied" };
  }
  workspace.calls.push(request.operation);
  return { status: 200, result: "eligible for existing operation checks" };
}

function proposeRead(dataset, scope, supported = 6) {
  if (dataset.schemaVersion <= supported) return { dataset, projection: false };
  if (scope !== "published" || dataset.schemaVersion !== 7 || supported !== 6) {
    return { status: 409, error: "unsupported_snapshot_version" };
  }
  const result = structuredClone(dataset);
  result.schemaVersion = 6;
  delete result.collections["home-curations"];
  for (const media of result.collections.media) {
    delete media.homeUse;
    media.schemaVersion = 1;
  }
  return { dataset: result, projection: true };
}

const editor = { local: true, revision: 12 };
const rejected = { status: 409, error: "unsupported_writer_version" };

for (const operation of operations) {
  test("legacy " + operation + " stops before dispatch after v7 activation", () => {
    const workspace = fixture();
    const before = structuredClone(workspace);
    assert.deepEqual(proposeDispatch(workspace, { ...editor, operation }), rejected);
    assert.deepEqual(workspace, before);
  });
}

test("missing floor metadata cannot make a v7 head writable for legacy clients", () => {
  for (const [draft, published] of [[6, 7], [7, 6]]) {
    const workspace = fixture(draft, published, 6);
    assert.deepEqual(proposeDispatch(workspace, { ...editor, operation: "edit" }), rejected);
    assert.equal(workspace.calls.length, 0);
  }
});

test("independent restore of both heads to v6 leaves the writer floor at v7", () => {
  const workspace = fixture(6, 6, 7);
  assert.deepEqual(proposeDispatch(workspace, { ...editor, operation: "apply-import", writer: "6", inputVersion: 6 }), rejected);
  assert.equal(workspace.calls.length, 0);
});

test("untouched v6 workspaces and exact v7 writer operations can enter existing checks", () => {
  const legacy = fixture(6, 6, 6);
  const modern = fixture();
  assert.equal(proposeDispatch(legacy, { ...editor, operation: "edit" }).status, 200);
  assert.equal(proposeDispatch(modern, { ...editor, operation: "edit", writer: "7" }).status, 200);
});

test("version negotiation cannot bypass local access or a revision conflict", () => {
  const workspace = fixture();
  assert.equal(proposeDispatch(workspace, { ...editor, operation: "edit", writer: "7", local: false }).status, 403);
  assert.equal(proposeDispatch(workspace, { ...editor, operation: "edit", writer: "7", revision: 11 }).error, "stale_workspace");
  for (const writer of ["", "7, 6", "9", "v7"]) {
    assert.deepEqual(proposeDispatch(workspace, { ...editor, operation: "edit", writer }), { status: 400, error: "invalid_dataset_version" });
  }
  assert.equal(workspace.calls.length, 0);
});

test("an upgraded writer cannot overwrite v7 with an older import", () => {
  const workspace = fixture();
  const before = structuredClone(workspace);
  assert.equal(proposeDispatch(workspace, {
    ...editor, operation: "apply-import", writer: "7", inputVersion: 6,
  }).error, "downgrade_denied");
  assert.deepEqual(workspace, before);
});

test("legacy published reads are compatible without round-tripping a lossy snapshot", () => {
  const workspace = fixture();
  const before = structuredClone(workspace.published);
  const projected = proposeRead(workspace.published, "published");
  assert.deepEqual(projected, { dataset: snapshot(6), projection: true });
  assert.deepEqual(workspace.published, before);
  assert.deepEqual(proposeDispatch(workspace, {
    ...editor, operation: "apply-import", inputVersion: projected.dataset.schemaVersion,
  }), rejected);
});

test("private legacy v7 reads fail; modern reads preserve exact old snapshots", () => {
  assert.equal(proposeRead(snapshot(7), "draft").error, "unsupported_snapshot_version");
  for (let version = 1; version <= 7; version += 1) {
    const dataset = snapshot(version);
    assert.deepEqual(proposeRead(dataset, "draft", 7), { dataset, projection: false });
  }
});
