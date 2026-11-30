import { useEffect, useMemo, useState } from "react";
import type { Position } from "../domain/data-values";
import type { StudioDataset } from "../domain/studio-data";
import { routeIndex, routeLegs } from "../domain/routes";
import { inLocationMap } from "../map/location-layers";
import { emptyRouteLines, routeFeatures } from "../map/route-features";
import { assembleRoute, setRouteMapPoint, vertexPosition, type RouteForm, type RouteMapTarget } from "./route-form";

type History = { versions: RouteForm[]; index: number };

export function useRouteBuilder(previewDataset: StudioDataset | undefined, enabled: boolean, working: boolean) {
  const [history, setHistory] = useState<History>();
  const [target, setTarget] = useState<RouteMapTarget>();
  const [focus, setFocus] = useState<{ points: Position[] }>();
  const [error, setError] = useState("");
  const form = history?.versions[history.index];
  const dirty = !!history && history.index > 0;

  useEffect(() => {
    if (!dirty) return;
    function guard(event: BeforeUnloadEvent) { event.preventDefault(); }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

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
    return point ? [{ id: vertex.record.id, point, position: i + 1 }] : [];
  }) : [], [activeLeg]);

  function reset(form?: RouteForm) {
    setHistory(form ? { versions: [form], index: 0 } : undefined);
    setTarget(undefined);
    setFocus(undefined);
    setError("");
  }
  function edit(change: RouteForm | ((form: RouteForm) => RouteForm)) {
    setHistory(previous => {
      if (!previous) return previous;
      const candidate = typeof change === "function" ? change(previous.versions[previous.index]) : change;
      return { versions: [...previous.versions.slice(0, previous.index + 1), candidate], index: previous.index + 1 };
    });
  }
  function step(amount: number) {
    setHistory(previous => previous && { ...previous, index: Math.max(0, Math.min(previous.index + amount, previous.versions.length - 1)) });
  }
  function capture(target: RouteMapTarget, point: Position) {
    if (!inLocationMap(point)) { setError("النقطة خارج نطاق العرض. أدخل إحداثياتها في المحرر."); return false; }
    setError("");
    edit(current => setRouteMapPoint(current, target, point));
    return true;
  }

  return { form, dirty, reset, edit, target, setTarget, error, display, lines, focus, handles,
    fit: points.length > 0 ? () => setFocus({ points }) : undefined, capture,
    undo: history && history.index > 0 ? () => step(-1) : undefined,
    redo: history && history.index < history.versions.length - 1 ? () => step(1) : undefined,
  };
}
