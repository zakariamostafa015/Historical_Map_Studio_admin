import { createHash, randomUUID } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { terrainVersion } from "../../src/map/terrain-version";

export function readVerifiedTiles(entries: unknown, root: string) {
  if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
    throw new Error("Expected a tile checksum manifest.");
  }
  return Object.entries(entries).map(([tile, sha256]) => {
    const match = /^([3-6])\/(0|[1-9]\d?)\/(0|[1-9]\d?)\.webp$/.exec(tile);
    if (!match || typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)) {
      throw new Error(`Invalid tile manifest entry: ${tile}`);
    }
    const [, z, x, y] = match;
    if (Math.max(Number(x), Number(y)) >= 2 ** Number(z)) throw new Error(`Invalid XYZ tile: ${tile}`);
    const bytes = readFileSync(join(root, tile));
    if (createHash("sha256").update(bytes).digest("hex") !== sha256) {
      throw new Error(`Tile checksum mismatch: ${tile}`);
    }
    return { tile, bytes };
  });
}

function ensureDirectory(root: string, segments: string[]): string {
  let directory = root;
  for (const segment of segments) {
    directory = join(directory, segment);
    const existing = lstatSync(directory, { throwIfNoEntry: false });
    if (existing && !existing.isDirectory()) throw new Error(`Expected a local directory: ${directory}`);
    if (!existing) mkdirSync(directory, { recursive: true });
  }
  return directory;
}

if (require.main === module) {
  const root = process.cwd();
  const defaultSource = join(root, "processing", "phase-01-proof", "site", "tiles");
  try {
    const manifest = JSON.parse(readFileSync(join(root, "docs", "evidence", "phase-01", "tile-manifest.json"), "utf8"));
    if (!manifest.archive?.sha256?.startsWith(terrainVersion)) throw new Error("Update the terrain URL version for this manifest.");
    const tiles = readVerifiedTiles(manifest.archive.tiles, process.argv[2] ?? defaultSource);
    if (tiles.length !== 78) throw new Error(`Expected 78 tiles, received ${tiles.length}.`);

    const destination = ensureDirectory(root, ["public", "maps", "tiles", "natural-earth-ii"]);
    for (const { tile, bytes } of tiles) {
      const [z, x, name] = tile.split("/");
      const directory = ensureDirectory(destination, [z, x]);
      const temporary = join(directory, `${name}.${randomUUID()}.tmp`);
      try {
        writeFileSync(temporary, bytes, { flag: "wx" });
        renameSync(temporary, join(directory, name));
      } finally {
        rmSync(temporary, { force: true });
      }
    }
    console.log(`Staged ${tiles.length} verified Natural Earth II tiles in ${destination}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    console.error("Prepare the Phase 01 XYZ tiles using docs/geospatial-pipeline.md, then rerun.");
    process.exitCode = 1;
  }
}
