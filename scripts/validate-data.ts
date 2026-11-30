import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { canonicalJson } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { collectionNames, datasetSchema } from "../src/domain/studio-data";

export function checkDataFiles(directory: string) {
  const expected = new Set(["schema-version.json", ...collectionNames.map((name) => `${name}.json`)]);
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !expected.delete(entry.name)) throw new Error(`Unexpected data entry: ${entry.name}`);
  }
  if (expected.size) throw new Error(`Missing data files: ${[...expected].join(", ")}`);
  const load = (name: string): unknown => {
    try {
      return JSON.parse(readFileSync(join(directory, `${name}.json`), "utf8"));
    } catch (error) {
      throw new Error(`Could not read ${name}.json`, { cause: error });
    }
  };
  const version = load("schema-version");
  const check = validateDataset({
    ...(typeof version === "object" && version !== null && !Array.isArray(version) ? version : {}),
    collections: Object.fromEntries(collectionNames.map((name) => [name, load(name)])),
  });
  if (!check.ok) throw new Error(canonicalJson(check.issues));
  return check.data;
}

export function generateDataSchema(): string {
  return canonicalJson({
    ...z.toJSONSchema(datasetSchema, { target: "draft-2020-12", reused: "ref", io: "input" }),
    title: "Historical Map Studio dataset v1",
  });
}

export function checkDataSchema(source: string) {
  if (source.replaceAll("\r\n", "\n") !== generateDataSchema()) {
    throw new Error("Dataset JSON Schema is stale. Run npm run schema:generate.");
  }
}

if (require.main === module) {
  const data = checkDataFiles("data");
  const schemaFile = "docs/studio-data.schema.json";
  if (process.argv.includes("--write-schema")) writeFileSync(schemaFile, generateDataSchema());
  checkDataSchema(readFileSync(schemaFile, "utf8"));
  console.log(`Verified schema v${data.schemaVersion} and ${collectionNames.length} canonical collections.`);
}
