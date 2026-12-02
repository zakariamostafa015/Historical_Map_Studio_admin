"use client";

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { rasterByMode } from "../domain/appearance";
import { historicalYearAnchor, historicalYearAtAnchor, playbackYearAnchor, validHistoricalYear, type HistoricalAnchor,
  type HistoricalCalendar, type HistoricalYear } from "../domain/historical-year";
import type { StudioDataset } from "../domain/studio-data";
import { deriveTimeline, timelineBounds, timelineIndex, type TimelineFilters, type TimelineMode } from "../domain/timeline";
import { readStudioSnapshot } from "../services/studio/client-transport";
import { mapLabels } from "../services/studio/map-labels";
import { MapWorkspace } from "./map-workspace";
import type { LocationOverlay } from "./location-features";
import { inLocationMap } from "./location-layers";
import { displayRegionBoundary, matchingRegions, type RegionFilters, type RegionMatch } from "../domain/regions";
import { RegionControls } from "./region-browser";
import { regionFeatures } from "./region-features";
import type { HistoryNavigation, HistorySelection, HistoryType } from "./history-browser";
import { emptyRouteLines, routeFeatures } from "./route-features";
import { TimelineControls, TimelineEventCards, UndatedTimeline, timelineYearText } from "./timeline-controls";
import { JourneyControls, JourneyTimelineCards, useJourneyEnvironment } from "./journey-controls";
import { createJourneyPlayback, type JourneyPlayback } from "./journey-playback";
import type { Position } from "../domain/data-values";
import { loadMapLibre } from "./studio-map";
import { loadHistoryPanels, loadJourneyStory, loadLocationPanels, loadRegionPanels } from "./load-public-panels";

const HistoryPanel = lazy(() => loadHistoryPanels().then(module => ({ default: module.HistoryPanel })));
const RelatedHistory = lazy(() => loadHistoryPanels().then(module => ({ default: module.RelatedHistory })));
const LocationDetails = lazy(() => loadLocationPanels().then(module => ({ default: module.LocationDetails })));
const RegionDetails = lazy(() => loadRegionPanels().then(module => ({ default: module.RegionDetails })));
const RegionList = lazy(() => loadRegionPanels().then(module => ({ default: module.RegionList })));
const JourneyStory = lazy(() => loadJourneyStory().then(module => ({ default: module.JourneyStory })));
const OfflineMapStatus = lazy(() => import("./offline-map-status.tsx").then(module => ({ default: module.OfflineMapStatus })));
const detailsLoading = <p role="status">جارٍ تحميل التفاصيل…</p>;

const noLocations: StudioDataset["collections"]["locations"] = [];
const noRegions: StudioDataset["collections"]["regions"] = [];
const noLabelStyles: StudioDataset["collections"]["label-styles"] = [];
const noRegionMatches: RegionMatch[] = [];

function JourneyStorySlot({ playback, hidden, onEvent }: {
  playback: JourneyPlayback; hidden: boolean; onEvent: (event: StudioDataset["collections"]["events"][number]) => void;
}) {
  const active = useSyncExternalStore(playback.subscribe, () => !!playback.getSnapshot().cursor, () => false);
  return active ? <Suspense fallback={detailsLoading}><JourneyStory playback={playback} hidden={hidden} onEvent={onEvent} /></Suspense> : null;
}

