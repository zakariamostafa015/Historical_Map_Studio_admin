type Rectangle = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

export function intersects(a: Rectangle, b: Rectangle) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function padded(rect: Rectangle, padding: number): Rectangle {
  return { left: rect.left - padding, right: rect.right + padding,
    top: rect.top - padding, bottom: rect.bottom + padding };
}

export function labelObstacles(viewport: HTMLElement) {
  return Array.from(viewport.querySelectorAll(
    ".selected-point, .maplibregl-ctrl-group, .reference-search, .map-credit, [data-map-label-obstacle]",
  )).map(element => padded(element.getBoundingClientRect(), 4));
}

export function fitsViewport(bounds: Rectangle, viewport: Rectangle) {
  return bounds.left >= viewport.left && bounds.right <= viewport.right &&
    bounds.top >= viewport.top && bounds.bottom <= viewport.bottom;
}
