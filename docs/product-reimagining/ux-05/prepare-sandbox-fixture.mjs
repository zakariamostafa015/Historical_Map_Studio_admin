import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, join } from "node:path";

const [caseRoot, store, runId] = process.argv.slice(2);
assert.match(runId, /^ux05v04[0-9a-z]{8}$/u);
assert.equal(basename(caseRoot), "hms-ux05-v04-" + runId);
assert.equal(await realpath(caseRoot), caseRoot);
assert.equal(store, join(caseRoot, "hms-ux05-biographies-" + runId));
assert.equal(await realpath(store), store);
assert.equal(await realpath(process.cwd()), join(caseRoot, "runner"));
Object.assign(process.env, { NODE_ENV: "development", TEMP: caseRoot, TMP: caseRoot });
const { studioSeed } = createRequire(import.meta.url)("./compiled/src/services/studio/seed.js");
const seed = JSON.stringify(studioSeed);
await writeFile("demo-seed.json", seed, { flag: "wx" });
console.log(createHash("sha256").update(seed).digest("hex"));
