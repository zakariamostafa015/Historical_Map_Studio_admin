"use client";

import { BookOpen, Calendar, ChevronDown, Compass, Layers, Route, Search, UserRound, Users, X } from "lucide-react";

import { Activity, lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { rasterByMode } from "../domain/appearance";
import { comparisonLimit, comparisonRoster } from "../domain/character-comparison";
import { historicalDateYears, historicalYearAnchor, historicalYearAtAnchor, matchingHistoricalYear, playbackYearAnchor, validHistoricalYear, type HistoricalAnchor,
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
import type { HistoricalDate, Position } from "../domain/data-values";
import { buildDiscoveryIndex, discoveryEntry, initialDiscoverySearch, type DiscoveryKind, type DiscoveryResult, type DiscoveryTarget } from "../domain/discovery";
import { loadMapLibre } from "../map/studio-map";
import { HistoricalEvidence, HistoricalEvidenceScope } from "../shared/historical-evidence";
import { loadDiscoverySearch, loadHistoryPanels, loadJourneyStory, loadLocationList, loadLocationPanels,
  loadRegionList, loadRegionPanels, loadRouteDirectory } from "./load-public-panels";
import { atlasHash, guideHash, parseAtlasHash, type AtlasLink } from "./atlas-links";
import { atlasPreferenceKey, decodeAtlasContinuation, type AtlasContinuation, type AtlasView } from "./atlas-continuation";
import { atlasDiscoveryPath } from "../domain/atlas-discovery-path";
import { paternalLine } from "../domain/genealogy";
import { projectHome, type FeaturedHomeItem } from "../domain/home-curation";
import { publicationStatus } from "../domain/review-recovery";
import { HomeFeatures, HomeVisual } from "../shared/home-features";
import { journeyTracks } from "../domain/journey";
import { useAtlasHistory } from "./use-atlas-history";
import { discoveryPeriods } from "../domain/historical-period";
import { eventPlaceStatus, participantSummary, periodEventCounts } from "../domain/event-time";
import { approximateHistoricalName, resolveHistoricalName } from "../domain/historical-names";
import { categoryName, locationAccuracy } from "../map/location-presentation";
import { LocationSymbol } from "../map/location-symbol";
import { OfflineBanner } from "./offline-banner";

const HistoryDirectory = lazy(() => loadHistoryPanels().then(module => ({ default: module.HistoryDirectory })));
const CharacterDirectory = lazy(() => loadHistoryPanels().then(module => ({ default: module.CharacterDirectory })));
const RouteDirectory = lazy(() => loadRouteDirectory().then(module => ({ default: module.RouteDirectory })));
const HistoryPanel = lazy(() => loadHistoryPanels().then(module => ({ default: module.HistoryPanel })));
const RelatedHistory = lazy(() => loadHistoryPanels().then(module => ({ default: module.RelatedHistory })));
const LocationHistory = lazy(() => loadHistoryPanels().then(module => ({ default: module.LocationHistory })));
const LocationList = lazy(() => loadLocationList().then(module => ({ default: module.LocationList })));
const LocationDetails = lazy(() => loadLocationPanels().then(module => ({ default: module.LocationDetails })));
const RegionDetails = lazy(() => loadRegionPanels().then(module => ({ default: module.RegionDetails })));
const RegionList = lazy(() => loadRegionList().then(module => ({ default: module.RegionList })));
const JourneyStory = lazy(() => loadJourneyStory().then(module => ({ default: module.JourneyStory })));
const OfflineMapStatus = lazy(() => import("./offline-map-status.tsx").then(module => ({ default: module.OfflineMapStatus })));
const DiscoverySearch = lazy(() => loadDiscoverySearch().then(module => ({ default: module.DiscoverySearch })));
const detailsLoading = <p role="status">جارٍ تحميل التفاصيل…</p>;

const scopes = { locations: "المواقع", regions: "الأقاليم", events: "الأحداث", characters: "الشخصيات", routes: "المسارات" };
type DiscoveryScope = keyof typeof scopes;
const panelTitles = {
  home: "اكتشف التاريخ الإسلامي", guide: "خطوات الاستكشاف", discovery: "البحث في الأطلس", period: "الخط الزمني والأقاليم", settings: "إعدادات الخريطة",
  journey: "خيارات الرحلات", story: "قصة الرحلات", unlocated: "مواقع بلا إحداثيات",
};
type AtlasPanel = keyof typeof panelTitles;
type AtlasButtonEvent = MouseEvent<HTMLButtonElement>;
type HistoryReturn = { placeId?: string; regionId?: string; linkedRegion?: boolean; opener?: string };

const noLocations: StudioDataset["collections"]["locations"] = [];
const noRegions: StudioDataset["collections"]["regions"] = [];
const noLabelStyles: StudioDataset["collections"]["label-styles"] = [];
const noRegionMatches: RegionMatch[] = [];
const comparisonSelection = { collection: "characters", comparison: true } satisfies HistorySelection;
const scopeForTarget = {
  place: "locations", region: "regions", period: "regions", family: "characters", character: "characters", event: "events", journey: "routes",
} as const satisfies Record<DiscoveryKind, DiscoveryScope>;
const focusAttributes = ["data-discovery-focus", "data-atlas-record-link", "data-comparison-target", "data-comparison-opener",
  "data-family-profile", "data-family-opener", "data-character-opener"];

function historyTarget(selection?: HistorySelection): DiscoveryTarget | undefined {
  if (!selection?.id) return;
  const kind = selection.collection === "events" ? "event" : selection.collection === "routes" ? "journey" : selection.family ? "family" : "character";
  return { kind, id: selection.id, claim: selection.claim };
}

function evidenceTarget(target: DiscoveryTarget): DiscoveryTarget {
  return target.kind === "family" && !target.claim ? { kind: "character", id: target.id } : target;
}

function miniCitationIds(dataset: StudioDataset, target: DiscoveryTarget) {
  return target.kind === "character" || target.kind === "family"
    ? paternalLine(dataset, target.id).flatMap(person => person.citationIds) : [];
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
  const [placePeek, setPlacePeek] = useState(false);
  const [focus, setFocus] = useState<LocationOverlay>();
  const [era, setEra] = useState<string>();
  const [facets, setFacets] = useState<Omit<TimelineFilters, "year" | "era">>({});
  const [calendarChoice, setCalendarChoice] = useState<HistoricalCalendar>();
  const [anchor, setAnchor] = useState<HistoricalAnchor>();
  const [modeChoice, setModeChoice] = useState<TimelineMode>();
  const [regionLanguage, setRegionLanguage] = useState<"ar" | "en">("ar");
  const [panel, setPanel] = useState<AtlasPanel>();
  const [scope, setScope] = useState<DiscoveryScope>("locations");
  const [discoverySearch, setDiscoverySearch] = useState(initialDiscoverySearch);
  const [charactersWithoutMap, setCharactersWithoutMap] = useState(false);
  const [continuation, setContinuation] = useState<AtlasContinuation>();
  const [continuationNotice, setContinuationNotice] = useState("");
  const [guidePosition, setGuidePosition] = useState(0);
  const [guideId, setGuideId] = useState<string>();
  const [discoveryFocus, setDiscoveryFocus] = useState<{ points: Position[] }>();
  const cameraView = useRef<AtlasView | undefined>(undefined);
  const [restoreViewport, setRestoreViewport] = useState<AtlasView>();
  const recordViewport = useCallback((view: AtlasView) => { cameraView.current = view; }, []);
  const [resultsOnly, setResultsOnly] = useState(false);
  const [periodDetail, setPeriodDetail] = useState(false);
  const [citation, setCitation] = useState<string>();
  const [unavailable, setUnavailable] = useState<DiscoveryKind>();
  const [discoveryUsed, setDiscoveryUsed] = useState(false);
  const [storyUsed, setStoryUsed] = useState(false);
  const detailsIndex = useMemo(() => publication && discoveryUsed && buildDiscoveryIndex({ dataset: publication.dataset,
    revision: publication.revision, scope: "published" }), [publication, discoveryUsed]);
  const stage = useRef<HTMLDivElement>(null);
  const panelElement = useRef<HTMLElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const panelOrigin = useRef<HTMLElement | null>(null);
  const directory = useRef<HTMLDivElement>(null);
  const searchNeedsFocus = useRef(false);
  const mountDiscoveryInput = useCallback((input: HTMLInputElement | null) => {
    if (!input || !searchNeedsFocus.current || !input.getClientRects().length) return;
    searchNeedsFocus.current = false;
    input.focus({ preventScroll: true });
  }, []);
  const detailScroll = useRef<HTMLDivElement>(null);
  const evidenceHeading = useRef<HTMLHeadingElement>(null);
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
  const activePeriod = discoveryPeriods.find(item => item.id === facets.period);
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
  const periodCounts = useMemo(() => dataset ? periodEventCounts(dataset.collections.events) : undefined, [dataset]);
  const selected = records.find(record => record.id === selectedId);
  const locationNames = useMemo(() => {
    const byPlace = new Map<string, Array<{ name: { ar: string }; validDuring: HistoricalDate;
      citationIds: string[] }>>();
    for (const alias of dataset?.collections["location-names"] ?? []) {
      if (alias.language !== "ar") continue;
      const names = byPlace.get(alias.locationId) ?? [];
      names.push({ name: { ar: alias.name }, validDuring: alias.validDuring, citationIds: alias.citationIds });
      byPlace.set(alias.locationId, names);
    }
    return byPlace;
  }, [dataset]);
  const selectedHistoricalName = selected && resolveHistoricalName(selected.name, locationNames.get(selected.id) ?? [], year);
  const mapLocations = useMemo(() => (timeline?.locations ?? noLocations).map(record => {
    const { selected } = resolveHistoricalName(record.name, locationNames.get(record.id) ?? [], year);
    return selected ? { ...record, name: { ...record.name, ar: selected.alternate.name.ar } } : record;
  }), [timeline, locationNames, year]);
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
  const featured = useMemo(() => dataset?.schemaVersion === 7 ? projectHome(dataset).items : [], [dataset]);
  const selectedArtwork = featured.find(item => item.kind === "record" && item.target.kind === "place" && item.target.id === selectedId)?.artwork;
  const curatedGuides = featured.filter(item => item.kind === "path");
  const derivedGuide = useMemo(() => dataset && dataset.schemaVersion < 7 && links ? atlasDiscoveryPath(dataset, links) : undefined, [dataset, links]);
  const guide = curatedGuides.find(item => item.id === guideId) ?? (derivedGuide?.id === guideId ? derivedGuide : undefined);
  const guideStep = guide?.steps[guidePosition];
  const guideRoute = guideStep?.target.kind === "journey" ? dataset?.collections.routes.find(row => row.id === guideStep.target.id) : undefined;
  const guidePlace = panel === "guide" && guideStep?.locationId ? links?.places.get(guideStep.locationId) : undefined;
  const guideYear = useMemo(() => {
    if (panel !== "guide" || !dataset || !guideRoute) return;
    const track = journeyTracks(dataset.collections).get(guideRoute.id);
    const years = historicalDateYears(guideRoute.date, calendar);
    if (years && track?.stages.some(stage => stage.kind === "draw" || stage.kind === "stop")) return years.first;
  }, [calendar, dataset, guideRoute, panel]);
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

  const mapMounted = dataset !== undefined;
  useEffect(() => {
    const request = new AbortController();
    void loadMapLibre().catch(() => {});
    void reader.readPublished(request.signal).then(snapshot => {
      if (!request.signal.aborted) {
        setPublication(snapshot);
        setSnapshotFailed(false);
        setLocalEditor(process.env.NODE_ENV === "development" && window.location.origin === localDemoOrigin);
        try {
          setContinuation(decodeAtlasContinuation(window.localStorage.getItem(atlasPreferenceKey)));
        } catch { /* Local storage may be disabled. */ }
      }
    }, () => {
      if (!request.signal.aborted) {
        setPublication(previous => previous ?? null);
        setSnapshotFailed(true);
      }
    });
    return () => request.abort();
  }, [reader, snapshotAttempt, localDemoOrigin]);

  // Reconnecting re-reads the publication; a failed refresh keeps the
  // last publication on screen and says so instead of blanking it.
  useEffect(() => {
    const refresh = () => setSnapshotAttempt(attempt => attempt + 1);
    window.addEventListener("online", refresh);
    return () => window.removeEventListener("online", refresh);
  }, []);

  const address = useAtlasHistory(!!publication, captureNavigation, restoreNavigation, resolveAtlasLink);

  function captureNavigation() {
    const opener = document.activeElement instanceof HTMLElement && stage.current?.contains(document.activeElement) ? document.activeElement : null;
    const attribute = focusAttributes.find(name => opener?.hasAttribute(name));
    const selector = attribute && opener ? `[${attribute}="${CSS.escape(opener.getAttribute(attribute) ?? "")}"]` : undefined;
    const more = stage.current?.querySelector<HTMLDetailsElement>(".atlas-home-more");
    return { history, scope, panel, selectedId, placePeek, regionId, regionChoices, linkedRegion, periodDetail, unavailable, citation, resultsOnly,
      rosterIds, anchor, calendarChoice, modeChoice, era, facets, discoverySearch, charactersWithoutMap, opener, selector, revision: publication?.revision,
      camera: cameraView.current, guidePosition, guideId,
      moreOpen: more?.open, homeScroll: more?.parentElement?.scrollTop,
      miniOpen: Array.from(stage.current?.querySelectorAll<HTMLDetailsElement>("[data-mini-genealogy][open]") ?? [])
        .filter(element => element.getClientRects().length).map(element => element.dataset.miniGenealogy),
      resultsScroll: directory.current?.scrollTop, detailsScroll: detailScroll.current?.scrollTop };
  }

  function restoreNavigation(previous: ReturnType<typeof captureNavigation>) {
    playback?.pause();
    setHistory(previous.history);
    setPanel(previous.panel);
    setScope(previous.scope);
    setSelectedId(previous.selectedId);
    setPlacePeek(previous.placePeek);
    setRegionId(previous.regionId);
    setRegionChoices(previous.regionChoices);
    setLinkedRegion(previous.linkedRegion);
    setPeriodDetail(previous.periodDetail);
    setUnavailable(previous.unavailable);
    setCitation(previous.citation);
    if (previous.history.some(record => record.comparison)) setRosterIds(previous.rosterIds);
    setAnchor(previous.anchor);
    setCalendarChoice(previous.calendarChoice);
    setModeChoice(previous.modeChoice);
    setEra(previous.era);
    setFacets(previous.facets);
    setDiscoverySearch(previous.discoverySearch);
    setCharactersWithoutMap(previous.charactersWithoutMap);
    setResultsOnly(previous.resultsOnly);
    setFocus(undefined);
    setRouteFocus(undefined);
    setRegionFocus(undefined);
    setDiscoveryFocus(undefined);
    setGuidePosition(previous.guidePosition);
    setGuideId(previous.guideId);
    setRestoreViewport(previous.camera && { ...previous.camera });
    if (previous.panel === "discovery") setDiscoveryUsed(true);
    if (previous.revision !== publication?.revision) resolveAtlasLink(window.location.hash);
    requestAnimationFrame(() => {
      const more = stage.current?.querySelector<HTMLDetailsElement>(".atlas-home-more");
      if (more && previous.panel === "home") {
        more.open = previous.moreOpen ?? false;
        if (more.parentElement) more.parentElement.scrollTop = previous.homeScroll ?? 0;
      }
      for (const disclosure of stage.current?.querySelectorAll<HTMLDetailsElement>("[data-mini-genealogy]") ?? []) {
        if (disclosure.getClientRects().length) disclosure.open = previous.miniOpen.includes(disclosure.dataset.miniGenealogy);
      }
      if (directory.current) directory.current.scrollTop = previous.resultsScroll ?? 0;
      if (detailScroll.current) detailScroll.current.scrollTop = previous.detailsScroll ?? 0;
      const visible = (element: HTMLElement | null) => element?.isConnected && element.getClientRects().length;
      const matches = previous.selector && stage.current?.querySelectorAll<HTMLElement>(previous.selector);
      const opener = visible(previous.opener) ? previous.opener : matches ? Array.from(matches).find(visible) : undefined;
      const heading = previous.citation ? evidenceHeading.current : previous.selectedId ? detailsHeading.current
        : previous.regionId ? regionHeading.current : previous.history.length ? historyHeading.current : undefined;
      const target = opener ?? (previous.panel === "discovery" ? heading ?? directory.current?.querySelector<HTMLElement>("input[type=search]")
        : previous.panel ? panelHeading.current : mapCanvas() ?? document.querySelector<HTMLElement>(".atlas-search"));
      target?.focus({ preventScroll: true });
    });
  }

  function clearRecord() {
    setSelectedId(undefined);
    setPlacePeek(false);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setLinkedRegion(false);
    setPeriodDetail(false);
    setHistory([]);
    setCitation(undefined);
    setUnavailable(undefined);
    setResultsOnly(false);
  }

  function resolveAtlasLink(hash: string) {
    if (hash === "#atlas") {
      clearRecord();
      setPanel(undefined);
      return;
    }
    const parsed = parseAtlasHash(hash);
    if (!parsed || !publication) {
      if (!hash) { clearRecord(); setPanel("home"); }
      return;
    }
    clearRecord();
    playback?.pause();
    if ("guide" in parsed) {
      const requested = parsed.guide;
      const path = requested && curatedGuides.find(item => item.id === requested.id);
      const step = requested?.stepId && path ? path.steps.findIndex(row => row.id === requested.stepId) : 0;
      setPanel("guide");
      setGuideId(path?.id);
      if (path) focusGuideStep(Math.max(step, 0), path.steps[Math.max(step, 0)]);
      return;
    }
    if ("roster" in parsed) {
      openDiscovery("characters", false);
      setRosterIds(parsed.roster);
      setHistory([comparisonSelection]);
      return;
    }
    const kind = "unavailable" in parsed ? parsed.unavailable : parsed.target.kind;
    openDiscovery(scopeForTarget[kind], false);
    if ("unavailable" in parsed) { setUnavailable(kind); return; }
    const { target } = parsed;
    const index = detailsIndex || buildDiscoveryIndex({ dataset: publication.dataset, revision: publication.revision, scope: "published" });
    const entry = discoveryEntry(index, evidenceTarget(target));
    if (!entry || (target.citation && ((!entry.citations.has(target.citation) &&
      !miniCitationIds(publication.dataset, target).includes(target.citation)) ||
      !publication.dataset.collections.citations.some(row => row.id === target.citation)))) {
      setUnavailable(kind);
      return;
    }
    selectLinkedTarget(target);
  }

  function selectLinkedTarget(target: AtlasLink) {
    if (target.kind === "place") setSelectedId(target.id);
    else if (target.kind === "region" || target.kind === "period") {
      setRegionId(target.id);
      setPeriodDetail(target.kind === "period");
    } else setHistory([{ collection: scopeForTarget[target.kind], id: target.id,
      ...(target.kind === "family" && { family: true, claim: target.claim }) }]);
    setCitation(target.citation);
  }

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !dataset || !terrainSettled) return;
    const timer = window.setTimeout(() => setPrepareOffline(true), 750);
    return () => window.clearTimeout(timer);
  }, [dataset, terrainSettled]);

  useEffect(() => {
    const surface = stage.current;
    const sheet = panelElement.current;
    if (!surface || !sheet) return;
    const observer = new ResizeObserver(() => surface.style.setProperty("--atlas-sheet-size", `${sheet.offsetHeight}px`));
    observer.observe(sheet);
    return () => observer.disconnect();
  }, [mapMounted]);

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
    searchNeedsFocus.current = false;
    setPanel(undefined);
    returnTo(panelOrigin.current);
  }

  function togglePanel(next: AtlasPanel, event: AtlasButtonEvent) {
    if (panel === next) {
      closePanel();
      return;
    }
    panelOrigin.current = event.currentTarget;
    if (next === "discovery") {
      searchNeedsFocus.current = !browsingDetails || resultsOnly;
      setDiscoveryUsed(true);
    } else searchNeedsFocus.current = false;
    if (next === "story") setStoryUsed(true);
    setPanel(next);
    requestAnimationFrame(() => {
      const search = next === "discovery" ? directory.current?.querySelector<HTMLInputElement>("[data-discovery-focus=search]") : null;
      if (search?.getClientRects().length) mountDiscoveryInput(search);
      else panelHeading.current?.focus({ preventScroll: true });
    });
  }

  function openDiscovery(next: DiscoveryScope, fromMap = true) {
    if (fromMap && panel !== "discovery") panelOrigin.current = mapCanvas() ?? null;
    setScope(next);
    setDiscoveryUsed(true);
    setPanel("discovery");
  }

  function findFromHome(kind?: DiscoveryKind) {
    address.visit("", true);
    clearRecord();
    setDiscoverySearch({ ...initialDiscoverySearch, kind });
    setCharactersWithoutMap(false);
    searchNeedsFocus.current = !kind;
    openDiscovery(kind ? scopeForTarget[kind] : "locations", false);
    requestAnimationFrame(() => {
      const field = directory.current?.querySelector<HTMLInputElement>("[data-discovery-focus=search]");
      if (kind || !field) panelHeading.current?.focus({ preventScroll: true });
      else mountDiscoveryInput(field);
    });
  }

  function rememberAtlas() {
    const candidate = decodeAtlasContinuation(JSON.stringify({
      version: 1, fragment: parseAtlasHash(window.location.hash) ? window.location.hash : "",
      query: discoverySearch.query, kind: discoverySearch.kind, period: discoverySearch.period,
      year, camera: cameraView.current,
      guide: panel === "guide" && guide && guideStep ? { id: guide.id, stepId: guideStep.id } : undefined,
    }));
    if (!candidate) return;
    try {
      window.localStorage.setItem(atlasPreferenceKey, JSON.stringify(candidate));
      setContinuation(candidate);
      setContinuationNotice("حُفظ سياق الاستكشاف على هذا الجهاز.");
    } catch { setContinuationNotice("لا يمكن الحفظ على هذا الجهاز."); }
  }

  function resumeAtlas() {
    if (!continuation || !publication) return;
    const savedGuide = continuation.guide;
    const resolvedGuide = savedGuide && (curatedGuides.find(item => item.id === savedGuide.id)
      ?? (derivedGuide?.id === savedGuide.id ? derivedGuide : undefined));
    const savedStep = savedGuide && resolvedGuide ? resolvedGuide.steps.findIndex(step => step.id === savedGuide.stepId) : -1;
    if (savedGuide && savedStep < 0) {
      setContinuationNotice("خطوة الاستكشاف المحفوظة غير متاحة في النسخة الحالية.");
      return;
    }
    const parsed = parseAtlasHash(continuation.fragment);
    if (parsed && !("guide" in parsed)) {
      const records = detailsIndex || buildDiscoveryIndex({ dataset: publication.dataset, revision: publication.revision, scope: "published" });
      const target = "target" in parsed && parsed.target;
      const entry = target && discoveryEntry(records, evidenceTarget(target));
      if (!target || !entry || (target.citation && ((!entry.citations.has(target.citation) &&
        !miniCitationIds(publication.dataset, target).includes(target.citation))
        || !publication.dataset.collections.citations.some(row => row.id === target.citation)))) {
        setContinuationNotice("السياق المحفوظ غير متاح في النسخة المنشورة الحالية.");
        return;
      }
    } else if (parsed && (!savedGuide || parsed.guide?.id !== savedGuide.id)) {
      setContinuationNotice("مسار الاستكشاف المحفوظ غير متاح في النسخة الحالية.");
      return;
    }
    address.visit(continuation.fragment || "#atlas", true);
    playback?.pause();
    if (continuation.year) {
      setCalendarChoice(continuation.year.calendar);
      setAnchor({ day: historicalYearAnchor(continuation.year), calendar: continuation.year.calendar });
    }
    setDiscoverySearch({ ...initialDiscoverySearch, query: continuation.query, kind: continuation.kind, period: continuation.period });
    setRestoreViewport(continuation.camera && { ...continuation.camera });
    setContinuationNotice("");
    if (savedGuide && resolvedGuide) {
      setPanel("guide");
      setGuideId(savedGuide.id);
      setGuidePosition(savedStep);
      if (!continuation.camera) focusGuideStep(savedStep, resolvedGuide.steps[savedStep]);
      requestAnimationFrame(() => panelHeading.current?.focus({ preventScroll: true }));
    } else if (continuation.fragment) resolveAtlasLink(continuation.fragment);
    else if (continuation.query || continuation.kind || continuation.period) openDiscovery("locations", false);
    else closePanel();
  }

  function focusGuideStep(position: number, step = guide?.steps[position]) {
    if (!step) return;
    setGuidePosition(position);
    const place = step.locationId && links?.places.get(step.locationId);
    const geometry = place && place.accuracy !== "disputed" && place.accuracy !== "unknown" && place.geometry;
    const points = geometry ? (geometry.type === "Point" ? [geometry.coordinates] : geometry.coordinates[0]).filter(inLocationMap) : [];
    setDiscoveryFocus(points.length ? { points } : undefined);
    requestAnimationFrame(() => panelHeading.current?.focus({ preventScroll: true }));
  }

  function openGuide(item: typeof guide) {
    if (!item) return;
    address.visit("artwork" in item ? guideHash(item.id, item.steps[0].id) : "", true);
    clearRecord();
    playback?.pause();
    setPanel("guide");
    setGuideId(item.id);
    focusGuideStep(0, item.steps[0]);
  }

  function chooseFeatured(item: FeaturedHomeItem) {
    if (item.kind === "path") openGuide(item);
    else chooseDiscovery({ target: item.target });
  }

  function advanceGuide(position: number) {
    const step = guide?.steps[position];
    if (!guide || !step) return;
    if ("artwork" in guide) address.visit(guideHash(guide.id, step.id));
    focusGuideStep(position, step);
  }

  function openGuideRecord() {
    if (guideStep) chooseDiscovery({ target: guideStep.target });
  }

  function openGuidedPlayback() {
    if (!guideRoute || guideYear === undefined) return;
    address.visit(atlasHash({ kind: "journey", id: guideRoute.id }), true);
    playback?.pause();
    setEra(undefined);
    setFacets({ routeId: guideRoute.id, personIds: [guideRoute.personId] });
    setAnchor({ day: historicalYearAnchor({ calendar, year: guideYear }), calendar });
    setRouteVisibility(true);
    setDiscoveryFocus(undefined);
    setPanel(undefined);
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".atlas-play")?.focus({ preventScroll: true }));
  }

  function forgetAtlas() {
    try { window.localStorage.removeItem(atlasPreferenceKey); }
    catch { setContinuationNotice("لا يمكن إزالة التخزين على هذا الجهاز."); return; }
    setContinuation(undefined);
    setContinuationNotice("مُسح سياق الاستكشاف المحفوظ.");
  }

  function chooseLocationChoices() {
    openDiscovery("locations");
    clearRecord();
    address.replace("");
  }

  function choose(id: string, fromHistory = false) {
    address.visit(atlasHash({ kind: "place", id }));
    playback?.pause();
    const fromAnotherPanel = panel !== "discovery";
    if (!selectedId || fromAnotherPanel) focusOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    detailOriginPanel.current = fromHistory && fromAnotherPanel ? panel : undefined;
    placeReturn.current = fromHistory ? activeOpener() : undefined;
    if (fromAnotherPanel) openDiscovery("locations", !fromHistory);
    setRegionId(undefined);
    setLinkedRegion(false);
    setRegionChoices(undefined);
    if (!fromHistory || fromAnotherPanel) setHistory([]);
    setCitation(undefined);
    setUnavailable(undefined);
    setResultsOnly(false);
    setFocus(undefined);
    setSelectedId(id);
    setPlacePeek(!fromHistory);
    requestAnimationFrame(() => (detailsHeading.current ?? panelHeading.current)?.focus({ preventScroll: true }));
  }

  function chooseRegion(ids: string[] | "all", fromList = false) {
    if (ids !== "all" && ids.length === 1) address.visit(atlasHash({ kind: "region", id: ids[0] }));
    playback?.pause();
    if (!fromList) openDiscovery("regions");
    detailOriginPanel.current = undefined;
    setSelectedId(undefined);
    setHistory([]);
    setCitation(undefined);
    setUnavailable(undefined);
    setPeriodDetail(false);
    setResultsOnly(false);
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
    if (regionId && address.back()) return;
    setRegionId(undefined);
    setPeriodDetail(false);
    setCitation(undefined);
    address.replace("");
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
    if (address.back()) return;
    setSelectedId(undefined);
    setCitation(undefined);
    if (historySelection) {
      if (historySelection.comparison) focusComparisonReturn();
      else focusRecordOpener(placeReturn.current, historyHeading);
      return;
    }
    if (detailOriginPanel.current) setPanel(detailOriginPanel.current);
    detailOriginPanel.current = undefined;
    address.replace("");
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
    address.replace(atlasHash({ roster: ids }));
  }

  function openComparison(id?: string) {
    if (!dataset) return;
    const ids = comparisonRoster(dataset.collections.characters, rosterIds).people.map(person => person.id);
    if (id && !ids.includes(id) && ids.length < comparisonLimit) ids.push(id);
    if (comparisonIndex >= 0) {
      address.visit(atlasHash({ roster: ids }));
      setHistory(history.slice(0, comparisonIndex + 1));
      setSelectedId(undefined);
      setRegionId(undefined);
      setCitation(undefined);
      focusHistory();
    } else {
      chooseHistory(comparisonSelection, atlasHash({ roster: ids }));
    }
    updateRoster(ids);
  }

  function openComparisonRecord(collection: ComparisonLink, id: string) {
    comparisonReturn.current = collection + "/" + id;
    if (collection === "locations") choose(id, true);
    else chooseHistory({ collection, id });
  }

  function browseRoutes(routeIds: string[]) {
    address.visit(routeIds.length === 1 ? atlasHash({ kind: "journey", id: routeIds[0] }) : "", routeIds.length !== 1);
    playback?.pause();
    openDiscovery("routes");
    historyOrigin.current = mapCanvas() ?? null;
    historyOriginPanel.current = undefined;
    setSelectedId(undefined);
    setRegionId(undefined);
    setRegionChoices(undefined);
    setHistory([{ collection: "routes", routeIds }, ...(routeIds.length === 1 ? [{ collection: "routes" as const, id: routeIds[0] }] : [])]);
    setCitation(undefined);
    setUnavailable(undefined);
    focusHistory();
  }

  function chooseHistory(next: HistorySelection, hash?: string) {
    const target = historyTarget(next);
    if (hash) address.visit(hash);
    else if (target) address.visit(atlasHash(target));
    playback?.pause();
    setDiscoveryFocus(undefined);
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
    setCitation(undefined);
    setUnavailable(undefined);
    setResultsOnly(false);
    setHistory(previous => fromAnotherPanel || missingProfile ? [next] : [...previous.slice(-19), next]);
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
    setFacets(previous => ({ ...previous, routeId: undefined, period: undefined }));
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
      address.visit(atlasHash({ kind: "region", id }));
      playback?.pause();
      setPeriodDetail(false);
      setCitation(undefined);
      setUnavailable(undefined);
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
    if (address.back()) return;
    if (historySelection?.comparison) {
      setHistory([]);
      address.replace("#atlas");
      setPanel(undefined);
      returnTo(mapCanvas());
      return;
    }
    setHistory([]);
    address.replace("");
    if (restoreHistoryDetail(historySelection && historyReturns.current.get(historySelection))) return;
    if (historyOriginPanel.current) setPanel(historyOriginPanel.current);
    historyOriginPanel.current = undefined;
    returnTo(historyOrigin.current ?? directory.current?.querySelector("input[type=search]"));
  }

  function backInHistory() {
    if (address.back()) return;
    const next = history.slice(0, -1);
    setHistory(next);
    const priorSelection = next.at(-1);
    const target = historyTarget(priorSelection);
    address.replace(priorSelection?.comparison ? atlasHash({ roster: rosterIds }) : target ? atlasHash(target) : "");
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

  function showOnMap() {
    address.visit(window.location.hash, true);
    setPanel(undefined);
    returnTo(mapCanvas() ?? document.querySelector<HTMLElement>(".atlas-search"));
  }

  const geometry = selected?.geometry;
  const locatable = geometry?.type === "Point" ? inLocationMap(geometry.coordinates)
    : geometry?.coordinates[0].some(inLocationMap);
  const journeyProps = {
    year, onYear: selectJourneyYear, onStart: () => setRouteVisibility(previous => previous ?? true),
    onFit: (points: Position[]) => setRouteFocus({ points }),
    onPeople: (personIds?: string[]) => { playback?.reset(); setFacets(previous => ({ ...previous, personIds, routeId: undefined,
      sharedEventsOnly: personIds && personIds.length < 2 ? false : previous.sharedEventsOnly })); },
    detailsOpen: panel === "discovery" && (browsingDetails || !!regionChoices),
    demo: localEditor ? { label: "وضع تجربة الرحلات على الخريطة المحلية", enabled: localDemo,
      onChange: (enabled: boolean) => { playback?.reset(); setLocalDemo(enabled); } } : undefined,
  };
  const selectScope = (next: DiscoveryScope) => {
    if (next === scope && !browsingDetails && !regionChoices && !discoverySearch.query && !unavailable) return;
    setScope(next);
    setDiscoverySearch(initialDiscoverySearch);
    setCharactersWithoutMap(false);
    clearRecord();
    address.replace("");
  };

  function chooseDiscovery({ target }: Pick<DiscoveryResult, "target">) {
    address.visit(atlasHash(target));
    playback?.pause();
    clearRecord();
    setDiscoveryFocus(undefined);
    openDiscovery(scopeForTarget[target.kind], false);
    selectLinkedTarget(target);
    if (target.kind === "place") {
      const site = records.find(record => record.id === target.id);
      if (site?.geometry && timeline?.locations.includes(site)) {
        const points = site.geometry.type === "Point" ? [site.geometry.coordinates] : site.geometry.coordinates[0];
        setDiscoveryFocus({ points });
      }
      setPlacePeek(true);
    }
  }

  const currentTarget: DiscoveryTarget | undefined = selectedRegion ? { kind: periodDetail ? "period" : "region", id: selectedRegion.record.id }
    : selected ? { kind: "place", id: selected.id } : historyTarget(historySelection);
  const evidenceIds = currentTarget && detailsIndex && dataset ? new Set([
    ...discoveryEntry(detailsIndex, evidenceTarget(currentTarget))?.citations ?? [],
    ...miniCitationIds(dataset, currentTarget),
  ]) : undefined;
  function openCitation(id: string) {
    if (!currentTarget) return;
    address.visit(atlasHash({ ...currentTarget, citation: id }));
    setCitation(id);
    requestAnimationFrame(() => evidenceHeading.current?.focus());
  }

  function closeCitation() {
    if (address.back()) return;
    setCitation(undefined);
    if (currentTarget) address.replace(atlasHash(currentTarget));
    requestAnimationFrame(() => {
      (selectedRegion ? regionHeading.current : selected ? detailsHeading.current : historyHeading.current)?.focus();
    });
  }

  function goToEventYear() {
    if (!eventYear) return;
    address.visit(window.location.hash, true);
    playback?.reset();
    setAnchor({ day: historicalYearAnchor(eventYear), calendar: eventYear.calendar });
    focusHistory();
  }

  const selectedEventPlaces = eventSelected && links ? links.placesByEvent.get(eventSelected) ?? [] : [];
  const selectedEventPlaceStatus = eventSelected && links
    ? eventPlaceStatus(selectedEventPlaces, links.places) : undefined;
  function focusEventPlaces() {
    if (!links) return;
    const points = selectedEventPlaces.flatMap(row => {
      const geometry = links.places.get(row.locationId)?.geometry;
      if (!geometry) return [];
      return (geometry.type === "Point" ? [geometry.coordinates] : geometry.coordinates[0]).filter(inLocationMap);
    });
    if (!points.length) return;
    setDiscoveryFocus({ points });
    showOnMap();
  }

  const selectedEventDate = eventSelected ? links?.events.get(eventSelected)?.date : undefined;
  const firstEventYear = selectedEventDate && year && matchingHistoricalYear(selectedEventDate, year) === "outside"
    ? historicalDateYears(selectedEventDate, calendar)?.first : undefined;
  const eventYear = firstEventYear && validHistoricalYear(firstEventYear) ? { year: firstEventYear, calendar } : undefined;

  function switchDiscoveryPane(showResults: boolean) {
    setResultsOnly(showResults);
    requestAnimationFrame(() => {
      const target = showResults ? directory.current?.querySelector<HTMLElement>("[data-discovery-focus=search]")
        : citation ? evidenceHeading.current : selectedRegion ? regionHeading.current : selected ? detailsHeading.current : historyHeading.current;
      (target ?? panelHeading.current)?.focus({ preventScroll: true });
    });
  }

  const guideSteps = guide && <div className="atlas-guide-steps" role="group" aria-label="خطوات المسار">
    {guide.steps.map((step, index) => <button key={step.id} type="button" className="map-action"
      aria-current={index === guidePosition ? "step" : undefined}
      aria-label={`${(index + 1).toLocaleString("ar-EG")} · ${step.title}`}
      onClick={() => { if (index !== guidePosition) advanceGuide(index); }}>{(index + 1).toLocaleString("ar-EG")}</button>)}
  </div>;

  const toolbar = <div className="atlas-toolbar">
    <div className="atlas-title"><h1 id="map-title">{atlas?.title.ar ?? "الأطلس التاريخي"}</h1>
      {atlas && <p className="map-location-alt" dir="ltr" lang="en">{atlas.title.en}</p>}
    </div>
    <div className="atlas-tools" role="group" aria-label="أدوات الأطلس">
      <button type="button" className="map-action studio-button-icon" aria-label="الاكتشاف" title="الاكتشاف"
        aria-expanded={panel === "home"} aria-controls={panelId} onClick={event => {
          if (panel === "home") { showOnMap(); return; }
          address.visit("", true);
          playback?.pause();
          clearRecord();
          togglePanel("home", event);
        }}><Compass aria-hidden="true" /></button>
      <button type="button" className="map-action atlas-search" disabled={!dataset}
        aria-label="البحث في الأطلس"
        aria-expanded={panel === "discovery"} aria-controls={panel === "discovery" ? panelId : undefined}
        onClick={event => {
          if (panel === "home") {
            panelOrigin.current = event.currentTarget;
            findFromHome();
            return;
          }
          if (!browsingDetails) { togglePanel("discovery", event); return; }
          if (panel !== "discovery") togglePanel("discovery", event);
          switchDiscoveryPane(true);
        }}>
        <Search aria-hidden="true" /><span>شخصية، مكان، حدث…</span>
      </button>
      <button type="button" className="map-action atlas-period" disabled={!dataset}
        aria-label={"الخط الزمني والأقاليم · " + ([activePeriod?.label, eraName, year && timelineYearText(year)].filter(Boolean).join(" · ") || "عرض بلا تاريخ")}
        aria-expanded={panel === "period"} aria-controls={panel === "period" ? panelId : undefined}
        onClick={event => togglePanel("period", event)}>
        <Calendar aria-hidden="true" /><span>{activePeriod?.label ?? eraName ??
          (year ? timelineYearText(year) : "كل الحقب")}</span>
      </button>
      <button type="button" className="map-action atlas-settings" disabled={dataset === undefined}
        aria-label="إعدادات الخريطة" title="إعدادات الخريطة"
        aria-expanded={panel === "settings"} aria-controls={panel === "settings" ? panelId : undefined}
        onClick={event => togglePanel("settings", event)}>
        <Layers aria-hidden="true" /><span>إعدادات الخريطة</span>
      </button>
    </div>
  </div>;

  const publishedStatus = publicationStatus(publication, snapshotFailed);
  const snapshotError = snapshotFailed && <div className="atlas-snapshot-error studio-status" data-kind="error"
    data-publication-status={publishedStatus}>
    <p role="alert">{publishedStatus === "update-failed"
      ? <>تعذّر تحديث السجلات. ما زالت النسخة المنشورة <bdi>{publication?.revision}</bdi> معروضة كما هي.</>
      : "السجلات المنشورة غير متاحة الآن؛ لم تُحمّل أي نسخة بعد."}</p>
    <button type="button" className="map-action" onClick={() => {
      setSnapshotFailed(false);
      setSnapshotAttempt(attempt => attempt + 1);
    }}>{publishedStatus === "update-failed" ? "إعادة محاولة التحديث" : "إعادة تحميل السجلات"}</button>
  </div>;
  const snapshotLoading = publication === undefined && !snapshotFailed &&
    <div className="studio-status" data-kind="pending" data-publication-status="loading">
      <p role="status">جارٍ تحميل السجلات المنشورة…</p>
    </div>;

  function layout({ viewport, status, settings, overview, locationDirectory, locationChoices, clearLocationChoices }:
    Pick<MapLayoutParts, "viewport"> & Partial<Omit<MapLayoutParts, "viewport">>) {
    const inChoices = scope === "locations" && !!locationChoices;
    const details = browsingDetails || (scope === "regions" && !!regionChoices) || inChoices;
    const peek = panel === "discovery" && !!selected && !selectedRegion && !citation && !resultsOnly && placePeek;
    const comparisonOpen = panel === "discovery" && historySelection?.comparison && !selected && !selectedRegion && !citation && !resultsOnly;
    return <>
      <div className="atlas-stage" ref={stage}>
        {toolbar}
        {viewport}
        {overview && <div className="atlas-overview">{overview}</div>}
        <div className="atlas-map-status">{snapshotError}{snapshotLoading}{status}</div>
        <section className="atlas-panel studio-panel" ref={panelElement} id={panelId} aria-labelledby={panelId + "-title"} hidden={!panel}
          data-place-peek={peek || undefined}
          data-place-open={panel === "discovery" && !!selected && !selectedRegion && !resultsOnly || undefined}
          data-home-open={panel === "home" || undefined}
          data-guide-open={panel === "guide" || undefined}
          data-discovery-open={panel === "discovery" || undefined}
          data-search-open={panel === "discovery" && scope === "locations" && !details || undefined}
          data-family-open={panel === "discovery" && historySelection?.family && !selected && !selectedRegion &&
            !citation && !resultsOnly || undefined}
          data-comparison-open={comparisonOpen || undefined}
          data-character-reading={panel === "discovery" && !selected && !selectedRegion && !regionChoices &&
            (historySelection?.collection === "characters" && !historySelection.family && !historySelection.comparison ||
              scope === "characters" && (!historySelection || resultsOnly)) || undefined}
          data-story-open={panel === "story" || undefined}
          data-history-open={panel === "discovery" && !!(selected || selectedRegion || eventSelected) || undefined}>
          <header className="atlas-panel-header">
            {peek && selected && <LocationSymbol category={selected.featureType} />}
            <div className="atlas-panel-title">
              {panel === "guide" && guide && <small>{guide.title} · ترتيب الاستكشاف</small>}
              <h2 id={panelId + "-title"} ref={panelHeading} tabIndex={-1}>{peek ? selectedHistoricalName?.name.ar :
                panel === "guide" ? guideStep?.title : panel && panelTitles[panel]}</h2>
              {peek && selected && <small>{categoryName(selected.featureType)} · {selected.geometry ?
                `دقة الموضع: ${locationAccuracy[selected.accuracy]}` : "بلا إحداثيات تاريخية"}</small>}
            </div>
            <button className="map-action studio-button-icon" type="button" onClick={peek ? close : panel === "home" ? showOnMap : closePanel}
              aria-label="إغلاق اللوحة" title="إغلاق اللوحة">
              {panel === "home" ? <ChevronDown aria-hidden="true" /> : <X aria-hidden="true" />}
            </button>
          </header>
          {peek && selected && <div className="atlas-peek-actions">
            <button type="button" className="map-action studio-button-primary" data-discovery-focus="place-expand" onClick={() => {
              setPlacePeek(false);
              requestAnimationFrame(() => detailsHeading.current?.focus({ preventScroll: true }));
            }}>التفاصيل</button>
            {selected.citationIds[0] && <button type="button" className="map-action" data-discovery-focus="place-evidence"
              onClick={() => openCitation(selected.citationIds[0])}>الشواهد</button>}
            <button type="button" className="map-action" onClick={() => switchDiscoveryPane(true)}>نتائج البحث</button>
          </div>}
          {panel === "home" && <div className="atlas-panel-scroll atlas-home">
            <p>تتبّع صلات الأشخاص والأماكن والأحداث وافتح شواهدها.</p>
            {dataset?.schemaVersion === 7 && featured.length > 0 && <HomeFeatures items={featured.slice(0, 1)} dataset={dataset}
              allowImages={publication?.offline !== true} emphasizeFirst onChoose={chooseFeatured} />}
            {derivedGuide && <div className="atlas-home-feature">
              <BookOpen aria-hidden="true" />
              <p>مسار من سجلات الأطلس</p><h3>{derivedGuide.title}</h3>
              <button type="button" className="map-action" data-discovery-focus="start-guide" onClick={() => openGuide(derivedGuide)}>ابدأ الاستكشاف</button>
            </div>}
            <div className="atlas-home-discover">
              <button type="button" className="map-action" onClick={() => findFromHome("character")}><UserRound aria-hidden="true" /> الشخصيات</button>
              <button type="button" className="map-action" onClick={() => findFromHome("event")}><Calendar aria-hidden="true" /> الأحداث</button>
              <button type="button" className="map-action" onClick={() => findFromHome("journey")}><Route aria-hidden="true" /> الرحلات</button>
              <button type="button" className="map-action" onClick={() => findFromHome("family")}><Users aria-hidden="true" /> الأنساب</button>
            </div>
            {dataset?.schemaVersion === 7 && featured.length > 1 && <details className="atlas-home-more">
              <summary>مختارات أخرى</summary>
              <HomeFeatures items={featured.slice(1)} dataset={dataset}
                allowImages={publication?.offline !== true} onChoose={chooseFeatured} />
            </details>}
            {continuation && <div className="atlas-home-actions">
              <button type="button" className="map-action" onClick={resumeAtlas}>تابع الاستكشاف</button>
              <button type="button" className="map-action" onClick={forgetAtlas}>انسَ التقدّم</button>
            </div>}
            {continuationNotice && <p role="status">{continuationNotice}</p>}
          </div>}
          {panel === "guide" && guide && guideStep && <div className="atlas-panel-scroll atlas-home">
            {guideSteps}
            <div className="atlas-guide-intro">
              {"artwork" in guideStep && <HomeVisual artwork={guideStep.artwork} allowImages={publication?.offline !== true} />}
              {guideStep.description && <p>{guideStep.description}</p>}
            </div>
            {guidePlace && <p className="atlas-guide-place">
              {guidePlace.geometry ? "المكان المرتبط: " : "بلا موضع تاريخي مرسوم: "}<bdi>{guidePlace.name.ar}</bdi>
            </p>}
            {guideStep.target.kind === "journey" && <p>تُعرض الرحلة وفق سجلها. ترتيب خطوات الاستكشاف لا يصف مسار السفر.
              {guideRoute?.interpretation === "illustrative" && " يتضمن السجل عرضًا توضيحيًا للرحلة."}</p>}
            <div className="atlas-home-actions">
              <button type="button" className="map-action" data-discovery-focus="guide-record"
                onClick={openGuideRecord}>افتح السجل</button>
              <details className="atlas-guide-evidence"><summary className="map-action">الشواهد والمصادر</summary>
                {dataset && <HistoricalEvidence ids={guideStep.citationIds} dataset={dataset} exact />}
              </details>
              {guideYear !== undefined && <button type="button" className="map-action" onClick={openGuidedPlayback}>افتح عرض الرحلة في الأطلس</button>}
            </div>
            <div className="atlas-home-actions atlas-guide-navigation">
              {guidePosition > 0 && <button type="button" className="map-action" onClick={() => advanceGuide(guidePosition - 1)}>الخطوة السابقة</button>}
              {guidePosition < guide.steps.length - 1 && <button type="button" className="map-action studio-button-primary"
                onClick={() => advanceGuide(guidePosition + 1)}>الخطوة التالية</button>}
              <button type="button" className="map-action" onClick={() => { if (!address.back()) setPanel("home"); }}>العودة إلى الاكتشاف</button>
              <button type="button" className="map-action" onClick={rememberAtlas}>احفظ سياق الاستكشاف</button>
            </div>
            {continuationNotice && <p role="status">{continuationNotice}</p>}
          </div>}
          {panel === "guide" && !guideStep && <div className="atlas-panel-scroll atlas-home">
            <p role="status">خطوة الاستكشاف غير متاحة في النسخة الحالية.</p>
            <button type="button" className="map-action" onClick={() => setPanel("home")}>العودة إلى مختارات الأطلس</button>
          </div>}
          {discoveryUsed && <div className="atlas-discovery" hidden={panel !== "discovery" || peek}>
            {details && <div className="atlas-discovery-panes" role="group" aria-label="عرض السجلات والخريطة">
              <button type="button" className="map-action" aria-label={resultsOnly ? "عرض التفاصيل" : "نتائج البحث"}
                onClick={() => switchDiscoveryPane(!resultsOnly)}>
                {resultsOnly ? "التفاصيل" : "النتائج"}
              </button>
              <button type="button" className="map-action" aria-label="عرض الخريطة" onClick={showOnMap}>الخريطة</button>
            </div>}
            <div className="atlas-panel-scroll" ref={directory} hidden={details && !resultsOnly}>
              {publication && scope !== "characters" && <Suspense fallback={detailsLoading}>
                <DiscoverySearch source={{ dataset: publication.dataset, revision: publication.revision, scope: "published" }}
                  preparedIndex={detailsIndex || undefined}
                  search={discoverySearch} onSearch={setDiscoverySearch} input={mountDiscoveryInput} year={year} onChoose={chooseDiscovery}
                  placeholder="شخصية، مكان، حدث…" />
              </Suspense>}
              <div className="atlas-scopes" role="group" aria-label="نوع السجل">
              {(Object.keys(scopes) as DiscoveryScope[]).map(name => <button key={name} type="button" className="map-action"
                aria-pressed={scope === name} onClick={() => {
                  clearLocationChoices?.();
                  selectScope(name);
                }}>{scopes[name]}</button>)}
              {dataset && <button type="button" className="map-action" onClick={() => openComparison()}>مقارنة الشخصيات</button>}
              </div>
              {unavailable && <p role="status" className="studio-status">
                {unavailable === "character" || unavailable === "family" ? "الشخصية المطلوبة غير متاحة في النسخة المنشورة." : "السجل أو الاستشهاد المطلوب غير متاح في النسخة المنشورة."}
              </p>}
              {(unavailable || missingProfile) && scope === "characters" &&
                <p role="status" className="studio-status">الشخصية أو الاستشهاد المطلوب غير متاح في النسخة المنشورة.</p>}
              {scope === "characters" && publication && detailsIndex && <Suspense fallback={detailsLoading}>
                <CharacterDirectory dataset={publication.dataset} index={detailsIndex} search={discoverySearch}
                  onSearch={setDiscoverySearch} unlocated={charactersWithoutMap} onUnlocated={setCharactersWithoutMap}
                  input={mountDiscoveryInput} onChoose={id => chooseHistory({ collection: "characters", id })} />
              </Suspense>}
              <div hidden={!!(discoverySearch.query.trim() || discoverySearch.kind || discoverySearch.period) && !unavailable}>
              {scope === "locations" && locationDirectory}
              {dataset && timeline && scope === "regions" && <Suspense fallback={detailsLoading}>
                <RegionList matches={matches} filters={filters} language={regionLanguage} onChoose={id => chooseRegion([id], true)} />
              </Suspense>}
              {dataset && timeline && scope === "events" && <Suspense fallback={detailsLoading}>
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
            </div>
            <div className="atlas-save-context">
              <button className="map-action" type="button" onClick={rememberAtlas}>احفظ سياق الاستكشاف</button>
              {continuationNotice && <p role="status">{continuationNotice}</p>}
            </div>
            <div className="atlas-panel-scroll atlas-detail-scroll" ref={detailScroll} hidden={!details || resultsOnly}>
              {dataset && citation && <section className="map-location-details" aria-labelledby={panelId + "-citation"}>
                <div className="map-location-actions">
                  <h2 id={panelId + "-citation"} tabIndex={-1} ref={evidenceHeading}>الاستشهاد التاريخي</h2>
                  <button type="button" className="map-action" onClick={closeCitation}>العودة من الاستشهاد</button>
                </div>
                <HistoricalEvidence ids={[citation]} dataset={dataset} exact />
              </section>}
              <HistoricalEvidenceScope ids={evidenceIds} onOpen={openCitation}>
              <div className="atlas-detail-content" hidden={!!citation}>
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
                language={regionLanguage} heading={mountRegionHeading} onClose={closeRegion} period={periodDetail} onFocusBoundary={regionGeometry ? () => {
                  const polygons = regionGeometry.type === "Polygon" ? [regionGeometry.coordinates] : regionGeometry.coordinates;
                  setRegionFocus({ points: polygons.flatMap(polygon => polygon[0]) });
                  showOnMap();
                } : undefined}>
                {!filteredRegion && <p>هذا الإقليم خارج نتائج الفترة الحالية.</p>}
                {links && <Suspense><RelatedHistory id={selectedRegion.record.id} links={links}
                  onChoose={chooseHistory} timeline={relatedTimeline} /></Suspense>}
              </RegionDetails></Suspense>}
              {dataset && selected && !selectedRegion && <Suspense fallback={detailsLoading}><LocationDetails record={selected} dataset={dataset} heading={mountDetailsHeading} onClose={close}
                displayName={selectedHistoricalName?.selected ? { label: selectedHistoricalName.name.ar,
                  approximate: approximateHistoricalName(selectedHistoricalName.selected) } : undefined}
                artwork={selectedArtwork} allowImages={publication?.offline !== true}
                onCollapse={() => { setPlacePeek(true); requestAnimationFrame(() => panelHeading.current?.focus({ preventScroll: true })); }}
                onFocus={geometry && locatable && selectedLocationInView ? () => {
                  setFocus({ kind: "historical", geometry });
                  showOnMap();
                } : undefined}>
                {selectedLocationUndated ? <p>هذا الموقع غير مؤرّخ.</p> : !selectedLocationInView && <p>هذا الموقع خارج نتائج العرض الحالي.</p>}
                {links && <Suspense><LocationHistory id={selected.id} eventId={eventSelected} dataset={dataset} links={links} navigation={navigation} period={comparisonPeriod}
                  routes={mapRoutes.filter(route => index?.stopsByRoute.get(route.id)?.includes(selected.id))} /></Suspense>}
              </LocationDetails></Suspense>}
              {dataset && links && timeline && historySelection && !missingProfile && <div className="atlas-history-content" hidden={!!(selected || selectedRegion)}>
                <Suspense fallback={detailsLoading}><HistoryPanel selection={historySelection}
                dataset={dataset} links={links} heading={mountHistoryHeading} onClose={closeHistory}
                timeline={timeline} period={comparisonPeriod} onFocusRoute={selectedRoutePoints.length ? () => {
                  setRouteVisibility(true);
                  setRouteFocus({ points: selectedRoutePoints });
                  showOnMap();
                } : undefined}
                onBack={history.length > 1 ? backInHistory : undefined}
                onCompare={openComparison} eventYearLabel={eventYear && timelineYearText(eventYear)}
                onEventYear={goToEventYear} onFocusEvent={focusEventPlaces}
                eventPlaceStatus={selectedEventPlaceStatus}
                comparison={comparisonIndex >= 0 && publication ? { ids: rosterIds, period: comparisonPeriod,
                  revision: publication.revision, offline: publication.offline, onChange: updateRoster, onNavigate: openComparisonRecord } : undefined}
                familyId={familyId} navigation={navigation} /></Suspense></div>}
              </div>
              </HistoricalEvidenceScope>
            </div>
          </div>}
          <div className="atlas-panel-scroll" hidden={panel !== "period"}>
            {dataset && <div className="map-region-form map-timeline-controls">
              <fieldset className="atlas-period-choices">
                <legend>الحقب التاريخية</legend>
                {[{ id: undefined, label: "كل الحقب" }, ...discoveryPeriods].map(item => <button type="button"
                  key={item.id ?? "all"} className="map-action atlas-period-card" aria-pressed={facets.period === item.id}
                  onClick={() => {
                    playback?.reset();
                    setFacets(previous => ({ ...previous, period: item.id }));
                    resetMapFocus();
                  }}><span>{item.label}</span>
                  {"first" in item && <small><bdi>{item.first}–{item.last} م</bdi>
                    {" · "}الأحداث {periodCounts?.get(item.id) ?? 0}</small>}
                  {!("first" in item) && <small>الأحداث {dataset.collections.events.length}</small>}
                </button>)}
              </fieldset>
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
                {activePeriod?.label ?? (year ? timelineYearText(year) : eraName ?? "عرض بلا تاريخ")}
                {" · "}الأحداث {timeline.events.length} · المسارات {mapRoutes.length} · المواقع {timeline.locations.length} · الأقاليم {matches.length}
              </p>
              <RegionPeriodNotes matches={matches} filters={filters} showPeriod={false} />
            </section>}
            {playback && timeline && <JourneyTimelineCards playback={playback}>
              <TimelineEventCards events={timeline.events} year={year} onChoose={id => chooseHistory({ collection: "events", id })} hidden={false}
                participantSummaryFor={links ? id => participantSummary(links.participantsByEvent.get(id) ?? [], links.people) : undefined}
                placeStatusFor={links ? id => eventPlaceStatus(links.placesByEvent.get(id) ?? [], links.places) : undefined} />
            </JourneyTimelineCards>}
            {timeline && <UndatedTimeline view={timeline} navigation={navigation} hidden={false} />}
          </div>
          <div className="atlas-panel-scroll" hidden={panel !== "settings"}>
            {settings}
            {dataset && <button type="button" className="map-action" onClick={event => togglePanel("unlocated", event)}>
              مواقع بلا إحداثيات</button>}
            {dataset && <label className="atlas-region-language">لغة الأقاليم
              <select value={regionLanguage} onChange={event => setRegionLanguage(event.target.value === "en" ? "en" : "ar")}>
                <option value="ar">العربية</option><option value="en">English</option>
              </select>
            </label>}
            {prepareOffline && <Suspense><OfflineMapStatus /></Suspense>}
          </div>
          {panel === "unlocated" && <div className="atlas-panel-scroll">
            <p>يمكن قراءة شواهد هذه المواقع وتشابكاتها التاريخية.</p>
            <Suspense fallback={detailsLoading}><LocationList records={records.filter(record => !record.geometry)}
              aliases={dataset?.collections["location-names"]} language="ar" onChoose={id => choose(id, true)} /></Suspense>
          </div>}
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
      <OfflineBanner savedSnapshot={publication?.offline === true}
        onRefresh={() => setSnapshotAttempt(attempt => attempt + 1)} />
      <footer className="atlas-dock" hidden={panel === "home" || panel === "guide" || comparisonOpen}>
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
      onViewport={recordViewport} restoreViewport={restoreViewport} discoveryFocus={discoveryFocus}
      onTerrainSettled={settleTerrain} layout={{ render: layout, onLocationChoices: chooseLocationChoices,
        renderLocationDirectory: props => <Suspense fallback={<p role="status">جارٍ تحميل المواقع…</p>}>
          <LocationList {...props} paginationFirst />
        </Suspense>,
        onCloseLocationChoices: () => requestAnimationFrame(() => {
          (directory.current?.querySelector<HTMLInputElement>('input[type="search"]') ?? panelHeading.current)?.focus({ preventScroll: true });
        }),
      }}
      locationControl={{ active: false, records: mapLocations, directoryRecords: directoryLocations, categoryRecords: records, styles: settings?.locationAppearance,
        aliases: dataset?.collections["location-names"], selectedId: selectedLocationInView ? selectedId : guidePlace?.id,
        highlightedIds: placeHighlights, focus, onChoose: id => choose(id) }}
      regionControl={{ ...regionData, focus: regionFocus, language: regionLanguage, onChoose: ids => chooseRegion(ids) }}
      routeControl={dataset ? { lines: routeData, playback, visible: showRoutes, onVisibility: setRouteVisibility,
        focus: routeFocus, onChoose: browseRoutes } : undefined} />}
  </div>;
}
