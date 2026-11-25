import { useEffect, useRef } from "react";
import { fitsViewport, intersects, labelObstacles, padded } from "./label-layout";
import type { LocationLabel } from "./location-features";
import type { RegionLabel } from "./region-features";
import type { createStudioMap } from "./studio-map";

const labelLimit = 150;
const regionLimit = 60;

export function LocationLabels({ map, labels, language, regionLabels, regionLanguage, onChooseRegion, referenceQuery }: {
  map: Awaited<ReturnType<typeof createStudioMap>>;
  labels: LocationLabel[];
  language: "ar" | "en";
  regionLabels: RegionLabel[];
  regionLanguage: "ar" | "en";
  onChooseRegion: (id: string) => void;
  referenceQuery: string;
}) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = container.current;
    const viewport = layer?.parentElement;
    if (!layer || !viewport || (!labels.length && !regionLabels.length)) return;
    let frame = 0;
    let disposed = false;
    const nodes = new Map<string, HTMLElement>();

    function layout() {
      frame = 0;
      if (!layer || !viewport) return;
      const viewportRect = viewport.getBoundingClientRect();
      const controls = labelObstacles(viewport);
      const zoom = map.zoom();
      const visiblePoints = map.unclusteredLocations();
      const candidates: { label: LocationLabel | RegionLabel; x: number; y: number }[] = [];
      for (const label of labels) {
        const { style } = label;
        if (zoom < style.minZoom || zoom > style.maxZoom || (label.point && !visiblePoints.has(label.id))) continue;
        const { x, y } = map.project(label.anchor);
        if (x < 0 || y < 0 || x > viewportRect.width || y > viewportRect.height) continue;
        candidates.push({ label, x: x + style.offsetX, y: y + style.offsetY });
        if (candidates.length === labelLimit) break;
      }
      const totalLimit = candidates.length + regionLimit;
      for (const label of regionLabels) {
        if (zoom < label.style.minZoom || zoom > label.style.maxZoom) continue;
        const { x, y } = map.project(label.anchor);
        if (x < 0 || y < 0 || x > viewportRect.width || y > viewportRect.height) continue;
        candidates.push({ label, x, y });
        if (candidates.length === totalLimit) break;
      }
      const ids = new Set(candidates.map(({ label }) => "point" in label ? `location:${label.id}` : `region:${label.id}`));
      for (const [id, node] of nodes) if (!ids.has(id)) { node.remove(); nodes.delete(id); }

      const positioned = candidates.map(({ label, x, y }) => {
        const { id, name, style } = label;
        const isRegion = !("point" in label);
        const key = isRegion ? `region:${id}` : `location:${id}`;
        let node = nodes.get(key);
        if (!node) {
          if (isRegion) {
            const button = document.createElement("button");
            button.type = "button";
            button.tabIndex = -1;
            button.dataset.regionLabel = id;
            button.addEventListener("click", () => onChooseRegion(id));
            node = button;
          } else {
            node = document.createElement("span");
            node.dataset.locationLabel = id;
            node.setAttribute("aria-hidden", "true");
          }
          const displayedLanguage = isRegion ? regionLanguage : language;
          node.textContent = displayedLanguage === "en" ? name.en ?? name.ar : name.ar;
          node.lang = displayedLanguage === "en" && name.en ? "en" : "ar";
          node.dir = node.lang === "ar" ? "rtl" : "ltr";
          const start = node.dir === "rtl" ? "-100%" : "0%";
          const end = node.dir === "rtl" ? "0%" : "-100%";
          const horizontal = { start, end, center: "-50%" }[style.alignment];
          const vertical = "anchor" in style ? { above: "-100%", below: "0%", center: "-50%" }[style.anchor] : "-50%";
          Object.assign(node.style, {
            color: style.color, fontSize: `${style.size}px`, fontWeight: String(style.fontWeight),
            opacity: String(style.opacity), webkitTextStroke: `${style.haloWidth * 2}px ${style.haloColor}`,
            transform: `translate(${horizontal}, ${vertical})`,
          });
          nodes.set(key, node);
          layer.append(node);
        }
        node.style.left = `${x}px`;
        node.style.top = `${y}px`;
        return { node, style };
      });
      const occupied: ReturnType<typeof padded>[] = [];
      const visibility = positioned.map(({ node, style }) => {
        const bounds = padded(node.getBoundingClientRect(), style.haloWidth + 2);
        const visible = fitsViewport(bounds, viewportRect) && !controls.some(rect => intersects(bounds, rect)) &&
          (style.collision === "allow" || !occupied.some(rect => intersects(bounds, rect)));
        if (visible) occupied.push(bounds);
        return { node, visible };
      });
      for (const { node, visible } of visibility) node.style.visibility = visible ? "visible" : "hidden";
    }

    function schedule() {
      if (!frame && !disposed) frame = requestAnimationFrame(layout);
    }

    const unwatchMovement = map.watchOverlayLayout(schedule);
    const unwatchLocations = map.watchLocationLayout(schedule);
    const resize = new ResizeObserver(schedule);
    resize.observe(viewport);
    void document.fonts.ready.then(schedule);
    schedule();
    return () => {
      disposed = true;
      unwatchMovement();
      unwatchLocations();
      resize.disconnect();
      cancelAnimationFrame(frame);
      layer.replaceChildren();
    };
  }, [map, labels, language, regionLabels, regionLanguage, onChooseRegion, referenceQuery]);

  return <div ref={container} className="map-label-preview map-location-labels" />;
}
