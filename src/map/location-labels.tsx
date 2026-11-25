import { useEffect, useRef } from "react";
import { fitsViewport, intersects, labelObstacles, padded } from "./label-layout";
import type { LocationLabel } from "./location-features";
import type { createStudioMap } from "./studio-map";

const labelLimit = 150;

export function LocationLabels({ map, labels, language, referenceQuery }: {
  map: Awaited<ReturnType<typeof createStudioMap>>;
  labels: LocationLabel[];
  language: "ar" | "en";
  referenceQuery: string;
}) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = container.current;
    const viewport = layer?.parentElement;
    if (!layer || !viewport || !labels.length) return;
    let frame = 0;
    let disposed = false;
    const nodes = new Map<string, HTMLSpanElement>();

    function layout() {
      frame = 0;
      if (!layer || !viewport) return;
      const viewportRect = viewport.getBoundingClientRect();
      const controls = labelObstacles(viewport);
      const zoom = map.zoom();
      const visiblePoints = map.unclusteredLocations();
      const candidates: { label: LocationLabel; x: number; y: number }[] = [];
      for (const label of labels) {
        const { style } = label;
        if (zoom < style.minZoom || zoom > style.maxZoom || (label.point && !visiblePoints.has(label.id))) continue;
        const { x, y } = map.project(label.anchor);
        if (x < 0 || y < 0 || x > viewportRect.width || y > viewportRect.height) continue;
        candidates.push({ label, x: x + style.offsetX, y: y + style.offsetY });
        if (candidates.length === labelLimit) break;
      }
      const ids = new Set(candidates.map(({ label }) => label.id));
      for (const [id, node] of nodes) if (!ids.has(id)) { node.remove(); nodes.delete(id); }

      const positioned = candidates.map(({ label, x, y }) => {
        const { id, name, style } = label;
        let node = nodes.get(id);
        if (!node) {
          node = document.createElement("span");
          node.dataset.locationLabel = id;
          node.textContent = language === "en" ? name.en ?? name.ar : name.ar;
          node.lang = language === "en" && name.en ? "en" : "ar";
          node.dir = node.lang === "ar" ? "rtl" : "ltr";
          const start = node.dir === "rtl" ? "-100%" : "0%";
          const end = node.dir === "rtl" ? "0%" : "-100%";
          const horizontal = { start, end, center: "-50%" }[style.alignment];
          const vertical = { above: "-100%", below: "0%", center: "-50%" }[style.anchor];
          Object.assign(node.style, {
            color: style.color, fontSize: `${style.size}px`, fontWeight: String(style.fontWeight),
            opacity: String(style.opacity), webkitTextStroke: `${style.haloWidth * 2}px ${style.haloColor}`,
            transform: `translate(${horizontal}, ${vertical})`,
          });
          nodes.set(id, node);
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
  }, [map, labels, language, referenceQuery]);

  return <div ref={container} className="map-label-preview map-location-labels" aria-hidden="true" />;
}
