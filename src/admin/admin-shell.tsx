"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { List, PanelLeft, Redo2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { defaultLabelStyle, defaultMapStyle, labelDefaults, rasterByMode, type BasemapMode } from "../domain/appearance";
import { locationAppearanceSchema, locationStyleSettingsSchema } from "../domain/location-appearance";
import { matchingRegions, type Region, type RegionFilters } from "../domain/regions";
import type { CollectionName, StudioRecord } from "../domain/studio-data";
import type { DataIssue } from "../domain/data-validation";
import { MapWorkspace, type MapSelection } from "../map/map-workspace";
import { RegionControls } from "../map/region-browser";
import { regionFeatures } from "../map/region-features";
import { mapLabels } from "../services/studio/map-labels";
import {
  adminSections, entityKey, listEntities, readPickerPreferences, savePickerPreferences, workbenchLabels,
  type AdminSection, type Entity,
} from "./admin-entities";
import { DraftFeedback } from "./draft-feedback";
import { EditorialState, focusEditorIssue } from "./editor-section";
import type { LocationPreview } from "./location-editor";
import { DrawnVertices } from "./location-geometry";
import { createLocationForm, formGeometry, setMapCoordinate, type LocationForm, type MapTarget } from "./location-form";
import { readDecimal, readLocationPoint, readLocationPolygon, type Location } from "./location-draft";
import { inLocationMap, locationRadius, type LocationOverlay } from "../map/location-layers";
import type { Position } from "../domain/data-values";
import { changeRing, createRegionForm, moveRegionPoint, newRegionPeriod, previewRegion, regionDrawing,
  ringCanClose, type RegionForm, type RegionMapTarget } from "./region-form";
import type { StyleTab } from "./style-editor";
import { useAdminDraft } from "./use-admin-draft";
import { useCompactAdmin, WorkspacePanel } from "./workspace-layout";
import { workbenchCollection } from "../domain/workbench";
import type { WorkbenchTarget } from "./workbench-editor";
import type { Route } from "../domain/routes";
import { assembleRoute, makeRouteForm, newRouteVariant, type RouteForm, type RouteMapTarget } from "./route-form";
import { useRouteBuilder } from "./use-route-builder";
import { AtlasDisplayFields } from "./atlas-display-fields";
import { useAdminJourney } from "./use-admin-journey";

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
const BulkRouteVisibility = dynamic(() => import("./editorial-panel.tsx").then(module => module.BulkRouteVisibility));
const CompletenessPanel = dynamic(() => import("./editorial-panel.tsx").then(module => module.CompletenessPanel), { loading: editorLoading });
const RegionList = dynamic(() => import("../map/region-details.tsx").then(module => module.RegionList), { loading: editorLoading });

type InspectorView = "selection" | "changes";
type SelectionHistory = { entries: (MapSelection | null)[]; index: number };
const noLocations: Location[] = [];
const noRegions: Region[] = [];
const noRegionStyles: StudioRecord<"label-styles">[] = [];
const noVertices: Position[] = [];

