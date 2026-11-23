import type { Marker as MapMarker } from "maplibre-gl" with { "resolution-mode": "import" };
import { basemaps, cameraBounds, terrainBounds } from "./map-config";
import type { BasemapMode, Coordinates } from "./map-config";
import { RasterRequests, type RasterStatus } from "./raster-requests";

const protocol = "studio-raster";
const tileSize = 256;

type View = { center: Coordinates; zoom: number; bearing: number };
type MapEvents = {
  helpId: string;
  onReady: () => void;
  onView: (view: View) => void;
  onCursor: (coordinates: Coordinates | null) => void;
  onSelect: (coordinates: Coordinates) => void;
  onRasterStatus: (status: RasterStatus) => void;
};

export async function createStudioMap(container: HTMLElement, events: MapEvents, signal: AbortSignal) {
  const {
    AJAXError, LngLat, Map: MapLibre, Marker, NavigationControl, addProtocol, getVersion, removeProtocol, setWorkerUrl,
  } = await import("maplibre-gl");
  signal.throwIfAborted();
  setWorkerUrl(`/maps/vendor/maplibre-gl-worker.mjs?v=${getVersion()}`);

  const map = new MapLibre({
    container,
    style: { version: 8, sources: {}, layers: [
      { id: "neutral-base", type: "background", paint: { "background-color": "#dce6e8" } },
    ] },
    bounds: terrainBounds,
    fitBoundsOptions: { padding: 16 },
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
      const tileUrl = urlTemplate.replace("{z}", z).replace("{x}", x).replace("{y}", y);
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
  const resize = new ResizeObserver(() => map.resize());
  resize.observe(container);
  map.on("error", scheduleRasterReport);
  map.on("moveend", () => {
    reportView();
    scheduleRasterReport();
  });
  map.on("idle", scheduleRasterReport);
  map.on("click", event => events.onSelect(event.lngLat.toArray()));
  map.on("mousemove", event => events.onCursor(event.lngLat.toArray()));
  map.on("mouseout", () => events.onCursor(null));
  map.once("load", () => {
    reportView();
    events.onReady();
  });

  return {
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
      map.addLayer({ id, type: "raster", source: id, paint: { "raster-fade-duration": 0 } });
      scheduleRasterReport();
    },
    select(coordinates: Coordinates, locate = false) {
      if (!marker) {
        const element = document.createElement("span");
        element.className = "selected-point";
        element.setAttribute("aria-hidden", "true");
        marker = new Marker({ element, clickTolerance: 4 }).setLngLat(coordinates).addTo(map);
      } else {
        marker.setLngLat(coordinates);
      }
      if (locate) map.jumpTo({ center: coordinates });
    },
    reset() {
      map.fitBounds(terrainBounds, { padding: 16, bearing: 0, duration: 0 });
    },
    clearSelection() {
      marker?.remove();
      marker = undefined;
    },
    remove() {
      removed = true;
      active = undefined;
      cancelAnimationFrame(frame);
      resize.disconnect();
      marker?.remove();
      map.remove();
      removeProtocol(protocol);
    },
  };
}
