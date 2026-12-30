"use client";

import { createPublishedReader } from "../services/studio/published-reader";
import { PublicMapWorkspace } from "./public-map-workspace";

const publishedReader = createPublishedReader();

export function MapShell({ localDemoOrigin }: { localDemoOrigin?: string }) {
  return (
    <section className="map-sheet" aria-labelledby="map-title">
      <PublicMapWorkspace reader={publishedReader} localDemoOrigin={localDemoOrigin} />
    </section>
  );
}