function AdminWorkspace() {
  const compact = useCompactAdmin();
  const [browserOpen, setBrowserOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorView, setInspectorView] = useState<InspectorView>("selection");
  const [pendingIssue, setPendingIssue] = useState<DataIssue>();
  const [section, setSection] = useState<AdminSection>(adminSections[0]);
  const [selected, setSelected] = useState<string | null>(null);
  const [preview, setPreview] = useState<"working" | "saved" | "published">("working");
  const [mode, setMode] = useState<BasemapMode>("historical");
  const [styleTab, setStyleTab] = useState<StyleTab>("raster");
  const [styleIds, setStyleIds] = useState<Partial<Record<BasemapMode | "labels", string>>>({});
  const [mapPreviewOpen, setMapPreviewOpen] = useState(false);
  const [locationForm, setLocationForm] = useState<LocationForm>();
  const [mapTarget, setMapTarget] = useState<MapTarget>();
  const [locationFocus, setLocationFocus] = useState<LocationPreview>();
  const [drawingError, setDrawingError] = useState("");
  const [regionForm, setRegionForm] = useState<RegionForm>();
  const [workbenchTarget, setWorkbenchTarget] = useState<WorkbenchTarget>();
  const [workbenchDirty, setWorkbenchDirty] = useState(false);
  const [regionTarget, setRegionTarget] = useState<RegionMapTarget>();
  const [regionError, setRegionError] = useState("");
  const [regionFilters, setRegionFilters] = useState<RegionFilters>({});
  const [regionLanguage, setRegionLanguage] = useState<"ar" | "en">("ar");
  const [regionChoice, setRegionChoice] = useState<string[] | "all">();
  const [preferences, setPreferences] = useState(readPickerPreferences);
  const [history, setHistory] = useState<SelectionHistory>({ entries: [null], index: 0 });
  const browserButton = useRef<HTMLButtonElement>(null);
  const inspectorButton = useRef<HTMLButtonElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);
  const backToStyles = useRef<HTMLButtonElement>(null);
  const inspectorOrigin = useRef<HTMLElement | null>(null);
  const backToLocation = useRef<HTMLDivElement>(null);
  const backToRegion = useRef<HTMLDivElement>(null);
  const backToRoute = useRef<HTMLDivElement>(null);
  const regionChoiceHeading = useRef<HTMLHeadingElement>(null);
  const state = useAdminDraft(keys => setPreferences(previous => ({
    ...previous, recentlyEdited: Array.from(new Set([...keys, ...previous.recentlyEdited])).slice(0, 12),
  })));
  const { dataset, changes, statuses } = state;
  const entities = useMemo(() => dataset ? listEntities(dataset, changes, statuses) : [], [dataset, changes, statuses]);
  const active = entities.find(entity => entity.key === selected);
  const locationsVisible = section.id === "locations";
  const regionsVisible = section.id === "regions";
  const routesVisible = section.id === "routes";
  const previewDataset = preview === "published" ? state.published?.dataset : preview === "saved" ? state.confirmed?.dataset : dataset;
  const previewAtlas = previewDataset?.collections.settings[0]?.atlasDisplay;
  const routeBuilder = useRouteBuilder(previewDataset, routesVisible || section.id === "preview", preview === "working");
  const routeForm = routeBuilder.form;
  const journey = useAdminJourney(!routeBuilder.target && (routesVisible || section.id === "preview") ? routeBuilder.display : undefined,
    preview === "working" ? routeForm?.route.id : undefined, state.writable);
  const locations = previewDataset?.collections.locations ?? noLocations;
  const regions = previewDataset?.collections.regions ?? noRegions;
  const regionStyleRecords = previewDataset?.collections["label-styles"] ?? noRegionStyles;
  const workingRegion = preview === "working" && regionsVisible ? regionForm : undefined;
  const mapRegions = useMemo(() => workingRegion
    ? [...regions.filter(region => region.id !== workingRegion.record.id), previewRegion(workingRegion)]
    : regions, [regions, workingRegion]);
  const regionMatches = useMemo(() => matchingRegions(mapRegions, regionFilters), [mapRegions, regionFilters]);
  const regionData = useMemo(() => regionFeatures(regionMatches, regionStyleRecords), [regionMatches, regionStyleRecords]);
  const drawingRegion = !!regionTarget || !!workingRegion?.polygons.some(polygon => polygon.some(ring => !ring.closed));
  const regionOverlay = useMemo(() => workingRegion && drawingRegion ? regionDrawing(workingRegion) : undefined, [workingRegion, drawingRegion]);
  const regionKey = regionForm && entityKey("regions", regionForm.record.id);
  const previewSettings = previewDataset?.collections.settings[0]?.locationAppearance;
  const locationStyles = useMemo(() => {
    const parsed = locationStyleSettingsSchema.safeParse(previewSettings ?? {});
    return parsed.success ? parsed.data : undefined;
  }, [previewSettings]);
  const previewForm = preview === "working" && locationsVisible ? locationForm : undefined;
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
    const uncertainty = readLocationPolygon(previewForm.uncertainty);
    if (uncertainty) items.push({ kind: "uncertainty", geometry: uncertainty });
    const radius = readDecimal(previewForm.radius);
    const circle = geometry?.type === "Point" && radius && radius > 0 ? locationRadius(geometry.coordinates, radius) : undefined;
    if (circle) items.push(circle);
    return items;
  }, [previewForm]);
  const movingPoint = mapTarget === "point" ? locationForm?.point : mapTarget === "modern" ? locationForm?.modernPoint : undefined;
  const targetPoint = movingPoint && readLocationPoint(movingPoint.longitude, movingPoint.latitude);
  const sourceDraft = locationForm?.sourceDraft;
  const hasSourceInput = !!(sourceDraft?.claim || sourceDraft?.locator || sourceDraft && !sourceDraft.sourceId &&
    (sourceDraft.title || sourceDraft.rights || sourceDraft.url));
  const locationDirty = !!(locationForm?.dirty || locationForm?.drawn?.vertices.length || hasSourceInput);
  const locationKey = locationForm && entityKey("locations", locationForm.record.id);

  useEffect(() => {
    if (!locationDirty && !regionForm?.dirty && !workbenchDirty) return;
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [locationDirty, regionForm?.dirty, workbenchDirty]);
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
  const stylesVisible = section.id === "styles" && inspectorView === "selection" && (inspectorOpen || mapPreviewOpen);
  const baseline = previewDataset && rasterByMode(previewDataset);
  const appearances = stylesVisible && preview === "working" && mapStyle ? { ...baseline, [mode]: mapStyle } : baseline;
  const workingLabel = labelStyle && !state.issues.some(issue =>
    issue.collection === "label-styles" && issue.recordId === labelStyle.id && issue.path[0] !== "name");
  const previewLabel = stylesVisible && styleTab !== "locations" ? (preview === "working" && workingLabel ? labelStyle :
    state.published && defaultLabelStyle(state.published.dataset)) ?? labelDefaults : undefined;

  useEffect(() => savePickerPreferences(preferences), [preferences]);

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

  function closeBrowser() {
    setBrowserOpen(false);
    requestAnimationFrame(() => browserButton.current?.focus());
  }

  function closeInspector() {
    if (!leaveWorkbench()) return;
    setInspectorOpen(false);
    requestAnimationFrame(() => {
      const origin = inspectorOrigin.current;
      (origin?.isConnected ? origin : inspectorButton.current)?.focus();
    });
  }

  function openInspector(view: InspectorView, origin?: HTMLElement | null) {
    if (origin) inspectorOrigin.current = origin;
    if (compact) setBrowserOpen(false);
    setInspectorView(view);
    setInspectorOpen(true);
  }

  function chooseSection(next: AdminSection) {
    if (next.id === "locations" && locationsVisible || next.id === "regions" && regionsVisible || next.id === "routes" && routesVisible) return;
    if (!leaveForms()) return;
    setSection(next);
    setSelected(null);
    setInspectorView("selection");
    setMapPreviewOpen(false);
    if (next.id === "styles" || next.id === "locations" || next.id === "regions" || next.id === "routes") setPreview("working");
    if (next.id === "reviews") {
      openInspector("changes", browserButton.current);
    } else if (next.id === "preview" || next.id === "exports" || next.id === "styles" || next.id === "maintenance") {
      openInspector("selection", browserButton.current);
    }
  }

  function openGap(collection: CollectionName, id: string) {
    if (!dataset) return;
    const rows = dataset.collections;
    const row = rows[collection].find(record => record.id === id);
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
      chooseSection(adminSections.find(item => item.id === "routes")!);
      openInspector("selection");
    }
  }

  function openIssue(issue: DataIssue) {
    const panel = document.getElementById("admin-inspector");
    const record = issue.recordId && panel?.querySelector(`[data-studio-record="${CSS.escape(issue.recordId)}"]`);
    if (inspectorView === "selection" && panel && (record || issue.recordId === active?.record.id) && focusEditorIssue(panel, issue)) return;
    if (!issue.collection || !issue.recordId) return;
    setPendingIssue(issue);
    openGap(issue.collection, issue.recordId);
  }

  useEffect(() => {
    if (!pendingIssue || !inspectorOpen || inspectorView !== "selection") return;
    const issue = pendingIssue;
    const panel = document.getElementById("admin-inspector");
    if (!panel) return;
    let frame = 0;
    function focus() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (panel && focusEditorIssue(panel, issue)) setPendingIssue(undefined);
      });
    }
    const observer = new MutationObserver(focus);
    observer.observe(panel, { childList: true, subtree: true });
    focus();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [pendingIssue, inspectorOpen, inspectorView]);

  function chooseEntity(entity: Entity) {
    if (entity.collection === "locations") { openLocation(dataset?.collections.locations.find(record => record.id === entity.record.id)); return; }
    if (entity.collection === "regions") { openRegion(dataset?.collections.regions.find(record => record.id === entity.record.id)); return; }
    if (entity.collection === "routes") { openRoute(dataset?.collections.routes.find(record => record.id === entity.record.id)); return; }
    if (workbenchCollection(entity.collection)) { openWorkbench({ collection: entity.collection, id: entity.record.id }); return; }
    if (!leaveForms()) return;
    setSection(entity.section);
    setSelected(entity.key);
    setMapPreviewOpen(false);
    if (entity.collection === "map-styles" && "mapId" in entity.record) {
      const mapId = entity.record.mapId;
      const map = dataset?.collections.maps.find(map => map.id === mapId);
      if (map) {
        setMode(map.mode);
        setStyleIds(previous => ({ ...previous, [map.mode]: entity.record.id }));
      }
      setStyleTab("raster");
      setPreview("working");
    }
    if (entity.collection === "label-styles") {
      setStyleIds(previous => ({ ...previous, labels: entity.record.id }));
      setStyleTab("labels");
      setPreview("working");
    }
    const origin = compact ? browserButton.current : document.activeElement;
    openInspector("selection", origin instanceof HTMLElement ? origin : inspectorButton.current);
  }

  function leaveLocation() {
    if (locationDirty && !window.confirm("هل تريد تجاهل التعديلات غير المراجعة للموقع؟")) return false;
    setLocationForm(undefined);
    setMapTarget(undefined);
    setLocationFocus(undefined);
    setDrawingError("");
    return true;
  }

  function leaveRegion() {
    if (regionForm?.dirty && !window.confirm("هل تريد تجاهل التعديلات غير المراجعة للإقليم؟")) return false;
    setRegionForm(undefined);
    setRegionTarget(undefined);
    setRegionError("");
    setRegionChoice(undefined);
    return true;
  }

  function leaveForms() {
    if (routeBuilder.dirty && !window.confirm("هل تريد تجاهل تعديلات المسار غير المضافة للمراجعة؟")) return false;
    if (!leaveRegion() || !leaveLocation() || !leaveWorkbench()) return false;
    routeBuilder.reset();
    return true;
  }

  function openRoute(record?: Route, form?: RouteForm) {
    if (!dataset) return;
    if (record && routeForm?.route.id === record.id && routeBuilder.dirty && !form) { openInspector("selection", browserButton.current); return; }
    if (!leaveForms()) return;
    setSection(adminSections.find(item => item.id === "routes")!);
    setPreview("working");
    routeBuilder.reset(form ?? makeRouteForm(dataset, record));
    setSelected(record ? entityKey("routes", record.id) : null);
    openInspector("selection", browserButton.current);
  }

  function captureRoute(target: RouteMapTarget) {
    setPreview("working");
    routeBuilder.setTarget(target);
    if (compact) setInspectorOpen(false);
    requestAnimationFrame(() => backToRoute.current?.focus());
  }

  function returnFromRoute() {
    routeBuilder.setTarget(undefined);
    openInspector("selection");
  }

  function stageRoute() {
    if (!dataset || !routeForm) return;
    const next = assembleRoute(dataset, routeForm);
    if (!state.stageRoute(next)) return;
    const record = next.collections.routes.find(row => row.id === routeForm.route.id);
    routeBuilder.reset(makeRouteForm(next, record));
    setSelected(entityKey("routes", routeForm.route.id));
    openInspector("changes");
  }

  function removeRoute() {
    if (!dataset || !routeForm) return;
    const id = routeForm.route.id;
    const segmentIds = new Set(dataset.collections["route-segments"].filter(row => row.routeId === id).map(row => row.id));
    const childLinks = new Set(dataset.collections["route-event-links"].filter(row => row.routeId === id).map(row => row.id));
    const affected = [...dataset.collections["route-event-links"].filter(row => childLinks.has(row.id))
      .map(row => dataset.collections.events.find(event => event.id === row.eventId)?.title.ar ?? row.eventId),
    ...dataset.collections.routes.filter(row => row.variantOfRouteId === id).map(row => row.title.ar)];
    if (!window.confirm([`هل تريد إزالة «${routeForm.route.title.ar}» ومراحله وارتباطاته ومراجعاته من المسودة؟`, ...affected].join("\n"))) return;
    const rows = dataset.collections;
    const points = new Set(rows["route-waypoints"].filter(row => row.segmentId && segmentIds.has(row.segmentId)).map(row => row.id));
    if (!state.stageRoute({ ...dataset, collections: { ...rows, routes: rows.routes.filter(row => row.id !== id),
      "route-segments": rows["route-segments"].filter(row => !segmentIds.has(row.id)),
      "route-waypoints": rows["route-waypoints"].filter(row => !points.has(row.id)),
      "route-event-links": rows["route-event-links"].filter(row => !childLinks.has(row.id)),
      "editorial-reviews": rows["editorial-reviews"].filter(row => !(row.collection === "routes" && row.recordId === id ||
        row.collection === "route-segments" && segmentIds.has(row.recordId) || row.collection === "route-event-links" && childLinks.has(row.recordId) ||
        row.collection === "route-waypoints" && points.has(row.recordId))),
    } })) return;
    routeBuilder.reset();
    setSelected(null);
    openInspector("changes");
  }

  function leaveWorkbench() {
    if (workbenchDirty && !window.confirm("هل تريد تجاهل تعديلات السجل غير المضافة للمراجعة؟")) return false;
    setWorkbenchDirty(false);
    setWorkbenchTarget(undefined);
    return true;
  }

  function openWorkbench(target: WorkbenchTarget) {
    if (!dataset) return;
    if (workbenchTarget?.collection === target.collection && workbenchTarget.id === target.id) {
      openInspector("selection", browserButton.current);
      return;
    }
    const next = adminSections.find(section => section.collections.some(collection => collection === target.collection));
    if (!next || !leaveForms()) return;
    setSection(next);
    setSelected(target.id ? entityKey(target.collection, target.id) : null);
    setWorkbenchTarget(target);
    setMapPreviewOpen(false);
    openInspector("selection", browserButton.current);
  }

  function openLocation(record?: Location) {
    if (!dataset) return;
    if (record && locationForm?.record.id === record.id) { openInspector("selection", browserButton.current); return; }
    if (!leaveForms()) return;
    setSection(adminSections[2]);
    setPreview("working");
    const next = createLocationForm(dataset, record);
    setLocationForm(next);
    setSelected(record ? entityKey("locations", record.id) : null);
    if (record?.geometry) setLocationFocus({ kind: "historical", geometry: record.geometry });
    openInspector("selection", browserButton.current);
  }

  function openRegion(record?: Region, form?: RegionForm) {
    if (!dataset) return;
    if (record && regionForm?.record.id === record.id && !form) { openInspector("selection", browserButton.current); return; }
    if (!leaveForms()) return;
    setSection(adminSections[3]);
    setPreview("working");
    setRegionForm(form ?? createRegionForm(record));
    setSelected(record ? entityKey("regions", record.id) : null);
    openInspector("selection", browserButton.current);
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
    setRegionTarget(target);
    setRegionError("");
    setPreview("working");
    if (compact) setInspectorOpen(false);
    requestAnimationFrame(() => backToRegion.current?.focus());
  }

  function returnFromRegionMap() {
    setRegionTarget(undefined);
    setRegionError("");
    openInspector("selection", inspectorButton.current);
  }

  function setRegionPoint(point: Position) {
    if (!regionTarget) return;
    if (!inLocationMap(point)) { setRegionError("النقطة خارج نطاق الخريطة. أدخل الإحداثيات يدويًا."); return; }
    setRegionForm(previous => previous ? moveRegionPoint(previous, regionTarget, point) : previous);
    setRegionError("");
    if (regionTarget.kind !== "append") returnFromRegionMap();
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
    setInspectorOpen(false);
    requestAnimationFrame(() => backToLocation.current?.focus());
  }

  function captureLocation(target: MapTarget) {
    setDrawingError("");
    setPreview("working");
    setMapTarget(target);
    setLocationForm(previous => {
      if (!previous) return previous;
      return { ...previous, candidate: undefined, drawn: target === "area" || target === "uncertainty" ? { target, vertices: [] } : undefined };
    });
    const fields = target === "point" ? locationForm?.point : target === "modern" ? locationForm?.modernPoint : undefined;
    const point = fields && readLocationPoint(fields.longitude, fields.latitude);
    if (point) setLocationFocus({ kind: target === "modern" ? "modern" : "historical", geometry: { type: "Point", coordinates: point } });
    if (compact) showLocationMap();
  }

  function returnFromLocationMap() {
    setMapTarget(undefined);
    setDrawingError("");
    setLocationForm(previous => previous ? { ...previous, drawn: undefined } : previous);
    openInspector("selection", inspectorButton.current);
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

  const status = state.busy ? "جارٍ تنفيذ العملية…"
    : state.dirty || locationDirty || regionForm?.dirty ? "تعديلات غير محفوظة"
    : state.writable ? `مساحة عمل محلية · المراجعة ${state.confirmed?.revision ?? "—"}`
    : state.isLoading || state.loadError ? null : "معاينة مع إمكانية تنزيل المقترحات";
  const feedback = <DraftFeedback notice={state.notice} onDismiss={state.dismissNotice} onIssue={openIssue} />;
  const browserVisible = browserOpen && (!compact || !inspectorOpen);
  const feedbackInSheet = compact && (inspectorOpen || browserVisible);
  const inspectorTitle = inspectorView === "changes" ? "التغييرات"
    : active && section.id !== "styles" ? "تفاصيل السجل" : section.label;
  const editorCollection = locationForm ? "locations" : regionForm ? "regions" : routeForm ? "routes"
    : workbenchTarget?.collection ?? active?.collection;
  const editorId = locationForm?.record.id ?? regionForm?.record.id ?? routeForm?.route.id ?? workbenchTarget?.id ?? active?.record.id;
  const savedRecord = editorCollection && state.confirmed?.dataset.collections[editorCollection].find(record => record.id === editorId);
  const editorDirty = !!(locationForm?.dirty || regionForm?.dirty || routeBuilder.dirty || workbenchDirty ||
    (editorCollection && editorId && state.recordStatus(editorCollection, editorId) === "draft" &&
      state.savedRecordStatus(editorCollection, editorId) !== "draft"));

  return (
    <section className="admin-workspace" aria-labelledby="admin-title">
      <div className="admin-toolbar">
        <h1 id="admin-title">مساحة الإدارة</h1>
        <div className="admin-actions" role="group" aria-label="أدوات الإدارة">
          <button type="button" className="admin-button" ref={browserButton} aria-expanded={browserVisible}
            aria-controls={browserVisible ? "admin-browser" : undefined}
            onClick={() => {
              if (browserVisible) closeBrowser();
              else {
                if (compact && !leaveWorkbench()) return;
                if (compact) setInspectorOpen(false);
                setBrowserOpen(true);
              }
            }}><List aria-hidden="true" /> السجلات</button>
          <button type="button" className="admin-button" ref={inspectorButton}
            aria-expanded={inspectorOpen && inspectorView === "selection"}
            aria-controls={inspectorOpen ? "admin-inspector" : undefined}
            onClick={() => {
              if (inspectorOpen && inspectorView === "selection") closeInspector();
              else openInspector("selection", inspectorButton.current);
            }}><PanelLeft aria-hidden="true" /> التفاصيل</button>
          <button type="button" className="admin-button" ref={changeButton}
            aria-expanded={inspectorOpen && inspectorView === "changes"}
            aria-controls={inspectorOpen ? "admin-inspector" : undefined}
            onClick={() => {
              if (inspectorOpen && inspectorView === "changes") closeInspector();
              else if (leaveWorkbench()) openInspector("changes", changeButton.current);
            }}>التغييرات</button>
          <button type="button" className="admin-icon-button" aria-label="تراجع عن تحديد النقطة"
            title="تراجع عن تحديد النقطة" disabled={history.index === 0}
            onClick={() => setHistory(previous => ({ ...previous, index: previous.index - 1 }))}>
            <Undo2 aria-hidden="true" />
          </button>
          <button type="button" className="admin-icon-button" aria-label="إعادة تحديد النقطة"
            title="إعادة تحديد النقطة" disabled={history.index === history.entries.length - 1}
            onClick={() => setHistory(previous => ({ ...previous, index: previous.index + 1 }))}>
            <Redo2 aria-hidden="true" />
          </button>
        </div>
      </div>
      {status && <p className="admin-workspace-status" role="status">{status}</p>}
      {state.loadError && (
        <div className="admin-notice" data-kind="error">
          <p role="alert">تعذّر تحميل بيانات مساحة العمل.</p>
          <button type="button" className="admin-button" onClick={state.retry}>إعادة تحميل البيانات</button>
        </div>
      )}
      {!feedbackInSheet && feedback}
      <div className="admin-layout">
        {browserVisible && (
          <WorkspacePanel id="admin-browser" title="السجلات" compact={compact} onClose={closeBrowser}>
            {feedbackInSheet && feedback}
            <EntityPicker entities={entities} section={section} selected={selected} preferences={preferences} onAddLocation={dataset ? () => openLocation() : undefined}
              onAddRegion={dataset ? () => openRegion() : undefined}
              onAddRoute={dataset ? () => openRoute() : undefined}
              onSection={chooseSection} onSelect={chooseEntity}
              onAddWorkbench={dataset ? collection => openWorkbench({ collection }) : undefined}
              isLoading={state.isLoading} />
          </WorkspacePanel>
        )}
        <div className="admin-map" role="region" aria-label="خريطة مساحة العمل">
          {previewAtlas && <p className="map-location-alt"><bdi>{previewAtlas.title.ar}</bdi>{" / "}
            <bdi lang="en" dir="ltr">{previewAtlas.title.en}</bdi></p>}
          {routesVisible && !routeBuilder.target && <div className="admin-actions admin-location-map-actions" role="group" aria-label="معاينة المسارات">
            <button type="button" className="admin-button" aria-pressed={preview === "working"} onClick={() => setPreview("working")}>معاينة العمل</button>
            <button type="button" className="admin-button" aria-pressed={preview === "saved"} onClick={() => setPreview("saved")}>المسودة المحفوظة</button>
            <button type="button" className="admin-button" aria-pressed={preview === "published"} onClick={() => setPreview("published")}>معاينة المنشور</button>
            {routeForm && <button type="button" className="admin-button" onClick={() => openInspector("selection")}>فتح محرر المسار</button>}
          </div>}
          {(locationsVisible || stylesVisible && styleTab === "locations") && !mapTarget && (
            <div className="admin-actions admin-style-comparison" role="group" aria-label="مقارنة معاينة المواقع">
              <button type="button" className="admin-button" aria-pressed={preview === "working"} onClick={() => setPreview("working")}>معاينة العمل</button>
              <button type="button" className="admin-button" aria-pressed={preview === "saved"} onClick={() => setPreview("saved")}>المسودة المحفوظة</button>
              <button type="button" className="admin-button" aria-pressed={preview === "published"} onClick={() => setPreview("published")}>معاينة المنشور</button>
              {mapPreviewOpen && <button type="button" className="admin-button" ref={backToStyles} onClick={() => {
                setMapPreviewOpen(false);
                openInspector("selection");
              }}>العودة إلى الأنماط</button>}
            </div>
          )}
          {regionsVisible && !regionTarget && <>
            <div className="admin-actions admin-style-comparison" role="group" aria-label="مقارنة معاينة الأقاليم">
              <button type="button" className="admin-button" aria-pressed={preview === "working"} onClick={() => setPreview("working")}>معاينة العمل</button>
              <button type="button" className="admin-button" aria-pressed={preview === "saved"} onClick={() => setPreview("saved")}>المسودة المحفوظة</button>
              <button type="button" className="admin-button" aria-pressed={preview === "published"} onClick={() => setPreview("published")}>معاينة المنشور</button>
            </div>
            <RegionControls records={mapRegions} matches={regionMatches} filters={regionFilters} onFilters={setRegionFilters}
              language={regionLanguage} onLanguage={setRegionLanguage} onBrowse={() => {
                if (compact) setInspectorOpen(false);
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
                <button type="button" className="admin-button" ref={backToStyles} onClick={() => {
                  setMapPreviewOpen(false);
                  openInspector("selection");
                }}>العودة إلى الأنماط</button>
              )}
            </div>
          )}
          {locationsVisible && locationForm && (mapTarget || !inspectorOpen) && <div className="admin-stack admin-location-map-actions"
            tabIndex={-1} ref={backToLocation} aria-label="أدوات تحديد الموقع على الخريطة">
            {mapTarget && <p>{mapTarget === "point" ? "تحديد النقطة التاريخية" : mapTarget === "modern" ? "تحديد النقطة المرجعية الحديثة" : "حدّد رؤوس المضلع على الخريطة"}</p>}
            {locationForm.drawn ? <DrawnVertices vertices={locationForm.drawn.vertices}
              onCancel={returnFromLocationMap} onFinish={finishLocationDrawing}
              onUndo={() => setLocationForm(previous => previous?.drawn
                ? { ...previous, drawn: { ...previous.drawn, vertices: previous.drawn.vertices.slice(0, -1) } } : previous)} />
              : <button type="button" className="admin-button" onClick={returnFromLocationMap}>العودة إلى محرر الموقع</button>}
            {drawingError && <p className="admin-field-error" role="alert">{drawingError}</p>}
          </div>}
          {regionsVisible && regionForm && regionTarget && <div className="admin-stack admin-location-map-actions"
            tabIndex={-1} ref={backToRegion} aria-label="رسم الإقليم على الخريطة">
            <p>{regionTarget.kind === "anchor" ? "حدّد موضع التسمية على الخريطة."
              : regionTarget.kind === "move" ? "حدّد الموضع الجديد للرأس." : "أضف رؤوس الحلقة بالنقر أو باستخدام مركز الخريطة."}</p>
            <div className="admin-actions">
              {regionTarget.kind === "append" && <button type="button" className="admin-button" onClick={closeRegionRing}>إغلاق الحلقة والعودة</button>}
              <button type="button" className="admin-button" onClick={returnFromRegionMap}>العودة إلى محرر الإقليم</button>
            </div>
            {regionError && <p className="admin-field-error" role="alert">{regionError}</p>}
          </div>}
          {routesVisible && routeBuilder.target && <div className="admin-stack admin-location-map-actions" tabIndex={-1} ref={backToRoute}
            aria-label="رسم المسار على الخريطة">
            <p>{routeBuilder.target.vertexId ? "حدّد الموضع الجديد للرأس." : "انقر لإضافة رأس، أو اسحب أحد الرؤوس الظاهرة لتحريكه."}</p>
            <div className="admin-actions">
              <button type="button" className="admin-button" onClick={returnFromRoute}>العودة إلى محرر المسار</button>
              <button type="button" className="admin-button" disabled={!routeBuilder.undo} onClick={routeBuilder.undo}>تراجع عن تعديل المسار</button>
              <button type="button" className="admin-button" disabled={!routeBuilder.redo} onClick={routeBuilder.redo}>إعادة تعديل المسار</button>
              {routeBuilder.fit && <button type="button" className="admin-button" onClick={routeBuilder.fit}>ملاءمة المسار في الخريطة</button>}
            </div>
            {routeBuilder.error && <p className="admin-field-error" role="alert">{routeBuilder.error}</p>}
          </div>}
          {journey?.controls}
          {!state.isLoading && <MapWorkspace labels={labels} appearances={appearances} labelPreview={previewLabel}
            atlasCamera={previewAtlas?.initialCamera} journeyStory={journey?.story}
            styleMode={mode} onModeChange={setMode} selectionControl={{ value: history.entries[history.index], onChange: selectPin }}
            locationControl={{ active: locationsVisible, records: mapLocations, styles: locationStyles,
              aliases: previewDataset?.collections["location-names"], selectedId: locationForm?.record.id ??
                (selected?.startsWith("locations:") ? selected.slice("locations:".length) : undefined),
              overlays, vertices: previewForm?.drawn?.vertices ?? noVertices,
              focus: locationFocus, capture: !!mapTarget, dragPoint: targetPoint && inLocationMap(targetPoint) ? targetPoint : undefined,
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
                if (routeBuilder.capture(target, point) && target.vertexId) returnFromRoute();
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
        {inspectorOpen && (
          <WorkspacePanel id="admin-inspector" title={inspectorTitle} compact={compact} onClose={closeInspector} focusKey={locationKey ?? regionKey ?? routeForm?.route.id ?? selected}>
            {feedbackInSheet && feedback}
            {inspectorView === "selection" && editorCollection && <EditorialState
              status={savedRecord ? state.savedRecordStatus(editorCollection, savedRecord.id) : "draft"}
              revision={savedRecord?.revision} dirty={editorDirty} />}
            {inspectorView === "changes" ? <DraftPanel state={state} />
              : section.id === "styles" ? (
                <StyleEditor state={state} tab={styleTab} mode={mode} mapStyle={mapStyle} labelStyle={labelStyle}
                  favorite={!!styleKey && preferences.favorites.includes(styleKey)}
                  onFavorite={() => { if (styleKey) toggleFavorite(styleKey); }}
                  onTab={tab => { setStyleTab(tab); setPreview("working"); }} onMode={setMode} onStyle={id => {
                    setStyleIds(previous => ({ ...previous, [styleTab === "labels" ? "labels" : mode]: id }));
                    setPreview("working");
                  }}
                  onWorking={() => setPreview("working")}
                  onDiff={() => { setMapPreviewOpen(false); openInspector("changes"); }}
                  onMapPreview={compact ? () => {
                    setInspectorOpen(false);
                    setMapPreviewOpen(true);
                    requestAnimationFrame(() => backToStyles.current?.focus());
                  } : undefined} />
              )
              : locationsVisible && dataset ? (locationForm ? <LocationEditor key={locationKey} form={locationForm} dataset={dataset} state={state}
                onChange={form => { setLocationForm(form); setPreview("working"); }} onMap={captureLocation} onPreview={setLocationFocus} onMapPreview={compact ? showLocationMap : undefined}
                onCancel={() => { if (leaveLocation()) closeInspector(); }} favorite={!!locationKey && preferences.favorites.includes(locationKey)}
                onFavorite={active && locationKey ? () => toggleFavorite(locationKey) : undefined} onReview={() => {
                  setSelected(locationKey ?? null);
                  setLocationForm(undefined);
                  setMapTarget(undefined);
                  setLocationFocus(undefined);
                  openInspector("changes");
                }} /> : <div className="admin-stack">
                  <p className="admin-note">اختر موقعًا من السجلات أو أضف موقعًا جديدًا.</p>
                  <button type="button" className="admin-button admin-primary" onClick={() => openLocation()}>إضافة موقع</button>
                  {active?.collection === "locations" && <button type="button" className="admin-button" onClick={() => chooseEntity(active)}>تحرير الموقع المحدد</button>}
                </div>)
              : regionsVisible && dataset ? (regionForm ? <RegionEditor key={`${regionKey}:${regionForm.restoredRevision ?? "current"}`}
                form={regionForm} dataset={dataset} state={state} onChange={next => { setRegionForm(next); setPreview("working"); }}
                onMap={captureRegion} onCancel={() => { if (leaveRegion()) closeInspector(); }}
                onPeriod={active?.collection === "regions" ? () => openRegion(undefined, newRegionPeriod(regionForm.record)) : undefined}
                onRestore={(record, revision, from) => {
                  if (from.dirty && !window.confirm("هل تريد استبدال تعديلات هذا الإقليم بالمراجعة المختارة؟")) return;
                  setRegionForm({ ...createRegionForm(record), restoredRevision: revision, dirty: true });
                  setPreview("working");
                }}
                onReview={() => {
                  setSelected(regionKey ?? null);
                  setRegionForm(undefined);
                  setRegionTarget(undefined);
                  openInspector("changes");
                }} /> : <div className="admin-stack">
                  <p className="admin-note">اختر إقليمًا من السجلات أو أضف إقليمًا جديدًا.</p>
                  <button type="button" className="admin-button admin-primary" onClick={() => openRegion()}>إضافة إقليم</button>
                  {active?.collection === "regions" && <button type="button" className="admin-button" onClick={() => chooseEntity(active)}>تحرير الإقليم المحدد</button>}
                </div>)
              : routesVisible && dataset ? (routeForm ? <RouteEditor key={routeForm.route.id}
                form={routeForm} dataset={dataset} saved={state.writable && !state.dirty ? state.confirmed?.dataset : undefined}
                dirty={routeBuilder.dirty} disabled={state.busy || !!state.conflict}
                onChange={next => { routeBuilder.edit(next); setPreview("working"); }} onMap={captureRoute} onStage={stageRoute} onReview={() => openInspector("changes")}
                onFit={routeBuilder.fit && (() => {
                  routeBuilder.fit?.();
                  if (compact) setInspectorOpen(false);
                  requestAnimationFrame(() => document.querySelector<HTMLElement>(".map-canvas canvas")?.focus());
                })}
                onUndo={routeBuilder.undo && (() => { routeBuilder.undo?.(); setPreview("working"); })}
                onRedo={routeBuilder.redo && (() => { routeBuilder.redo?.(); setPreview("working"); })}
                onVariant={active?.collection === "routes" && !routeBuilder.dirty && !state.dirty ? () => openRoute(undefined, newRouteVariant(routeForm)) : undefined}
                onDelete={active?.collection === "routes" ? removeRoute : undefined} />
                : <div className="admin-stack"><p>اختر مسارًا من السجلات أو أضف رحلة جديدة.</p>
                  <button type="button" className="admin-button" onClick={() => openRoute()}>إضافة مسار</button>
                  <BulkRouteVisibility dataset={dataset} state={state} onStage={() => { setPreview("working"); openInspector("changes"); }} />
                </div>)
              : workbenchTarget && dataset ? (
                <WorkbenchEditor key={entityKey(workbenchTarget.collection, workbenchTarget.id ?? "new")} target={workbenchTarget}
                  dataset={dataset} published={state.published?.dataset} state={state} onDirty={setWorkbenchDirty}
                  favorite={!!active && preferences.favorites.includes(active.key)}
                  onFavorite={active ? () => toggleFavorite(active.key) : undefined}
                  onReview={id => {
                    setSelected(id ? entityKey(workbenchTarget.collection, id) : null);
                    setWorkbenchTarget(undefined);
                    setWorkbenchDirty(false);
                    openInspector("changes");
                  }} />
              ) : active && workbenchCollection(active.collection) ? (
                <button type="button" className="admin-button" onClick={() => chooseEntity(active)}>
                  {workbenchLabels[active.collection][1]}
                </button>
              ) : active ? (
                <RecordInspector key={active.key} entity={active} state={state} favorite={preferences.favorites.includes(active.key)}
                  onFavorite={() => toggleFavorite(active.key)} onDiff={() => openInspector("changes")} />
              ) : section.id === "preview" ? (
                <>
                  <fieldset className="admin-stack">
                    <legend>نسخة الخريطة المعروضة</legend>
                    <label className="admin-checkbox"><input name="admin-preview" type="radio" checked={preview === "working"}
                      onChange={() => setPreview("working")} /> نسخة العمل</label>
                    <label className="admin-checkbox"><input name="admin-preview" type="radio" checked={preview === "saved"}
                      onChange={() => setPreview("saved")} /> المسودة المحفوظة</label>
                    <label className="admin-checkbox"><input name="admin-preview" type="radio" checked={preview === "published"}
                      onChange={() => setPreview("published")} /> النسخة المنشورة</label>
                  </fieldset>
                  {dataset && <AtlasDisplayFields key={JSON.stringify(dataset.collections.settings[0]?.atlasDisplay)}
                    value={dataset.collections.settings[0]?.atlasDisplay} disabled={state.busy || !!state.conflict}
                    onChange={value => { state.setAtlasDisplay(value); setPreview("working"); openInspector("changes"); }} />}
                </>
              ) : section.id === "exports" ? <ExportPanel state={state} />
              : section.id === "maintenance" && dataset ? <CompletenessPanel dataset={dataset} onOpen={openGap} />
              : <p className="admin-note">افتح السجلات واختر عنصرًا لعرض تفاصيله. ابدأ بخريطة أساس لتعديل اسمها.</p>}
          </WorkspacePanel>
        )}
      </div>
    </section>
  );
}

export function AdminShell() {
  const [queryClient] = useState(() => new QueryClient());
  return <QueryClientProvider client={queryClient}><AdminWorkspace /></QueryClientProvider>;
}
