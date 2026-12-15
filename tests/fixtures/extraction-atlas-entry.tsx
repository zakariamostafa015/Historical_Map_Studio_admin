"use client";

import { PublicMapWorkspace } from "@/public/public-map-workspace";
import type { PublishedReader } from "@/services/studio/published-reader";

declare global {
  interface Window {
    int10Published(): ReturnType<PublishedReader["readPublished"]>;
  }
}

const reader: PublishedReader = {
  async readPublished(signal) {
    signal?.throwIfAborted();
    const publication = await window.int10Published();
    signal?.throwIfAborted();
    return publication;
  },
};

export function MapShell({ localDemoOrigin }: { localDemoOrigin?: string }) {
  return <section className="map-sheet" aria-labelledby="map-title">
    <PublicMapWorkspace reader={reader} localDemoOrigin={localDemoOrigin} />
  </section>;
}
