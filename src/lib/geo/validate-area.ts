import type { Area, Position } from "../../domain/data-values";

type Ring = Position[];
type Edge = [Position, Position];

export function samePosition(a: Position, b: Position): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

function edges(ring: Ring): Edge[] {
  return ring.slice(1).map((point, index) => [ring[index], point]);
}

function cross([ax, ay]: Position, [bx, by]: Position, [cx, cy]: Position): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function onEdge([a, b]: Edge, p: Position, side: number): boolean {
  return side === 0 && p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0])
    && p[1] >= Math.min(a[1], b[1]) && p[1] <= Math.max(a[1], b[1]);
}

function intersects(first: Edge, second: Edge): boolean {
  const [a, b] = first;
  const [c, d] = second;
  const ac = cross(a, b, c);
  const ad = cross(a, b, d);
  const ca = cross(c, d, a);
  const cb = cross(c, d, b);
  return (ac * ad < 0 && ca * cb < 0) || onEdge(first, c, ac) || onEdge(first, d, ad)
    || onEdge(second, a, ca) || onEdge(second, b, cb);
}

function contains(ring: Edge[], [x, y]: Position): boolean {
  let inside = false;
  for (const [[ax, ay], [bx, by]] of ring) {
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside;
}

export function containsPosition(area: Area, position: Position): boolean {
  const polygons = area.type === "Polygon" ? [area.coordinates] : area.coordinates;
  return polygons.some(([exterior, ...holes]) => {
    const outer = edges(exterior);
    if (outer.some(edge => onEdge(edge, position, cross(...edge, position)))) return true;
    if (!contains(outer, position)) return false;
    return !holes.some(hole => {
      const boundary = edges(hole);
      return contains(boundary, position) && !boundary.some(edge => onEdge(edge, position, cross(...edge, position)));
    });
  });
}

function crosses(first: Edge[], second: Edge[]): boolean {
  return first.some((edge) => second.some((other) => intersects(edge, other)));
}

export function findAreaIssue(area: Area): { path: number[]; message: string } | undefined {
  const polygons = area.type === "Polygon" ? [area.coordinates] : area.coordinates;
  for (const [polygonIndex, rings] of polygons.entries()) {
    const ringEdges = rings.map(edges);
    for (const [index, ring] of rings.entries()) {
      const path = area.type === "Polygon" ? [index] : [polygonIndex, index];
      const segments = ringEdges[index];
      if (!samePosition(ring[0], ring[ring.length - 1])) return { path, message: "Close the ring with its first position." };
      if (new Set(ring.slice(0, -1).map(String)).size !== segments.length) {
        return { path, message: "Ring vertices must be distinct except for the closing position." };
      }
      if (segments.some(([a, b]) => Math.abs(a[0] - b[0]) > 180)) {
        return { path, message: "Split polygons at the antimeridian before importing." };
      }
      for (const [edgeIndex, edge] of segments.entries()) {
        if (segments.slice(edgeIndex + 2).some((other, offset) => {
          const otherIndex = edgeIndex + 2 + offset;
          return !(edgeIndex === 0 && otherIndex === segments.length - 1) && intersects(edge, other);
        })) return { path, message: "Ring edges must not cross or touch themselves." };
      }
      const twiceArea = segments.reduce((sum, [a, b]) => sum + cross(ring[0], a, b), 0);
      if (twiceArea === 0) return { path, message: "The ring must enclose an area." };
      if (index > 0 && (!contains(ringEdges[0], ring[0]) || crosses(ringEdges[0], segments))) {
        return { path, message: "The hole must be strictly inside the exterior ring." };
      }
      for (let earlier = 1; earlier < index; earlier++) {
        const other = ringEdges[earlier];
        if (crosses(other, segments) || contains(other, ring[0]) || contains(segments, rings[earlier][0])) {
          return { path, message: "Polygon holes must not overlap or touch." };
        }
      }
    }
  }
}
