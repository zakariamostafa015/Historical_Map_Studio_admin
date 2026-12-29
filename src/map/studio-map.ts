import type { FitBoundsOptions, Marker as MapMarker } from "maplibre-gl" with { "resolution-mode": "import" };
import type { AtlasCamera } from "../domain/atlas-display";
import type { RouteHandle, RouteMapData } from "./route-features";
import { createRouteLayers } from "./route-layers";
import { neutralRaster, type RasterAppearance } from "../domain/appearance";
import { basemaps, cameraBounds, terrainBounds } from "./map-config";
import type { BasemapMode, Coordinates } from "./map-config";
import { RasterRequests, type RasterStatus } from "./raster-requests";
import { createLocationLayers, inLocationMap, type LocationOverlay } from "./location-layers";
import { createRegionLayers } from "./region-layers";
import type { FeatureCollection } from "geojson";
import { terrainVersion } from "./terrain-version";

const protocol = "studio-raster";
const tileSize = 256;
const tintLayer = "studio-overlay-tint";

function rasterPaint({ raster = neutralRaster }: Partial<RasterAppearance> = {}) {
  return {
    "raster-brightness-min": raster.brightnessMin,
    "raster-brightness-max": raster.brightnessMax,
    "raster-contrast": raster.contrast,
    "raster-saturation": raster.saturation,
    "raster-hue-rotate": raster.hueRotate,
    "raster-opacity": raster.opacity,
    "raster-fade-duration": 0,
  };
}

type View = { center: Coordinates; zoom: number; bearing: number };
type LocationHit = { ids: string[]; expand?: () => void };
type MapEvents = {
  helpId: string;
  onReady: () => void;
  onManualNavigate: () => void;
  onView: (view: View) => void;
  onCursor: (coordinates: Coordinates | null) => void;
  onSelect: (coordinates: Coordinates) => void;
  onMapClick?: (coordinates: Coordinates, selectLocations: () => Promise<LocationHit>, selectRegions: () => string[],
    selectRoutes: () => string[]) => void;
  onDragSelection?: (coordinates: Coordinates) => void;
  onDragRouteVertex?: (id: string, coordinates: Coordinates) => void;
  onRasterStatus: (status: RasterStatus) => void;
};

let mapLibreModule: Promise<typeof import("maplibre-gl", { with: { "resolution-mode": "import" } })> | undefined;
export function loadMapLibre() {
  return mapLibreModule ??= import("maplibre-gl").catch(error => { mapLibreModule = undefined; throw error; });
}

