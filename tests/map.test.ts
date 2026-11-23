import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readVerifiedTiles } from "../scripts/geospatial/stage-studio-tiles";
import { formatCoordinates } from "../src/map/map-config";
import { RasterRequests } from "../src/map/raster-requests";
import { searchReferencePoints } from "../src/map/reference-points";

test("reference search and coordinate copy preserve longitude before latitude", () => {
  const [mecca] = searchReferencePoints("  MaKKaH ");
  assert.deepEqual(searchReferencePoints("مَكَّة"), [mecca]);
  assert.equal(formatCoordinates(mecca.coordinates), "[39.830000, 21.420000]");
  assert.deepEqual(searchReferencePoints("unknown"), []);
});

test("raster status excludes canceled and superseded requests", () => {
  const requests = new RasterRequests();
  const superseded = requests.begin("a");
  const current = requests.begin("a");
  superseded("failed");
  assert.equal(requests.status(["a"]), "loading");
  current("ready");
  requests.begin("b")("failed");
  requests.begin("c")("canceled");
  assert.equal(requests.status(["a", "b", "c"]), "partial");
  assert.equal(requests.status(["b"]), "unavailable");
  assert.equal(requests.status(["a", "c"]), "ready");
  assert.equal(new RasterRequests().status(["a", "b", "c"]), "loading");
});

test("terrain staging accepts verified XYZ paths and rejects altered bytes or traversal", t => {
  const root = mkdtempSync(join(tmpdir(), "studio-tiles-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bytes = Buffer.from("tile payload");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  mkdirSync(join(root, "3", "4"), { recursive: true });
  writeFileSync(join(root, "3", "4", "2.webp"), bytes);
  assert.deepEqual(readVerifiedTiles({ "3/4/2.webp": sha256 }, root), [{ tile: "3/4/2.webp", bytes }]);
  assert.throws(() => readVerifiedTiles({ "3/4/2.webp": "0".repeat(64) }, root), /checksum mismatch/);
  assert.throws(() => readVerifiedTiles({ "3/../2.webp": sha256 }, root), /Invalid tile manifest entry/);
  assert.throws(() => readVerifiedTiles({ "3/8/2.webp": sha256 }, root), /Invalid XYZ tile/);
});
