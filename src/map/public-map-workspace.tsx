"use client";

import { useEffect, useState } from "react";
import { rasterByMode } from "../domain/appearance";
import type { StudioDataset } from "../domain/studio-data";
import { readStudioSnapshot } from "../services/studio/client-transport";
import { mapLabels } from "../services/studio/map-labels";
import { MapWorkspace } from "./map-workspace";

export function PublicMapWorkspace() {
  const [dataset, setDataset] = useState<StudioDataset>();

  useEffect(() => {
    const request = new AbortController();
    void readStudioSnapshot("published", request.signal).then(snapshot => {
      if (!request.signal.aborted) setDataset(snapshot.dataset);
    }, () => {
      // The map can start with the verified built-in labels if data is unavailable.
    });
    return () => request.abort();
  }, []);

  return <MapWorkspace labels={dataset && mapLabels(dataset.collections.maps)} appearances={dataset && rasterByMode(dataset)} />;
}