export function PublicMapWorkspace() {
  const [dataset, setDataset] = useState<StudioDataset | null>();
  const [snapshotAttempt, setSnapshotAttempt] = useState(0);
  const [snapshotFailed, setSnapshotFailed] = useState(false);
  const [terrainSettled, setTerrainSettled] = useState(false);
  const [prepareOffline, setPrepareOffline] = useState(false);
  const settleTerrain = useCallback(() => setTerrainSettled(true), []);
  const [localEditor, setLocalEditor] = useState(false);
  const [localDemo, setLocalDemo] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [focus, setFocus] = useState<LocationOverlay>();
  const [era, setEra] = useState<string>();
  const [facets, setFacets] = useState<Omit<TimelineFilters, "year" | "era">>({});
  const [calendarChoice, setCalendarChoice] = useState<HistoricalCalendar>();
  const [anchor, setAnchor] = useState<HistoricalAnchor>();
  const [modeChoice, setModeChoice] = useState<TimelineMode>();
  const [regionLanguage, setRegionLanguage] = useState<"ar" | "en">("ar");
  const [regionId, setRegionId] = useState<string>();
  const [linkedRegion, setLinkedRegion] = useState(false);
  const [regionChoices, setRegionChoices] = useState<string[] | "all">();
  const [regionFocus, setRegionFocus] = useState<{ points: Position[] }>();
  const [history, setHistory] = useState<HistorySelection[]>([]);
  const detailsHeading = useRef<HTMLHeadingElement>(null);
  const regionHeading = useRef<HTMLHeadingElement>(null);
  const mountRegionHeading = useCallback((heading: HTMLHeadingElement | null) => {
    regionHeading.current = heading;
    heading?.focus();
  }, []);
  const regionListHeading = useRef<HTMLHeadingElement>(null);
  const regionBrowse = useRef<HTMLButtonElement>(null);
  const eventBrowse = useRef<HTMLButtonElement>(null);
  const personBrowse = useRef<HTMLButtonElement>(null);
  const routeBrowse = useRef<HTMLButtonElement>(null);
  const [routeVisibility, setRouteVisibility] = useState<boolean>();
  const showRoutes = routeVisibility ?? false;
  const [routeFocus, setRouteFocus] = useState<{ points: Position[] }>();
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const mountHistoryHeading = useCallback((heading: HTMLHeadingElement | null) => {
    historyHeading.current = heading;
    heading?.focus();
  }, []);
  const historyOrigin = useRef<HTMLElement | null>(null);
  const historyReturn = useRef<{ placeId?: string; regionId?: string } | null>(null);
  const focusOrigin = useRef<HTMLElement | null>(null);
  const mountDetailsHeading = useCallback((heading: HTMLHeadingElement | null) => {
    detailsHeading.current = heading;
    heading?.focus();
  }, []);
  const records = dataset?.collections.locations ?? noLocations;
  const settings = dataset?.collections.settings[0];
  const atlas = settings?.atlasDisplay;
  const calendar = calendarChoice ?? settings?.calendar ?? "hijri";
  const mode = modeChoice ?? settings?.timelineMode ?? "historical-progress";
  const year = useMemo(() => {
    const projected = anchor && historicalYearAtAnchor(anchor.day, calendar);
    return projected && validHistoricalYear(projected.year) ? projected : undefined;
  }, [anchor, calendar]);
  const filters = useMemo(() => ({ ...facets, era, year }), [facets, era, year]);
  const index = useMemo(() => dataset && timelineIndex(dataset.collections), [dataset]);
  const timeline = useMemo(() => index && deriveTimeline(index, filters, mode, calendar), [index, filters, mode, calendar]);
  const mapRoutes = useMemo(() => timeline ? (year ? timeline.routes : [...timeline.routes, ...timeline.undatedRoutes])
    .map(entry => entry.record) : [], [timeline, year]);
  const bounds = useMemo(() => index ? timelineBounds(index.dates, calendar) : undefined, [index, calendar]);
  const playback = useMemo(() => dataset && index ? createJourneyPlayback(dataset, index, calendar, mode, { ...facets, era },
    localEditor && localDemo) : undefined, [dataset, index, calendar, mode, facets, era, localEditor, localDemo]);
  useJourneyEnvironment(playback);
  const categories = useMemo(() => dataset ? [...new Set(dataset.collections.events.map(event => event.category))].sort() : [], [dataset]);
  const selected = records.find(record => record.id === selectedId);
  const selectedLocationInView = !!(selected && timeline?.locations.includes(selected));
  const labels = useMemo(() => dataset && mapLabels(dataset.collections.maps), [dataset]);
  const appearances = useMemo(() => dataset && rasterByMode(dataset), [dataset]);
  const regions = dataset?.collections.regions ?? noRegions;
  const regionStyles = dataset?.collections["label-styles"] ?? noLabelStyles;
  const matches = timeline?.regions ?? noRegionMatches;
  const regionData = useMemo(() => regionFeatures(matches, regionStyles), [matches, regionStyles]);
  const filteredRegion = matches.find(({ record }) => record.id === regionId);
  const selectedRegion = filteredRegion ?? (regionId ? matchingRegions(regions.filter(record => record.id === regionId), {})[0] : undefined);
  const regionGeometry = filteredRegion && displayRegionBoundary(filteredRegion.record);
  const listed = regionChoices === "all" ? matches : matches.filter(({ record }) => regionChoices?.includes(record.id));
  const links = index?.links;
  const historySelection = history.at(-1);
  const routeSelected = historySelection?.collection === "routes" ? historySelection.id : undefined;
  const eventSelected = historySelection?.collection === "events" ? historySelection.id : undefined;
  const highlightedEventId = eventSelected && !selected && !selectedRegion && timeline?.events.some(entry => entry.record.id === eventSelected)
    ? eventSelected : undefined;
  const placeHighlights = useMemo(() => highlightedEventId ? links?.placesByEvent.get(highlightedEventId)?.map(row => row.locationId)
    : undefined, [highlightedEventId, links]);
  const routeHighlights = useMemo(() => {
    if (routeSelected) return new Set([routeSelected]);
    return highlightedEventId ? new Set(links?.routesByEvent.get(highlightedEventId)?.map(row => row.routeId)) : undefined;
  }, [routeSelected, highlightedEventId, links]);
  const routeData = useMemo(() => dataset && (showRoutes || routeSelected) ? routeFeatures(dataset, mapRoutes, routeHighlights, index?.routes)
    : emptyRouteLines, [dataset, mapRoutes, routeSelected, showRoutes, routeHighlights, index]);
  const selectedRoutePoints = routeSelected ? routeData.features.filter(line => line.properties.routeId === routeSelected)
    .flatMap(line => line.geometry.coordinates as Position[]).filter(inLocationMap) : [];

  useEffect(() => {
    const request = new AbortController();
    void loadMapLibre().catch(() => {});
    void readStudioSnapshot("published", request.signal).then(snapshot => {
      if (!request.signal.aborted) {
        setDataset(snapshot.dataset);
        setSnapshotFailed(false);
        setLocalEditor(process.env.NODE_ENV === "development" && snapshot.writable);
      }
    }, () => {
      if (!request.signal.aborted) {
        setDataset(previous => previous ?? null);
        setSnapshotFailed(true);
      }
    });
    return () => request.abort();
  }, [snapshotAttempt]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !dataset || !terrainSettled) return;
    const timer = window.setTimeout(() => setPrepareOffline(true), 750);
    return () => window.clearTimeout(timer);
  }, [dataset, terrainSettled]);

  function choose(id: string, fromHistory = false) {
    playback?.pause();
    if (!selectedId) focusOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRegionId(undefined);
    setRegionChoices(undefined);
    if (!fromHistory) setHistory([]);
    setFocus(undefined);
    setSelectedId(id);
    requestAnimationFrame(() => detailsHeading.current?.focus({ preventScroll: false }));
  }

  function chooseRegion(ids: string[] | "all") {
    playback?.pause();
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
    if (linkedRegion && focusOrigin.current?.isConnected) requestAnimationFrame(() => focusOrigin.current?.focus());
    else regionBrowse.current?.focus();
    setLinkedRegion(false);
  }

  function close() {
    setSelectedId(undefined);
    if (historySelection) {
      requestAnimationFrame(() => historyHeading.current?.focus());
      return;
    }
    const origin = focusOrigin.current;
    if (origin?.isConnected) requestAnimationFrame(() => origin.focus());
    else document.querySelector<HTMLButtonElement>(".coordinates-bar [aria-expanded]")?.focus();
  }

  function focusHistory() {
    requestAnimationFrame(() => historyHeading.current?.focus({ preventScroll: false }));
  }

  function browse(collection: HistoryType, routeIds?: string[]) {
    playback?.pause();
    historyOrigin.current = collection === "events" ? eventBrowse.current : collection === "routes" ? routeBrowse.current : personBrowse.current;
    historyReturn.current = null;
    setSelectedId(undefined);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setHistory([{ collection, routeIds }, ...(routeIds?.length === 1 ? [{ collection, id: routeIds[0] }] : [])]);
    focusHistory();
  }

  function chooseHistory(next: HistorySelection) {
    playback?.pause();
    if (!history.length) {
      historyOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      historyReturn.current = { placeId: selected?.id, regionId: selectedRegion?.record.id };
    }
    setSelectedId(undefined);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setRouteFocus(undefined);
    setHistory(previous => [...previous.slice(-19), next]);
    focusHistory();
  }

  function resetMapFocus() {
    setFocus(undefined);
    setRouteFocus(undefined);
    setRegionFocus(undefined);
    setRegionChoices(previous => previous === "all" ? previous : undefined);
  }

  function changeRegionFilters(next: RegionFilters) {
    playback?.reset();
    setEra(next.era);
    if (!next.year) setAnchor(undefined);
    resetMapFocus();
  }

  function selectJourneyYear(next: HistoricalYear) {
    setAnchor(previous => playbackYearAnchor(previous, next));
    resetMapFocus();
  }

  const navigation: HistoryNavigation = {
    onChoose: chooseHistory,
    onPlace: id => choose(id, true),
    onRegion: id => {
      focusOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setRegionId(id);
      setLinkedRegion(true);
      requestAnimationFrame(() => regionHeading.current?.focus());
    },
  };
  const browsingDetails = !!(selected || selectedRegion || historySelection);
  const relatedTimeline = year || era || facets.personIds || facets.category || facets.routeConfidence ? timeline || undefined : undefined;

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
    requestAnimationFrame(() => (origin?.isConnected ? origin : historySelection?.collection === "characters" ? personBrowse.current :
      historySelection?.collection === "routes" ? routeBrowse.current : eventBrowse.current)?.focus());
  }

  const geometry = selected?.geometry;
  const locatable = geometry?.type === "Point" ? inLocationMap(geometry.coordinates)
    : geometry?.coordinates[0].some(inLocationMap);
  return <>
    <h1 id="map-title">{atlas?.title.ar ?? "معاينة الخريطة"}</h1>
    {atlas && <p className="map-location-alt" dir="ltr" lang="en">{atlas.title.en}</p>}
    {dataset && <RegionControls records={regions} matches={matches} filters={filters} onFilters={changeRegionFilters}
      timeline={<TimelineControls calendar={calendar} year={year} bounds={bounds} projected={!!year && anchor?.calendar !== calendar}
        mode={mode} facets={facets} categories={categories}
        onCalendar={value => { playback?.reset(); setCalendarChoice(value); resetMapFocus(); }}
        onYear={value => {
          playback?.reset();
          setAnchor(value === undefined ? undefined : { day: historicalYearAnchor({ year: value, calendar }), calendar });
          resetMapFocus();
        }}
        onMode={value => { playback?.reset(); setModeChoice(value); resetMapFocus(); }}
        onFacets={value => { playback?.reset(); setFacets(value); resetMapFocus(); }} />}
      language={regionLanguage} onLanguage={setRegionLanguage}
      onBrowse={() => chooseRegion("all")} browseRef={regionBrowse} />}
    {dataset && <div className="map-location-actions map-history-tools" role="group" aria-label="السجلات التاريخية">
      <button type="button" className="map-action" ref={eventBrowse} onClick={() => browse("events")}>تصفح الأحداث</button>
      <button type="button" className="map-action" ref={personBrowse} onClick={() => browse("characters")}>تصفح الشخصيات</button>
      <button type="button" className="map-action" ref={routeBrowse} onClick={() => browse("routes")}>تصفح المسارات</button>
    </div>}
    {playback && <JourneyControls playback={playback} year={year} onYear={selectJourneyYear} onStart={() => setRouteVisibility(previous => previous ?? true)}
      onFit={points => setRouteFocus({ points })}
      onPeople={personIds => { playback.reset(); setFacets(previous => ({ ...previous, personIds })); }}
      demo={localEditor ? { label: "وضع تجربة الرحلات على الخريطة المحلية", enabled: localDemo,
        onChange: enabled => { playback.reset(); setLocalDemo(enabled); } } : undefined}
      detailsOpen={browsingDetails || !!regionChoices} />}
    {snapshotFailed && <div className="map-feedback studio-status" data-kind="error">
      <p role="alert">تعذّر تحميل السجلات التاريخية.</p>
      <button type="button" className="map-action" onClick={() => {
        setSnapshotFailed(false);
        setSnapshotAttempt(attempt => attempt + 1);
      }}>إعادة تحميل السجلات</button>
    </div>}
    {dataset === undefined ? <div className="map-viewport map-loading"><p className="studio-status" data-kind="pending" role="status">جارٍ تحميل الخريطة…</p></div> :
    <MapWorkspace labels={labels ?? undefined} appearances={appearances ?? undefined} atlasCamera={atlas?.initialCamera}
      onTerrainSettled={settleTerrain}
      journeyStory={playback && <JourneyStorySlot playback={playback} hidden={browsingDetails || !!regionChoices}
        onEvent={event => chooseHistory({ collection: "events", id: event.id })} />}
      locationControl={{ active: false, records: timeline?.locations ?? noLocations, categoryRecords: records, styles: settings?.locationAppearance,
        aliases: dataset?.collections["location-names"], selectedId: selectedLocationInView ? selectedId : undefined,
        highlightedIds: placeHighlights, focus, onChoose: id => choose(id) }}
      regionControl={{ ...regionData, focus: regionFocus, language: regionLanguage, onChoose: chooseRegion }}
      routeControl={dataset ? { lines: routeData, playback, visible: showRoutes, onVisibility: setRouteVisibility,
        focus: routeFocus, onChoose: ids => browse("routes", ids) } : undefined} />}
    {prepareOffline && <Suspense><OfflineMapStatus /></Suspense>}
    {regionChoices && <section className="map-location-details" aria-label="اختيار إقليم تاريخي">
      <div className="map-location-actions">
        <h2 tabIndex={-1} ref={regionListHeading}>{regionChoices === "all" ? "اختيار إقليم تاريخي" : "أقاليم متداخلة"}</h2>
        <button type="button" className="map-action" onClick={closeRegion}>إغلاق قائمة الأقاليم</button>
      </div>
      <Suspense fallback={detailsLoading}><RegionList matches={listed} filters={filters} language={regionLanguage}
        onChoose={id => chooseRegion([id])} /></Suspense>
    </section>}
    {dataset && selectedRegion && <Suspense fallback={detailsLoading}>
      <RegionDetails match={selectedRegion} dataset={dataset} filters={filteredRegion ? filters : {}}
      language={regionLanguage} heading={mountRegionHeading} onClose={closeRegion} onFocusBoundary={regionGeometry ? () => {
        const polygons = regionGeometry.type === "Polygon" ? [regionGeometry.coordinates] : regionGeometry.coordinates;
        setRegionFocus({ points: polygons.flatMap(polygon => polygon[0]) });
        document.querySelector<HTMLElement>(".map-canvas canvas")?.focus();
      } : undefined}>
      {!filteredRegion && <p>هذا الإقليم خارج نتائج الفترة الحالية.</p>}
      {links && <Suspense><RelatedHistory collection="regions" id={selectedRegion.record.id} links={links}
        onChoose={chooseHistory} timeline={relatedTimeline} /></Suspense>}
    </RegionDetails></Suspense>}
    {dataset && selected && <Suspense fallback={detailsLoading}><LocationDetails record={selected} dataset={dataset} heading={mountDetailsHeading} onClose={close}
      onFocus={geometry && locatable && selectedLocationInView ? () => {
        setFocus({ kind: "historical", geometry });
        document.querySelector<HTMLElement>(".map-canvas canvas")?.focus();
      } : undefined}>
      {!selectedLocationInView && <p>هذا الموقع خارج نتائج العرض الحالي.</p>}
      {links && <Suspense><RelatedHistory collection="locations" id={selected.id} links={links} onChoose={chooseHistory} timeline={relatedTimeline}
        routes={mapRoutes.filter(route => index?.stopsByRoute.get(route.id)?.includes(selected.id))} /></Suspense>}
    </LocationDetails></Suspense>}
    {dataset && links && timeline && historySelection && !selected && !selectedRegion &&
      <Suspense fallback={detailsLoading}><HistoryPanel selection={historySelection}
      dataset={dataset} links={links} heading={mountHistoryHeading} onClose={closeHistory}
      timeline={timeline} hasYear={!!year} onFocusRoute={selectedRoutePoints.length ? () => {
        setRouteVisibility(true);
        setRouteFocus({ points: selectedRoutePoints });
        document.querySelector<HTMLElement>(".map-canvas canvas")?.focus();
      } : undefined}
      onBack={history.length > 1 ? () => { setHistory(previous => previous.slice(0, -1)); focusHistory(); } : undefined}
      navigation={navigation} /></Suspense>}
    {timeline && year && <p className="map-region-status" role="status">
      <bdi>{timelineYearText(year)}</bdi> · الأحداث {timeline.events.length} · المسارات {timeline.routes.length} · المواقع {timeline.locations.length}
    </p>}
    {playback && timeline && year && <JourneyTimelineCards playback={playback}>
      <TimelineEventCards events={timeline.events} year={year} onChoose={chooseHistory} hidden={browsingDetails || !!regionChoices} />
    </JourneyTimelineCards>}
    {timeline && <UndatedTimeline view={timeline} navigation={navigation} hidden={browsingDetails || !!regionChoices} />}
  </>;
}
