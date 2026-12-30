import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// The one canonical dataset: data/*.json in the repository root. Verification
// and rehearsal scripts read it through here instead of keeping their own
// catalog copies. The returned value is unvalidated JSON; callers validate
// it with the typed dataset contract before use.
export function readCanonicalDataset(root = process.cwd()) {
  const directory = join(root, "data");
  const { schemaVersion } = JSON.parse(readFileSync(join(directory, "schema-version.json"), "utf8"));
  const collections = {};
  for (const entry of readdirSync(directory).sort()) {
    if (entry === "schema-version.json" || !entry.endsWith(".json")) continue;
    collections[entry.replace(/\.json$/, "")] = JSON.parse(readFileSync(join(directory, entry), "utf8"));
  }
  return { schemaVersion, collections };
}
