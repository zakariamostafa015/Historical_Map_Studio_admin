"use client";

import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import type { LabelAppearance, RasterAppearance } from "../domain/appearance";
import type { HistoricalLocation, LocationStyleSettings } from "../domain/location-appearance";
import type { StudioRecord } from "../domain/studio-data";
import { basemaps, formatCoordinates, terrainDetailZoom, type BasemapLabels, type BasemapMode, type Coordinates } from "./map-config";
import { categoryName, locationAccuracy, locationConfidence, locationName } from "./location-presentation";
import { LocationSymbol } from "./location-symbol";
import { locationFeatures } from "./location-features";
import { LocationLabels } from "./location-labels";
import { referencePoints, searchReferencePoints } from "./reference-points";
import type { RasterStatus } from "./raster-requests";
import { createStudioMap } from "./studio-map";
import type { LocationOverlay } from "./location-layers";
import { regionDrawingFeatures, type RegionDrawing, type RegionLabel } from "./region-features";
import { collection } from "./location-features";
import type { FeatureCollection } from "geojson";
import { confidenceNames } from "../domain/history-presentation";
import { illustrativeRouteWarning } from "../domain/routes";
import type { AtlasCamera } from "../domain/atlas-display";
import { emptyRouteLines, type RouteHandle, type RouteLines } from "./route-features";
import type { JourneyPlayback } from "./journey-playback";
import { JourneyMapFocusContext, type JourneyFocusRequest } from "./journey-map-focus";
import type { LocationListProps } from "./location-list";

const LocationList = lazy(() => import("./location-list.tsx").then(module => ({ default: module.LocationList })));
const LabelPreview = lazy(() => import("./label-preview.tsx").then(module => ({ default: module.LabelPreview })));

const statusText: Record<RasterStatus, string> = {
  loading: "جارٍ تحميل الخريطة…",
  ready: "",
  partial: "تعذّر تحميل جزء من الخلفية.",
  unavailable: "تعذّر تحميل خلفية الخريطة.",
  outside: "هذا العرض خارج نطاق تغطية الخلفية.",
};

export type MapSelection = { coordinates: Coordinates; name?: string };
type LocationMapControl = {
  active: boolean;
  records: HistoricalLocation[];
  directoryRecords?: HistoricalLocation[];
  categoryRecords?: HistoricalLocation[];
  styles?: LocationStyleSettings;
  aliases?: StudioRecord<"location-names">[];
  overlays?: LocationOverlay[];
  vertices?: Coordinates[];
  selectedId?: string;
  highlightedIds?: readonly string[];
  focus?: LocationOverlay;
  capture?: boolean;
  dragPoint?: Coordinates;
  onCapture?: (coordinates: Coordinates) => void;
  onChoose: (id: string) => void;
};
export type RegionMapControl = {
  boundaries: FeatureCollection;
  labels: RegionLabel[];
  language: "ar" | "en";
  focus?: { points: Coordinates[] };
  drawing?: RegionDrawing;
  onCapture?: (coordinates: Coordinates) => void;
  onChoose: (ids: string[]) => void;
};
export type RouteMapControl = {
  lines?: RouteLines;
  playback?: JourneyPlayback;
  visible?: boolean;
  onVisibility?: (visible: boolean) => void;
  focus?: { points: Coordinates[] };
  handles?: RouteHandle[];
  onCapture?: (coordinates: Coordinates) => void;
  onDrag?: (id: string, coordinates: Coordinates) => void;
  onChoose?: (ids: string[]) => void;
};
const confidencePriority = { documented: 0, approximate: 1, disputed: 2, illustrative: 3, unknown: 4 };
const overlayLabels = { historical: "الموضع التاريخي", modern: "المرجع الحديث", uncertainty: "مساحة عدم اليقين", previous: "الموضع قبل التعديل" };
const emptyRecords: HistoricalLocation[] = [];
const emptyVertices: Coordinates[] = [];
const emptyOverlays: LocationOverlay[] = [];
const emptyRegionLabels: RegionLabel[] = [];
const emptyRegionFeatures = collection([]);

export type MapLayoutParts = {
  viewport: ReactNode;
  settings: ReactNode;
  status: ReactNode;
  overview: ReactNode;
  locationDirectory: ReactNode;
  locationChoices: ReactNode;
  clearLocationChoices: () => void;
};
type Viewport = { center: Coordinates; zoom: number; bearing: number };

