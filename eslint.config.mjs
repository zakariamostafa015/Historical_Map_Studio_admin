import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    ".next/**", ".tools/**", "NE1_HR_LC/**", "processing/**", "next-env.d.ts",
    "public/maps/vendor/maplibre-gl-worker.mjs",
    "public/maps/vendor/studio-offline-worker.js",
  ]),
]);
