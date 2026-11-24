import { useEffect, useRef } from "react";
import type { LabelAppearance } from "../domain/appearance";
import { referencePoints } from "./reference-points";
import type { createStudioMap } from "./studio-map";

const fontFamilies = {
  "IBM Plex Sans Arabic": "var(--font-plex-arabic), sans-serif",
  "sans-serif": "sans-serif",
  serif: "serif",
};

type Rectangle = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
function intersects(a: Rectangle, b: Rectangle) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function padded(rect: Rectangle, padding: number): Rectangle {
  return {
    left: rect.left - padding, right: rect.right + padding,
    top: rect.top - padding, bottom: rect.bottom + padding,
  };
}

export function LabelPreview({ map, style, layoutKey }: {
  map: Awaited<ReturnType<typeof createStudioMap>>;
  style: LabelAppearance;
  layoutKey: unknown;
}) {
  const container = useRef<HTMLDivElement>(null);
  const { language } = style;
  const samples = referencePoints.map((point, index) => ({
    point, priority: index === 1 ? 0 : style.priority, index,
  })).sort((a, b) => b.priority - a.priority || a.index - b.index);

  useEffect(() => {
    const layer = container.current;
    const viewport = layer?.parentElement;
    if (!layer || !viewport) return;
    let frame = 0;
    let disposed = false;

    function layout() {
      frame = 0;
      if (!layer || !viewport) return;
      const viewportRect = viewport.getBoundingClientRect();
      const obstacles = Array.from(viewport.querySelectorAll(
        ".selected-point, .maplibregl-ctrl-group, .reference-search, .map-credit, [data-map-label-obstacle]",
      )).map(element => padded(element.getBoundingClientRect(), 4));
      const zoom = map.zoom();
      for (const label of layer.querySelectorAll<HTMLElement>("[data-sample]")) {
        const index = Number(label.dataset.sample);
        label.style.visibility = "hidden";
        if (zoom < style.minZoom || zoom > style.maxZoom || style.opacity === 0) continue;
        const { x, y } = map.project(referencePoints[index].coordinates);
        label.style.left = `${x}px`;
        label.style.top = `${y - 6}px`;
        const bounds = padded(label.getBoundingClientRect(), style.haloWidth + 2);
        if (bounds.left < viewportRect.left || bounds.right > viewportRect.right ||
            bounds.top < viewportRect.top || bounds.bottom > viewportRect.bottom ||
            obstacles.some(rect => intersects(bounds, rect))) continue;
        label.style.visibility = "visible";
        obstacles.push(bounds);
      }
    }

    function schedule() {
      if (!frame && !disposed) frame = requestAnimationFrame(layout);
    }

    const unwatch = map.watchOverlayLayout(schedule);
    const resize = new ResizeObserver(schedule);
    resize.observe(viewport);
    const watch = new MutationObserver(schedule);
    watch.observe(viewport, { childList: true, subtree: true });
    void document.fonts.ready.then(schedule);
    schedule();
    return () => {
      disposed = true;
      unwatch();
      resize.disconnect();
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [map, style, layoutKey]);

  const font = Object.hasOwn(fontFamilies, style.fontFamily)
    ? fontFamilies[style.fontFamily as keyof typeof fontFamilies]
    : fontFamilies["IBM Plex Sans Arabic"];
  const start = language === "ar" ? "-100%" : "0%";
  const end = language === "ar" ? "0%" : "-100%";
  const shift = { start, end, center: "-50%" }[style.alignment];
  const textStyle = {
    fontFamily: font, fontWeight: style.fontWeight, fontSize: style.size, color: style.color, opacity: style.opacity,
    textAlign: style.alignment, WebkitTextStroke: `${style.haloWidth * 2}px ${style.haloColor}`,
    transform: `translate(${shift}, -100%)`,
  };
  return (
    <div ref={container} className="map-label-preview" role="group" aria-label="عينات تقريبية لتسميات الخريطة">
      {samples.map(({ point, index }) => (
        <span key={index} data-sample={index} dir={language === "ar" ? "rtl" : "ltr"} lang={language} style={textStyle}>
          {language === "en" ? point.aliases[0] ?? point.name : point.name}
        </span>
      ))}
    </div>
  );
}
