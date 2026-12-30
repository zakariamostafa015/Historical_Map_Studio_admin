import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { stageOfflineWorker } from "./scripts/stage-offline-worker";
import { terrainVersion } from "./src/map/terrain-version";

export default function nextConfig(phase: string): NextConfig {
  return {
    agentRules: false,
    devIndicators: false,
    async headers() {
      const headers = [
        { source: "/maps/vendor/studio-offline-worker.js", headers: [
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Cache-Control", value: "no-cache" },
        ] },
        { source: "/maps/tiles/natural-earth-ii/:tile*", has: [{ type: "query" as const, key: "v", value: terrainVersion }],
          headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      ];
      if (phase === PHASE_PRODUCTION_BUILD) {
        const build = await stageOfflineWorker();
        headers.push({ source: "/", headers: [{ key: "X-Studio-Offline-Build", value: build }] });
      }
      return headers;
    },
  };
}