export function MapWorkspace({ labels, appearances, labelPreview, styleMode, onModeChange, selectionControl, locationControl, regionControl, routeControl,
  atlasCamera, journeyStory, onTerrainSettled, layout, compactControls = false, onViewport, restoreViewport, discoveryFocus }: {
  labels?: BasemapLabels;
  appearances?: Partial<Record<BasemapMode, RasterAppearance | undefined>>;
  labelPreview?: LabelAppearance;
  styleMode?: BasemapMode;
  onModeChange?: (mode: BasemapMode) => void;
  selectionControl?: { value: MapSelection | null; onChange: (value: MapSelection) => void };
  locationControl?: LocationMapControl;
  regionControl?: RegionMapControl;
  routeControl?: RouteMapControl;
  atlasCamera?: AtlasCamera;
  journeyStory?: ReactNode;
  onTerrainSettled?: () => void;
  onViewport?: (view: Viewport) => void;
  restoreViewport?: Viewport;
  discoveryFocus?: { points: Coordinates[] };
  compactControls?: boolean;
  layout?: { render: (parts: MapLayoutParts) => ReactNode; renderLocationDirectory: (props: LocationListProps) => ReactNode;
    onLocationChoices: () => void; onCloseLocationChoices: () => void };
}) {
  const container = useRef<HTMLDivElement>(null);
  const coverOverview = !!layout;
  const onLocationChoices = useRef(layout?.onLocationChoices);
  const map = useRef<Awaited<ReturnType<typeof createStudioMap>> | null>(null);
  const openingCamera = useRef(atlasCamera);
  const lastView = useRef<{ center: Coordinates; zoom: number; bearing: number } | undefined>(undefined);
  const [loadedMap, setLoadedMap] = useState<Awaited<ReturnType<typeof createStudioMap>>>();
  const copyRequest = useRef(0);
  const [localMode, setLocalMode] = useState<BasemapMode>("historical");
  const mode = styleMode ?? localMode;
  const setMode = onModeChange ?? setLocalMode;
  const appearance = appearances?.[mode];
  const [mapState, setMapState] = useState<"loading" | "ready" | "failed">("loading");
  const [rasterStatus, setRasterStatus] = useState<RasterStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<{ center: Coordinates; zoom: number; bearing: number }>();
  const [cursor, setCursor] = useState<Coordinates | null>(null);
  const [localSelection, setLocalSelection] = useState<MapSelection | null>(null);
  const selection = selectionControl ? selectionControl.value : localSelection;
  const setSelection = selectionControl?.onChange ?? setLocalSelection;
  const [copyStatus, setCopyStatus] = useState("");
  const [query, setQuery] = useState("");
  const results = useMemo(() => query.trim() ? searchReferencePoints(query) : [], [query]);
  const helpId = useId();
  const searchId = useId();
  const locationRef = useRef(locationControl);
  const regionRef = useRef(regionControl);
  const routeRef = useRef(routeControl);
  const mapClickId = useRef(0);
  const chooser = useRef<HTMLDivElement>(null);
  const chooserButton = useRef<HTMLButtonElement>(null);
  const chooserId = useId();
  const categoryId = useId();
  const languageId = useId();
  const [choiceIds, setChoiceIds] = useState<string[] | "all">([]);
  const [showLocations, setShowLocations] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showRegions, setShowRegions] = useState(true);
  const [showRegionLabels, setShowRegionLabels] = useState(true);
  const [showLocalRoutes, setShowLocalRoutes] = useState(true);
  const [showCharacters, setShowCharacters] = useState(true);
  const [showIllustrative, setShowIllustrative] = useState(true);
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState<"ar" | "en">("ar");
  const locationEnabled = !!locationControl;
  const regionEnabled = !!regionControl;
  const regionCapture = !!regionControl?.onCapture;
  const { capture: locationCapture, dragPoint, records = emptyRecords, overlays = emptyOverlays, vertices = emptyVertices,
    focus, styles, aliases, selectedId, highlightedIds, categoryRecords = records } = locationControl ?? {};
  const routeCapture = !!routeControl?.onCapture;
  const capture = locationCapture || regionCapture || routeCapture;
  const { lines: routeLines, focus: routeFocus, handles: routeHandles, playback } = routeControl ?? {};
  const showRoutes = routeControl?.visible ?? showLocalRoutes;
  const regionBoundaries = regionControl?.boundaries;
  const regionFocus = regionControl?.focus;
  const regionDrawing = regionControl?.drawing;
  const allRegionLabels = regionControl?.labels ?? emptyRegionLabels;
  const regionLabels = useMemo(() => !showRegionLabels || regionCapture ? emptyRegionLabels : showIllustrative
    ? allRegionLabels : allRegionLabels.filter(label => !label.illustrativeAnchor),
  [allRegionLabels, showRegionLabels, regionCapture, showIllustrative]);
  const regionZoom = view?.zoom;
  const visibleRegions = useMemo(() => showRegions && regionBoundaries && regionZoom !== undefined
    ? collection(regionBoundaries.features.filter(row => regionZoom >= Number(row.properties?.minZoom) && regionZoom <= Number(row.properties?.maxZoom)
      && (showIllustrative || row.properties?.treatment !== "illustrative")))
    : emptyRegionFeatures, [showRegions, regionBoundaries, regionZoom, showIllustrative]);
  const visibleLines = useMemo(() => !showRoutes || !routeLines ? emptyRouteLines : showIllustrative ? routeLines
    : { ...routeLines, features: routeLines.features.filter(line => line.properties.confidence !== "illustrative") },
  [showRoutes, routeLines, showIllustrative]);
  const chooseRegionLabel = useCallback((id: string) => regionRef.current?.onChoose([id]), []);
  const overlayKinds = [...new Set(overlays.map(overlay => overlay.kind))];
  const categories = useMemo(() => Array.from(new Set(categoryRecords.map(record => record.featureType)))
    .sort((a, b) => categoryName(a).localeCompare(categoryName(b), "ar")), [categoryRecords]);
  const currentCategory = categories.includes(category) ? category : "";
  const filtered = useMemo(() => currentCategory ? records.filter(record => record.featureType === currentCategory) : records,
    [currentCategory, records]);
  const locationData = useMemo(() => locationFeatures(showLocations ? filtered : emptyRecords, styles, showLabels),
    [filtered, showLocations, styles, showLabels]);
  const chooserOpen = choiceIds === "all" || choiceIds.length > 0;
  const choiceRecords = useMemo(() => {
    if (choiceIds === "all" || !choiceIds.length) return emptyRecords;
    const ids = new Set(choiceIds);
    return filtered.filter(record => ids.has(record.id)).sort((a, b) =>
      confidencePriority[a.confidence] - confidencePriority[b.confidence] || a.id.localeCompare(b.id, "en"));
  }, [choiceIds, filtered]);

  useEffect(() => { locationRef.current = locationControl; }, [locationControl]);
  useEffect(() => { onLocationChoices.current = layout?.onLocationChoices; }, [layout?.onLocationChoices]);
  useEffect(() => { regionRef.current = regionControl; }, [regionControl]);
  useEffect(() => { routeRef.current = routeControl; }, [routeControl]);
  useEffect(() => { mapClickId.current++; }, [filtered, showLocations]);
  useEffect(() => { mapClickId.current++; }, [visibleRegions, regionCapture, locationData, visibleLines, routeCapture]);
  useEffect(() => {
    if (mapState === "failed" || (mapState === "ready" && rasterStatus !== "loading" && mode === "historical")) onTerrainSettled?.();
  }, [mapState, rasterStatus, mode, onTerrainSettled]);

  const copy = useCallback(async (coordinates: Coordinates) => {
    const request = ++copyRequest.current;
    try {
      await navigator.clipboard.writeText(formatCoordinates(coordinates));
      if (request === copyRequest.current) setCopyStatus("نُسخت الإحداثيات.");
    } catch {
      if (request === copyRequest.current) setCopyStatus("تعذّر النسخ. يمكنك تحديد الإحداثيات ونسخها يدويًا.");
    }
  }, []);

  const selectAndCopy = useCallback((coordinates: Coordinates) => {
    setSelection({ coordinates });
    setCopyStatus("");
    void copy(coordinates);
  }, [copy, setSelection]);

  useEffect(() => {
    if (!container.current) return;
    const initialization = new AbortController();
    const initializationTimeout = window.setTimeout(() => {
      initialization.abort();
      map.current?.remove();
      map.current = null;
      setMapState("failed");
    }, 15_000);
    let cursorFrame = 0;
    let nextCursor: Coordinates | null = null;

    container.current.replaceChildren();
    void createStudioMap(container.current, {
      helpId,
      onReady: () => { window.clearTimeout(initializationTimeout); setMapState("ready"); },
      onView: next => { lastView.current = next; setView(next); onViewport?.(next); },
      onManualNavigate: () => routeRef.current?.playback?.suspendFollow(),
      onRasterStatus: setRasterStatus,
      onSelect: selectAndCopy,
      onDragSelection: locationEnabled ? coordinates => locationRef.current?.onCapture?.(coordinates) : undefined,
      onDragRouteVertex: (id, coordinates) => routeRef.current?.onDrag?.(id, coordinates),
      onMapClick: (coordinates, findLocations, findRegions, findRoutes) => {
        const click = ++mapClickId.current;
        const control = locationRef.current;
        if (routeRef.current?.onCapture) { routeRef.current.onCapture(coordinates); return; }
        if (regionRef.current?.onCapture) { regionRef.current.onCapture(coordinates); return; }
        if (control?.capture) { control.onCapture?.(coordinates); return; }
        function remaining() {
          setChoiceIds([]);
          const routes = routeRef.current?.onChoose && findRoutes();
          if (routes?.length) { routeRef.current?.onChoose?.(routes); return; }
          const regions = regionRef.current && findRegions();
          if (regions?.length) regionRef.current?.onChoose(regions);
          else if (!coverOverview) selectAndCopy(coordinates);
        }
        if (!control?.records.length) { remaining(); return; }
        void findLocations().then(({ ids, expand }) => {
          if (initialization.signal.aborted || click !== mapClickId.current || locationRef.current?.capture || regionRef.current?.onCapture || routeRef.current?.onCapture) return;
          if (expand) { setChoiceIds([]); expand(); return; }
          if (ids.length === 1) { setChoiceIds([]); locationRef.current?.onChoose(ids[0]); }
          else if (ids.length) {
            setChoiceIds(ids);
            onLocationChoices.current?.();
            requestAnimationFrame(() => chooser.current?.focus());
          } else remaining();
        }, () => {
          if (!initialization.signal.aborted && click === mapClickId.current && !locationRef.current?.capture && !regionRef.current?.onCapture && !routeRef.current?.onCapture) remaining();
        });
      },
      onCursor: coordinates => {
        nextCursor = coordinates;
        if (!cursorFrame) cursorFrame = requestAnimationFrame(() => {
          cursorFrame = 0;
          setCursor(nextCursor);
        });
      },
    }, initialization.signal, openingCamera.current, lastView.current, coverOverview).then(instance => {
      if (initialization.signal.aborted) instance.remove();
      else {
        map.current = instance;
        setLoadedMap(instance);
      }
    }, () => {
      window.clearTimeout(initializationTimeout);
      if (!initialization.signal.aborted) setMapState("failed");
    });

    return () => {
      initialization.abort();
      window.clearTimeout(initializationTimeout);
      cancelAnimationFrame(cursorFrame);
      map.current?.remove();
      map.current = null;
    };
  }, [attempt, coverOverview, helpId, locationEnabled, onViewport, regionEnabled, selectAndCopy]);

  useEffect(() => {
    if (mapState === "ready") map.current?.setBasemap(mode);
  }, [mapState, mode]);

  useEffect(() => {
    if (mapState === "ready") map.current?.setAppearance(appearance);
  }, [mapState, appearance]);

  useEffect(() => {
    if (mapState !== "ready") return;
    if (capture) {
      if (dragPoint) map.current?.select(dragPoint, false, true);
      else map.current?.clearSelection();
    } else if (selection) map.current?.select(selection.coordinates);
    else map.current?.clearSelection();
  }, [mapState, selection, capture, dragPoint]);

  useEffect(() => {
    if (mapState === "ready" && locationEnabled) loadedMap?.setLocations(locationData);
  }, [mapState, loadedMap, locationEnabled, locationData]);

  useEffect(() => {
    if (mapState === "ready") loadedMap?.selectLocation(capture ? undefined : selectedId, capture ? undefined : highlightedIds);
  }, [mapState, loadedMap, capture, selectedId, highlightedIds]);

  useEffect(() => {
    if (mapState === "ready" && locationEnabled) loadedMap?.setLocationPreview(
      overlays.filter(overlay => overlay.kind === "modern" || overlay.kind === "previous"), vertices);
  }, [mapState, loadedMap, locationEnabled, overlays, vertices]);

  useEffect(() => {
    if (mapState === "ready" && focus) loadedMap?.focusLocation(focus.geometry);
  }, [mapState, loadedMap, focus]);

  useEffect(() => {
    if (mapState === "ready") loadedMap?.setRegions(visibleRegions);
  }, [mapState, loadedMap, visibleRegions]);
  useEffect(() => {
    if (mapState === "ready" && regionFocus) loadedMap?.fitPoints(regionFocus.points);
  }, [mapState, loadedMap, regionFocus]);

  useEffect(() => {
    if (mapState === "ready") loadedMap?.setRegionDrawing(regionDrawing ? regionDrawingFeatures(regionDrawing) : emptyRegionFeatures);
  }, [mapState, loadedMap, regionDrawing]);
  useEffect(() => {
    if (mapState !== "ready" || !loadedMap) return;
    function update() {
      const frame = playback?.getFrame();
      if (!frame) { loadedMap?.setRoutes(visibleLines); return; }
      const data = showIllustrative && showRoutes && showCharacters ? frame.data : { ...frame.data,
        features: frame.data.features.filter(feature => (showIllustrative || feature.properties.confidence !== "illustrative")
          && (feature.geometry.type === "Point" ? showCharacters : showRoutes)) };
      const follow = frame.follow;
      loadedMap?.setRoutes(data, showCharacters && follow && (showIllustrative || follow.confidence !== "illustrative")
        ? follow.point : undefined);
    }
    update();
    return playback?.subscribeFrame(update);
  }, [mapState, loadedMap, visibleLines, playback, showRoutes, showCharacters, showIllustrative]);
  useEffect(() => {
    if (mapState === "ready") loadedMap?.setRouteHandles(routeHandles ?? []);
  }, [mapState, loadedMap, routeHandles]);
  useEffect(() => {
    if (mapState === "ready" && routeFocus) loadedMap?.fitPoints(routeFocus.points);
  }, [mapState, loadedMap, routeFocus]);

  useEffect(() => {
    if (mapState === "ready" && restoreViewport) loadedMap?.restoreView(restoreViewport);
  }, [mapState, loadedMap, restoreViewport]);
  useEffect(() => {
    if (mapState !== "ready" || !discoveryFocus) return;
    loadedMap?.fitJourney(discoveryFocus.points, container.current?.closest(".atlas-stage")
      ?.querySelector(".atlas-panel:is([data-guide-open], [data-place-open]):not([hidden])")?.getBoundingClientRect(), terrainDetailZoom);
    return () => loadedMap?.cancelJourneyFit();
  }, [mapState, loadedMap, discoveryFocus]);

  const ready = mapState === "ready";
  const canFrameJourney = ready && !capture && !!playback;
  const requestJourneyFocus = useCallback((request: JourneyFocusRequest) => {
    if (!canFrameJourney || !loadedMap || request.playback !== playback) return;
    loadedMap.cancelJourneyFit();
    playback.suspendFollow();
    const points = request.kind === "locations" ? request.points
      : showRoutes && request.routeId ? playback.getRouteFocusPoints(request.routeId, showIllustrative) : [];
    if (points.length) loadedMap.fitJourney(points, container.current?.closest(".atlas-stage")
      ?.querySelector(".atlas-panel:not([hidden])")?.getBoundingClientRect());
  }, [canFrameJourney, loadedMap, playback, showRoutes, showIllustrative]);
  const journeyMapFocus = useMemo(() => ({ ready: canFrameJourney, showRoutes, showIllustrative, requestFocus: requestJourneyFocus }),
    [canFrameJourney, showRoutes, showIllustrative, requestJourneyFocus]);
  useEffect(() => {
    if (canFrameJourney) return () => loadedMap?.cancelJourneyFit();
  }, [canFrameJourney, loadedMap, playback]);
  const failed = mapState === "failed";
  const rasterFailed = rasterStatus === "partial" || rasterStatus === "unavailable";
  const source = basemaps[mode];
  const coordinates = cursor ?? view?.center;
  const enlarged = mode === "historical" && view && view.zoom > terrainDetailZoom;

  function closeChooser() {
    setChoiceIds([]);
    if (layout) layout.onCloseLocationChoices();
    else chooserButton.current?.focus();
  }

  function chooseLocation(id: string) {
    setChoiceIds([]);
    locationControl?.onChoose(id);
  }

  const overviewLabel = atlasCamera ? "إعادة عرض الأطلس" : "إعادة العرض الإقليمي";
  const overview = <button className="map-action map-reset" type="button" disabled={!ready} onClick={() => {
    playback?.suspendFollow();
    map.current?.reset(atlasCamera);
  }} aria-label={overviewLabel} title={overviewLabel}>
    <RotateCcw className="map-reset-icon" aria-hidden="true" />
    <span className="map-reset-label">{overviewLabel}</span>
  </button>;
  const viewToolbar = (
    <div className="map-toolbar">
      <div className="map-modes" role="group" aria-label="طبقة الأساس">
        {(["historical", "reference"] as const).map(item => (
          <button key={item} type="button" aria-pressed={mode === item} title={labels?.[item]?.en}
            onClick={() => setMode(item)}>
            {labels?.[item]?.ar.trim() || basemaps[item].label}
          </button>
        ))}
      </div>
      {!layout && overview}
    </div>
  );
  const locationOptions = (categoryRecords.length > 0 && <div className="map-location-controls" role="group" aria-label="خيارات المواقع التاريخية">
      <div className="map-location-select">
        <label htmlFor={categoryId}>الفئة</label>
        <select id={categoryId} value={currentCategory} onChange={event => setCategory(event.target.value)}>
          <option value="">جميع الفئات</option>
          {categories.map(item => <option value={item} key={item}>{categoryName(item)}</option>)}
        </select>
      </div>
      <div className="map-location-select">
        <label htmlFor={languageId}>لغة التسميات</label>
        <select id={languageId} value={language} onChange={event => setLanguage(event.target.value === "en" ? "en" : "ar")}>
          <option value="ar">العربية</option><option value="en">English</option>
        </select>
      </div>
    </div>
  );
  const layerOptions = (locationControl || regionControl || routeControl) && <details className="map-layer-controls" open={!compactControls}>
      <summary className="map-action">طبقات الخريطة</summary>
      <div className="map-location-controls" role="group" aria-label="طبقات الخريطة">
        {regionControl && <><label><input type="checkbox" checked={showRegions} onChange={event => setShowRegions(event.target.checked)} /> حدود الأقاليم</label>
          <label><input type="checkbox" checked={showRegionLabels} onChange={event => setShowRegionLabels(event.target.checked)} /> تسميات الأقاليم</label></>}
        {locationControl && <><label><input type="checkbox" checked={showLocations} onChange={event => setShowLocations(event.target.checked)} /> المواقع على الخريطة</label>
          <label><input type="checkbox" checked={showLabels} onChange={event => setShowLabels(event.target.checked)} /> تسميات المواقع</label></>}
        {routeControl && <><button type="button" className="map-action" aria-pressed={showRoutes}
          onClick={() => (routeControl.onVisibility ?? setShowLocalRoutes)(!showRoutes)}>طبقة المسارات</button>
          <label><input type="checkbox" checked={showCharacters} onChange={event => {
            setShowCharacters(event.target.checked);
            if (!event.target.checked) playback?.suspendFollow();
          }} /> مؤشرات الشخصيات</label></>}
        {(regionControl || routeControl) && <label><input type="checkbox" checked={showIllustrative}
          onChange={event => {
            const visible = event.target.checked;
            setShowIllustrative(visible);
            if (!visible && playback?.getFrame()?.follow?.confidence === "illustrative") playback.suspendFollow();
          }} /> العناصر التوضيحية</label>}
      </div>
    {compactControls && locationOptions}
  </details>;
  const viewControls = compactControls ? <div className="admin-map-controls">{viewToolbar}{layerOptions}</div>
    : <>{viewToolbar}{layerOptions}{locationOptions}</>;
  const referenceSearch = mode === "reference" && ready && !locationControl?.active && !regionCapture && !routeCapture && (
    <div className="reference-search" role="search" aria-label="البحث المحلي عن نقاط مرجعية">
      <label htmlFor={searchId}>بحث محلي عن نقاط مرجعية</label>
      <input id={searchId} type="search" dir="auto" autoComplete="off"
        value={query} onChange={event => setQuery(event.target.value)} />
      {query.trim() && (
        results.length ? (
          <ul className="reference-results" aria-label="نتائج البحث">
            {results.map(({ name, coordinates }) => (
              <li key={name}>
                <button type="button" className="map-action" onClick={() => {
                  ++copyRequest.current;
                  setCopyStatus("");
                  setSelection({ name, coordinates });
                  map.current?.select(coordinates, true);
                }}>{name}</button>
              </li>
            ))}
          </ul>
        ) : <p role="status">لا توجد نقطة مرجعية مطابقة.</p>
      )}
    </div>
  );
  const viewport = (
    <div className="map-viewport" data-raster-status={ready ? rasterStatus : mapState}
      data-location-count={locationData.points.features.length + locationData.areas.features.length}
      data-region-boundary-count={visibleRegions.features.length}
      data-route-count={new Set(visibleLines.features.map(line => line.properties.routeId)).size}
      data-zoom={view?.zoom} data-bearing={view?.bearing} data-center={view && formatCoordinates(view.center)}>
      <div className="map-canvas" ref={container} />
      {ready && loadedMap && labelPreview &&
        <Suspense><LabelPreview style={labelPreview} map={loadedMap} layoutKey={selection} /></Suspense>}
      {ready && loadedMap && (locationData.labels.length > 0 || regionLabels.length > 0) &&
        <LocationLabels map={loadedMap} labels={locationData.labels} language={language} regionLabels={regionLabels}
          regionLanguage={regionControl?.language ?? "ar"} onChooseRegion={chooseRegionLabel} referenceQuery={mode === "reference" ? query : ""} />}
      {!layout && referenceSearch}
      {failed && (
        <div className="map-startup">
          <p className="studio-status" data-kind="error" role="alert">تعذّر تشغيل الخريطة التفاعلية. يلزم متصفح يدعم WebGL.</p>
          <button type="button" className="map-action" onClick={() => {
            setMapState("loading");
            setAttempt(value => value + 1);
          }}>إعادة تشغيل الخريطة</button>
        </div>
      )}
      {ready && (
        <a className="map-credit studio-focus-over-map" dir="ltr" lang="en" href={source.creditUrl}>{source.credit}</a>
      )}
    </div>
  );
  const feedback = (
    <div className="map-feedback">
      <p id={helpId}>{capture ? "حدّد موضعًا على الخريطة أو استخدم مفاتيح الأسهم ثم اختر مركز العرض."
        : layout ? "اختر علامة أو ابحث في المواقع. استخدم مفاتيح الأسهم لتحريك الخريطة."
          : "انقر على الخريطة لنسخ الإحداثيات، أو استخدم مفاتيح الأسهم وحدّد مركز العرض."}</p>
      {!layout && !failed && <p role="status">{ready ? statusText[rasterStatus] : statusText.loading}</p>}
      {!layout && ready && rasterFailed && (
        <button type="button" className="map-action" onClick={() => map.current?.setBasemap(mode)}>
          إعادة تحميل الخلفية
        </button>
      )}
      {enlarged && <p>تضاريس مكبّرة فوق دقتها الأصلية. اعرض المنطقة كاملة لرؤية التضاريس بوضوح.</p>}
      {overlayKinds.length > 0 && <ul className="map-location-legend" aria-label="مفتاح معاينة الموقع">
        {overlayKinds.map(kind => <li key={kind} data-kind={kind}>{overlayLabels[kind]}</li>)}
      </ul>}
      {!!visibleLines.features.length && <ul className="map-location-legend map-route-legend" aria-label="مفتاح المسارات">
        {[...new Set(visibleLines.features.map(line => line.properties.confidence))].map(confidence =>
          <li key={confidence} data-confidence={confidence}>{confidenceNames[confidence]}</li>)}
      </ul>}
      {visibleLines.features.some(line => line.properties.confidence === "illustrative") &&
        <p className="map-route-warning">{illustrativeRouteWarning}</p>}
      {showLocations && !overlayKinds.includes("uncertainty") && locationData.uncertainty.features.length > 0 &&
        <ul className="map-location-legend" aria-label="مفتاح المواقع التاريخية">
          <li data-kind="uncertainty">{overlayLabels.uncertainty}</li>
        </ul>}
    </div>
  );
  const coordinatesBar = (
    <div className="coordinates-bar">
      <div>
        <p>{cursor ? "المؤشر" : "مركز العرض"} <bdi dir="ltr">WGS 84</bdi></p>
        <code dir="ltr">{coordinates ? formatCoordinates(coordinates) : "—"}</code>
      </div>
      <button type="button" className="map-action" disabled={!ready || !view} onClick={() => {
        if (view && routeCapture) routeControl?.onCapture?.(view.center);
        else if (view && regionCapture) regionControl?.onCapture?.(view.center);
        else if (view && capture) locationControl?.onCapture?.(view.center);
        else if (view) selectAndCopy(view.center);
      }}>{routeCapture ? "استخدام مركز الخريطة للمسار" : regionCapture ? "استخدام مركز الخريطة للإقليم" :
        capture ? "استخدام مركز الخريطة للموقع" : "تحديد المركز ونسخه"}</button>
      {!layout && !capture && records.length > 0 && <button type="button" className="map-action" ref={chooserButton}
        aria-expanded={chooserOpen} aria-controls={chooserOpen ? chooserId : undefined}
        onClick={() => { setChoiceIds("all"); requestAnimationFrame(() => chooser.current?.focus()); }}>اختيار موقع من الخريطة</button>}
      {!capture && selection && (
        <div className="map-selection">
          <p>{selection.name ? `${selection.name} · نقطة مرجعية تقريبية` : "النقطة المحدّدة"}</p>
          <code dir="ltr">{formatCoordinates(selection.coordinates)}</code>
          <button type="button" className="map-action" onClick={() => void copy(selection.coordinates)}>
            نسخ الإحداثيات
          </button>
        </div>
      )}
      <p role="status">{copyStatus}</p>
    </div>
  );
  const locationChoices = !capture && chooserOpen && (
    <div className="map-location-details map-location-chooser" id={chooserId} ref={chooser} tabIndex={-1} role="region" aria-label="اختيار موقع"
      onKeyDown={event => { if (event.key === "Escape" && !layout) closeChooser(); }}>
      <div className="map-location-actions"><h3>{choiceIds === "all" ? "اختيار موقع" : "مواقع متقاربة"}</h3>
        <button type="button" className="map-action" onClick={closeChooser}>إغلاق قائمة المواقع</button></div>
      {choiceIds !== "all" && choiceRecords.length <= 8 ? <ul className="atlas-overlap-list">
        {choiceRecords.map(record => <li key={record.id}><button type="button" className="map-action" onClick={() => chooseLocation(record.id)}>
          <LocationSymbol category={record.featureType} />
          <span><bdi>{locationName(record, language)}</bdi>
            <small>{categoryName(record.featureType)} · {locationAccuracy[record.accuracy]} · {locationConfidence[record.confidence]}</small></span>
        </button></li>)}
      </ul> : <Suspense fallback={<p role="status">جارٍ تحميل المواقع…</p>}>
        <LocationList key={choiceIds === "all" ? "all" : choiceIds.join(",")} records={choiceIds === "all" ? filtered : choiceRecords}
          aliases={aliases} language={language} selected={selectedId} onChoose={chooseLocation} paginationFirst={!!layout} />
      </Suspense>}
      {choiceIds !== "all" && (
        <button type="button" className="map-action" onClick={() => layout ? closeChooser() : setChoiceIds("all")}>البحث في كل المواقع</button>
      )}
    </div>
  );

  if (layout) return <JourneyMapFocusContext value={journeyMapFocus}>{layout.render({
    viewport,
    overview,
    settings: <>{viewControls}{referenceSearch}{coordinatesBar}{feedback}</>,
    status: !failed && (rasterStatus !== "ready" || enlarged) && (
      <div className="atlas-raster-status">
        <p className="studio-status" role="status">{ready ? statusText[rasterStatus] || "التضاريس للعرض الإقليمي." : statusText.loading}</p>
        {ready && rasterFailed && <button className="map-action" type="button" onClick={() => map.current?.setBasemap(mode)}>
          إعادة تحميل الخلفية
        </button>}
      </div>
    ),
    locationDirectory: layout.renderLocationDirectory({ records: locationControl?.directoryRecords?.filter(record =>
      !currentCategory || record.featureType === currentCategory) ?? filtered, aliases, language, selected: selectedId,
      onChoose: id => {
        setChoiceIds([]);
        locationControl?.onChoose(id);
      },
    }),
    locationChoices: Array.isArray(choiceIds) && choiceIds.length > 0 ? locationChoices : null,
    clearLocationChoices: () => setChoiceIds([]),
  })}</JourneyMapFocusContext>;

  return <>
    {viewControls}
    {labelPreview && (
      <div className="map-preview-controls" role="group" aria-label="مستويات تكبير معاينة التسميات">
        <span>عينات تسميات تقريبية</span>
        {[4, 6, 9].map(zoom => (
          <button key={zoom} className="map-action" type="button" disabled={!ready}
            aria-label={`معاينة التسميات عند التكبير ${zoom}`}
            onClick={() => map.current?.showPreviewZoom(referencePoints[0].coordinates, zoom)}>{zoom}</button>
        ))}
      </div>
    )}
    <div className="map-journey-container">
      <div className="map-journey-layout">{viewport}
        <JourneyMapFocusContext value={journeyMapFocus}>{journeyStory}</JourneyMapFocusContext>
      </div>
    </div>
    {feedback}
    {coordinatesBar}
    {locationChoices}
  </>;
}
