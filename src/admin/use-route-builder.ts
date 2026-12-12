import { useMemo, useState, type SetStateAction } from "react";
import type { Position } from "../domain/data-values";
import type { StudioDataset } from "../domain/studio-data";
import { routeIndex, routeLegs } from "../domain/routes";
import { inLocationMap } from "../map/location-layers";
import { emptyRouteLines, routeFeatures } from "../map/route-features";
import { assembleRoute, setRouteMapPoint, vertexPosition, type RouteForm, type RouteMapTarget } from "./route-form";

type History = { versions: RouteForm[]; index: number };
export type RouteEditState = { history?: History; target?: RouteMapTarget; error?: string };

export function useRouteBuilder(previewDataset: StudioDataset | undefined, enabled: boolean, working: boolean,
  editState: RouteEditState | undefined, change: (action: SetStateAction<RouteEditState | undefined>) => void, captureActive: boolean) {
  const { history, target: pendingTarget, error } = editState ?? {};
  const target = working && captureActive ? pendingTarget : undefined;
  const [focus, setFocus] = useState<{ points: Position[] }>();
  const form = history?.versions[history.index];
  const dirty = !!history && history.index > 0;

  const display = useMemo(() => previewDataset && working && form && enabled ? assembleRoute(previewDataset, form) : previewDataset,
    [previewDataset, working, form, enabled]);
  const selection = enabled ? display?.collections.routes.find(row => row.id === form?.route.id) : undefined;
  const lines = useMemo(() => enabled && display ? routeFeatures(display,
    display.collections.routes.filter(row => row.visible || row.id === selection?.id), selection?.id) : emptyRouteLines,
    [enabled, display, selection]);
  const points = useMemo(() => {
    if (!selection || !display) return [];
    const index = routeIndex(display.collections);
    return routeLegs(selection, index).flatMap(({ segment, coordinates }) => coordinates ??
      [segment.startLocationId, segment.endLocationId].flatMap(id => {
        const point = index.places.get(id)?.geometry;
        return point?.type === "Point" ? [point.coordinates] : [];
      })).filter(inLocationMap);
  }, [selection, display]);
  const activeLeg = working && target && form ? [...form.legs, ...form.shared].find(leg => leg.record.id === target.legId) : undefined;
  const handles = useMemo(() => activeLeg?.record.status === "drawn" ? activeLeg.vertices.flatMap((vertex, i) => {
    const point = vertexPosition(vertex);
    return point ? [{ id: vertex.record.id, point, position: i + 1, selected: vertex.record.id === target?.vertexId }] : [];
  }) : [], [activeLeg, target?.vertexId]);

  function setTarget(next?: RouteMapTarget) {
    change(previous => ({ ...previous, target: next }));
  }
  function edit(update: RouteForm | ((form: RouteForm) => RouteForm)) {
    change(previous => {
      const current = previous?.history;
      if (!current) return previous;
      const candidate = typeof update === "function" ? update(current.versions[current.index]) : update;
      return { ...previous, history: { versions: [...current.versions.slice(0, current.index + 1), candidate], index: current.index + 1 } };
    });
  }
  function step(amount: number) {
    change(previous => {
      const current = previous?.history;
      if (!current) return previous;
      return { ...previous, history: { ...current, index: Math.max(0, Math.min(current.index + amount, current.versions.length - 1)) } };
    });
  }
  function setError(next: string) {
    change(previous => ({ ...previous, error: next }));
  }
  function capture(target: RouteMapTarget, point: Position) {
    if (!inLocationMap(point)) { setError("النقطة خارج نطاق العرض. أدخل إحداثياتها في المحرر."); return false; }
    setError("");
    edit(current => setRouteMapPoint(current, target, point));
    return true;
  }

  return { form, dirty, clearFocus: () => setFocus(undefined), edit, target, setTarget, error, display, lines, focus, handles,
    fit: points.length > 0 ? () => setFocus({ points }) : undefined, capture,
    undo: history && history.index > 0 ? () => step(-1) : undefined,
    redo: history && history.index < history.versions.length - 1 ? () => step(1) : undefined,
  };
}
