import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const file = "maplibre-gl-worker.mjs";
const source = require.resolve(`maplibre-gl/dist/${file}`);
const destination = new URL("../../public/maps/vendor/", import.meta.url);

await mkdir(destination, { recursive: true });
await copyFile(source, new URL(file, destination));
