import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { validateEmptyBaseline } from "../scripts/validate-data";

test("the phase baseline accepts only an empty directory or its Git placeholder", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "studio-data-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  assert.throws(() => validateEmptyBaseline(join(directory, "missing")), { code: "ENOENT" });
  validateEmptyBaseline(directory);
  writeFileSync(join(directory, ".gitkeep"), "");
  validateEmptyBaseline(directory);
  writeFileSync(join(directory, "locations.json"), "[]");
  assert.throws(() => validateEmptyBaseline(directory), /locations\.json/);
  rmSync(join(directory, "locations.json"));
  mkdirSync(join(directory, "drafts"));
  assert.throws(() => validateEmptyBaseline(directory), /drafts/);
});
