import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { canonicalJson } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { snapshotCollections, v1DatasetSchema, v2DatasetSchema, v3DatasetSchema, v4DatasetSchema, v5DatasetSchema, v6DatasetSchema, v7DatasetSchema,
  type SnapshotVersion } from "../src/domain/studio-data";

export function checkDataFiles(directory: string) {
  const load = (name: string): unknown => {
    try {
      return JSON.parse(readFileSync(join(directory, `${name}.json`), "utf8"));
    } catch (error) {
      throw new Error(`Could not read ${name}.json`, { cause: error });
    }
  };
  const version = load("schema-version");
  const schemaVersion = typeof version === "object" && version !== null && !Array.isArray(version)
    ? (version as { schemaVersion?: unknown }).schemaVersion : undefined;
  if (typeof schemaVersion !== "number" || !(schemaVersion in { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 })) {
    throw new Error(`Unsupported dataset schema version: ${String(schemaVersion)}`);
  }
  const collections = snapshotCollections(schemaVersion as SnapshotVersion);
  const expected = new Set(["schema-version.json", ...collections.map((name) => `${name}.json`)]);
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !expected.delete(entry.name)) throw new Error(`Unexpected data entry: ${entry.name}`);
  }
  if (expected.size) throw new Error(`Missing data files: ${[...expected].join(", ")}`);
  const check = validateDataset({
    schemaVersion,
    collections: Object.fromEntries(collections.map((name) => [name, load(name)])),
  });
  if (!check.ok) throw new Error(canonicalJson(check.issues));
  return check.data;
}

const schemas = { 1: v1DatasetSchema, 2: v2DatasetSchema, 3: v3DatasetSchema, 4: v4DatasetSchema, 5: v5DatasetSchema, 6: v6DatasetSchema, 7: v7DatasetSchema };

export function generateDataSchema(version: SnapshotVersion = 1): string {
  return canonicalJson({
    ...z.toJSONSchema(schemas[version], { target: "draft-2020-12", reused: "ref", io: "input" }),
    title: `Historical Map Studio dataset v${version}`,
  });
}

export function checkDataSchema(source: string, version: SnapshotVersion = 1) {
  if (source.replaceAll("\r\n", "\n") !== generateDataSchema(version)) {
    throw new Error(`Dataset JSON Schema v${version} is stale. Run npm run schema:generate.`);
  }
}

if (require.main === module) {
  const data = checkDataFiles("data");
  for (const [version, schemaFile] of [[1, "docs/studio-data.schema.json"], [2, "docs/studio-data-v2.schema.json"],
    [3, "docs/studio-data-v3.schema.json"], [4, "docs/studio-data-v4.schema.json"], [5, "docs/studio-data-v5.schema.json"],
    [6, "docs/studio-data-v6.schema.json"], [7, "docs/studio-data-v7.schema.json"]] as const) {
    const target = process.argv.find(argument => argument.startsWith("--write-schema="));
    if (process.argv.includes("--write-schema") || target === `--write-schema=${version}`) writeFileSync(schemaFile, generateDataSchema(version));
    checkDataSchema(readFileSync(schemaFile, "utf8"), version);
  }
  console.log(`Verified v1–v7 contracts and the canonical v${data.schemaVersion} dataset in data/ with ${snapshotCollections(data.schemaVersion).length} collections.`);
}
