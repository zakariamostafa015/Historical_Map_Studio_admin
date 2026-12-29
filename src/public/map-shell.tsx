"use client";

import { createPublishedReader } from "../services/studio/published-reader";
import { PublicMapWorkspace } from "./public-map-workspace";

const publishedReader = createPublishedReader();

export function MapShell({ localDemoOrigin, isolatedDemo }: { localDemoOrigin?: string; isolatedDemo?: boolean }) {
  return (
    <section className="map-sheet" aria-labelledby="map-title">
      {isolatedDemo && <p className="atlas-demo-notice">محتوى تاريخي تجريبي · قيد المراجعة التحريرية</p>}
      <PublicMapWorkspace reader={publishedReader} localDemoOrigin={localDemoOrigin} />
    </section>
  );
}
