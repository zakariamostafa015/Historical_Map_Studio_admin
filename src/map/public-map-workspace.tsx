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
import { matchingRegions, type RegionFilters } from "../domain/regions";
import { RegionControls, RegionDetails, RegionList } from "./region-browser";
import { regionFeatures } from "./region-features";

const noLocations: StudioDataset["collections"]["locations"] = [];
const noRegions: StudioDataset["collections"]["regions"] = [];
const noLabelStyles: StudioDataset["collections"]["label-styles"] = [];

export function PublicMapWorkspace() {
  const [dataset, setDataset] = useState<StudioDataset>();
  const [selectedId, setSelectedId] = useState<string>();
  const [focus, setFocus] = useState<LocationOverlay>();
  const [regionFilters, setRegionFilters] = useState<RegionFilters>({});
  const [regionLanguage, setRegionLanguage] = useState<"ar" | "en">("ar");
  const [regionId, setRegionId] = useState<string>();
  const [regionChoices, setRegionChoices] = useState<string[] | "all">();
  const detailsHeading = useRef<HTMLHeadingElement>(null);
  const regionHeading = useRef<HTMLHeadingElement>(null);
  const regionListHeading = useRef<HTMLHeadingElement>(null);
  const regionBrowse = useRef<HTMLButtonElement>(null);
  const focusOrigin = useRef<HTMLElement | null>(null);
  const records = dataset?.collections.locations ?? noLocations;
  const selected = records.find(record => record.id === selectedId);
  const labels = useMemo(() => dataset && mapLabels(dataset.collections.maps), [dataset]);
  const appearances = useMemo(() => dataset && rasterByMode(dataset), [dataset]);
  const regions = dataset?.collections.regions ?? noRegions;
  const regionStyles = dataset?.collections["label-styles"] ?? noLabelStyles;
  const matches = useMemo(() => matchingRegions(regions, regionFilters), [regions, regionFilters]);
  const regionData = useMemo(() => regionFeatures(matches, regionStyles), [matches, regionStyles]);
  const selectedRegion = matches.find(({ record }) => record.id === regionId);
  const listed = regionChoices === "all" ? matches : matches.filter(({ record }) => regionChoices?.includes(record.id));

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
    setRegionId(undefined);
    setRegionChoices(undefined);
    setSelectedId(id);
    requestAnimationFrame(() => detailsHeading.current?.focus({ preventScroll: false }));
  }

  function chooseRegion(ids: string[] | "all") {
    setSelectedId(undefined);
    if (ids !== "all" && ids.length === 1) {
      setRegionChoices(undefined);
      setRegionId(ids[0]);
      requestAnimationFrame(() => regionHeading.current?.focus({ preventScroll: false }));
    } else {
      setRegionId(undefined);
      setRegionChoices(ids);
      requestAnimationFrame(() => regionListHeading.current?.focus({ preventScroll: false }));
    }
  }

  function closeRegion() {
    setRegionId(undefined);
    setRegionChoices(undefined);
    regionBrowse.current?.focus();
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
    {dataset && <RegionControls records={regions} matches={matches} filters={regionFilters} onFilters={next => {
      setRegionFilters(next);
      setRegionChoices(previous => previous === "all" ? previous : undefined);
      if (selectedRegion && !matchingRegions([selectedRegion.record], next).length) setRegionId(undefined);
    }} language={regionLanguage} onLanguage={setRegionLanguage}
      onBrowse={() => chooseRegion("all")} browseRef={regionBrowse} />}
    <MapWorkspace labels={labels} appearances={appearances}
      locationControl={{ active: false, records, styles: dataset?.collections.settings[0]?.locationAppearance,
        aliases: dataset?.collections["location-names"], selectedId, focus, onChoose: choose }}
      regionControl={{ ...regionData, language: regionLanguage, onChoose: chooseRegion }} />
    {regionChoices && <section className="map-location-details" aria-label="اختيار إقليم تاريخي">
      <div className="map-location-actions">
        <h2 tabIndex={-1} ref={regionListHeading}>{regionChoices === "all" ? "اختيار إقليم تاريخي" : "أقاليم متداخلة"}</h2>
        <button type="button" className="map-action" onClick={closeRegion}>إغلاق قائمة الأقاليم</button>
      </div>
      <RegionList matches={listed} filters={regionFilters} language={regionLanguage} onChoose={id => chooseRegion([id])} />
    </section>}
    {dataset && selectedRegion && <RegionDetails match={selectedRegion} dataset={dataset} filters={regionFilters}
      language={regionLanguage} heading={regionHeading} onClose={closeRegion} />}
    {dataset && selected && <LocationDetails record={selected} dataset={dataset} heading={detailsHeading} onClose={close}
      onFocus={geometry && locatable ? () => {
        setFocus({ kind: "historical", geometry });
        document.querySelector<HTMLElement>(".map-canvas canvas")?.focus();
      } : undefined} />}
  </>;
}
