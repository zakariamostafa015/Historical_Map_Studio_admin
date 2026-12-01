import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const [build, document, manifestText, worker] = await Promise.all([
  readFile(new URL(".next/BUILD_ID", root), "utf8"),
  readFile(new URL(".next/server/app/index.html", root)),
  readFile(new URL("docs/evidence/phase-01/tile-manifest.json", root), "utf8"),
  readFile(new URL("./studio-offline-worker.js", import.meta.url), "utf8"),
]);
const archive = JSON.parse(manifestText).archive;
const version = archive.sha256.slice(0, 12);
const config = {
  build: build.trim(),
  shell: createHash("sha256").update(document).digest("hex"),
  tiles: Object.keys(archive.tiles).map(path => `/maps/tiles/natural-earth-ii/${path}?v=${version}`),
};

await writeFile(new URL("public/maps/vendor/studio-offline-worker.js", root),
  `const studioRelease = ${JSON.stringify(config)};\n${worker}`, "utf8");
