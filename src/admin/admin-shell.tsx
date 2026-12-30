"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { ClipboardList, List, Map as MapIcon, Redo2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { defaultLabelStyle, defaultMapStyle, labelDefaults, rasterByMode, type BasemapMode } from "../domain/appearance";
import { locationAppearanceSchema, locationStyleSettingsSchema } from "../domain/location-appearance";
import { matchingRegions, type Region, type RegionFilters } from "../domain/regions";
import { bindingCollection, type CollectionName, type StudioRecord } from "../domain/studio-data";
import { homeCurationCollection } from "../domain/home-curation-schema";
import type { DataIssue } from "../domain/data-validation";
import type { DiscoveryOwner } from "../domain/discovery";
import { MapWorkspace, type MapSelection } from "../map/map-workspace";
import { RegionControls } from "../map/region-controls";
import { regionFeatures } from "../map/region-features";
import { mapLabels } from "../services/studio/map-labels";
import type { StudioEditorPort } from "../services/studio/editor-port";
import { adminMapPreview, type AdminPreviewMode } from "./admin-preview";
import {
  adminSections, entityKey, readPickerPreferences, savePickerPreferences, workbenchLabels,
  type AdminSection, type Entity,
} from "./admin-entities";
import { discoveryEntities, relationshipTarget } from "./record-discovery";
import { DraftFeedback } from "./draft-feedback";
import { EditorLinksContext, readEditorView, restoreEditorView, type EditorView } from "./editor-view";
import { EditorialState, findEditorField, focusEditorIssue } from "./editor-section";
import type { LocationPreview } from "./location-editor";
import { DrawnVertices } from "./location-geometry";
import { createLocationForm, formGeometry, setManualModernPoint, setMapCoordinate, type LocationForm, type MapTarget } from "./location-form";
import { readDecimal, readLocationPoint, readLocationPolygon, type Location } from "./location-draft";
import { inLocationMap, locationRadius, type LocationOverlay } from "../map/location-layers";
import type { Position } from "../domain/data-values";
import { changeRing, createRegionForm, moveRegionPoint, newRegionPeriod, previewRegion, regionDrawing,
  ringCanClose, type RegionForm, type RegionMapTarget } from "./region-form";
import type { StyleTab } from "./style-editor";
import { useAdminDraft } from "./use-admin-draft";
import { PaneDivider, useAdminPanelSize, useCompactAdmin, WorkspacePanel } from "./workspace-layout";
import { workbenchCollection } from "../domain/workbench";
import { createWorkbenchEdit, type WorkbenchTarget } from "./workbench-draft";
import { editorName, isFormDirty, isLocationDirty, useAdminEditorSessions, type AdminEditorSession } from "./admin-editor-sessions";
import type { RelatedRecordFocus } from "./editor-section";
import type { Route } from "../domain/routes";
import { assembleRoute, makeRouteForm, newRouteVariant, type RouteForm, type RouteMapTarget } from "./route-form";
import { useRouteBuilder, type RouteEditState } from "./use-route-builder";
import { AtlasDisplayFields } from "./atlas-display-fields";
import { useAdminJourney } from "./use-admin-journey";
import { StudioDashboard } from "./studio-dashboard";
import type { StudioNextTask } from "../domain/studio-tasks";

const editorLoading = () => <p role="status">جارٍ تحميل المحرر…</p>;
const LocationEditor = dynamic(() => import("./location-editor.tsx").then(module => module.LocationEditor), { loading: editorLoading });
const RegionEditor = dynamic(() => import("./region-editor.tsx").then(module => module.RegionEditor), { loading: editorLoading });
const RouteEditor = dynamic(() => import("./route-editor.tsx").then(module => module.RouteEditor), { loading: editorLoading });
const WorkbenchEditor = dynamic(() => import("./workbench-editor.tsx").then(module => module.WorkbenchEditor), { loading: editorLoading });
const DraftPanel = dynamic(() => import("./draft-panel.tsx").then(module => module.DraftPanel), { loading: editorLoading });
const ExportPanel = dynamic(() => import("./draft-panel.tsx").then(module => module.ExportPanel), { loading: editorLoading });
const StyleEditor = dynamic(() => import("./style-editor.tsx").then(module => module.StyleEditor), { loading: editorLoading });
const RecordInspector = dynamic(() => import("./record-inspector.tsx").then(module => module.RecordInspector), { loading: editorLoading });
const EntityPicker = dynamic(() => import("./entity-picker.tsx").then(module => module.EntityPicker), { loading: editorLoading });
const AdminDiscoveryPreview = dynamic(() => import("./discovery-preview.tsx").then(module => module.AdminDiscoveryPreview));
const HomeCurationEditor = dynamic(() => import("./home-curation-editor.tsx").then(module => module.HomeCurationEditor), { loading: editorLoading });
const BulkRouteVisibility = dynamic(() => import("./editorial-panel.tsx").then(module => module.BulkRouteVisibility));
const CompletenessPanel = dynamic(() => import("./editorial-panel.tsx").then(module => module.CompletenessPanel), { loading: editorLoading });
const RegionList = dynamic(() => import("../map/region-list.tsx").then(module => module.RegionList), { loading: editorLoading });

type InspectorView = "selection" | "changes";
type Workspace = "map" | "records" | "review";
type MapTool = "basemaps" | "styles" | "preview" | "curation";
type ReviewTool = "changes" | "maintenance" | "exports" | "record";
const wideLayout = "(min-width: 84rem)";
const getWide = () => window.matchMedia(wideLayout).matches;
const getServerWide = () => false;
function subscribeWide(change: () => void) {
  const media = window.matchMedia(wideLayout);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}
type SelectionHistory = { entries: (MapSelection | null)[]; index: number };
const noLocations: Location[] = [];
const noRegions: Region[] = [];
const noRegionStyles: StudioRecord<"label-styles">[] = [];
const noVertices: Position[] = [];

type CaptureCheckpoint = { view?: EditorView; location?: LocationForm; region?: RegionForm; route?: RouteEditState; locationFocus?: LocationPreview };
type RelatedReturn = { parent: string; child: string; view?: EditorView; select?: (id: string) => void };

