"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { rasterByMode } from "../domain/appearance";
import type { StudioDataset } from "../domain/studio-data";
import { readStudioSnapshot } from "../services/studio/client-transport";
import { mapLabels } from "../services/studio/map-labels";
import { MapWorkspace } from "./map-workspace";
import { LocationDetails } from "./location-browser";
import type { LocationOverlay } from "./location-features";
import { inLocationMap } from "./location-layers";

const noLocations: StudioDataset["collections"]["locations"] = [];

export function PublicMapWorkspace() {
  const [dataset, setDataset] = useState<StudioDataset>();
  const [selectedId, setSelectedId] = useState<string>();
  const [focus, setFocus] = useState<LocationOverlay>();
  const detailsHeading = useRef<HTMLHeadingElement>(null);
  const focusOrigin = useRef<HTMLElement | null>(null);
  const records = dataset?.collections.locations ?? noLocations;
  const selected = records.find(record => record.id === selectedId);
  const labels = useMemo(() => dataset && mapLabels(dataset.collections.maps), [dataset]);
  const appearances = useMemo(() => dataset && rasterByMode(dataset), [dataset]);

  useEffect(() => {
    const request = new AbortController();
    void readStudioSnapshot("published", request.signal).then(snapshot => {
      if (!request.signal.aborted) setDataset(snapshot.dataset);
    }, () => {
      // The map can start with the verified built-in labels if data is unavailable.
    });
    return () => request.abort();
  }, []);

  function choose(id: string) {
    if (!selectedId) focusOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelectedId(id);
    requestAnimationFrame(() => detailsHeading.current?.focus({ preventScroll: false }));
  }

  function close() {
    setSelectedId(undefined);
    const origin = focusOrigin.current;
    if (origin?.isConnected) origin.focus();
    else document.querySelector<HTMLButtonElement>(".coordinates-bar [aria-expanded]")?.focus();
  }

  const geometry = selected?.geometry;
  const locatable = geometry?.type === "Point" ? inLocationMap(geometry.coordinates)
    : geometry?.coordinates[0].some(inLocationMap);
  return <>
    <MapWorkspace labels={labels} appearances={appearances}
      locationControl={{ active: false, records, styles: dataset?.collections.settings[0]?.locationAppearance,
        aliases: dataset?.collections["location-names"], selectedId, focus, onChoose: choose }} />
    {dataset && selected && <LocationDetails record={selected} dataset={dataset} heading={detailsHeading} onClose={close}
      onFocus={geometry && locatable ? () => {
        setFocus({ kind: "historical", geometry });
        document.querySelector<HTMLElement>(".map-canvas canvas")?.focus();
      } : undefined} />}
  </>;
}
