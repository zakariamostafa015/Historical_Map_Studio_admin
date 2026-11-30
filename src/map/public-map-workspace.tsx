"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { rasterByMode } from "../domain/appearance";
import { historyLinks } from "../domain/history-links";
import type { StudioDataset } from "../domain/studio-data";
import { readStudioSnapshot } from "../services/studio/client-transport";
import { mapLabels } from "../services/studio/map-labels";
import { MapWorkspace } from "./map-workspace";
import { LocationDetails } from "./location-browser";
import type { LocationOverlay } from "./location-features";
import { inLocationMap } from "./location-layers";
import { displayRegionBoundary, matchingRegions, type RegionFilters } from "../domain/regions";
import { RegionControls, RegionDetails, RegionList } from "./region-browser";
import { regionFeatures } from "./region-features";
import { HistoryPanel, RelatedHistory, type HistorySelection, type HistoryType } from "./history-browser";
import { routeMatch } from "../domain/routes";
import { emptyRouteLines, routeFeatures } from "./route-features";
import type { Position } from "../domain/data-values";

const noLocations: StudioDataset["collections"]["locations"] = [];
const noRegions: StudioDataset["collections"]["regions"] = [];
const noLabelStyles: StudioDataset["collections"]["label-styles"] = [];

export function PublicMapWorkspace() {
  const [dataset, setDataset] = useState<StudioDataset | null>();
  const [selectedId, setSelectedId] = useState<string>();
  const [focus, setFocus] = useState<LocationOverlay>();
  const [regionFilters, setRegionFilters] = useState<RegionFilters>({});
  const [regionLanguage, setRegionLanguage] = useState<"ar" | "en">("ar");
  const [regionId, setRegionId] = useState<string>();
  const [linkedRegion, setLinkedRegion] = useState(false);
  const [regionChoices, setRegionChoices] = useState<string[] | "all">();
  const [regionFocus, setRegionFocus] = useState<{ points: Position[] }>();
  const [history, setHistory] = useState<HistorySelection[]>([]);
  const detailsHeading = useRef<HTMLHeadingElement>(null);
  const regionHeading = useRef<HTMLHeadingElement>(null);
  const regionListHeading = useRef<HTMLHeadingElement>(null);
  const regionBrowse = useRef<HTMLButtonElement>(null);
  const eventBrowse = useRef<HTMLButtonElement>(null);
  const personBrowse = useRef<HTMLButtonElement>(null);
  const routeBrowse = useRef<HTMLButtonElement>(null);
  const [showRoutes, setShowRoutes] = useState(false);
  const [routeFocus, setRouteFocus] = useState<{ points: Position[] }>();
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const historyOrigin = useRef<HTMLElement | null>(null);
  const historyReturn = useRef<{ placeId?: string; regionId?: string } | null>(null);
  const focusOrigin = useRef<HTMLElement | null>(null);
  const records = dataset?.collections.locations ?? noLocations;
  const atlas = dataset?.collections.settings[0]?.atlasDisplay;
  const selected = records.find(record => record.id === selectedId);
  const labels = useMemo(() => dataset && mapLabels(dataset.collections.maps), [dataset]);
  const appearances = useMemo(() => dataset && rasterByMode(dataset), [dataset]);
  const regions = dataset?.collections.regions ?? noRegions;
  const regionStyles = dataset?.collections["label-styles"] ?? noLabelStyles;
  const matches = useMemo(() => matchingRegions(regions, regionFilters), [regions, regionFilters]);
  const regionData = useMemo(() => regionFeatures(matches, regionStyles), [matches, regionStyles]);
  const filteredRegion = matches.find(({ record }) => record.id === regionId);
  const selectedRegion = filteredRegion ?? (linkedRegion ? matchingRegions(regions.filter(record => record.id === regionId), {})[0] : undefined);
  const regionGeometry = filteredRegion && displayRegionBoundary(filteredRegion.record);
  const listed = regionChoices === "all" ? matches : matches.filter(({ record }) => regionChoices?.includes(record.id));
  const links = useMemo(() => dataset && historyLinks(dataset.collections), [dataset]);
  const historySelection = history.at(-1);
  const routeSelected = historySelection?.collection === "routes" ? historySelection.id : undefined;
  const routeData = useMemo(() => dataset && (showRoutes || routeSelected) ? routeFeatures(dataset,
    dataset.collections.routes.filter(route => route.visible && routeMatch(route, regions, regionFilters).matches), routeSelected)
    : emptyRouteLines, [dataset, regions, regionFilters, routeSelected, showRoutes]);
  const selectedRoutePoints = routeSelected ? routeData.features.filter(line => line.properties.routeId === routeSelected)
    .flatMap(line => line.geometry.coordinates as Position[]).filter(inLocationMap) : [];

  useEffect(() => {
    const request = new AbortController();
    void readStudioSnapshot("published", request.signal).then(snapshot => {
      if (!request.signal.aborted) setDataset(snapshot.dataset);
    }, () => {
      if (!request.signal.aborted) setDataset(null);
    });
    return () => request.abort();
  }, []);

  function choose(id: string, fromHistory = false) {
    if (!selectedId) focusOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRegionId(undefined);
    setRegionChoices(undefined);
    if (!fromHistory) setHistory([]);
    setSelectedId(id);
    requestAnimationFrame(() => detailsHeading.current?.focus({ preventScroll: false }));
  }

  function chooseRegion(ids: string[] | "all") {
    setSelectedId(undefined);
    setHistory([]);
    setLinkedRegion(false);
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
    if (linkedRegion && historySelection) {
      setLinkedRegion(false);
      requestAnimationFrame(() => historyHeading.current?.focus());
      return;
    }
    regionBrowse.current?.focus();
  }

  function close() {
    setSelectedId(undefined);
    if (historySelection) {
      requestAnimationFrame(() => historyHeading.current?.focus());
      return;
    }
    const origin = focusOrigin.current;
    if (origin?.isConnected) origin.focus();
    else document.querySelector<HTMLButtonElement>(".coordinates-bar [aria-expanded]")?.focus();
  }

  function focusHistory() {
    requestAnimationFrame(() => historyHeading.current?.focus({ preventScroll: false }));
  }

  function browse(collection: HistoryType, routeIds?: string[]) {
    historyOrigin.current = collection === "events" ? eventBrowse.current : collection === "routes" ? routeBrowse.current : personBrowse.current;
    historyReturn.current = null;
    setSelectedId(undefined);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setHistory([{ collection, routeIds }, ...(routeIds?.length === 1 ? [{ collection, id: routeIds[0] }] : [])]);
    focusHistory();
  }

  function chooseHistory(next: HistorySelection) {
    if (!history.length) {
      historyOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      historyReturn.current = { placeId: selected?.id, regionId: selectedRegion?.record.id };
    }
    setSelectedId(undefined);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setHistory(previous => [...previous.slice(-19), next]);
    focusHistory();
  }

  function closeHistory() {
    setHistory([]);
    const previous = historyReturn.current;
    historyReturn.current = null;
    if (previous?.placeId) {
      setSelectedId(previous.placeId);
      requestAnimationFrame(() => detailsHeading.current?.focus());
      return;
    }
    if (previous?.regionId) {
      setRegionId(previous.regionId);
      setLinkedRegion(false);
      requestAnimationFrame(() => regionHeading.current?.focus());
      return;
    }
    const origin = historyOrigin.current;
    (origin?.isConnected ? origin : historySelection?.collection === "characters" ? personBrowse.current :
      historySelection?.collection === "routes" ? routeBrowse.current : eventBrowse.current)?.focus();
  }

  const geometry = selected?.geometry;
  const locatable = geometry?.type === "Point" ? inLocationMap(geometry.coordinates)
    : geometry?.coordinates[0].some(inLocationMap);
  return <>
    <h1 id="map-title">{atlas?.title.ar ?? "معاينة الخريطة"}</h1>
    {atlas && <p className="map-location-alt" dir="ltr" lang="en">{atlas.title.en}</p>}
    {dataset && <RegionControls records={regions} matches={matches} filters={regionFilters} onFilters={next => {
      setRegionFilters(next);
      setRegionChoices(previous => previous === "all" ? previous : undefined);
      if (selectedRegion && !matchingRegions([selectedRegion.record], next).length) setRegionId(undefined);
    }} language={regionLanguage} onLanguage={setRegionLanguage}
      onBrowse={() => chooseRegion("all")} browseRef={regionBrowse} />}
    {dataset && <div className="map-location-actions map-history-tools" role="group" aria-label="السجلات التاريخية">
      <button type="button" className="map-action" ref={eventBrowse} onClick={() => browse("events")}>تصفح الأحداث</button>
      <button type="button" className="map-action" ref={personBrowse} onClick={() => browse("characters")}>تصفح الشخصيات</button>
      <button type="button" className="map-action" ref={routeBrowse} onClick={() => browse("routes")}>تصفح المسارات</button>
      {!!dataset.collections.routes.some(route => route.visible) && <button type="button" className="map-action"
        aria-pressed={showRoutes} onClick={() => setShowRoutes(value => !value)}>طبقة المسارات</button>}
    </div>}
    {dataset === undefined ? <p role="status">جارٍ تحميل الخريطة…</p> :
    <MapWorkspace labels={labels ?? undefined} appearances={appearances ?? undefined} atlasCamera={atlas?.initialCamera}
      locationControl={{ active: false, records, styles: dataset?.collections.settings[0]?.locationAppearance,
        aliases: dataset?.collections["location-names"], selectedId, focus, onChoose: id => choose(id) }}
      regionControl={{ ...regionData, focus: regionFocus, language: regionLanguage, onChoose: chooseRegion }}
      routeControl={{ lines: showRoutes ? routeData : emptyRouteLines, focus: routeFocus, onChoose: ids => browse("routes", ids) }} />}
    {regionChoices && <section className="map-location-details" aria-label="اختيار إقليم تاريخي">
      <div className="map-location-actions">
        <h2 tabIndex={-1} ref={regionListHeading}>{regionChoices === "all" ? "اختيار إقليم تاريخي" : "أقاليم متداخلة"}</h2>
        <button type="button" className="map-action" onClick={closeRegion}>إغلاق قائمة الأقاليم</button>
      </div>
      <RegionList matches={listed} filters={regionFilters} language={regionLanguage} onChoose={id => chooseRegion([id])} />
    </section>}
    {dataset && selectedRegion && <RegionDetails match={selectedRegion} dataset={dataset} filters={filteredRegion ? regionFilters : {}}
      language={regionLanguage} heading={regionHeading} onClose={closeRegion} onFocusBoundary={regionGeometry ? () => {
        const polygons = regionGeometry.type === "Polygon" ? [regionGeometry.coordinates] : regionGeometry.coordinates;
        setRegionFocus({ points: polygons.flatMap(polygon => polygon[0]) });
        document.querySelector<HTMLElement>(".map-canvas canvas")?.focus();
      } : undefined}>
      {links && <RelatedHistory collection="regions" id={selectedRegion.record.id} links={links} onChoose={chooseHistory} />}
    </RegionDetails>}
    {dataset && selected && <LocationDetails record={selected} dataset={dataset} heading={detailsHeading} onClose={close}
      onFocus={geometry && locatable ? () => {
        setFocus({ kind: "historical", geometry });
        document.querySelector<HTMLElement>(".map-canvas canvas")?.focus();
      } : undefined}>
      {links && <RelatedHistory collection="locations" id={selected.id} links={links} onChoose={chooseHistory} />}
    </LocationDetails>}
    {dataset && links && historySelection && !selected && !selectedRegion && <HistoryPanel selection={historySelection}
      dataset={dataset} links={links} heading={historyHeading} onClose={closeHistory}
      routeFilters={regionFilters} onFocusRoute={selectedRoutePoints.length ? () => {
        setShowRoutes(true);
        setRouteFocus({ points: selectedRoutePoints });
        document.querySelector<HTMLElement>(".map-canvas canvas")?.focus();
      } : undefined}
      onBack={history.length > 1 ? () => { setHistory(previous => previous.slice(0, -1)); focusHistory(); } : undefined}
      navigation={{ onChoose: chooseHistory, onPlace: id => choose(id, true), onRegion: id => {
        setRegionId(id);
        setLinkedRegion(true);
        requestAnimationFrame(() => regionHeading.current?.focus());
      } }} />}
  </>;
}