export async function createStudioMap(container: HTMLElement, events: MapEvents, signal: AbortSignal, initialCamera?: AtlasCamera,
  initialView?: View, coverOverview = false) {
  const {
    AJAXError, LngLat, LngLatBounds, Map: MapLibre, Marker, MercatorCoordinate, NavigationControl, ScaleControl,
    addProtocol, getVersion, removeProtocol, setWorkerUrl,
  } = await loadMapLibre();
  signal.throwIfAborted();
  setWorkerUrl(`/maps/vendor/maplibre-gl-worker.mjs?v=${getVersion()}`);

  function overviewCamera() {
    const [west, south, east, north] = terrainBounds;
    const corner = MercatorCoordinate.fromLngLat([west, north]);
    const opposite = MercatorCoordinate.fromLngLat([east, south]);
    const width = opposite.x - corner.x;
    const height = opposite.y - corner.y;
    // MapLibre's zoom-zero projection is 512 CSS pixels wide. Crop the existing terrain extent to the viewport.
    const pixels = Math.max(container.clientWidth / width, container.clientHeight / height);
    return { center: new MercatorCoordinate(corner.x + width / 2, corner.y + height / 2, 0).toLngLat(), zoom: Math.log2(pixels / 512), bearing: 0 };
  }

  const savedCamera = initialCamera && !initialCamera.bounds ? { center: initialCamera.center, zoom: initialCamera.zoom } : undefined;
  const opening = initialView ?? savedCamera ?? (coverOverview && !initialCamera ? overviewCamera() : {
    bounds: initialCamera?.bounds ?? terrainBounds,
    fitBoundsOptions: { padding: 16, ...(initialCamera ? { maxZoom: initialCamera.zoom } : {}) },
  });
  const map = new MapLibre({
    container,
    style: { version: 8, transition: { duration: 0 }, sources: {}, layers: [
      { id: "neutral-base", type: "background", paint: { "background-color": "#dce6e8" } },
      { id: tintLayer, type: "background", paint: { "background-color": "#ffffff", "background-opacity": 0 } },
    ] },
    ...opening,
    minZoom: 2,
    maxZoom: 17,
    maxPitch: 0,
    renderWorldCopies: false,
    attributionControl: false,
    cooperativeGestures: true,
    transformConstrain: (center, zoom) => ({
      center: new LngLat(
        Math.min(cameraBounds[2], Math.max(cameraBounds[0], center.lng)),
        Math.min(cameraBounds[3], Math.max(cameraBounds[1], center.lat)),
      ),
      zoom: Math.min(17, Math.max(2, zoom)),
    }),
    locale: {
      "Map.Title": "خريطة تفاعلية",
      "NavigationControl.ZoomIn": "تكبير",
      "NavigationControl.ZoomOut": "تصغير",
      "NavigationControl.ResetBearing": "إعادة توجيه الخريطة إلى الشمال",
      "ScaleControl.Meters": "م",
      "ScaleControl.Kilometers": "كم",
      "CooperativeGesturesHandler.WindowsHelpText": "استخدم Ctrl مع التمرير للتكبير",
      "CooperativeGesturesHandler.MacHelpText": "استخدم ⌘ مع التمرير للتكبير",
      "CooperativeGesturesHandler.MobileHelpText": "استخدم إصبعين لتحريك الخريطة",
    },
  });
  map.getCanvas().setAttribute("aria-describedby", events.helpId);

  let generation = 0;
  let active: { id: string; mode: BasemapMode; requests: RasterRequests } | undefined;
  let marker: MapMarker | undefined;
  let frame = 0;
  let removed = false;
  let appearance: RasterAppearance | undefined;
  let locationLayers: ReturnType<typeof createLocationLayers> | undefined;
  let regionLayers: ReturnType<typeof createRegionLayers> | undefined;
  let routeLayers: ReturnType<typeof createRouteLayers> | undefined;
  const routeMarkers = new Map<string, MapMarker>();
  let followMoving = false;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let journeyFit: { run: (animate: boolean) => void } | undefined;

  function cancelJourneyFit() {
    if (!journeyFit) return;
    journeyFit = undefined;
    map.stop();
  }

  function updateCameraMotion() {
    if (!motion.matches || !journeyFit) return;
    const fit = journeyFit;
    cancelJourneyFit();
    fit.run(false);
  }

  motion.addEventListener("change", updateCameraMotion);
  let lastFollowUpdate = -Infinity;
  let lastFollowReport = -Infinity;
  let hoverFrame = 0;
  let hoverPoint: [number, number] | undefined;

  function reportView() {
    events.onView({ center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing() });
  }

  function reportRaster() {
    frame = 0;
    if (!active) return;
    const { bounds, minzoom, maxzoom } = basemaps[active.mode];
    const visible = map.getBounds();
    if (visible.getEast() <= bounds[0] || visible.getWest() >= bounds[2] ||
        visible.getNorth() <= bounds[1] || visible.getSouth() >= bounds[3]) {
      events.onRasterStatus("outside");
      return;
    }
    if (!map.isSourceLoaded(active.id)) {
      events.onRasterStatus("loading");
      return;
    }
    const keys = map.coveringTiles({ tileSize, minzoom, maxzoom, roundZoom: true })
      .map(({ canonical: { z, x, y } }) => `${z}/${x}/${y}`);
    events.onRasterStatus(active.requests.status(keys));
  }

  function scheduleRasterReport() {
    if (!removed && !frame) frame = requestAnimationFrame(reportRaster);
  }

  // MapLibre treats missing HTTP 404 tiles as transparent. Observe the HTTP outcome
  // while preserving its parent-tile fallback and using the browser's normal cache.
  addProtocol(protocol, async ({ url }, { signal }) => {
    const tile = new URL(url);
    const current = active;
    if (!current || tile.hostname !== current.id || signal.aborted) {
      throw new DOMException("Tile request superseded", "AbortError");
    }
    const key = tile.pathname.slice(1);
    const [z, x, y] = key.split("/");
    const urlTemplate = basemaps[current.mode].tiles;
    const finish = current.requests.begin(key);
    scheduleRasterReport();

    try {
      const tilePath = urlTemplate.replace("{z}", z).replace("{x}", x).replace("{y}", y);
      const tileUrl = current.mode === "historical" ? `${tilePath}?v=${terrainVersion}` : tilePath;
      const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(12_000)]);
      const response = await fetch(tileUrl, { signal: requestSignal });
      if (!response.ok) throw new AJAXError(response.status, response.statusText, tileUrl, await response.blob());
      const image = await createImageBitmap(await response.blob());
      if (signal.aborted || active !== current) {
        image.close();
        throw new DOMException("Tile request superseded", "AbortError");
      }
      finish("ready");
      return { data: image, cacheControl: response.headers.get("Cache-Control"), expires: response.headers.get("Expires") };
    } catch (error) {
      finish(signal.aborted || active !== current ? "canceled" : "failed");
      throw error;
    } finally {
      if (active === current) scheduleRasterReport();
    }
  });

  map.addControl(new NavigationControl(), "top-left");
  if (coverOverview) map.addControl(new ScaleControl({ maxWidth: 88 }), "bottom-left");
  let resizeFrame = 0;
  const resize = new ResizeObserver(() => {
    if (!resizeFrame) resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      if (!removed && container.clientWidth > 0 && container.clientHeight > 0) map.resize();
    });
  });
  resize.observe(container);
  map.on("error", scheduleRasterReport);
  function manualNavigation() {
    cancelJourneyFit();
    followMoving = false;
    lastFollowUpdate = -Infinity;
    events.onManualNavigate();
  }
  map.on("dragstart", manualNavigation);
  map.on("zoomstart", event => { if (event.originalEvent) manualNavigation(); });
  map.on("rotatestart", event => { if (event.originalEvent) manualNavigation(); });
  map.on("movestart", event => { if (event.originalEvent) manualNavigation(); });
  container.addEventListener("keydown", keyboardNavigation, true);
  function keyboardNavigation(event: KeyboardEvent) {
    if ((event.target === map.getCanvas() && /^(Arrow|[+=-]$)/.test(event.key)) ||
        ((event.key === "Enter" || event.key === " ") && (event.target as HTMLElement)?.closest(".maplibregl-ctrl-group"))) {
      manualNavigation();
    }
  }
  container.addEventListener("click", navigationButton, true);
  function navigationButton(event: MouseEvent) {
    if ((event.target as Element | null)?.closest(".maplibregl-ctrl-group button")) manualNavigation();
  }
  map.on("move", event => {
    if (!("journeyFollow" in event) || !event.journeyFollow) return;
    const now = performance.now();
    if (now - lastFollowReport < 180) return;
    lastFollowReport = now;
    reportView();
  });
  map.on("moveend", event => {
    if ("journeyFollow" in event && event.journeyFollow) followMoving = false;
    if ("journeyFit" in event && event.journeyFit) journeyFit = undefined;
    reportView();
    scheduleRasterReport();
  });
  map.on("idle", scheduleRasterReport);
  map.on("click", event => {
    const coordinates = event.lngLat.toArray();
    const point: [number, number] = [event.point.x, event.point.y];
    if (events.onMapClick) events.onMapClick(coordinates, () => locationLayers?.locationsAt(point) ?? Promise.resolve({ ids: [] }),
      () => regionLayers?.at(point) ?? [], () => routeLayers?.at(point) ?? []);
    else events.onSelect(coordinates);
  });
  function scheduleHover(point?: [number, number]) {
    hoverPoint = point;
    if (!locationLayers || hoverFrame) return;
    hoverFrame = requestAnimationFrame(() => {
      hoverFrame = 0;
      locationLayers?.hover(hoverPoint);
    });
  }

  map.on("mousemove", event => {
    events.onCursor(event.lngLat.toArray());
    scheduleHover([event.point.x, event.point.y]);
  });
  map.on("mouseout", () => { events.onCursor(null); scheduleHover(); });
  map.once("load", () => {
    regionLayers = createRegionLayers(map);
    routeLayers = createRouteLayers(map);
    if (events.onMapClick) locationLayers = createLocationLayers(map);
    routeLayers.raiseMarkers();
    reportView();
    events.onReady();
  });

  return {
    setRoutes(data: RouteMapData, follow?: Coordinates) {
      void routeLayers?.setData(data);
      if (!follow) {
        if (followMoving) map.stop();
        lastFollowUpdate = -Infinity;
        return;
      }
      const now = performance.now();
      if (now - lastFollowUpdate < 160 || (map.isMoving() && !followMoving)) return;
      const target = map.project(follow);
      const center = map.project(map.getCenter());
      const deadZone = Math.max(24, Math.min(map.getCanvas().clientWidth, map.getCanvas().clientHeight) * 0.12);
      if (Math.hypot(target.x - center.x, target.y - center.y) < deadZone) return;
      lastFollowUpdate = now;
      map.easeTo({ center: follow, duration: 320, easing: t => 1 - (1 - t) ** 2, easeId: "journey-follow" }, { journeyFollow: true });
      followMoving = true;
    },
    setRouteHandles(handles: RouteHandle[]) {
      const visible = handles.filter(handle => inLocationMap(handle.point));
      const ids = new Set(visible.map(handle => handle.id));
      for (const [id, handle] of routeMarkers) {
        if (!ids.has(id)) { handle.remove(); routeMarkers.delete(id); }
      }
      for (const { id, point, position, selected } of visible) {
        let handle = routeMarkers.get(id);
        if (!handle) {
          const element = document.createElement("span");
          element.className = "map-route-vertex";
          element.setAttribute("aria-hidden", "true");
          const next = new Marker({ element, draggable: true, clickTolerance: 4 }).setLngLat(point).addTo(map);
          next.on("dragend", () => events.onDragRouteVertex?.(id, next.getLngLat().toArray()));
          routeMarkers.set(id, next);
          handle = next;
        }
        const element = handle.getElement();
        element.toggleAttribute("data-selected", !!selected);
        element.title = `تحريك الرأس ${position}`;
        element.textContent = String(position);
        handle.setLngLat(point);
      }
    },
    cancelJourneyFit,
    fitJourney(points: Coordinates[], panel?: DOMRect, maxZoom = 15) {
      const bounded = points.filter(inLocationMap);
      if (!bounded.length) return;
      const bounds = new LngLatBounds(bounded[0], bounded[0]);
      for (const point of bounded) bounds.extend(point);
      const canvas = map.getCanvas().getBoundingClientRect();
      const padding = { top: 34, right: 34, bottom: 34, left: 34 };
      if (panel && panel.width > 0 && panel.height > 0 && panel.top < canvas.bottom && panel.bottom > canvas.top) {
        if (panel.width > canvas.width * 0.65 && panel.top > canvas.top) {
          padding.bottom += Math.min(canvas.bottom - panel.top, canvas.height * 0.55);
        } else if (panel.right > canvas.right - 24) {
          padding.right += Math.max(0, canvas.right - panel.left);
        } else if (panel.left < canvas.left + 24) {
          padding.left += Math.max(0, panel.right - canvas.left);
        }
      }
      const options: FitBoundsOptions = { padding, maxZoom, bearing: map.getBearing(), linear: true,
        easing: time => 1 - (1 - time) ** 2 };
      const fit = { run: (animate: boolean) => {
        map.fitBounds(bounds, { ...options, duration: animate ? 320 : 0 }, { journeyFit: true });
      } };
      if (!motion.matches) journeyFit = fit;
      fit.run(!motion.matches);
    },
    fitPoints(points: Coordinates[]) {
      const bounded = points.filter(inLocationMap);
      if (!bounded.length) return;
      const bounds = new LngLatBounds(bounded[0], bounded[0]);
      for (const point of bounded) bounds.extend(point);
      map.resize();
      map.fitBounds(bounds, { padding: 34, duration: 0, maxZoom: 15, bearing: map.getBearing() });
    },
    setRegions: (features: FeatureCollection) => regionLayers?.setRegions(features),
    setRegionDrawing: (features: FeatureCollection) => regionLayers?.setDrawing(features),
    setLocations: (features: Parameters<ReturnType<typeof createLocationLayers>["setLocations"]>[0]) => locationLayers?.setLocations(features),
    selectLocation: (id?: string, highlights?: readonly string[]) => locationLayers?.setSelection(id, highlights),
    unclusteredLocations: () => locationLayers?.unclustered() ?? new Set<string>(),
    setLocationPreview: (overlays: LocationOverlay[], vertices: Coordinates[]) => locationLayers?.setPreview(overlays, vertices),
    focusLocation(geometry: LocationOverlay["geometry"]) {
      if (geometry.type === "Point") {
        if (inLocationMap(geometry.coordinates)) map.jumpTo({ center: geometry.coordinates, zoom: Math.max(map.getZoom(), 10) });
        return;
      }
      const coordinates = geometry.coordinates[0].filter(inLocationMap);
      if (coordinates.length) {
        const bounds = new LngLatBounds(coordinates[0], coordinates[0]);
        coordinates.forEach(point => bounds.extend(point));
        map.fitBounds(bounds, { padding: 28, duration: 0, maxZoom: 16, bearing: map.getBearing() });
      }
    },
    setBasemap(mode: BasemapMode) {
      const previous = active;
      const id = `basemap-${++generation}`;
      active = { id, mode, requests: new RasterRequests() };
      events.onRasterStatus("loading");
      if (previous) {
        map.removeLayer(previous.id);
        map.removeSource(previous.id);
      }
      const { bounds, minzoom, maxzoom } = basemaps[mode];
      map.addSource(id, { type: "raster", tiles: [`${protocol}://${id}/{z}/{x}/{y}`], tileSize, bounds, minzoom, maxzoom });
      map.addLayer({ id, type: "raster", source: id, paint: rasterPaint(appearance) }, tintLayer);
      scheduleRasterReport();
    },
    setAppearance(next?: RasterAppearance) {
      appearance = next;
      if (active) {
        const paint = rasterPaint(next);
        for (const key of Object.keys(paint) as (keyof typeof paint)[]) map.setPaintProperty(active.id, key, paint[key]);
      }
      const tint = next?.overlayTint;
      const alpha = tint?.color.length === 9 ? Number.parseInt(tint.color.slice(7), 16) / 255 : 1;
      map.setPaintProperty(tintLayer, "background-color", tint?.color.slice(0, 7) ?? "#ffffff");
      map.setPaintProperty(tintLayer, "background-opacity", (tint?.opacity ?? 0) * alpha);
    },
    project(coordinates: Coordinates) {
      return map.project(coordinates);
    },
    zoom() {
      return map.getZoom();
    },
    showPreviewZoom(center: Coordinates, zoom: number) {
      map.jumpTo({ center, zoom });
    },
    watchOverlayLayout(update: () => void) {
      map.on("move", update);
      map.on("resize", update);
      return () => {
        map.off("move", update);
        map.off("resize", update);
      };
    },
    watchLocationLayout(update: () => void) {
      map.on("idle", update);
      return () => { map.off("idle", update); };
    },
    select(coordinates: Coordinates, locate = false, draggable = false) {
      if (!marker) {
        const element = document.createElement("span");
        element.className = "selected-point";
        element.setAttribute("aria-hidden", "true");
        marker = new Marker({ element, clickTolerance: 4 }).setLngLat(coordinates).addTo(map);
        marker.on("dragend", () => { if (marker) events.onDragSelection?.(marker.getLngLat().toArray()); });
      } else {
        marker.setLngLat(coordinates);
      }
      marker.setDraggable(draggable);
      marker.getElement().classList.toggle("selected-point-draggable", draggable);
      if (draggable) {
        marker.getElement().removeAttribute("aria-hidden");
        marker.getElement().setAttribute("aria-label", "تحريك نقطة الموقع");
      } else {
        marker.getElement().setAttribute("aria-hidden", "true");
        marker.getElement().removeAttribute("aria-label");
      }
      if (locate) map.jumpTo({ center: coordinates });
    },
    restoreView(camera: { center: Coordinates; zoom: number; bearing: number }) {
      if (inLocationMap(camera.center)) map.jumpTo(camera);
    },
    reset(camera?: AtlasCamera) {
      if (!camera && coverOverview) map.jumpTo(overviewCamera());
      else if (camera && !camera.bounds) map.jumpTo({ center: camera.center, zoom: camera.zoom, bearing: 0 });
      else map.fitBounds(camera?.bounds ?? terrainBounds, {
        padding: 16, bearing: 0, duration: 0, ...(camera ? { maxZoom: camera.zoom } : {}),
      });
    },
    clearSelection() {
      marker?.remove();
      marker = undefined;
    },
    remove() {
      removed = true;
      active = undefined;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(resizeFrame);
      cancelAnimationFrame(hoverFrame);
      resize.disconnect();
      marker?.remove();
      for (const handle of routeMarkers.values()) handle.remove();
      container.removeEventListener("keydown", keyboardNavigation, true);
      container.removeEventListener("click", navigationButton, true);
      motion.removeEventListener("change", updateCameraMotion);
      map.remove();
      removeProtocol(protocol);
    },
  };
}
