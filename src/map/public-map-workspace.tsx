"use client";

import { useEffect, useState } from "react";
import { readStudioSnapshot } from "../services/studio/client-transport";
import { mapLabels } from "../services/studio/map-labels";
import type { BasemapLabels } from "./map-config";
import { MapWorkspace } from "./map-workspace";

export function PublicMapWorkspace() {
  const [labels, setLabels] = useState<BasemapLabels>();

  useEffect(() => {
    const request = new AbortController();
    void readStudioSnapshot("published", request.signal).then(snapshot => {
      if (!request.signal.aborted) setLabels(mapLabels(snapshot.dataset.collections.maps));
    }, () => {
      // The map can start with the verified built-in labels if data is unavailable.
    });
    return () => request.abort();
  }, []);

  return <MapWorkspace labels={labels} />;
}
