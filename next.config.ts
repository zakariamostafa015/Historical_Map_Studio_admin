import type { NextConfig } from "next";
import { terrainVersion } from "./src/map/terrain-version";

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  async headers() {
    return [
      { source: "/maps/vendor/studio-offline-worker.js", headers: [
        { key: "Service-Worker-Allowed", value: "/" },
        { key: "Cache-Control", value: "no-cache" },
      ] },
      { source: "/maps/tiles/natural-earth-ii/:tile*", has: [{ type: "query", key: "v", value: terrainVersion }],
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default nextConfig;