function AdminWorkspace({ studio }: { studio: StudioEditorPort }) {
  const compactViewport = useCompactAdmin();
  const layoutRef = useRef<HTMLDivElement>(null);
  const panels = useAdminPanelSize(layoutRef);
  const compact = compactViewport || panels.cramped;
  const wide = useSyncExternalStore(subscribeWide, getWide, getServerWide);
  const triple = wide && panels.wide;
  const [workspace, setWorkspace] = useState<Workspace>();
  const activeWorkspace = workspace ?? (compact ? "map" : "records");
  const [browserOpen, setBrowserOpen] = useState(true);
  const [resultsOnly, setResultsOnly] = useState(false);
  const [mapTool, setMapTool] = useState<MapTool>("preview");
  const [mapToolsOpen, setMapToolsOpen] = useState(false);
  const [previewVisited, setPreviewVisited] = useState(false);
  const [curationVisited, setCurationVisited] = useState(false);
  const [curationDirty, setCurationDirty] = useState(false);
  const [atlasDirty, setAtlasDirty] = useState(false);
  const [reviewTool, setReviewTool] = useState<ReviewTool>("changes");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [changesVisited, setChangesVisited] = useState(false);
  const [transferVisited, setTransferVisited] = useState(false);
  const [bindingRequest, setBindingRequest] = useState<{ id: string; sequence: number }>();
  const [related, setRelated] = useState<RelatedRecordFocus>();
  const [relatedFallback, setRelatedFallback] = useState<Entity>();
  const [selectedResult, setSelectedResult] = useState<string | null>(null);
  const [toolKey, setToolKey] = useState<string>();
  const [reviewKey, setReviewKey] = useState<string>();
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [pendingIssue, setPendingIssue] = useState<DataIssue>();
  const [reviewReturn, setReviewReturn] = useState<{ field: HTMLElement | null; scroll: number; tool: ReviewTool }>();
  const [section, setSection] = useState<AdminSection>(adminSections[0]);
  const [pickerScope, setPickerScope] = useState<CollectionName | "">("");
  const [selected, setSelected] = useState<string | null>(null);
  const [preview, setPreview] = useState<AdminPreviewMode>("working");
  const workingPreview = preview === "working";
  const [mode, setMode] = useState<BasemapMode>("historical");
  const [styleTab, setStyleTab] = useState<StyleTab>("raster");
  const [styleIds, setStyleIds] = useState<Partial<Record<BasemapMode | "labels", string>>>({});
  const [mapPreviewOpen, setMapPreviewOpen] = useState(false);
  const editors = useAdminEditorSessions();
  const editorViews = useRef(new Map<string, EditorView>());
  const editorFocus = useRef<HTMLElement>(null);
  const editorWidthBeforeExpansion = useRef<number>(undefined);
  const checkpoints = useRef(new Map<string, CaptureCheckpoint>());
  const [relatedReturns, setRelatedReturns] = useState<RelatedReturn[]>([]);
  const activeEditor = editors.active;
  const [capturing, setCapturing] = useState(false);
  const [locationFocus, setLocationFocus] = useState<LocationPreview>();
  const { locationForm, regionForm, workbench, locationError: drawingError, regionError } = activeEditor ?? {};
  const hasPendingCapture = !!(activeEditor?.locationTarget || activeEditor?.regionTarget || activeEditor?.route?.target);
  const returnLink = relatedReturns.at(-1);
  const mapTarget = workingPreview && capturing ? activeEditor?.locationTarget : undefined;
  const regionTarget = workingPreview && capturing ? activeEditor?.regionTarget : undefined;
  const workbenchTarget = workbench?.target;
  const setLocationForm = (action: React.SetStateAction<LocationForm | undefined>) => editors.update("locationForm", action);
  const setRegionForm = (action: React.SetStateAction<RegionForm | undefined>) => editors.update("regionForm", action);
  const setMapTarget = (target?: MapTarget) => editors.update("locationTarget", target);
  const setRegionTarget = (target?: RegionMapTarget) => editors.update("regionTarget", target);
  const setDrawingError = (error: string) => editors.update("locationError", error);
  const setRegionError = (error: string) => editors.update("regionError", error);
  const [regionFilters, setRegionFilters] = useState<RegionFilters>({});
  const [regionLanguage, setRegionLanguage] = useState<"ar" | "en">("ar");
  const [regionChoice, setRegionChoice] = useState<string[] | "all">();
  const [preferences, setPreferences] = useState(readPickerPreferences);
  const [history, setHistory] = useState<SelectionHistory>({ entries: [null], index: 0 });
  const mapButton = useRef<HTMLButtonElement>(null);
  const lastFocused = useRef<HTMLElement>(null);
  const resultOrigin = useRef<HTMLButtonElement>(null);
  const browserButton = useRef<HTMLButtonElement>(null);
  const inspectorButton = useRef<HTMLButtonElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);
  const backToStyles = useRef<HTMLButtonElement>(null);
  const styleReturn = useRef<{ field?: HTMLElement; scroll: number; page: number }>(undefined);
  const backToLocation = useRef<HTMLDivElement>(null);
  const backToRegion = useRef<HTMLDivElement>(null);
  const backToRoute = useRef<HTMLDivElement>(null);
  const regionChoiceHeading = useRef<HTMLHeadingElement>(null);
  const state = useAdminDraft(studio, keys => setPreferences(previous => ({
    ...previous, recentlyEdited: Array.from(new Set([...keys, ...previous.recentlyEdited])).slice(0, 12),
  })));
  const { dataset, changes, statuses } = state;
  const entities = useMemo(() => dataset ? discoveryEntities(dataset, changes, statuses) : [], [dataset, changes, statuses]);
  const byKey = useMemo(() => new Map(entities.map(entity => [entity.key, entity])), [entities]);
  const active = selected ? byKey.get(selected) : undefined;
  const toolEntity = toolKey ? byKey.get(toolKey) : undefined;
  const reviewEntity = reviewKey ? byKey.get(reviewKey) : undefined;
  const locationsVisible = section.id === "locations";
  const regionsVisible = section.id === "regions";
  const routesVisible = section.id === "routes";
  const { dataset: previewDataset, revision: previewRevision } = adminMapPreview(preview, state);
  const previewAtlas = previewDataset?.collections.settings[0]?.atlasDisplay;
  const routePreview = routesVisible || activeWorkspace === "map" && mapTool === "preview" && previewVisited;
  const routeBuilder = useRouteBuilder(previewDataset, routePreview, workingPreview,
    activeEditor?.route, action => editors.update("route", action), capturing);
  const routeForm = routeBuilder.form;
  const journey = useAdminJourney(!routeBuilder.target && routePreview ? routeBuilder.display : undefined,
    workingPreview ? routeForm?.route.id : undefined, state.writable);
  const locations = previewDataset?.collections.locations ?? noLocations;
  const regions = previewDataset?.collections.regions ?? noRegions;
  const regionStyleRecords = previewDataset?.collections["label-styles"] ?? noRegionStyles;
  const workingRegion = workingPreview && regionsVisible ? regionForm : undefined;
  const mapRegions = useMemo(() => workingRegion
    ? [...regions.filter(region => region.id !== workingRegion.record.id), previewRegion(workingRegion)]
    : regions, [regions, workingRegion]);
  const regionMatches = useMemo(() => matchingRegions(mapRegions, regionFilters), [mapRegions, regionFilters]);
  const regionData = useMemo(() => regionFeatures(regionMatches, regionStyleRecords), [regionMatches, regionStyleRecords]);
  const drawingRegion = !!regionTarget || !!workingRegion?.polygons.some(polygon => polygon.some(ring => !ring.closed));
  const regionOverlay = useMemo(() => workingRegion && drawingRegion ? regionDrawing(workingRegion, regionTarget) : undefined, [workingRegion, drawingRegion, regionTarget]);
  const regionKey = regionForm && entityKey("regions", regionForm.record.id);
  const previewSettings = previewDataset?.collections.settings[0]?.locationAppearance;
  const locationStyles = useMemo(() => {
    const parsed = locationStyleSettingsSchema.safeParse(previewSettings ?? {});
    return parsed.success ? parsed.data : undefined;
  }, [previewSettings]);
  const previewForm = workingPreview && locationsVisible ? locationForm : undefined;
  const previousPoint = activeEditor?.locationCaptureStart;
  const mapLocations = useMemo(() => {
    if (!previewForm) return locations;
    const geometry = formGeometry(previewForm);
    const parsedStyle = locationAppearanceSchema.safeParse(previewForm.record.appearance ?? {});
    const radius = readDecimal(previewForm.radius);
    const pending = { ...previewForm.record, geometry, appearance: parsedStyle.success ? parsedStyle.data : undefined,
      uncertaintyArea: readLocationPolygon(previewForm.uncertainty) ?? null,
      uncertaintyRadiusMeters: radius && radius > 0 ? radius : null };
    return [...locations.filter(record => record.id !== pending.id), pending];
  }, [locations, previewForm]);
  const overlays = useMemo(() => {
    const items: LocationOverlay[] = [];
    if (!previewForm) return items;
    const geometry = formGeometry(previewForm);
    if (geometry) items.push({ kind: "historical", geometry });
    const modern = previewForm.candidate?.position ?? (previewForm.modernEnabled
      ? readLocationPoint(previewForm.modernPoint.longitude, previewForm.modernPoint.latitude) : undefined);
    if (modern) items.push({ kind: "modern", geometry: { type: "Point", coordinates: modern } });
    if (mapTarget && previousPoint) {
      const coordinates = readLocationPoint(previousPoint.longitude, previousPoint.latitude);
      if (coordinates && inLocationMap(coordinates)) items.push({ kind: "previous", geometry: { type: "Point", coordinates } });
    }
    const uncertainty = readLocationPolygon(previewForm.uncertainty);
    if (uncertainty) items.push({ kind: "uncertainty", geometry: uncertainty });
    const radius = readDecimal(previewForm.radius);
    const circle = geometry?.type === "Point" && radius && radius > 0 ? locationRadius(geometry.coordinates, radius) : undefined;
    if (circle) items.push(circle);
    return items;
  }, [previewForm, mapTarget, previousPoint]);
  const movingPoint = mapTarget === "point" ? locationForm?.point : mapTarget === "modern" ? locationForm?.modernPoint : undefined;
  const targetPoint = movingPoint && readLocationPoint(movingPoint.longitude, movingPoint.latitude);
  const captureScope = mapTarget === "point" ? "الموضع التاريخي" : mapTarget === "modern" ? "المرجع الحديث" : "حدود المساحة";
  const locationDirty = isLocationDirty(locationForm);
  const locationKey = locationForm && entityKey("locations", locationForm.record.id);
  const hasPendingEditors = editors.pending.length > 0 || atlasDirty || curationDirty;

  useEffect(() => {
    if (!hasPendingEditors) return;
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [hasPendingEditors]);
  const maps = previewDataset?.collections.maps;
  const labels = useMemo(() => maps && mapLabels(maps), [maps]);
  const mapId = dataset?.collections.maps.find(map => map.mode === mode)?.id;
  const styleOptions = dataset?.collections["map-styles"].filter(style => style.mapId === mapId);
  const labelOptions = dataset?.collections["label-styles"];
  const mapStyle = styleOptions?.find(style => style.id === styleIds[mode]) ??
    (dataset && defaultMapStyle(dataset, mode)) ?? styleOptions?.[0];
  const labelStyle = labelOptions?.find(style => style.id === styleIds.labels) ??
    (dataset && defaultLabelStyle(dataset)) ?? labelOptions?.[0];
  const styleKey = styleTab === "raster" ? mapStyle && entityKey("map-styles", mapStyle.id) :
    styleTab === "labels" && labelStyle && entityKey("label-styles", labelStyle.id);
  const stylesVisible = activeWorkspace === "map" && mapTool === "styles" && (mapToolsOpen || mapPreviewOpen);
  const baseline = previewDataset && rasterByMode(previewDataset);
  const appearances = stylesVisible && preview === "working" && mapStyle ? { ...baseline, [mode]: mapStyle } : baseline;
  const workingLabel = labelStyle && !state.issues.some(issue =>
    issue.collection === "label-styles" && issue.recordId === labelStyle.id && issue.path[0] !== "name");
  const previewLabel = stylesVisible && styleTab !== "locations" ? (preview === "working" && workingLabel ? labelStyle :
    state.published && defaultLabelStyle(state.published.dataset)) ?? labelDefaults : undefined;

  useEffect(() => savePickerPreferences(preferences), [preferences]);

  // Software-keyboard obstruction (UX-13): when the visual viewport
  // shrinks, keep the focused editor field inside the visible panel
  // instead of leaving it below the keyboard. Instant scroll only, so
  // reduced-motion preferences are honoured.
  useEffect(() => {
    let frame = 0;
    function revealFocusedField() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const field = document.activeElement;
        if (!(field instanceof HTMLElement) ||
            !field.matches("input, select, textarea") ||
            !field.closest("#admin-inspector")) return;
        const rect = field.getBoundingClientRect();
        const visibleBottom = window.visualViewport?.height ?? window.innerHeight;
        if (rect.bottom > visibleBottom || rect.top < 0) {
          field.scrollIntoView({ block: "center", behavior: "auto" });
        }
      });
    }
    window.visualViewport?.addEventListener("resize", revealFocusedField);
    window.addEventListener("resize", revealFocusedField);
    document.addEventListener("focusin", revealFocusedField);
    return () => {
      cancelAnimationFrame(frame);
      window.visualViewport?.removeEventListener("resize", revealFocusedField);
      window.removeEventListener("resize", revealFocusedField);
      document.removeEventListener("focusin", revealFocusedField);
    };
  }, []);

  function toggleFavorite(key: string) {
    setPreferences(previous => ({
      ...previous,
      favorites: previous.favorites.includes(key)
        ? previous.favorites.filter(item => item !== key)
        : [...previous.favorites, key],
    }));
  }

  const selectPin = useCallback((point: MapSelection) => {
    setHistory(previous => {
      const current = previous.entries[previous.index];
      if (current?.name === point.name && current?.coordinates[0] === point.coordinates[0] &&
          current?.coordinates[1] === point.coordinates[1]) return previous;
      const entries = [...previous.entries.slice(0, previous.index + 1), point].slice(-50);
      return { entries, index: entries.length - 1 };
    });
  }, []);

  function focusPanel(id: string) {
    requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
  }

  function focusResults() {
    requestAnimationFrame(() => {
      const origin = resultOrigin.current;
      if (origin?.isConnected && origin.getClientRects().length) origin.focus({ preventScroll: true });
      else document.querySelector<HTMLInputElement>("#admin-browser input[type=search]")?.focus({ preventScroll: true });
    });
  }

  function closeBrowser() {
    setBrowserOpen(false);
    if (compact || !inspectorVisible) {
      setWorkspace("map");
      requestAnimationFrame(() => mapButton.current?.focus());
    } else {
      requestAnimationFrame(() => browserButton.current?.focus());
    }
  }

  function showResults(restore = false, keepEditor = false) {
    if (editorWidthBeforeExpansion.current !== undefined) {
      panels.sizes(false, true).inspector.change(editorWidthBeforeExpansion.current);
      editorWidthBeforeExpansion.current = undefined;
    }
    setCapturing(false);
    setWorkspace("records");
    setBrowserOpen(true);
    setResultsOnly(!keepEditor);
    if (restore) focusResults();
    else focusPanel("admin-browser-title");
  }

  function closeInspector() {
    setCapturing(false);
    if (activeWorkspace === "records") {
      setResultsOnly(true);
      if (browserOpen) focusResults();
      else requestAnimationFrame(() => browserButton.current?.focus());
    }
    else if (activeWorkspace === "map") {
      setMapToolsOpen(false);
      requestAnimationFrame(() => mapButton.current?.focus());
    } else {
      setReviewOpen(false);
      requestAnimationFrame(() => changeButton.current?.focus());
    }
  }

  function showMap() {
    setCapturing(false);
    setWorkspace("map");
    setMapToolsOpen(false);
  }

  function openInspector(view: InspectorView, origin?: HTMLElement | null) {
    setCapturing(false);
    if (view === "changes") {
      openReviewTool("changes");
      return;
    } else {
      const result = origin?.closest<HTMLButtonElement>(".admin-result") ??
        (document.activeElement instanceof HTMLElement ? document.activeElement.closest<HTMLButtonElement>(".admin-result") : null);
      if (result) resultOrigin.current = result;
      setWorkspace("records");
      setResultsOnly(false);
      setInspectorOpen(true);
    }
    focusPanel("admin-inspector-title");
  }

  function openMapTool(tool: MapTool) {
    setCapturing(false);
    setWorkspace("map");
    setMapTool(tool);
    setMapToolsOpen(true);
    if (tool === "preview") setPreviewVisited(true);
    if (tool === "curation") setCurationVisited(true);
    focusPanel("admin-inspector-title");
  }

  function returnFromStylePreview() {
    setMapPreviewOpen(false);
    openMapTool("styles");
    const view = styleReturn.current;
    styleReturn.current = undefined;
    if (!view) return;
    requestAnimationFrame(() => {
      const body = document.querySelector<HTMLElement>("#admin-inspector .admin-panel-body");
      window.scrollTo({ top: view.page, behavior: "instant" });
      body?.scrollTo({ top: view.scroll, behavior: "instant" });
      if (body && view.field?.isConnected) {
        body.dataset.restoringEditor = "";
        view.field.focus({ preventScroll: true });
        delete body.dataset.restoringEditor;
      }
    });
  }

  function openReviewTool(tool: ReviewTool) {
    setCapturing(false);
    setWorkspace("review");
    setReviewTool(tool);
    setReviewOpen(true);
    if (tool === "changes") setChangesVisited(true);
    if (tool === "exports") setTransferVisited(true);
    focusPanel("admin-inspector-title");
  }

  function dashboardScope(collection: CollectionName) {
    setPickerScope(collection);
    showResults(false, triple && recordInspector);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#admin-browser .admin-results .admin-result")?.focus({ preventScroll: true }));
  }
  function dashboardNext(task: StudioNextTask) {
    if (task === "reload") state.retry();
    else if (task === "resume-parked") {
      const parked = editors.pending[0];
      if (parked) resumeEditor(parked);
      else if (atlasDirty) openMapTool("preview");
      else if (curationDirty) openMapTool("curation");
    }
    else if (task === "browse-records") showResults(true, triple && recordInspector);
    else openReviewTool("changes");
  }
  function openRouteTools(fallback?: Entity) {
    setRelated(undefined);
    setRelatedFallback(fallback);
    setSection(adminSections.find(item => item.id === "routes")!);
    setSelected(null);
    editors.park();
    routeBuilder.clearFocus();
    openInspector("selection");
  }

  useEffect(() => {
    if (!related || activeWorkspace === "records" && resultsOnly) return;
    const panel = document.getElementById("admin-inspector");
    if (!panel) return;
    let frame = 0;
    let highlighted: HTMLElement | undefined;
    function reveal() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const relation = panel?.querySelector<HTMLElement>('[data-studio-related="' + CSS.escape(related!.key) + '"]');
        const record = related?.recordId && panel?.querySelector<HTMLElement>(`[data-studio-record="${CSS.escape(related.recordId)}"]`);
        const scope = relation || record;
        const target = scope && related?.fieldPath ? findEditorField(scope, related.fieldPath) : scope;
        if (!target || target === highlighted || target.closest("[hidden]")) return;
        if (target instanceof HTMLDetailsElement) target.open = true;
        for (let wrapper = target.parentElement; wrapper && wrapper !== panel; wrapper = wrapper.parentElement) {
          if (wrapper instanceof HTMLDetailsElement) wrapper.open = true;
        }
        target.classList.add("admin-related-target");
        const control = 'input:not([disabled]), select:not([disabled]), textarea:not([disabled])';
        const field = related?.fieldPath ? target.matches(control) ? target : target.querySelector<HTMLElement>(control) ?? target : target;
        if (!field.matches(control)) field.tabIndex = -1;
        const scroll = field.closest<HTMLElement>(".admin-panel-body");
        if (scroll) scroll.scrollBy(0, field.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 8);
        field.focus({ preventScroll: true });
        highlighted = target;
      });
    }
    const observer = new MutationObserver(reveal);
    observer.observe(panel, { childList: true, subtree: true });
    reveal();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); highlighted?.classList.remove("admin-related-target"); };
  }, [related, activeWorkspace, resultsOnly, mapToolsOpen]);

  function openGap(collection: CollectionName, id: string) {
    if (!dataset) return;
    if (collection === bindingCollection) {
      setBindingRequest(previous => ({ id, sequence: (previous?.sequence ?? 0) + 1 }));
      openReviewTool("exports");
      return;
    }
    const rows = dataset.collections;
    const row = rows[collection]?.find(record => record.id === id);
    if (!row) return;
    let entity = entities.find(candidate => candidate.key === entityKey(collection, id));
    if (!entity) {
      if ("eventId" in row) entity = entities.find(candidate => candidate.key === entityKey("events", row.eventId));
      else if (collection === "location-names" && "locationId" in row && row.locationId) {
        const key = entityKey("locations", row.locationId);
        entity = entities.find(candidate => candidate.key === key);
      }
      else if ("personId" in row) entity = entities.find(candidate => candidate.key === entityKey("characters", row.personId));
      else {
        const segment = "position" in row ? rows["route-segments"].find(item => item.id === row.segmentId ||
          !!row.sharedLegId && item.sharedLegId === row.sharedLegId)
          : collection === "shared-route-legs" ? rows["route-segments"].find(item => item.sharedLegId === id) : undefined;
        const routeId = "routeId" in row ? row.routeId : segment?.routeId;
        if (routeId) entity = entities.find(candidate => candidate.key === entityKey("routes", routeId));
      }
    }
    if (entity) chooseEntity(entity);
    else if (collection === "shared-route-legs" || collection === "route-waypoints") {
      openRouteTools();
    }
  }

  function openReviewIssue(issue: DataIssue) {
    if (!issue.collection || !issue.recordId) return;
    const body = document.querySelector<HTMLElement>("#admin-inspector .admin-panel-body");
    setReviewReturn({
      field: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      scroll: body?.scrollTop ?? 0,
      tool: reviewTool,
    });
    openIssue(issue);
  }

  function returnToReview() {
    if (!reviewReturn) return;
    openReviewTool(reviewReturn.tool);
    setReviewReturn(undefined);
    setPendingIssue(undefined);
    requestAnimationFrame(() => {
      const body = document.querySelector<HTMLElement>("#admin-inspector .admin-panel-body");
      body?.scrollTo({ top: reviewReturn.scroll, behavior: "instant" });
      if (reviewReturn.field?.isConnected && !reviewReturn.field.closest("[hidden]")) {
        reviewReturn.field.focus({ preventScroll: true });
      }
    });
  }

  function openIssue(issue: DataIssue) {
    if (issue.collection === homeCurationCollection) {
      openMapTool("curation");
      setPendingIssue(issue);
      return;
    }
    const panel = document.getElementById("admin-record-editor");
    const record = issue.recordId && panel?.querySelector(`[data-studio-record="${CSS.escape(issue.recordId)}"]`);
    if (inspectorOpen && !resultsOnly && activeWorkspace === "records" && panel && (record || issue.recordId === active?.record.id) && focusEditorIssue(panel, issue)) return;
    if (!issue.collection || !issue.recordId) return;
    if (issue.path.length) setPendingIssue(issue);
    else setPendingIssue(undefined);
    openGap(issue.collection, issue.recordId);
  }

  useEffect(() => {
    if (!pendingIssue) return;
    const recordVisible = activeWorkspace === "records" && inspectorOpen && !resultsOnly;
    const mapVisible = activeWorkspace === "map" && mapToolsOpen;
    if (!recordVisible && !mapVisible) return;
    const issue = pendingIssue;
    const panel = document.getElementById(recordVisible ? "admin-record-editor" : "admin-inspector");
    if (!panel) return;
    let frame = 0;
    function focus() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (panel && issue.collection === homeCurationCollection) {
          const editor = panel.querySelector<HTMLElement>(".admin-curation-workspace");
          if (!editor) return;
          if (editor.dataset.curationPane === "preview") editor.querySelector<HTMLButtonElement>(".admin-curation-tabs button")?.click();
          const path = [...issue.path];
          let field: HTMLElement | null = null;
          while (path.length && !field) {
            field = editor.querySelector<HTMLElement>(`[data-home-field="${CSS.escape(path.join("."))}"]`);
            path.pop();
          }
          if (field) {
            if (field instanceof HTMLDetailsElement) field.open = true;
            for (let parent = field.parentElement; parent && parent !== editor; parent = parent.parentElement) {
              if (parent instanceof HTMLDetailsElement) parent.open = true;
            }
          }
          const control = field?.querySelector<HTMLElement>("input, select, textarea, summary, button");
          if (control) control.focus();
          else document.getElementById("admin-inspector-title")?.focus();
          setPendingIssue(undefined);
        } else if (panel && focusEditorIssue(panel, issue)) {
          setPendingIssue(undefined);
        } else if (panel && (panel.querySelector("[data-studio-record]:not([hidden]), [data-studio-related]:not([hidden])") ||
          mapVisible && panel.querySelector(".admin-field"))) {
          document.getElementById("admin-inspector-title")?.focus();
          setPendingIssue(undefined);
        }
      });
    }
    const observer = new MutationObserver(focus);
    observer.observe(panel, { childList: true, subtree: true });
    focus();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [pendingIssue, inspectorOpen, activeWorkspace, resultsOnly, mapToolsOpen]);

  function chooseEntity(entity: Entity, origin?: HTMLButtonElement, focus?: RelatedRecordFocus) {
    if (origin) {
      resultOrigin.current = origin;
      setSelectedResult(entity.key);
    }
    setRelated(focus);
    setRelatedFallback(undefined);
    const destination = relationshipTarget(entity, selected);
    if (destination) {
      const target = { ...focus, key: entity.key, legId: destination.legId, sharedId: destination.sharedId };
      const parent = destination.parentKey ? byKey.get(destination.parentKey) : undefined;
      if (parent) chooseEntity(parent, undefined, target);
      else if (entity.collection === "settings") openMapTool("preview");
      else openRouteTools(entity);
      setRelated(target);
      return;
    }
    if (entity.collection === "locations") { openLocation(dataset?.collections.locations.find(record => record.id === entity.record.id), focus); return; }
    if (entity.collection === "regions") { openRegion(dataset?.collections.regions.find(record => record.id === entity.record.id), undefined, focus); return; }
    if (entity.collection === "routes") { openRoute(dataset?.collections.routes.find(record => record.id === entity.record.id), undefined, focus); return; }
    if (workbenchCollection(entity.collection)) { openWorkbench({ collection: entity.collection, id: entity.record.id }, focus); return; }
    if (entity.collection === "editorial-reviews") {
      setReviewKey(entity.key);
      openReviewTool("record");
      return;
    }
    setToolKey(entity.key);
    if (entity.collection === "map-styles" && "mapId" in entity.record) {
      const mapId = entity.record.mapId;
      const map = dataset?.collections.maps.find(item => item.id === mapId);
      if (map) {
        setMode(map.mode);
        setStyleIds(previous => ({ ...previous, [map.mode]: entity.record.id }));
      }
      setStyleTab("raster");
    }
    if (entity.collection === "label-styles") {
      setStyleIds(previous => ({ ...previous, labels: entity.record.id }));
      setStyleTab("labels");
    }
    openMapTool(entity.collection === "maps" ? "basemaps" : "styles");
  }

  function openDiscoveryOwner(owner: DiscoveryOwner, origin: HTMLButtonElement) {
    const key = entityKey(owner.collection, owner.id);
    const fieldPath = owner.field ? [owner.field, ...(owner.index === undefined ? [] : [owner.index])] : undefined;
    const focus: RelatedRecordFocus = { key, fieldPath, recordId: owner.id };
    const entity = byKey.get(key);
    if (entity) chooseEntity(entity, origin, focus);
    else if (activeEditor) {
      resultOrigin.current = origin;
      setSelectedResult(key);
      setRelated(focus);
      openInspector("selection");
    }
  }

  function rememberEditorView(from?: HTMLElement) {
    const view = readEditorView(from ?? (editorFocus.current?.isConnected ? editorFocus.current : undefined));
    if (activeEditor && view) editorViews.current.set(activeEditor.key, view);
    return view;
  }

  function activateEditor(next: AdminEditorSession) {
    setRelated(next.related);
    setSelectedResult(next.related?.key ?? next.selected);
    if (activeEditor?.key !== next.key) {
      rememberEditorView();
      editors.park();
      setLocationFocus(undefined);
      routeBuilder.clearFocus();
      setRegionChoice(undefined);
    }
    editors.open({ ...next, dateInputs: next.dateInputs ?? new Map() });
    setSection(next.section);
    setSelected(next.selected);
    openInspector("selection");
    if (!next.related) restoreEditorView(editorViews.current.get(next.key));
  }

  function resumableEditor(key: string) {
    const existing = editors.find(key);
    if (existing && (existing.base === dataset || isFormDirty(existing) || existing.locationTarget || existing.regionTarget || existing.route?.target ||
        relatedReturns.some(item => item.parent === key))) return existing;
  }

  function resumeEditor(next: AdminEditorSession) {
    setRelatedFallback(undefined);
    activateEditor(next);
    if (next.related) restoreEditorView(editorViews.current.get(next.key));
  }

  function openLinkedRecord(collection: CollectionName, id: string, from: HTMLElement) {
    const entity = byKey.get(entityKey(collection, id));
    if (!activeEditor || !entity || entity.key === activeEditor.key) return;
    const view = rememberEditorView(from);
    const child = relationshipTarget(entity, selected)?.parentKey ?? entity.key;
    setRelatedReturns(previous => [...previous, { parent: activeEditor.key, child, view }]);
    chooseEntity(entity);
  }

  function createLinkedRecord(collection: CollectionName, select: (id: string) => void, from: HTMLElement) {
    if (!activeEditor) return;
    const view = rememberEditorView(from);
    const child = collection === "locations" ? openLocation() : collection === "regions" ? openRegion()
      : workbenchCollection(collection) ? openWorkbench({ collection }) : undefined;
    if (child) setRelatedReturns(previous => [...previous, { parent: activeEditor.key, child, view, select }]);
  }

  function returnToParent(link: RelatedReturn) {
    const parent = editors.find(link.parent);
    if (!parent) return false;
    rememberEditorView();
    setRelatedReturns(previous => previous.slice(0, -1));
    activateEditor(parent);
    restoreEditorView(link.view);
    return true;
  }

  function startCapture(checkpoint: Omit<CaptureCheckpoint, "view">) {
    if (activeEditor && !checkpoints.current.has(activeEditor.key)) {
      checkpoints.current.set(activeEditor.key, { ...checkpoint, view: rememberEditorView() });
    }
  }

  function endCapture(cancel: boolean) {
    const checkpoint = activeEditor && checkpoints.current.get(activeEditor.key);
    if (activeEditor) checkpoints.current.delete(activeEditor.key);
    if (cancel && checkpoint?.route) editors.update("route", checkpoint.route);
    if (cancel && checkpoint?.region) setRegionForm(checkpoint.region);
    if (cancel && checkpoint?.location) {
      setLocationForm(checkpoint.location);
      setLocationFocus(checkpoint.locationFocus);
    }
    openInspector("selection");
    restoreEditorView(checkpoint?.view);
  }

  function discardEditor() {
    if (!activeEditor) return;
    if (isFormDirty(activeEditor) && !window.confirm("هل تريد تجاهل التعديلات غير المضافة إلى المراجعة لهذا السجل؟")) return;
    checkpoints.current.delete(activeEditor.key);
    editorViews.current.delete(activeEditor.key);
    editors.remove(activeEditor.key);
    if (returnLink?.child === activeEditor.key && returnToParent(returnLink)) return;
    setCapturing(false);
    setLocationFocus(undefined);
    routeBuilder.clearFocus();
    setInspectorOpen(false);
    showResults(true);
  }

  function finishEditor(next: string | null) {
    if (activeEditor) {
      checkpoints.current.delete(activeEditor.key);
      editorViews.current.delete(activeEditor.key);
      editors.remove(activeEditor.key);
    }
    if (returnLink?.select && returnLink.child === activeEditor?.key && next && returnToParent(returnLink)) {
      returnLink.select(next.slice(next.indexOf(":") + 1));
      return;
    }
    setCapturing(false);
    setLocationFocus(undefined);
    routeBuilder.clearFocus();
    setInspectorOpen(false);
    setSelected(next);
    openInspector("changes");
  }

  function openRoute(record?: Route, form?: RouteForm, focus?: RelatedRecordFocus) {
    if (!dataset) return;
    const next = form ?? makeRouteForm(dataset, record);
    const selected = record ? entityKey("routes", record.id) : null;
    const key = selected ?? entityKey("routes", next.route.id);
    const existing = resumableEditor(key);
    activateEditor({
      ...(existing ?? { key, selected, section: adminSections[6], base: dataset, route: { history: { versions: [next], index: 0 } } }),
      related: focus,
    });
  }

  function captureRoute(target: RouteMapTarget) {
    startCapture({ route: activeEditor?.route });
    setPreview("working");
    routeBuilder.setTarget(target);
    if (compact) showMap();
    setCapturing(true);
    requestAnimationFrame(() => backToRoute.current?.focus());
  }

  function returnFromRoute(cancel = false) {
    endCapture(cancel);
    routeBuilder.setTarget(undefined);
  }

  function stageRoute() {
    if (!activeEditor || !routeForm) return;
    const next = assembleRoute(activeEditor.base, routeForm);
    if (state.stageRoute(next, activeEditor.base)) finishEditor(entityKey("routes", routeForm.route.id));
  }

  function removeRoute() {
    if (!dataset || !routeForm) return;
    const id = routeForm.route.id;
    const segmentIds = new Set(dataset.collections["route-segments"].filter(row => row.routeId === id).map(row => row.id));
    const childLinks = new Set(dataset.collections["route-event-links"].filter(row => row.routeId === id).map(row => row.id));
    const stopLinks = dataset.collections["route-stop-event-links"];
    const affected = [...dataset.collections["route-event-links"].filter(row => childLinks.has(row.id))
      .map(row => dataset.collections.events.find(event => event.id === row.eventId)?.title.ar ?? row.eventId),
    ...(stopLinks ?? []).filter(row => row.routeId === id).map(row =>
      `${dataset.collections.events.find(event => event.id === row.eventId)?.title.ar ?? row.eventId} · ${dataset.collections.locations.find(place => place.id === row.locationId)?.name.ar ?? row.locationId}`),
    ...dataset.collections.routes.filter(row => row.variantOfRouteId === id).map(row => row.title.ar)];
    if (!window.confirm([`هل تريد إزالة «${routeForm.route.title.ar}» ومراحله وارتباطاته ومراجعاته من المسودة؟`, ...affected].join("\n"))) return;
    const rows = dataset.collections;
    const points = new Set(rows["route-waypoints"].filter(row => row.segmentId && segmentIds.has(row.segmentId)).map(row => row.id));
    if (!state.stageRoute({ ...dataset, collections: { ...rows, routes: rows.routes.filter(row => row.id !== id),
      "route-segments": rows["route-segments"].filter(row => !segmentIds.has(row.id)),
      "route-waypoints": rows["route-waypoints"].filter(row => !points.has(row.id)),
      "route-event-links": rows["route-event-links"].filter(row => !childLinks.has(row.id)),
      ...(stopLinks && { "route-stop-event-links": stopLinks.filter(row => row.routeId !== id) }),
      "editorial-reviews": rows["editorial-reviews"].filter(row => !(row.collection === "routes" && row.recordId === id ||
        row.collection === "route-segments" && segmentIds.has(row.recordId) || row.collection === "route-event-links" && childLinks.has(row.recordId) ||
        row.collection === "route-waypoints" && points.has(row.recordId))),
    } })) return;
    finishEditor(null);
  }

  function openWorkbench(target: WorkbenchTarget, focus?: RelatedRecordFocus) {
    if (!dataset) return;
    const next = adminSections.find(section => section.collections.some(collection => collection === target.collection));
    if (!next) return;
    const selected = target.id ? entityKey(target.collection, target.id) : null;
    const existing = selected ? resumableEditor(selected) : undefined;
    if (existing) {
      activateEditor({ ...existing, related: focus });
      return existing.key;
    }
    const workbench = createWorkbenchEdit(target, dataset);
    const key = selected ?? entityKey(target.collection, workbench.draft.record.id);
    activateEditor({ key, selected, base: dataset, section: next, workbench, related: focus });
    return key;
  }

  function openLocation(record?: Location, focus?: RelatedRecordFocus) {
    if (!dataset) return;
    const selected = record ? entityKey("locations", record.id) : null;
    const existing = selected ? resumableEditor(selected) : undefined;
    if (existing) {
      activateEditor({ ...existing, related: focus });
      return existing.key;
    }
    const locationForm = createLocationForm(dataset, record);
    const key = selected ?? entityKey("locations", locationForm.record.id);
    activateEditor({ key, selected, base: dataset, section: adminSections[2], locationForm, related: focus });
    return key;
  }

  function openRegion(record?: Region, form?: RegionForm, focus?: RelatedRecordFocus) {
    if (!dataset) return;
    const selected = record ? entityKey("regions", record.id) : null;
    const existing = selected ? resumableEditor(selected) : undefined;
    if (existing && !form) {
      activateEditor({ ...existing, related: focus });
      return existing.key;
    }
    const regionForm = form ?? createRegionForm(record);
    const key = selected ?? entityKey("regions", regionForm.record.id);
    activateEditor({ key, selected, base: dataset, section: adminSections[3], regionForm, related: focus });
    return key;
  }

  function chooseRegion(ids: string[] | "all") {
    if (ids !== "all" && ids.length === 1) {
      const record = dataset?.collections.regions.find(row => row.id === ids[0]);
      if (record || ids[0] === regionForm?.record.id) {
        openRegion(record ?? regionForm?.record);
        setRegionChoice(undefined);
      }
      return;
    }
    setRegionChoice(ids);
    requestAnimationFrame(() => regionChoiceHeading.current?.focus());
  }

  function captureRegion(target: RegionMapTarget) {
    startCapture({ region: regionForm });
    setRegionTarget(target);
    setRegionError("");
    setPreview("working");
    if (compact) showMap();
    setCapturing(true);
    requestAnimationFrame(() => backToRegion.current?.focus());
  }

  function returnFromRegionMap(cancel = false) {
    endCapture(cancel);
    setRegionTarget(undefined);
    setRegionError("");
  }

  function setRegionPoint(point: Position) {
    if (!regionTarget) return;
    if (!inLocationMap(point)) { setRegionError("النقطة خارج نطاق الخريطة. أدخل الإحداثيات يدويًا."); return; }
    setRegionForm(previous => previous ? moveRegionPoint(previous, regionTarget, point) : previous);
    setRegionError("");
  }

  function undoRegionVertex() {
    if (!activeEditor || !regionForm || regionTarget?.kind !== "append") return;
    const before = checkpoints.current.get(activeEditor.key)?.region?.polygons[regionTarget.part]?.[regionTarget.ring]?.vertices.length ?? 0;
    setRegionForm(changeRing(regionForm, regionTarget, ring => ring.vertices.length > before
      ? { ...ring, vertices: ring.vertices.slice(0, -1) } : ring));
  }

  function closeRegionRing() {
    if (!regionForm || regionTarget?.kind !== "append") return;
    const ring = regionForm.polygons[regionTarget.part]?.[regionTarget.ring];
    if (!ring || !ringCanClose(ring)) {
      setRegionError("أدخل ثلاثة رؤوس صالحة ومميزة على الأقل وتحقّق من تقاطع الأضلاع.");
      return;
    }
    setRegionForm(changeRing(regionForm, regionTarget, value => ({ ...value, closed: true })));
    returnFromRegionMap();
  }

  function showLocationMap() {
    rememberEditorView();
    showMap();
    requestAnimationFrame(() => backToLocation.current?.focus());
  }

  function captureLocation(target: MapTarget) {
    startCapture({ location: locationForm, locationFocus });
    setDrawingError("");
    setPreview("working");
    setMapTarget(target);
    setLocationForm(previous => {
      if (!previous) return previous;
      return { ...previous, candidate: undefined, drawn: target === "area" || target === "uncertainty" ? { target, vertices: [] } : undefined };
    });
    const fields = target === "point" ? locationForm?.point : target === "modern" ? locationForm?.modernPoint : undefined;
    editors.update("locationCaptureStart", fields);
    const coordinates = fields && readLocationPoint(fields.longitude, fields.latitude);
    if (coordinates && inLocationMap(coordinates)) setLocationFocus({
      kind: target === "modern" ? "modern" : "historical", geometry: { type: "Point", coordinates },
    });
    if (compact) showMap();
    setCapturing(true);
    requestAnimationFrame(() => backToLocation.current?.focus());
  }

  function returnFromLocationMap(cancel = false) {
    endCapture(cancel);
    setMapTarget(undefined);
    editors.update("locationCaptureStart", undefined);
    setDrawingError("");
    if (!cancel) setLocationForm(previous => previous ? { ...previous, drawn: undefined } : previous);
    if (!mapTarget) restoreEditorView(activeEditor && editorViews.current.get(activeEditor.key));
  }

  function setLocationPoint(point: Position) {
    if (!mapTarget) return;
    if (!inLocationMap(point)) { setDrawingError("النقطة خارج نطاق الخريطة. يمكنك إدخال إحداثياتها يدويًا."); return; }
    setDrawingError("");
    setLocationForm(previous => previous ? setMapCoordinate(previous, mapTarget, point) : previous);
  }

  function finishLocationDrawing() {
    if (!locationForm?.drawn) return;
    const { target, vertices } = locationForm.drawn;
    const area = JSON.stringify({ type: "Polygon", coordinates: [[...vertices, vertices[0]]] });
    if (!readLocationPolygon(area)) { setDrawingError("تحقّق من أن الرؤوس مميزة وأن أضلاع المضلع لا تتقاطع."); return; }
    returnFromLocationMap();
    setLocationForm({ ...locationForm, [target]: area, drawn: undefined, dirty: true });
  }

  const status = state.busy ? "جارٍ تنفيذ العملية…" : state.writable
    ? "مساحة عمل محلية · المسودة المحفوظة " + (state.confirmed?.revision ?? "—")
    : state.isLoading || state.loadError ? null : "معاينة مع إمكانية تنزيل المقترحات";
  const feedback = <DraftFeedback notice={state.notice} onDismiss={state.dismissNotice} onIssue={openIssue} />;
  const recordInspector = activeWorkspace === "records" && inspectorOpen && !resultsOnly;
  const browserVisible = activeWorkspace === "records" && browserOpen && (!recordInspector || triple);
  const inspectorVisible = recordInspector || activeWorkspace === "map" && mapToolsOpen || activeWorkspace === "review" && reviewOpen;
  const curationVisible = activeWorkspace === "map" && mapTool === "curation" && mapToolsOpen;
  const mapVisible = !curationVisible && (!compact || activeWorkspace === "map" && !mapToolsOpen);
  const paneSize = panels.sizes(browserVisible, inspectorVisible);
  function expandRecordEditor() {
    editorWidthBeforeExpansion.current ??= paneSize.inspector.value;
    const expanded = panels.sizes(false, true).inspector;
    expanded.change(expanded.max);
    setBrowserOpen(false);
  }
  const columns = [
    browserVisible && paneSize.browser.value + "px 1.5rem",
    inspectorVisible && paneSize.inspector.value + "px 1.5rem",
    "minmax(0, 1fr)",
  ].filter(Boolean).join(" ");
  const inspectorTitle = activeWorkspace === "map" ? adminSections.find(item => item.id === mapTool)!.label
    : activeWorkspace === "review" ? reviewTool === "changes" ? "التغييرات" : reviewTool === "record" ? "تفاصيل المراجعة"
      : adminSections.find(item => item.id === reviewTool)!.label
    : active ? "تفاصيل السجل" : section.label;
  useEffect(() => {
    const previous = lastFocused.current;
    if (!previous || !previous.closest("[hidden]") || document.activeElement !== document.body) return;
    const target = activeWorkspace === "records" ? browserButton : activeWorkspace === "review" ? changeButton : mapButton;
    target.current?.focus({ preventScroll: true });
  }, [activeWorkspace, browserVisible, inspectorVisible, mapVisible]);
  const editorCollection = locationForm ? "locations" : regionForm ? "regions" : routeForm ? "routes"
    : workbenchTarget?.collection ?? active?.collection;
  const editorId = locationForm?.record.id ?? regionForm?.record.id ?? routeForm?.route.id ?? workbenchTarget?.id ?? active?.record.id;
  const savedRecord = editorCollection && state.confirmed?.dataset.collections[editorCollection]?.find(record => record.id === editorId);
  const editorDirty = !!(locationDirty || regionForm?.dirty || routeBuilder.dirty || workbench?.dirty ||
    (editorCollection && editorId && state.recordStatus(editorCollection, editorId) === "draft" &&
      state.savedRecordStatus(editorCollection, editorId) !== "draft"));

  return (
    <section className="admin-workspace" aria-labelledby="admin-title"
      data-atlas-capture={mapTarget && mapVisible ? true : undefined} onFocus={event => {
      if (event.target instanceof HTMLElement) lastFocused.current = event.target;
    }} onKeyDown={event => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target;
      if (!(target instanceof HTMLElement) || target.closest("dialog")) return;
      if (mapTarget && target.closest(".admin-map")) {
        event.preventDefault();
        returnFromLocationMap(true);
        return;
      }
      if (target.closest(".admin-map")) return;
      if (target.closest("#admin-inspector")) { event.preventDefault(); closeInspector(); }
      else if (target.closest("#admin-browser")) {
        if (target instanceof HTMLInputElement && target.type === "search" && target.value) return;
        event.preventDefault();
        closeBrowser();
      }
    }}>
      <header className="admin-toolbar">
        <h1 id="admin-title">مساحة الإدارة</h1>
        <nav className="admin-workspace-tabs" aria-label="مساحات الإدارة">
          <button type="button" className="admin-button" ref={mapButton} aria-pressed={activeWorkspace === "map"}
            onClick={showMap}><MapIcon aria-hidden="true" /> الخريطة</button>
          <button type="button" className="admin-button" ref={browserButton} aria-pressed={activeWorkspace === "records"}
            onClick={() => {
              setCapturing(false);
              if (activeWorkspace !== "records" && inspectorOpen && !resultsOnly) {
                setWorkspace("records");
                focusPanel("admin-inspector-title");
              } else showResults(false, triple && recordInspector);
            }}><List aria-hidden="true" /> السجلات</button>
          <button type="button" className="admin-button" ref={changeButton} aria-pressed={activeWorkspace === "review"}
            onClick={() => openReviewTool(activeWorkspace === "review" ? "changes" : reviewTool)}>
            <ClipboardList aria-hidden="true" /> المراجعة
          </button>
        </nav>
        <div className="admin-workspace-context">
          {status && <p className="admin-workspace-status" role="status">{status}</p>}
          {(state.dirty || hasPendingEditors) && <span className="admin-unsaved-label">تعديلات غير محفوظة</span>}
        </div>
      </header>
      {activeWorkspace === "map" && <div className="admin-actions admin-context-actions" role="group" aria-label="أدوات الخريطة">
        {mapToolsOpen && returnLink && returnLink.parent === activeEditor?.key &&
          <button type="button" className="admin-button" onClick={() => returnToParent(returnLink)}>العودة إلى السجل السابق</button>}
        <button type="button" className="admin-button" onClick={() => openMapTool("basemaps")}>خرائط الأساس</button>
        <button type="button" className="admin-button" onClick={() => openMapTool("styles")}>الأنماط</button>
        <button type="button" className="admin-button" onClick={() => openMapTool("preview")}>المعاينة</button>
        <button type="button" className="admin-button" onClick={() => openMapTool("curation")}>مختارات الأطلس</button>
        {!capturing && (activeEditor?.locationTarget || activeEditor?.regionTarget || activeEditor?.route?.target) &&
          <button type="button" className="admin-button" onClick={() => {
            setMapToolsOpen(false);
            setPreview("working");
            setCapturing(true);
            requestAnimationFrame(() => (activeEditor.locationTarget ? backToLocation.current
              : activeEditor.regionTarget ? backToRegion.current : backToRoute.current)?.focus());
          }}>استئناف التحديد على الخريطة</button>}
        {history.entries.length > 1 && <div className="admin-actions">
        <button type="button" className="admin-icon-button" aria-label="تراجع عن تحديد النقطة"
          title="تراجع عن تحديد النقطة" disabled={history.index === 0}
          onClick={() => setHistory(previous => ({ ...previous, index: previous.index - 1 }))}><Undo2 aria-hidden="true" /></button>
        <button type="button" className="admin-icon-button" aria-label="إعادة تحديد النقطة"
          title="إعادة تحديد النقطة" disabled={history.index === history.entries.length - 1}
          onClick={() => setHistory(previous => ({ ...previous, index: previous.index + 1 }))}><Redo2 aria-hidden="true" /></button>
        </div>}
      </div>}
      {activeWorkspace === "records" && (!browserVisible || inspectorOpen && !recordInspector) &&
        <div className="admin-actions admin-context-actions" role="group" aria-label="أدوات السجلات">
          {!browserVisible && <button type="button" className="admin-button" onClick={() => showResults(true, triple && recordInspector)}>
            {triple && recordInspector ? "إظهار نتائج البحث" : "العودة إلى نتائج البحث"}
          </button>}
          {inspectorOpen && !recordInspector && <button type="button" className="admin-button" ref={inspectorButton}
            onClick={() => openInspector("selection")}>متابعة تحرير السجل</button>}
        </div>}
      {activeWorkspace === "review" && <div className="admin-actions admin-context-actions" role="group" aria-label="أدوات المراجعة">
        {returnLink && !activeEditor &&
          <button type="button" className="admin-button" onClick={() => returnToParent(returnLink)}>العودة إلى السجل السابق</button>}
        <button type="button" className="admin-button" aria-pressed={reviewOpen && reviewTool === "changes"}
          onClick={() => openReviewTool("changes")}>التغييرات</button>
        <button type="button" className="admin-button" aria-pressed={reviewOpen && reviewTool === "maintenance"}
          onClick={() => openReviewTool("maintenance")}>اكتمال البيانات</button>
        <button type="button" className="admin-button" aria-pressed={reviewOpen && reviewTool === "exports"}
          onClick={() => openReviewTool("exports")}>التصدير والاستيراد</button>
      </div>}
      {hasPendingEditors && <details className="admin-change admin-pending-editors">
        <summary>المحررات غير المحفوظة ({(editors.pending.length + Number(atlasDirty) + Number(curationDirty)).toLocaleString("ar")})</summary>
        <div className="admin-actions">
          {editors.pending.map(editor => <button type="button" className="admin-button" key={editor.key}
            onClick={() => resumeEditor(editor)}><bdi>{editorName(editor)}</bdi></button>)}
          {atlasDirty && <button type="button" className="admin-button" onClick={() => openMapTool("preview")}>عرض الأطلس</button>}
          {curationDirty && <button type="button" className="admin-button" onClick={() => openMapTool("curation")}>مختارات الأطلس</button>}
        </div>
      </details>}
      {state.loadError && (
        <div className="admin-notice" data-kind="error">
          <p role="alert">تعذّر تحميل بيانات مساحة العمل.</p>
          <button type="button" className="admin-button" onClick={state.retry}>إعادة تحميل البيانات</button>
        </div>
      )}
      {feedback}
      <div className="admin-layout" ref={layoutRef} data-compact={compact}
        style={compact ? undefined : { gridTemplateColumns: curationVisible ? "minmax(0, 1fr)" : columns }}>
        <WorkspacePanel id="admin-browser" title="السجلات" visible={browserVisible} onClose={closeBrowser}
          size={compact ? undefined : paneSize.browser}>
          {dataset && <StudioDashboard dataset={dataset} schemaVersion={dataset.schemaVersion}
            savedRevision={state.writable ? state.confirmed?.revision : undefined}
            publishedRevision={state.published?.revision} writable={state.writable}
            loadError={state.loadError} conflict={!!state.conflict}
            parkedEditors={editors.pending.length + Number(atlasDirty) + Number(curationDirty)}
            validationIssues={state.issues.length} pendingReviews={state.pendingReviews}
            unsavedChanges={state.dirty} savedUnpublished={state.savedChangeCount}
            onScope={dashboardScope} onNext={dashboardNext} onMap={showMap}
            onReview={() => openReviewTool("changes")} onMaintenance={() => openReviewTool("maintenance")}
            onCuration={() => openMapTool("curation")} />}
          {dataset && <AdminDiscoveryPreview dataset={dataset} confirmed={state.confirmed} published={state.published}
            locationForm={locationForm} regionForm={regionForm} routeForm={routeForm} workbench={workbench} onOwner={openDiscoveryOwner} />}
          <EntityPicker entities={entities} selected={selectedResult ?? selected} activeParent={selected} preferences={preferences}
            onAddLocation={dataset ? () => openLocation() : undefined} onAddRegion={dataset ? () => openRegion() : undefined}
            onAddRoute={dataset ? () => openRoute() : undefined} onSelect={chooseEntity} onRouteTools={() => openRouteTools()}
            onAddWorkbench={dataset ? collection => openWorkbench({ collection }) : undefined} isLoading={state.isLoading}
            loadError={state.loadError} onRetry={state.retry} scope={pickerScope} onScopeChange={setPickerScope} />
        </WorkspacePanel>
        {!compact && browserVisible && <PaneDivider title="السجلات" controls="admin-browser" size={paneSize.browser} />}
        <WorkspacePanel id="admin-inspector" title={inspectorTitle} visible={inspectorVisible} onClose={closeInspector}
          size={compact || curationVisible ? undefined : paneSize.inspector}>
          {curationVisited && <div hidden={activeWorkspace !== "map" || mapTool !== "curation"}>
            <HomeCurationEditor state={state} onDirty={setCurationDirty} onReview={() => openReviewTool("changes")} focusIssue={openIssue} />
          </div>}
          {reviewReturn && activeWorkspace !== "review" && <button type="button" className="admin-button"
            onClick={returnToReview}>العودة إلى المراجعة</button>}
          {previewVisited && <div hidden={activeWorkspace !== "map" || mapTool !== "preview"}>
            <fieldset className="admin-stack">
              <legend>نسخة الخريطة المعروضة</legend>
              <label className="admin-checkbox"><input name="admin-preview" type="radio" checked={preview === "working"}
                onChange={() => setPreview("working")} /> نسخة العمل</label>
              <label className="admin-checkbox"><input name="admin-preview" type="radio" checked={preview === "saved"} disabled={!state.writable || !state.confirmed}
                onChange={() => setPreview("saved")} /> المسودة المحفوظة</label>
              <label className="admin-checkbox"><input name="admin-preview" type="radio" checked={preview === "published"}
                onChange={() => setPreview("published")} /> النسخة المنشورة</label>
              <p className="admin-note">
                {preview === "working" ? "تعرض الخريطة نسخة العمل الحالية." : <>تعرض الخريطة المراجعة <bdi>
                  {previewRevision}
                </bdi>.</>}
              </p>
            </fieldset>
            {dataset && <div data-studio-related={dataset.collections.settings[0] && entityKey("settings", dataset.collections.settings[0].id)}>
              <AtlasDisplayFields onDirty={setAtlasDirty}
              value={dataset.collections.settings[0]?.atlasDisplay} disabled={state.busy || !!state.conflict}
              onChange={value => { state.setAtlasDisplay(value); setPreview("working"); openInspector("changes"); }} /></div>}
          </div>}
          {changesVisited && <div hidden={activeWorkspace !== "review" || reviewTool !== "changes"}><DraftPanel state={state}
            hasPendingEditors={hasPendingEditors} onIssue={openReviewIssue} /></div>}
          {transferVisited && <div hidden={activeWorkspace !== "review" || reviewTool !== "exports"}>
            <ExportPanel state={state} bindingRequest={bindingRequest} onChanges={() => openReviewTool("changes")} onIssue={openReviewIssue} />
          </div>}
          {activeWorkspace === "review" && reviewTool === "maintenance" && dataset && <CompletenessPanel dataset={dataset} onOpen={(collection, recordId) => openReviewIssue({ collection, recordId, path: [], code: "open_record", message: "" })} />}
          {activeWorkspace === "review" && reviewTool === "record" && reviewEntity && <RecordInspector entity={reviewEntity}
            state={state} favorite={preferences.favorites.includes(reviewEntity.key)} onFavorite={() => toggleFavorite(reviewEntity.key)}
            onDiff={() => openInspector("changes")} />}
          {activeWorkspace === "map" && mapTool === "basemaps" && <div className="admin-stack">
            <label className="admin-field">خريطة الأساس
              <select value={toolEntity?.collection === "maps" ? toolEntity.key : ""}
                onChange={event => setToolKey(event.target.value)}>
                <option value="" disabled>اختر خريطة أساس</option>
                {entities.filter(entity => entity.collection === "maps").map(entity =>
                  <option key={entity.key} value={entity.key}>{entity.name.ar}</option>)}
              </select>
            </label>
            {toolEntity?.collection === "maps" && <RecordInspector key={toolEntity.key} entity={toolEntity} state={state}
              favorite={preferences.favorites.includes(toolEntity.key)} onFavorite={() => toggleFavorite(toolEntity.key)}
              onDiff={() => openInspector("changes")} />}
          </div>}
          {stylesVisible && <div hidden={!mapToolsOpen}><StyleEditor
            state={state} tab={styleTab} mode={mode} mapStyle={mapStyle} labelStyle={labelStyle}
            favorite={!!styleKey && preferences.favorites.includes(styleKey)}
            onFavorite={() => { if (styleKey) toggleFavorite(styleKey); }}
            onTab={tab => { setStyleTab(tab); setPreview("working"); }} onMode={setMode}
            onStyle={id => {
              setStyleIds(previous => ({ ...previous, [styleTab === "labels" ? "labels" : mode]: id }));
              setPreview("working");
            }}
            onWorking={() => setPreview("working")}
            onDiff={() => { setMapPreviewOpen(false); openInspector("changes"); }}
            onMapPreview={compact ? field => {
              const body = document.querySelector<HTMLElement>("#admin-inspector .admin-panel-body");
              styleReturn.current = { field, scroll: body?.scrollTop ?? 0, page: window.scrollY };
              setMapToolsOpen(false);
              setMapPreviewOpen(true);
              requestAnimationFrame(() => backToStyles.current?.focus());
            } : undefined} /></div>}
          <div id="admin-record-editor" hidden={!recordInspector} onFocusCapture={event => {
            if (event.target instanceof HTMLElement && event.target.closest("[data-studio-record]")) editorFocus.current = event.target;
          }}>
            {triple && browserVisible && recordInspector && <button type="button" className="admin-button"
              onClick={() => {
                expandRecordEditor();
                focusPanel("admin-inspector-title");
              }}>توسيع المحرر</button>}
            {returnLink && activeEditor?.key === returnLink.child &&
              <button type="button" className="admin-button" onClick={() => returnToParent(returnLink)}>العودة إلى السجل السابق</button>}
            {hasPendingCapture && !capturing && <p className="admin-note">أكمل التحديد من الخريطة أو ألغِه لمتابعة تحرير السجل.</p>}
            <EditorLinksContext.Provider value={{ open: openLinkedRecord, create: createLinkedRecord, dateInputs: activeEditor?.dateInputs,
              comparisonView: activeEditor?.comparisonView, setComparisonView: view => editors.update("comparisonView", view) }}>
            <div inert={hasPendingCapture || undefined}>
            {activeWorkspace === "records" && editorCollection && <EditorialState
              status={savedRecord ? state.savedRecordStatus(editorCollection, savedRecord.id) : "draft"}
              revision={savedRecord?.revision} dirty={editorDirty} />}
            {inspectorOpen && (locationsVisible && dataset ? (locationForm ? <LocationEditor key={locationKey} form={locationForm} dataset={dataset} base={activeEditor?.base} state={state}
                onChange={form => { setLocationForm(form); setPreview("working"); }} onMap={captureLocation} onPreview={setLocationFocus} onMapPreview={compact ? showLocationMap : undefined}
                onCancel={discardEditor} favorite={!!locationKey && preferences.favorites.includes(locationKey)}
                onFavorite={active && locationKey ? () => toggleFavorite(locationKey) : undefined} onReview={() => finishEditor(locationKey ?? null)} /> : <div className="admin-stack">
                  <p className="admin-note">اختر موقعًا من السجلات أو أضف موقعًا جديدًا.</p>
                  <button type="button" className="admin-button admin-primary" onClick={() => openLocation()}>إضافة موقع</button>
                  {active?.collection === "locations" && <button type="button" className="admin-button" onClick={() => chooseEntity(active)}>تحرير الموقع المحدد</button>}
                </div>)
              : regionsVisible && dataset ? (regionForm ? <RegionEditor key={`${regionKey}:${regionForm.restoredRevision ?? "current"}`}
                form={regionForm} dataset={dataset} base={activeEditor?.base} state={state} onChange={next => { setRegionForm(next); setPreview("working"); }}
                onMap={captureRegion} onCancel={discardEditor}
                onPeriod={active?.collection === "regions" ? () => openRegion(undefined, newRegionPeriod(regionForm.record)) : undefined}
                onRestore={(record, revision, from) => {
                  if (from.dirty && !window.confirm("هل تريد استبدال تعديلات هذا الإقليم بالمراجعة المختارة؟")) return;
                  setRegionForm({ ...createRegionForm(record), restoredRevision: revision, dirty: true });
                  setPreview("working");
                }}
                onReview={() => finishEditor(regionKey ?? null)} /> : <div className="admin-stack">
                  <p className="admin-note">اختر إقليمًا من السجلات أو أضف إقليمًا جديدًا.</p>
                  <button type="button" className="admin-button admin-primary" onClick={() => openRegion()}>إضافة إقليم</button>
                  {active?.collection === "regions" && <button type="button" className="admin-button" onClick={() => chooseEntity(active)}>تحرير الإقليم المحدد</button>}
                </div>)
              : routesVisible && dataset ? (routeForm ? <RouteEditor key={routeForm.route.id}
                form={routeForm} dataset={dataset} related={related} choice={activeEditor?.routeChoice}
                confirmed={state.confirmed} published={state.published}
                onChooseLeg={choice => editors.update("routeChoice", choice)} saved={state.writable && !state.dirty ? state.confirmed?.dataset : undefined}
                dirty={routeBuilder.dirty} disabled={state.busy || !!state.conflict}
                onChange={next => { routeBuilder.edit(next); setPreview("working"); }} onMap={captureRoute} onStage={stageRoute} onReview={() => openInspector("changes")}
                onUpgrade={() => openReviewTool("exports")}
                onFit={routeBuilder.fit && (() => {
                  routeBuilder.fit?.();
                  if (compact) showMap();
                  requestAnimationFrame(() => document.querySelector<HTMLElement>(".map-canvas canvas")?.focus());
                })}
                onUndo={routeBuilder.undo && (() => { routeBuilder.undo?.(); setPreview("working"); })}
                onRedo={routeBuilder.redo && (() => { routeBuilder.redo?.(); setPreview("working"); })}
                onVariant={active?.collection === "routes" && !routeBuilder.dirty && !state.dirty ? () => openRoute(undefined, newRouteVariant(routeForm)) : undefined}
                onDelete={active?.collection === "routes" ? removeRoute : undefined} />
                : <div className="admin-stack">
                  {relatedFallback && <div className="admin-stack" data-studio-related={relatedFallback.key}>
                    <h3><bdi>{relatedFallback.name.ar}</bdi></h3>
                    <p>لا توجد رحلة مرتبطة بهذه المرحلة. افتح رحلة لإضافة المرحلة المشتركة إليها.</p>
                  </div>}
                  <p>اختر مسارًا من السجلات أو أضف رحلة جديدة.</p>
                  <button type="button" className="admin-button" onClick={() => openRoute()}>إضافة مسار</button>
                  <BulkRouteVisibility dataset={dataset} state={state} onStage={() => { setPreview("working"); openInspector("changes"); }} />
                </div>)
              : activeEditor && workbench && dataset ? (
                <WorkbenchEditor key={activeEditor.key} edit={workbench} base={activeEditor.base}
                  dataset={dataset} published={state.published?.dataset} state={state} onEdit={edit => editors.update("workbench", edit)}
                  onUpgrade={() => openReviewTool("exports")}
                  onExpandPreview={compact ? undefined : expandRecordEditor}
                  favorite={!!active && preferences.favorites.includes(active.key)}
                  onFavorite={active ? () => toggleFavorite(active.key) : undefined}
                  onReview={id => finishEditor(id ? entityKey(workbench.target.collection, id) : null)} />
               ) : active && workbenchCollection(active.collection) ? (
                <button type="button" className="admin-button" onClick={() => chooseEntity(active)}>
                  {workbenchLabels[active.collection][1]}
                </button>
              )
              : <p className="admin-note">اختر سجلًا من نتائج البحث.</p>)}
            </div>
            </EditorLinksContext.Provider>
            {activeEditor && !locationForm && !regionForm && isFormDirty(activeEditor) &&
              <button type="button" className="admin-button" onClick={discardEditor}>تجاهل تعديلات المحرر</button>}
          </div>
        </WorkspacePanel>
        {!compact && inspectorVisible && !curationVisible && <PaneDivider title={inspectorTitle} controls="admin-inspector" size={paneSize.inspector} />}
        <div className="admin-map" hidden={!mapVisible} role="region" aria-label="خريطة مساحة العمل">
          {previewAtlas && <p className="map-location-alt"><bdi>{previewAtlas.title.ar}</bdi>{" / "}
            <bdi lang="en" dir="ltr">{previewAtlas.title.en}</bdi></p>}
          {routesVisible && !routeBuilder.target && <div className="admin-actions admin-location-map-actions" role="group" aria-label="معاينة المسارات">
            <button type="button" className="admin-button" aria-pressed={preview === "working"} onClick={() => setPreview("working")}>معاينة العمل</button>
            <button type="button" className="admin-button" aria-pressed={preview === "saved"} disabled={!state.writable || !state.confirmed} onClick={() => setPreview("saved")}>المسودة المحفوظة</button>
            <button type="button" className="admin-button" aria-pressed={preview === "published"} onClick={() => setPreview("published")}>معاينة المنشور</button>
            {routeForm && <button type="button" className="admin-button" onClick={() => openInspector("selection")}>فتح محرر المسار</button>}
          </div>}
          {(locationsVisible || stylesVisible && styleTab === "locations") && !mapTarget && (
            <div className="admin-actions admin-style-comparison" role="group" aria-label="مقارنة معاينة المواقع">
              <button type="button" className="admin-button" aria-pressed={preview === "working"} onClick={() => setPreview("working")}>معاينة العمل</button>
              <button type="button" className="admin-button" aria-pressed={preview === "saved"} disabled={!state.writable || !state.confirmed} onClick={() => setPreview("saved")}>المسودة المحفوظة</button>
              <button type="button" className="admin-button" aria-pressed={preview === "published"} onClick={() => setPreview("published")}>معاينة المنشور</button>
              {mapPreviewOpen && <button type="button" className="admin-button" ref={backToStyles}
                onClick={returnFromStylePreview}>العودة إلى الأنماط</button>}
            </div>
          )}
          {regionsVisible && !regionTarget && <>
            <div className="admin-actions admin-style-comparison" role="group" aria-label="مقارنة معاينة الأقاليم">
              <button type="button" className="admin-button" aria-pressed={preview === "working"} onClick={() => setPreview("working")}>معاينة العمل</button>
              <button type="button" className="admin-button" aria-pressed={preview === "saved"} disabled={!state.writable || !state.confirmed} onClick={() => setPreview("saved")}>المسودة المحفوظة</button>
              <button type="button" className="admin-button" aria-pressed={preview === "published"} onClick={() => setPreview("published")}>معاينة المنشور</button>
            </div>
            <RegionControls records={mapRegions} matches={regionMatches} filters={regionFilters} onFilters={setRegionFilters}
              language={regionLanguage} onLanguage={setRegionLanguage} onBrowse={() => {
                if (compact) showMap();
                chooseRegion("all");
              }} />
          </>}
          {stylesVisible && styleTab !== "locations" && (
            <div className="admin-actions admin-style-comparison" role="group" aria-label="مقارنة المظهر">
              <button type="button" className="admin-button" aria-pressed={preview === "working"}
                onClick={() => setPreview("working")}>مظهر العمل</button>
              <button type="button" className="admin-button" aria-pressed={preview === "published"}
                onClick={() => setPreview("published")}>المظهر المنشور</button>
              {mapPreviewOpen && (
                <button type="button" className="admin-button" ref={backToStyles}
                  onClick={returnFromStylePreview}>العودة إلى الأنماط</button>
              )}
            </div>
          )}
          {locationsVisible && locationForm && (mapTarget || activeWorkspace === "map") && <div className="admin-stack admin-location-map-actions"
            data-atlas-location-capture={!!mapTarget || undefined}
            tabIndex={-1} ref={backToLocation} aria-label="أدوات تحديد الموقع على الخريطة">
            {mapTarget && <div className="admin-atlas-capture-title">
              <h3>تصحيح الموضع</h3><p>{captureScope} · نسخة العمل</p>
            </div>}
            {movingPoint && <div className="admin-stack">
              <div className="admin-atlas-capture-delta" aria-label="الإحداثيات السابقة والمقترحة">
                <span>السابق <bdi dir="ltr">{previousPoint?.longitude && previousPoint.latitude ?
                  `${previousPoint.longitude}, ${previousPoint.latitude}` : "—"}</bdi></span>
                <span>المقترح <bdi dir="ltr">{targetPoint?.join(", ") ?? "—"}</bdi></span>
              </div>
              <div className="admin-style-fields">
                {(["longitude", "latitude"] as const).map(axis => <label className="admin-field" key={axis}>
                  {axis === "longitude" ? "خط الطول المقترح" : "خط العرض المقترح"}
                  <input dir="ltr" inputMode="decimal" value={movingPoint[axis]} aria-invalid={!targetPoint || undefined}
                    onChange={event => {
                      const value = { ...movingPoint, [axis]: event.target.value };
                      setDrawingError("");
                      setLocationForm(previous => previous && (mapTarget === "modern" ?
                        setManualModernPoint(previous, value) : { ...previous, point: value, dirty: true }));
                    }} />
                </label>)}
              </div>
              {!targetPoint && (movingPoint.longitude || movingPoint.latitude) &&
                <p className="admin-field-error" role="status">أدخل خط طول بين −١٨٠ و١٨٠ وخط عرض بين −٩٠ و٩٠.</p>}
              {targetPoint && !inLocationMap(targetPoint) && <p className="admin-note">الإحداثيات خارج نطاق معاينة الخريطة الإقليمية.</p>}
              <p className="admin-note">يحدّث التطبيق نموذج التحرير. راجع الاستشهادات ثم احفظ المسودة من محرر الموقع.</p>
            </div>}
            {mapTarget && locationForm.drawn ? <DrawnVertices vertices={locationForm.drawn.vertices}
              onCancel={() => returnFromLocationMap(true)} onFinish={finishLocationDrawing}
              onUndo={() => setLocationForm(previous => previous?.drawn
                ? { ...previous, drawn: { ...previous.drawn, vertices: previous.drawn.vertices.slice(0, -1) } } : previous)} />
              : <div className="admin-actions">
                <button type="button" className={mapTarget ? "admin-button admin-primary" : "admin-button"}
                  disabled={!!movingPoint && !targetPoint}
                  onClick={() => returnFromLocationMap()}>{mapTarget ? "تطبيق على النموذج" : "العودة إلى محرر الموقع"}</button>
                {mapTarget && <button type="button" className="admin-button" onClick={() => returnFromLocationMap(true)}>إلغاء تحديد الموضع</button>}
              </div>}
            {drawingError && <p className="admin-field-error" role="alert">{drawingError}</p>}
          </div>}
          {regionsVisible && regionForm && regionTarget && <div className="admin-stack admin-location-map-actions"
            tabIndex={-1} ref={backToRegion} aria-label="رسم الإقليم على الخريطة">
            <p>{regionTarget.kind === "anchor" ? "حدّد موضع التسمية على الخريطة."
              : regionTarget.kind === "move" ? "حدّد الموضع الجديد للرأس." : "أضف رؤوس الحلقة بالنقر أو باستخدام مركز الخريطة."}</p>
            <div className="admin-actions">
              {regionTarget.kind === "append" && <>
                <button type="button" className="admin-button admin-primary" onClick={closeRegionRing}>إغلاق الحلقة والعودة</button>
                <button type="button" className="admin-button" onClick={undoRegionVertex}>تراجع عن آخر رأس مضاف</button>
              </>}
              {regionTarget.kind !== "append" && <button type="button" className="admin-button" onClick={() => returnFromRegionMap()}>اعتماد والعودة إلى محرر الإقليم</button>}
              {regionTarget.kind === "append" && <button type="button" className="admin-button" onClick={() => returnFromRegionMap()}>متابعة تحرير الحلقة يدويًا</button>}
              <button type="button" className="admin-button" onClick={() => returnFromRegionMap(true)}>إلغاء تحديد حدود الإقليم</button>
            </div>
            {regionError && <p className="admin-field-error" role="alert">{regionError}</p>}
          </div>}
          {routesVisible && routeBuilder.target && <div className="admin-stack admin-location-map-actions" tabIndex={-1} ref={backToRoute}
            aria-label="رسم المسار على الخريطة">
            <p>{routeBuilder.target.vertexId ? "حدّد الموضع الجديد للرأس." : "انقر لإضافة رأس، أو اسحب أحد الرؤوس الظاهرة لتحريكه."}</p>
            <div className="admin-actions">
              <button type="button" className="admin-button admin-primary" onClick={() => returnFromRoute()}>اعتماد والعودة إلى محرر المسار</button>
              <button type="button" className="admin-button" onClick={() => returnFromRoute(true)}>إلغاء تعديل الهندسة</button>
              <button type="button" className="admin-button" disabled={!routeBuilder.undo} onClick={routeBuilder.undo}>تراجع عن تعديل المسار</button>
              <button type="button" className="admin-button" disabled={!routeBuilder.redo} onClick={routeBuilder.redo}>إعادة تعديل المسار</button>
              {routeBuilder.fit && <button type="button" className="admin-button" onClick={routeBuilder.fit}>ملاءمة المسار في الخريطة</button>}
            </div>
            {routeBuilder.error && <p className="admin-field-error" role="alert">{routeBuilder.error}</p>}
          </div>}
          {journey?.controls}
          {!state.isLoading && <MapWorkspace compactControls labels={labels} appearances={appearances} labelPreview={previewLabel}
            atlasCamera={previewAtlas?.initialCamera} journeyStory={journey?.story}
            styleMode={mode} onModeChange={setMode} selectionControl={{ value: history.entries[history.index], onChange: selectPin }}
            locationControl={{ active: locationsVisible, records: mapLocations, styles: locationStyles,
              aliases: previewDataset?.collections["location-names"], selectedId: locationForm?.record.id ??
                (selected?.startsWith("locations:") ? selected.slice("locations:".length) : undefined),
              overlays, vertices: previewForm?.drawn?.vertices ?? noVertices,
              focus: workingPreview ? locationFocus : undefined, capture: !!mapTarget,
              dragPoint: targetPoint && inLocationMap(targetPoint) ? targetPoint : undefined,
              onCapture: setLocationPoint, onChoose: id => {
                const record = dataset?.collections.locations.find(row => row.id === id);
                if (record || id === locationForm?.record.id) openLocation(record ?? locationForm?.record);
              } }}
            regionControl={{ ...regionData, language: regionLanguage, drawing: regionOverlay, onChoose: chooseRegion,
              onCapture: regionTarget ? setRegionPoint : undefined }}
            routeControl={{ lines: journey?.lines ?? routeBuilder.lines, playback: journey?.playback,
              focus: routeBuilder.focus ?? journey?.focus, handles: routeBuilder.handles,
              onCapture: routeBuilder.target ? point => {
                const target = routeBuilder.target!;
                routeBuilder.capture(target, point);
              } : undefined,
              onDrag: routeBuilder.target ? (vertexId, point) => {
                routeBuilder.capture({ legId: routeBuilder.target!.legId, vertexId }, point);
              } : undefined,
              onChoose: routesVisible ? ids => {
                const route = dataset?.collections.routes.find(row => row.id === ids[0]);
                if (route) { journey?.playback.pause(); openRoute(route); }
              } : undefined }} />}
          {journey?.details}
          {regionChoice && !regionTarget && <section className="map-location-details" aria-label="اختيار إقليم تاريخي">
            <div className="map-location-actions">
              <h2 tabIndex={-1} ref={regionChoiceHeading}>{regionChoice === "all" ? "اختيار إقليم تاريخي" : "أقاليم متداخلة"}</h2>
              <button type="button" className="map-action" onClick={() => setRegionChoice(undefined)}>إغلاق قائمة الأقاليم</button>
            </div>
            <RegionList matches={regionChoice === "all" ? regionMatches : regionMatches.filter(({ record }) => regionChoice.includes(record.id))}
              filters={regionFilters} language={regionLanguage} onChoose={id => chooseRegion([id])} />
          </section>}
        </div>
      </div>
    </section>
  );
}

export function AdminShell({ studio }: { studio: StudioEditorPort }) {
  const [queryClient] = useState(() => new QueryClient());
  return <QueryClientProvider client={queryClient}><AdminWorkspace studio={studio} /></QueryClientProvider>;
}
