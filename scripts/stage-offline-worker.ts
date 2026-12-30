import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { terrainVersion } from "../src/map/terrain-version";
import manifest from "../docs/evidence/phase-01/tile-manifest.json";

export async function stageOfflineWorker() {
  const build = randomUUID();
  const config = {
    build,
    tiles: Object.keys(manifest.archive.tiles).map(path => `/maps/tiles/natural-earth-ii/${path}?v=${terrainVersion}`),
  };

  const worker = await readFile(join(process.cwd(), "scripts/studio-offline-worker.js"), "utf8");
  const destination = join(process.cwd(), "public/maps/vendor");
  await mkdir(destination, { recursive: true });
  await writeFile(join(destination, "studio-offline-worker.js"),
    `const studioRelease = ${JSON.stringify(config)};\n${worker}`, "utf8");
  return build;
}
