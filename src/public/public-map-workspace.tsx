"use client";

import { Calendar, Layers, Search, X } from "lucide-react";

import { Activity, lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { rasterByMode } from "../domain/appearance";
import { comparisonFragment, comparisonHash, comparisonIdsFromHash, comparisonLimit, comparisonRoster } from "../domain/character-comparison";
import { historicalYearAnchor, historicalYearAtAnchor, playbackYearAnchor, validHistoricalYear, type HistoricalAnchor,
  type HistoricalCalendar, type HistoricalYear } from "../domain/historical-year";
import type { StudioDataset } from "../domain/studio-data";
import type { HistoryLinks } from "../domain/history-links";
import { deriveTimeline, timelineBounds, timelineIndex, type TimelineFilters, type TimelineMode } from "../domain/timeline";
import type { PublishedReader } from "../services/studio/published-reader";
import { mapLabels } from "../services/studio/map-labels";
import { MapWorkspace, type MapLayoutParts } from "../map/map-workspace";
import type { LocationOverlay } from "../map/location-features";
import { inLocationMap } from "../map/location-layers";
import { displayRegionBoundary, matchingRegions, regionEras, type RegionMatch } from "../domain/regions";
import { RegionPeriodNotes } from "../map/region-controls";
import { regionFeatures } from "../map/region-features";
import type { HistoryNavigation, HistorySelection } from "./history-browser";
import type { ComparisonLink } from "../shared/character-comparison";
import { UndatedTimeline } from "./undated-timeline";
import { emptyRouteLines, routeFeatures } from "../map/route-features";
import { TimelineControls, TimelineEventCards, timelineYearText } from "../map/timeline-view";
import { JourneyControls, JourneyTimelineCards, useJourneyEnvironment } from "../map/journey-transport";
import { createJourneyPlayback, type JourneyPlayback } from "../map/journey-playback";
import { stableId, type Position } from "../domain/data-values";
import { loadMapLibre } from "../map/studio-map";
import { loadHistoryPanels, loadJourneyStory, loadLocationList, loadLocationPanels, loadRegionPanels } from "./load-public-panels";

const HistoryDirectory = lazy(() => loadHistoryPanels().then(module => ({ default: module.HistoryDirectory })));
const RouteDirectory = lazy(() => import("./route-browser.tsx").then(module => ({ default: module.RouteDirectory })));
const HistoryPanel = lazy(() => loadHistoryPanels().then(module => ({ default: module.HistoryPanel })));
const RelatedHistory = lazy(() => loadHistoryPanels().then(module => ({ default: module.RelatedHistory })));
const LocationHistory = lazy(() => loadHistoryPanels().then(module => ({ default: module.LocationHistory })));
const LocationList = lazy(() => loadLocationList().then(module => ({ default: module.LocationList })));
const LocationDetails = lazy(() => loadLocationPanels().then(module => ({ default: module.LocationDetails })));
const RegionDetails = lazy(() => loadRegionPanels().then(module => ({ default: module.RegionDetails })));
const RegionList = lazy(() => import("../map/region-list.tsx").then(module => ({ default: module.RegionList })));
const JourneyStory = lazy(() => loadJourneyStory().then(module => ({ default: module.JourneyStory })));
const OfflineMapStatus = lazy(() => import("./offline-map-status.tsx").then(module => ({ default: module.OfflineMapStatus })));
const detailsLoading = <p role="status">جارٍ تحميل التفاصيل…</p>;

const scopes = { locations: "المواقع", regions: "الأقاليم", events: "الأحداث", characters: "الشخصيات", routes: "المسارات" };
type DiscoveryScope = keyof typeof scopes;
const panelTitles = {
  discovery: "البحث في الأطلس", period: "الخط الزمني والأقاليم", settings: "إعدادات الخريطة",
  journey: "خيارات الرحلات", story: "قصة الرحلات",
};
type AtlasPanel = keyof typeof panelTitles;
type AtlasButtonEvent = MouseEvent<HTMLButtonElement>;
type HistoryReturn = { placeId?: string; regionId?: string; linkedRegion?: boolean; opener?: string };

const noLocations: StudioDataset["collections"]["locations"] = [];
const noRegions: StudioDataset["collections"]["regions"] = [];
const noLabelStyles: StudioDataset["collections"]["label-styles"] = [];
const noRegionMatches: RegionMatch[] = [];
const characterFragment = "#character=";
const familyFragment = "#family=";
const comparisonSelection = { collection: "characters", comparison: true } satisfies HistorySelection;

function replaceProfileLink(selection?: HistorySelection, roster?: readonly string[]) {
  const { hash, pathname, search } = window.location;
  const next = roster ? comparisonHash(roster) : selection?.collection === "characters" && selection.id
    ? (selection.family ? familyFragment : characterFragment) + selection.id : "";
  if (next !== hash && (next || [characterFragment, familyFragment, comparisonFragment].some(prefix => hash.startsWith(prefix)))) {
    window.history.replaceState(window.history.state, "", pathname + search + next);
  }
}

function profileFromLink() {
  const hash = window.location.hash;
  const family = hash.startsWith(familyFragment);
  if (!family && !hash.startsWith(characterFragment)) return undefined;
  const id = stableId.safeParse(hash.slice((family ? familyFragment : characterFragment).length));
  return { collection: "characters", id: id.success ? id.data : "", ...(family && { family: true }) } satisfies HistorySelection;
}

function useMapHistoryHighlights(dataset: StudioDataset | null | undefined, mapRoutes: Parameters<typeof routeFeatures>[1],
  links: HistoryLinks | undefined, offsetRoutes: Parameters<typeof routeFeatures>[3], showRoutes: boolean,
  routeId: string | undefined, eventId: string | undefined) {
  const placeHighlights = useMemo(() => eventId ? links?.placesByEvent.get(eventId)?.map(row => row.locationId)
    : undefined, [eventId, links]);
  const routeHighlights = useMemo(() => {
    if (routeId) return new Set([routeId]);
    return eventId ? new Set(links?.routesByEvent.get(eventId)?.map(row => row.routeId)) : undefined;
  }, [routeId, eventId, links]);
  const routeData = useMemo(() => dataset && (showRoutes || routeId) ? routeFeatures(dataset, mapRoutes, routeHighlights, offsetRoutes)
    : emptyRouteLines, [dataset, mapRoutes, routeId, showRoutes, routeHighlights, offsetRoutes]);
  return { placeHighlights, routeData };
}

function JourneyStorySlot({ playback, hidden, onEvent }: {
  playback: JourneyPlayback; hidden: boolean; onEvent: (event: StudioDataset["collections"]["events"][number]) => void;
}) {
  const active = useSyncExternalStore(playback.subscribe, () => !!playback.getSnapshot().cursor, () => false);
  return active ? <Suspense fallback={detailsLoading}><JourneyStory playback={playback} hidden={hidden} onEvent={onEvent} /></Suspense> : null;
}

export function PublicMapWorkspace({ reader, localDemoOrigin }: { reader: PublishedReader; localDemoOrigin?: string }) {
  const [publication, setPublication] = useState<Awaited<ReturnType<PublishedReader["readPublished"]>> | null>();
  const dataset = publication === null ? null : publication?.dataset;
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
  const [panel, setPanel] = useState<AtlasPanel>();
  const [scope, setScope] = useState<DiscoveryScope>("locations");
  const [discoveryUsed, setDiscoveryUsed] = useState(false);
  const [storyUsed, setStoryUsed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const panelOrigin = useRef<HTMLElement | null>(null);
  const directory = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [regionId, setRegionId] = useState<string>();
  const [linkedRegion, setLinkedRegion] = useState(false);
  const [regionChoices, setRegionChoices] = useState<string[] | "all">();
  const [regionFocus, setRegionFocus] = useState<{ points: Position[] }>();
  const [history, setHistory] = useState<HistorySelection[]>([]);
  const [rosterIds, setRosterIds] = useState<string[]>([]);
  const comparisonReturn = useRef<string>(null);
  const detailsHeading = useRef<HTMLHeadingElement>(null);
  const regionHeading = useRef<HTMLHeadingElement>(null);
  const mountRegionHeading = useCallback((heading: HTMLHeadingElement | null) => {
    regionHeading.current = heading;
    heading?.focus();
  }, []);
  const regionListHeading = useRef<HTMLHeadingElement>(null);
  const [routeVisibility, setRouteVisibility] = useState<boolean>();
  const showRoutes = routeVisibility ?? false;
  const [routeFocus, setRouteFocus] = useState<{ points: Position[] }>();
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const mountHistoryHeading = useCallback((heading: HTMLHeadingElement | null) => {
    historyHeading.current = heading;
    heading?.focus();
  }, []);
  const historyOrigin = useRef<HTMLElement | null>(null);
  const historyOriginPanel = useRef<AtlasPanel | undefined>(undefined);
  const historyReturns = useRef(new WeakMap<HistorySelection, HistoryReturn>());
  const placeReturn = useRef<string | undefined>(undefined);
  const regionReturn = useRef<string | undefined>(undefined);
  const profileReturn = useRef<string | undefined>(undefined);
  const focusOrigin = useRef<HTMLElement | null>(null);
  const regionOrigin = useRef<HTMLElement | null>(null);
  const detailOriginPanel = useRef<AtlasPanel | undefined>(undefined);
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
  const comparisonPeriod = useMemo(() => ({ year, mode, calendar }), [year, mode, calendar]);
  const index = useMemo(() => dataset && timelineIndex(dataset.collections), [dataset]);
  const timeline = useMemo(() => index && deriveTimeline(index, filters, mode, calendar), [index, filters, mode, calendar]);
  const directoryLocations = useMemo(() => {
    if (!timeline) return noLocations;
    const listed = new Map(timeline.locations.map(place => [place.id, place]));
    for (const place of timeline.undatedLocations) if (!place.geometry) listed.set(place.id, place);
    return [...listed.values()];
  }, [timeline]);
  const mapRoutes = useMemo(() => timeline ? (year ? timeline.routes : [...timeline.routes, ...timeline.undatedRoutes])
    .map(entry => entry.record) : [], [timeline, year]);
  const bounds = useMemo(() => index ? timelineBounds(index.dates, calendar) : undefined, [index, calendar]);
  const playback = useMemo(() => dataset && index ? createJourneyPlayback(dataset, index, calendar, mode, { ...facets, era },
    localEditor && localDemo) : undefined, [dataset, index, calendar, mode, facets, era, localEditor, localDemo]);
  useJourneyEnvironment(playback);
  const categories = useMemo(() => dataset ? [...new Set(dataset.collections.events.map(event => event.category))].sort() : [], [dataset]);
  const selected = records.find(record => record.id === selectedId);
  const selectedLocationInView = !!(selected && timeline?.locations.includes(selected));
  const selectedLocationUndated = !!(selected && timeline?.undatedLocations.includes(selected));
  const labels = useMemo(() => dataset && mapLabels(dataset.collections.maps), [dataset]);
  const appearances = useMemo(() => dataset && rasterByMode(dataset), [dataset]);
  const regions = dataset?.collections.regions ?? noRegions;
  const eras = useMemo(() => regionEras(regions), [regions]);
  const eraName = eras.find(([id]) => id === era)?.[1].ar ?? era;
  const regionStyles = dataset?.collections["label-styles"] ?? noLabelStyles;
  const matches = timeline?.regions ?? noRegionMatches;
  const regionData = useMemo(() => regionFeatures(matches, regionStyles), [matches, regionStyles]);
  const filteredRegion = matches.find(({ record }) => record.id === regionId);
  const selectedRegion = filteredRegion ?? (regionId ? matchingRegions(regions.filter(record => record.id === regionId), {})[0] : undefined);
  const regionGeometry = filteredRegion && displayRegionBoundary(filteredRegion.record);
  const listed = regionChoices === "all" ? matches : matches.filter(({ record }) => regionChoices?.includes(record.id));
  const links = index?.links;
  const historySelection = history.at(-1);
  const comparisonIndex = history.findIndex(entry => entry.comparison);
  let familyId: string | undefined;
  for (const entry of history) if (entry.family) familyId = entry.id;
  const missingProfile = !!links && historySelection?.collection === "characters" &&
    historySelection.id !== undefined && !links.people.has(historySelection.id);
  const { id: historyId, collection: historyCollection } = historySelection ?? {};
  const routeSelected = historyCollection === "routes" ? historyId : undefined;
  const eventSelected = historyCollection === "events" ? historyId : undefined;
  const highlightedEventId = eventSelected && !selected && !selectedRegion && timeline?.events.some(entry => entry.record.id === eventSelected)
    ? eventSelected : undefined;
  const { placeHighlights, routeData } = useMapHistoryHighlights(dataset, mapRoutes, links, index?.routes, showRoutes,
    routeSelected, highlightedEventId);
  const selectedRoutePoints = routeSelected ? routeData.features.filter(line => line.properties.routeId === routeSelected)
    .flatMap(line => line.geometry.coordinates as Position[]).filter(inLocationMap) : [];

  useEffect(() => {
    const request = new AbortController();
    void loadMapLibre().catch(() => {});
    void reader.readPublished(request.signal).then(snapshot => {
      if (!request.signal.aborted) {
        setPublication(snapshot);
        setSnapshotFailed(false);
        setLocalEditor(process.env.NODE_ENV === "development" && window.location.origin === localDemoOrigin);
      }
    }, () => {
      if (!request.signal.aborted) {
        setPublication(previous => previous ?? null);
        setSnapshotFailed(true);
      }
    });
    return () => request.abort();
  }, [reader, snapshotAttempt, localDemoOrigin]);

  useEffect(() => {
    function openHistoryLink() {
      const linkedIds = comparisonIdsFromHash(window.location.hash);
      const selection = linkedIds ? comparisonSelection : profileFromLink();
      if (!selection) return;
      if (linkedIds) setRosterIds(linkedIds);
      historyOrigin.current = null;
      historyOriginPanel.current = undefined;
      profileReturn.current = undefined;
      comparisonReturn.current = null;
      setScope("characters");
      setSelectedId(undefined);
      setRegionId(undefined);
      setRegionChoices(undefined);
      setHistory([selection]);
      setDiscoveryUsed(true);
      setPanel("discovery");
    }
    const frame = requestAnimationFrame(openHistoryLink);
    window.addEventListener("hashchange", openHistoryLink);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("hashchange", openHistoryLink); };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !dataset || !terrainSettled) return;
    const timer = window.setTimeout(() => setPrepareOffline(true), 750);
    return () => window.clearTimeout(timer);
  }, [dataset, terrainSettled]);

  function mapCanvas() {
    return stage.current?.querySelector<HTMLElement>("canvas.maplibregl-canvas");
  }

  function returnTo(element?: HTMLElement | null) {
    requestAnimationFrame(() => {
      const target = element?.isConnected && element.getClientRects().length ? element : mapCanvas();
      target?.focus({ preventScroll: true });
    });
  }

  function focusRecordOpener(key: string | undefined, fallback: React.RefObject<HTMLHeadingElement | null>) {
    requestAnimationFrame(() => {
      const matches = key ? stage.current?.querySelectorAll<HTMLElement>(`[data-atlas-record-link="${CSS.escape(key)}"]`) : undefined;
      const opener = matches && Array.from(matches).find(element => element.getClientRects().length);
      (opener || fallback.current)?.focus({ preventScroll: true });
    });
  }

  function activeOpener() {
    return document.activeElement instanceof HTMLElement ? document.activeElement.dataset.atlasRecordLink : undefined;
  }

  function closePanel() {
    setPanel(undefined);
    returnTo(panelOrigin.current);
  }

  function togglePanel(next: AtlasPanel, event: AtlasButtonEvent) {
    if (panel === next) {
      closePanel();
      return;
    }
    panelOrigin.current = event.currentTarget;
    if (next === "discovery") setDiscoveryUsed(true);
    if (next === "story") setStoryUsed(true);
    setPanel(next);
    requestAnimationFrame(() => {
      const search = next === "discovery" ? directory.current?.querySelector<HTMLInputElement>('input[type="search"]') : null;
      (search?.getClientRects().length ? search : panelHeading.current)?.focus({ preventScroll: true });
    });
  }

  function openDiscovery(next: DiscoveryScope, fromMap = true) {
    if (fromMap && panel !== "discovery") panelOrigin.current = mapCanvas() ?? null;
    setScope(next);
    setDiscoveryUsed(true);
    setPanel("discovery");
  }

  function chooseLocationChoices() {
    openDiscovery("locations");
    setSelectedId(undefined);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setHistory([]);
    replaceProfileLink();
  }

  function choose(id: string, fromHistory = false) {
    playback?.pause();
    const fromAnotherPanel = panel !== "discovery";
    if (!selectedId || fromAnotherPanel) focusOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    detailOriginPanel.current = fromHistory && fromAnotherPanel ? panel : undefined;
    placeReturn.current = fromHistory ? activeOpener() : undefined;
    if (fromAnotherPanel) openDiscovery("locations", !fromHistory);
    setRegionId(undefined);
    setLinkedRegion(false);
    setRegionChoices(undefined);
    if (!fromHistory || fromAnotherPanel) { setHistory([]); replaceProfileLink(); }
    setFocus(undefined);
    setSelectedId(id);
    requestAnimationFrame(() => detailsHeading.current?.focus());
  }

  function chooseRegion(ids: string[] | "all", fromList = false) {
    playback?.pause();
    if (!fromList) openDiscovery("regions");
    detailOriginPanel.current = undefined;
    setSelectedId(undefined);
    setHistory([]);
    replaceProfileLink();
    setLinkedRegion(false);
    if (!regionId) regionOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (ids !== "all" && ids.length === 1) {
      if (!fromList) setRegionChoices(undefined);
      setRegionId(ids[0]);
      requestAnimationFrame(() => regionHeading.current?.focus());
    } else {
      setRegionId(undefined);
      setRegionChoices(ids);
      requestAnimationFrame(() => regionListHeading.current?.focus());
    }
  }

  function closeRegion() {
    setRegionId(undefined);
    setLinkedRegion(false);
    if (linkedRegion && (selected || historySelection)) {
      focusRecordOpener(regionReturn.current, selected ? detailsHeading : historyHeading);
      return;
    }
    if (!regionId) setRegionChoices(undefined);
    if (detailOriginPanel.current) setPanel(detailOriginPanel.current);
    detailOriginPanel.current = undefined;
    returnTo(regionOrigin.current);
  }

  function close() {
    setSelectedId(undefined);
    if (historySelection) {
      if (historySelection.comparison) focusComparisonReturn();
      else focusRecordOpener(placeReturn.current, historyHeading);
      return;
    }
    if (detailOriginPanel.current) setPanel(detailOriginPanel.current);
    detailOriginPanel.current = undefined;
    returnTo(focusOrigin.current);
  }

  function focusHistory() {
    requestAnimationFrame(() => historyHeading.current?.focus());
  }

  function focusComparisonReturn() {
    const key = comparisonReturn.current;
    comparisonReturn.current = null;
    requestAnimationFrame(() => {
      const opener = key && stage.current?.querySelector<HTMLElement>(`[data-comparison-target="${CSS.escape(key)}"]`);
      (opener || historyHeading.current)?.focus();
    });
  }

  function updateRoster(ids: string[]) {
    setRosterIds(ids);
    replaceProfileLink(comparisonSelection, ids);
  }

  function openComparison(id?: string) {
    if (!dataset) return;
    const ids = comparisonRoster(dataset.collections.characters, rosterIds).people.map(person => person.id);
    if (id && !ids.includes(id) && ids.length < comparisonLimit) ids.push(id);
    if (comparisonIndex >= 0) {
      setHistory(history.slice(0, comparisonIndex + 1));
      setSelectedId(undefined);
      setRegionId(undefined);
      focusHistory();
    } else {
      chooseHistory(comparisonSelection);
    }
    updateRoster(ids);
  }

  function openComparisonRecord(collection: ComparisonLink, id: string) {
    comparisonReturn.current = collection + "/" + id;
    if (collection === "locations") choose(id, true);
    else chooseHistory({ collection, id });
  }

  function browseRoutes(routeIds: string[]) {
    playback?.pause();
    openDiscovery("routes");
    historyOrigin.current = mapCanvas() ?? null;
    historyOriginPanel.current = undefined;
    setSelectedId(undefined);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setHistory([{ collection: "routes", routeIds }, ...(routeIds.length === 1 ? [{ collection: "routes" as const, id: routeIds[0] }] : [])]);
    replaceProfileLink();
    focusHistory();
  }

  function chooseHistory(next: HistorySelection) {
    playback?.pause();
    const fromAnotherPanel = panel !== "discovery";
    if (!history.length || fromAnotherPanel || missingProfile) {
      historyOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      historyOriginPanel.current = fromAnotherPanel ? panel : undefined;
    }
    if (!fromAnotherPanel) historyReturns.current.set(next, {
      placeId: selected?.id, regionId: selectedRegion?.record.id, linkedRegion, opener: activeOpener(),
    });
    if (fromAnotherPanel) openDiscovery(next.collection, false);
    if (next.collection === "characters" && !next.comparison) {
      profileReturn.current = next.id;
      if (!historySelection && !selected && !selectedRegion) setScope("characters");
    }
    setSelectedId(undefined);
    setRegionId(undefined);
    setLinkedRegion(false);
    setRegionChoices(undefined);
    setRouteFocus(undefined);
    setHistory(previous => fromAnotherPanel || missingProfile ? [next] : [...previous.slice(-19), next]);
    replaceProfileLink(next, !fromAnotherPanel && !missingProfile && comparisonIndex >= 0
      ? comparisonRoster(dataset?.collections.characters ?? [], rosterIds).people.map(person => person.id) : undefined);
    focusHistory();
  }

  function resetMapFocus() {
    setFocus(undefined);
    setRouteFocus(undefined);
    setRegionFocus(undefined);
    setRegionChoices(previous => previous === "all" ? previous : undefined);
  }

  function resetPeriod() {
    playback?.reset();
    setEra(undefined);
    setAnchor(undefined);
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
      playback?.pause();
      regionReturn.current = activeOpener();
      regionOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const fromAnotherPanel = panel !== "discovery";
      detailOriginPanel.current = fromAnotherPanel ? panel : undefined;
      if (fromAnotherPanel) {
        openDiscovery("regions", false);
        setHistory([]);
        setSelectedId(undefined);
        setRegionChoices(undefined);
      }
      setRegionId(id);
      setLinkedRegion(!fromAnotherPanel);
      requestAnimationFrame(() => regionHeading.current?.focus());
    },
  };
  const browsingDetails = !!(selected || selectedRegion || historySelection && !missingProfile);
  const relatedTimeline = year || era || facets.personIds || facets.category || facets.routeConfidence || facets.sharedEventsOnly ? timeline || undefined : undefined;

  function restoreHistoryDetail(previous: HistoryReturn | undefined) {
    if (!previous?.placeId && !previous?.regionId) return false;
    setSelectedId(previous.placeId);
    setRegionId(previous.regionId);
    setLinkedRegion(!!previous.linkedRegion);
    focusRecordOpener(previous.opener, previous.regionId ? regionHeading : detailsHeading);
    return true;
  }

  function closeHistory() {
    if (history.length > 1) {
      backInHistory();
      return;
    }
    setHistory([]);
    replaceProfileLink();
    if (restoreHistoryDetail(historySelection && historyReturns.current.get(historySelection))) return;
    if (historyOriginPanel.current) setPanel(historyOriginPanel.current);
    historyOriginPanel.current = undefined;
    returnTo(historyOrigin.current ?? directory.current?.querySelector("input[type=search]"));
  }

  function backInHistory() {
    const next = history.slice(0, -1);
    setHistory(next);
    replaceProfileLink(next.at(-1), next.some(entry => entry.comparison)
      ? comparisonRoster(dataset?.collections.characters ?? [], rosterIds).people.map(person => person.id) : undefined);
    const previous = historySelection && historyReturns.current.get(historySelection);
    if (restoreHistoryDetail(previous)) return;
    if (next.at(-1)?.comparison) focusComparisonReturn();
    else if (previous?.opener) focusRecordOpener(previous.opener, historyHeading);
    else if (historySelection?.comparison && next.at(-1)?.id) {
      const origin = next.at(-1)?.family ? "family" : "profile";
      requestAnimationFrame(() => {
        (stage.current?.querySelector<HTMLElement>(`[data-comparison-opener="${origin}"]`) ?? historyHeading.current)?.focus({ preventScroll: true });
      });
    } else if (historySelection?.family || next.at(-1)?.family) {
      const selector = historySelection?.family ? "[data-family-opener]"
        : `[data-family-profile="${CSS.escape(historySelection?.id ?? "")}"]`;
      requestAnimationFrame(() => {
        (stage.current?.querySelector<HTMLElement>(selector) ?? historyHeading.current)?.focus({ preventScroll: true });
      });
    } else if (historySelection?.collection === "characters" && profileReturn.current) {
      const id = profileReturn.current;
      requestAnimationFrame(() => {
        const opener = stage.current?.querySelector<HTMLElement>(`.map-location-details [data-character-opener="${CSS.escape(id)}"]`);
        (opener ?? historyHeading.current)?.focus({ preventScroll: true });
      });
    } else focusHistory();
  }

  const showOnMap = useCallback(() => {
    setPanel(undefined);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".atlas-stage canvas.maplibregl-canvas")?.focus({ preventScroll: true }));
  }, []);

  const geometry = selected?.geometry;
  const locatable = geometry?.type === "Point" ? inLocationMap(geometry.coordinates)
    : geometry?.coordinates[0].some(inLocationMap);
  const journeyProps = {
    year, onYear: selectJourneyYear, onStart: () => setRouteVisibility(previous => previous ?? true),
    onFit: (points: Position[]) => setRouteFocus({ points }),
    onPeople: (personIds?: string[]) => { playback?.reset(); setFacets(previous => ({ ...previous, personIds,
      sharedEventsOnly: personIds && personIds.length < 2 ? false : previous.sharedEventsOnly })); },
    detailsOpen: panel === "discovery" && (browsingDetails || !!regionChoices),
    demo: localEditor ? { label: "وضع تجربة الرحلات على الخريطة المحلية", enabled: localDemo,
      onChange: (enabled: boolean) => { playback?.reset(); setLocalDemo(enabled); } } : undefined,
  };
  const selectScope = (next: DiscoveryScope) => {
    if (next === scope && !browsingDetails && !regionChoices) return;
    setScope(next);
    setSelectedId(undefined);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setHistory([]);
    replaceProfileLink();
  };

  const toolbar = <div className="atlas-toolbar">
    <div className="atlas-title"><h1 id="map-title">{atlas?.title.ar ?? "معاينة الخريطة"}</h1>
      {atlas && <p className="map-location-alt" dir="ltr" lang="en">{atlas.title.en}</p>}
    </div>
    <div className="atlas-tools" role="group" aria-label="أدوات الأطلس">
      <button type="button" className="map-action atlas-search" disabled={!dataset}
        aria-expanded={panel === "discovery"} aria-controls={panel === "discovery" ? panelId : undefined}
        onClick={event => togglePanel("discovery", event)}>
        <Search aria-hidden="true" /><span>البحث في الأطلس</span>
      </button>
      <button type="button" className="map-action atlas-period" disabled={!dataset}
        aria-label={"الخط الزمني والأقاليم · " + ([eraName, year && timelineYearText(year)].filter(Boolean).join(" · ") || "عرض بلا تاريخ")}
        aria-expanded={panel === "period"} aria-controls={panel === "period" ? panelId : undefined}
        onClick={event => togglePanel("period", event)}>
        <Calendar aria-hidden="true" /><span>{eraName && <bdi>{eraName}</bdi>}{eraName && year && " · "}
        {year && <bdi>{timelineYearText(year)}</bdi>}{!eraName && !year && "عرض بلا تاريخ"}</span>
      </button>
      <button type="button" className="map-action atlas-settings" disabled={dataset === undefined}
        aria-label="إعدادات الخريطة" title="إعدادات الخريطة"
        aria-expanded={panel === "settings"} aria-controls={panel === "settings" ? panelId : undefined}
        onClick={event => togglePanel("settings", event)}>
        <Layers aria-hidden="true" /><span>إعدادات الخريطة</span>
      </button>
    </div>
  </div>;

  const snapshotError = snapshotFailed && <div className="atlas-snapshot-error studio-status" data-kind="error">
    <p role="alert">تعذّر تحميل السجلات التاريخية.</p>
    <button type="button" className="map-action" onClick={() => {
      setSnapshotFailed(false);
      setSnapshotAttempt(attempt => attempt + 1);
    }}>إعادة تحميل السجلات</button>
  </div>;

  function layout({ viewport, status, settings, locationDirectory, locationChoices, clearLocationChoices }:
    Pick<MapLayoutParts, "viewport"> & Partial<Omit<MapLayoutParts, "viewport">>) {
    const inChoices = scope === "locations" && !!locationChoices;
    const details = browsingDetails || (scope === "regions" && !!regionChoices) || inChoices;
    return <>
      {toolbar}
      <div className="atlas-stage" ref={stage}>
        {viewport}
        <div className="atlas-map-status">{snapshotError}{status}</div>
        <section className="atlas-panel studio-panel" id={panelId} aria-labelledby={panelId + "-title"} hidden={!panel}
          data-comparison-open={panel === "discovery" && historySelection?.comparison && !selected && !selectedRegion || undefined}
          data-story-open={panel === "story" || undefined}
          data-history-open={panel === "discovery" && !!(selected || selectedRegion || eventSelected) || undefined}>
          <header className="atlas-panel-header">
            <h2 id={panelId + "-title"} ref={panelHeading} tabIndex={-1}>{panel && panelTitles[panel]}</h2>
            <button className="map-action studio-button-icon" type="button" onClick={closePanel} aria-label="إغلاق اللوحة" title="إغلاق اللوحة">
              <X aria-hidden="true" />
            </button>
          </header>
          {discoveryUsed && <div className="atlas-discovery" hidden={panel !== "discovery"}>
            <div className="atlas-scopes" role="group" aria-label="نوع السجل" hidden={details}>
              {(Object.keys(scopes) as DiscoveryScope[]).map(name => <button key={name} type="button" className="map-action"
                aria-pressed={scope === name} onClick={() => {
                  clearLocationChoices?.();
                  selectScope(name);
                }}>{scopes[name]}</button>)}
              {dataset && <button type="button" className="map-action" onClick={() => openComparison()}>مقارنة الشخصيات</button>}
            </div>
            <div className="atlas-panel-scroll" ref={directory} hidden={details}>
              {scope === "locations" && locationDirectory}
              {dataset && timeline && scope === "regions" && <Suspense fallback={detailsLoading}>
                <RegionList matches={matches} filters={filters} language={regionLanguage} onChoose={id => chooseRegion([id], true)} />
              </Suspense>}
              {dataset && timeline && (scope === "events" || scope === "characters") && <Suspense fallback={detailsLoading}>
                {missingProfile && <p role="status" className="studio-status">الشخصية المطلوبة غير متاحة في النسخة المنشورة.</p>}
                <HistoryDirectory key={scope} collection={scope} dataset={dataset} timeline={timeline} onChoose={chooseHistory}
                  sharedEvents={(facets.personIds?.length ?? dataset.collections.characters.length) >= 2 ? {
                    enabled: !!facets.sharedEventsOnly, onChange: value => {
                      playback?.pause(); setFacets(previous => ({ ...previous, sharedEventsOnly: value }));
                    },
                  } : undefined} />
              </Suspense>}
              {dataset && timeline && scope === "routes" && <Suspense fallback={detailsLoading}>
                <RouteDirectory dataset={dataset} timeline={timeline} hasYear={!!year} onChoose={chooseHistory} />
              </Suspense>}
            </div>
            <div className="atlas-panel-scroll" hidden={!details}>
              {inChoices && <div hidden={browsingDetails}>{locationChoices}</div>}
              {regionChoices && <section hidden={browsingDetails} className="map-location-details" aria-label="اختيار إقليم تاريخي">
                <div className="map-location-actions">
                  <h2 tabIndex={-1} ref={regionListHeading}>{regionChoices === "all" ? "اختيار إقليم تاريخي" : "أقاليم متداخلة"}</h2>
                  <button type="button" className="map-action" onClick={closeRegion}>إغلاق قائمة الأقاليم</button>
                </div>
                <Suspense fallback={detailsLoading}><RegionList matches={listed} filters={filters} language={regionLanguage}
                  onChoose={id => chooseRegion([id], true)} /></Suspense>
              </section>}
              {dataset && selectedRegion && <Suspense fallback={detailsLoading}>
                <RegionDetails match={selectedRegion} dataset={dataset} filters={filteredRegion ? filters : {}}
                language={regionLanguage} heading={mountRegionHeading} onClose={closeRegion} onFocusBoundary={regionGeometry ? () => {
                  const polygons = regionGeometry.type === "Polygon" ? [regionGeometry.coordinates] : regionGeometry.coordinates;
                  setRegionFocus({ points: polygons.flatMap(polygon => polygon[0]) });
                  showOnMap();
                } : undefined}>
                {!filteredRegion && <p>هذا الإقليم خارج نتائج الفترة الحالية.</p>}
                {links && <Suspense><RelatedHistory id={selectedRegion.record.id} links={links}
                  onChoose={chooseHistory} timeline={relatedTimeline} /></Suspense>}
              </RegionDetails></Suspense>}
              {dataset && selected && !selectedRegion && <Suspense fallback={detailsLoading}><LocationDetails record={selected} dataset={dataset} heading={mountDetailsHeading} onClose={close}
                onFocus={geometry && locatable && selectedLocationInView ? () => {
                  setFocus({ kind: "historical", geometry });
                  showOnMap();
                } : undefined}>
                {selectedLocationUndated ? <p>هذا الموقع غير مؤرّخ.</p> : !selectedLocationInView && <p>هذا الموقع خارج نتائج العرض الحالي.</p>}
                {links && <Suspense><LocationHistory id={selected.id} eventId={eventSelected} dataset={dataset} links={links} navigation={navigation} period={comparisonPeriod}
                  routes={mapRoutes.filter(route => index?.stopsByRoute.get(route.id)?.includes(selected.id))} /></Suspense>}
              </LocationDetails></Suspense>}
              {dataset && links && timeline && historySelection && !missingProfile && !selected && !selectedRegion &&
                <Suspense fallback={detailsLoading}><HistoryPanel selection={historySelection}
                dataset={dataset} links={links} heading={mountHistoryHeading} onClose={closeHistory}
                timeline={timeline} period={comparisonPeriod} onFocusRoute={selectedRoutePoints.length ? () => {
                  setRouteVisibility(true);
                  setRouteFocus({ points: selectedRoutePoints });
                  showOnMap();
                } : undefined}
                onBack={history.length > 1 ? backInHistory : undefined}
                onCompare={openComparison}
                comparison={comparisonIndex >= 0 && publication ? { ids: rosterIds, period: comparisonPeriod,
                  revision: publication.revision, onChange: updateRoster, onNavigate: openComparisonRecord } : undefined}
                familyId={familyId} navigation={navigation} /></Suspense>}
            </div>
          </div>}
          <div className="atlas-panel-scroll" hidden={panel !== "period"}>
            {dataset && <div className="map-region-form map-timeline-controls">
              <TimelineControls calendar={calendar} year={year} bounds={bounds} projected={!!year && anchor?.calendar !== calendar}
                mode={mode} facets={facets} categories={categories}
                eraControl={<label>العصر
                  <select value={era ?? ""} onChange={event => {
                    playback?.reset();
                    setEra(event.target.value || undefined);
                    resetMapFocus();
                  }}>
                    <option value="">جميع العصور</option>
                    {eras.map(([id, name]) => <option key={id} value={id}>{name.ar}</option>)}
                  </select>
                </label>}
                onOverview={resetPeriod}
                onCalendar={value => { playback?.reset(); setCalendarChoice(value); resetMapFocus(); }}
                onYear={value => {
                  playback?.reset();
                  setAnchor(value === undefined ? undefined : { day: historicalYearAnchor({ year: value, calendar }), calendar });
                  resetMapFocus();
                }}
                onMode={value => { playback?.reset(); setModeChoice(value); resetMapFocus(); }}
                onFacets={value => { playback?.reset(); setFacets(value); resetMapFocus(); }} />
            </div>}
            {timeline && <section className="atlas-period-results" aria-label="نتائج الفترة">
              <p className="map-region-status" role="status">
                {year ? <bdi>{timelineYearText(year)}</bdi> : eraName ? <bdi>{eraName}</bdi> : "عرض بلا تاريخ"}
                {" · "}الأحداث {timeline.events.length} · المسارات {mapRoutes.length} · المواقع {timeline.locations.length} · الأقاليم {matches.length}
              </p>
              <RegionPeriodNotes matches={matches} filters={filters} showPeriod={false} />
            </section>}
            {playback && timeline && year && <JourneyTimelineCards playback={playback}>
              <TimelineEventCards events={timeline.events} year={year} onChoose={id => chooseHistory({ collection: "events", id })} hidden={false} />
            </JourneyTimelineCards>}
            {timeline && <UndatedTimeline view={timeline} navigation={navigation} hidden={false} />}
          </div>
          <div className="atlas-panel-scroll" hidden={panel !== "settings"}>
            {settings}
            {dataset && <label className="atlas-region-language">لغة الأقاليم
              <select value={regionLanguage} onChange={event => setRegionLanguage(event.target.value === "en" ? "en" : "ar")}>
                <option value="ar">العربية</option><option value="en">English</option>
              </select>
            </label>}
            {prepareOffline && <Suspense><OfflineMapStatus /></Suspense>}
          </div>
          {panel === "journey" && playback && <div className="atlas-panel-scroll">
            <JourneyControls playback={playback} {...journeyProps} optionsOnly />
          </div>}
          {playback && storyUsed && <Activity mode={panel === "story" ? "visible" : "hidden"}>
            <div className="atlas-panel-scroll">
              <JourneyStorySlot playback={playback} hidden={panel !== "story"} onEvent={event => chooseHistory({ collection: "events", id: event.id })} />
            </div>
          </Activity>}
        </section>
      </div>
      <footer className="atlas-dock">
        {playback && <JourneyControls playback={playback} {...journeyProps} activePanel={panel} panelId={panelId}
          onOptions={event => togglePanel("journey", event)} onStory={event => togglePanel("story", event)} />}
        {!year && <p className="atlas-context">قد تمثّل الحدود المعروضة فترات مختلفة.</p>}
      </footer>
    </>;
  }

  return <div className="atlas" onKeyDown={event => {
    if (panel && event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      closePanel();
    }
  }}>
    {dataset === undefined ? layout({
      viewport: <div className="map-viewport map-loading"><p className="studio-status" data-kind="pending" role="status">جارٍ تحميل الخريطة…</p></div>,
    }) : <MapWorkspace labels={labels ?? undefined} appearances={appearances ?? undefined} atlasCamera={atlas?.initialCamera}
      onTerrainSettled={settleTerrain} layout={{ render: layout, onLocationChoices: chooseLocationChoices,
        renderLocationDirectory: props => <Suspense fallback={<p role="status">جارٍ تحميل المواقع…</p>}>
          <LocationList {...props} paginationFirst />
        </Suspense>,
        onCloseLocationChoices: () => requestAnimationFrame(() => {
          (directory.current?.querySelector<HTMLInputElement>('input[type="search"]') ?? panelHeading.current)?.focus({ preventScroll: true });
        }),
      }}
      locationControl={{ active: false, records: timeline?.locations ?? noLocations, directoryRecords: directoryLocations, categoryRecords: records, styles: settings?.locationAppearance,
        aliases: dataset?.collections["location-names"], selectedId: selectedLocationInView ? selectedId : undefined,
        highlightedIds: placeHighlights, focus, onChoose: id => choose(id) }}
      regionControl={{ ...regionData, focus: regionFocus, language: regionLanguage, onChoose: ids => chooseRegion(ids) }}
      routeControl={dataset ? { lines: routeData, playback, visible: showRoutes, onVisibility: setRouteVisibility,
        focus: routeFocus, onChoose: browseRoutes } : undefined} />}
  </div>;
}
