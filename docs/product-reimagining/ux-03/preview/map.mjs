import * as maplibregl from "/vendor/maplibre-gl.mjs";
import { mapReference } from "./content.mjs";
import { icons } from "/icons.mjs";

export const homeCamera = { center: [38.3, 24.3], zoom: 5 };
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-width: 850px)");
const zeroPadding = { top: 0, right: 0, bottom: 0, left: 0 };
const initialCamera = () => ({
  ...(compact.matches ? { center: [39.5, 19.7], zoom: 5 } : homeCamera),
  padding: zeroPadding,
});

export function mountMap(node, onChoose, onStatus) {
  maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
  const map = new maplibregl.Map({
    container: node,
    ...initialCamera(),
    minZoom: 3, maxZoom: 6, maxBounds: [[20, 8], [66, 43]],
    attributionControl: false,
    renderWorldCopies: false,
    dragRotate: false,
    touchPitch: false,
    style: {
      version: 8,
      sources: { terrain: { type: "raster", tiles: [location.origin + "/tiles/{z}/{x}/{y}.webp"],
        tileSize: 256, minzoom: 3, maxzoom: 6, bounds: [24, 11, 62, 39] } },
      layers: [
        { id: "ocean", type: "background", paint: { "background-color": "#a7bcc0" } },
        { id: "terrain", type: "raster", source: "terrain", paint: { "raster-saturation": -0.37, "raster-contrast": -0.08 } },
      ],
    },
  });
  map.getCanvas().setAttribute("aria-label", "خريطة تفاعلية، المواقع متاحة أيضاً من البحث");
  const marks = Object.entries(mapReference).map(([key, info]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "marker marker-" + key;
    button.title = info.label + " · مرجع جغرافي";
    button.setAttribute("aria-label", button.title);
    button.innerHTML = "<span>" + icons.pin + "</span><b>" + info.label + "</b>";
    button.addEventListener("click", event => { event.stopPropagation(); onChoose(info.target); });
    const marker = new maplibregl.Marker({ element: button, anchor: "center" }).setLngLat(info.coords).addTo(map);
    return { key, button, marker };
  });
  function highlight(key) {
    for (const mark of marks) {
      mark.button.classList.toggle("selected", mark.key === key);
      mark.button.hidden = mark.key === "thawr" && key !== "thawr" || mark.key === "mecca" && key === "thawr";
    }
  }
  highlight("");
  const camera = () => ({ center: map.getCenter().toArray(), zoom: map.getZoom(), padding: map.getPadding() });
  function measure() {
    const bounds = node.getBoundingClientRect();
    const deltas = marks.filter(mark => !mark.button.hidden).map(mark => {
      const position = map.project(mapReference[mark.key].coords);
      const marker = mark.button.querySelector("span").getBoundingClientRect();
      return Math.hypot(marker.left + marker.width / 2 - bounds.left - position.x,
        marker.top + marker.height / 2 - bounds.top - position.y);
    });
    node.dataset.camera = JSON.stringify(camera());
    node.dataset.alignment = Math.max(...deltas).toFixed(3);
  }
  map.on("moveend", () => requestAnimationFrame(measure));
  map.on("error", () => onStatus("partial"));
  map.once("idle", () => {
    measure();
    if (map.isSourceLoaded("terrain")) onStatus("ready");
  });
  const show = (next, animate = true) => {
    if (reduceMotion.matches || !animate) map.jumpTo(next);
    else map.easeTo({ ...next, duration: 230 });
  };
  const focus = key => {
    highlight(key);
    if (!key) return;
    const center = mapReference[key].coords;
    const padding = compact.matches
      ? { ...zeroPadding, bottom: Math.min(280, Math.round(innerHeight * 0.42)) }
      : { ...zeroPadding, right: 365 };
    show({ center, zoom: 5.65, padding });
  };
  return {
    camera, focus, restore(next) { show(next, false); }, reset() { show(initialCamera()); },
    zoom(delta) { show({ zoom: Math.min(6, Math.max(3, map.getZoom() + delta)) }); },
    highlight,
  };
}
