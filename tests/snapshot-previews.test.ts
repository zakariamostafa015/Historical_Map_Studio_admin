import assert from "node:assert/strict";
import { test } from "node:test";
import { adminMapPreview } from "../src/admin/admin-preview";
import { createPublishedReader } from "../src/services/studio/published-reader";
import type { StudioSnapshot } from "../src/services/studio/protocol";
import { mapOnlySeed } from "./fixtures/map-only-seed";

test("the atlas reader only requests and exposes the published revision", async () => {
  const { signal } = new AbortController();
  const reader = createPublishedReader(async (input, init) => {
    assert.equal(input, "/api/studio-data?snapshot=published&acceptDataset=7");
    assert.deepEqual(init, { cache: "no-store", credentials: "same-origin", signal });
    return Response.json({ kind: "published", revision: 3, dataset: mapOnlySeed, writable: true, workspaceRevision: 12 });
  });
  assert.deepEqual(Object.keys(reader), ["readPublished"]);
  assert.deepEqual(await reader.readPublished(signal), { revision: 3, dataset: mapOnlySeed });
});

test("the atlas reader refuses an unexpected snapshot and preserves HTTP errors", async () => {
  const draft = createPublishedReader(async () => Response.json({ kind: "draft", revision: 4, dataset: mapOnlySeed }));
  await assert.rejects(draft.readPublished(), { status: 502, code: "invalid_snapshot" });
  const unavailable = createPublishedReader(async () => Response.json({ code: "data_error" }, { status: 503 }));
  await assert.rejects(unavailable.readPublished(), { status: 503, code: "data_error" });
});

test("Admin preview resolves working edits and each persisted revision independently", () => {
  const published: StudioSnapshot = {
    kind: "published", revision: 2, workspaceRevision: 9, writable: true, dataset: mapOnlySeed,
  };
  const confirmed: StudioSnapshot = { ...published, kind: "draft", revision: 8, dataset: structuredClone(mapOnlySeed) };
  const dataset = structuredClone(mapOnlySeed);
  const inputs = { dataset, confirmed, published };
  assert.equal(adminMapPreview("working", inputs).dataset, dataset);
  assert.equal(adminMapPreview("saved", inputs).dataset, confirmed.dataset);
  assert.equal(adminMapPreview("saved", inputs).revision, 8);
  assert.equal(adminMapPreview("published", inputs).dataset, published.dataset);
  assert.equal(adminMapPreview("published", inputs).revision, 2);
  assert.deepEqual(adminMapPreview("saved", { dataset, confirmed: published, published }), {});
  assert.deepEqual(adminMapPreview("published", { dataset, confirmed, published: confirmed }), {});
});
