import type { Position } from "../domain/data-values";
import type { HistoricalCalendar, HistoricalYear } from "../domain/historical-year";
import { journeyTracks, planJourneyYear, sampleJourney, startJourney, tickJourney, type JourneyCursor, type JourneyYear } from "../domain/journey";
import type { StudioDataset } from "../domain/studio-data";
import { deriveTimeline, timelineBounds, type TimelineFilters, type TimelineMode, type timelineIndex } from "../domain/timeline";
import { inLocationMap } from "./location-layers";
import { routeFeatures, type RouteLine, type RouteLines } from "./route-features";

export type JourneyMarker = { id: string; point: Position; direction: [Position, Position]; color: string; offset: number };
type JourneyFrame = { lines: RouteLines; markers: JourneyMarker[] };
type Speed = 0.5 | 1 | 2;
type JourneySnapshot = {
  cursor?: JourneyCursor;
  plan?: JourneyYear;
  speed: Speed;
  reducedMotion: boolean;
  hidden: ReadonlySet<string>;
  notices: { routeId: string; label: string }[];
};

export function createJourneyPlayback(dataset: StudioDataset, index: ReturnType<typeof timelineIndex>, calendar: HistoricalCalendar,
  mode: TimelineMode, filters: Omit<TimelineFilters, "year">) {
  const bounds = timelineBounds(index.dates, calendar);
  const tracks = journeyTracks(dataset.collections);
  const views = new Set<() => void>();
  const frames = new Set<() => void>();
  const hidden = new Set<string>();
  let cursor: JourneyCursor | undefined;
  let plan: JourneyYear | undefined;
  let lines: RouteLines | undefined;
  let speed: Speed = 1;
  let reducedMotion = false;
  let frame: JourneyFrame | undefined;
  let raf: number | undefined;
  let previousTick: number | undefined;
  let lastUpdate = -Infinity;
  let lastMapUpdate = -Infinity;
  let onYear: ((year: HistoricalYear) => void) | undefined;
  let snapshot: JourneySnapshot = { speed, reducedMotion, hidden: new Set(), notices: [] };
  const initial = snapshot;

  function loadYear(next: JourneyCursor) {
    const view = deriveTimeline(index, { ...filters, year: { calendar, year: next.year } }, mode, calendar);
    plan = planJourneyYear(view, tracks, next.completed);
    lines = routeFeatures(dataset, plan.routes, undefined, index.routes);
    return view;
  }

  function update(force = false, now = performance.now()) {
    const updateMap = force || (!reducedMotion && !!plan?.tracks.length && now - lastMapUpdate >= 32);
    const updateView = force || now - lastUpdate >= 80;
    if (!updateMap && !updateView) return;
    const samples = cursor && plan ? sampleJourney(plan, cursor.elapsed) : undefined;
    if (updateMap && samples && lines) {
      const markers: JourneyMarker[] = [];
      const features: RouteLine[] = [];
      for (const line of lines.features) {
        const { routeId, color, offset } = line.properties;
        if (hidden.has(routeId)) continue;
        const sample = samples.get(routeId);
        if (!sample || reducedMotion) {
          features.push(line);
          continue;
        }
        const segmentId = String(line.id);
        const marker = sample.marker;
        if (marker?.segmentId === segmentId) markers.push({ id: routeId, point: marker.point, direction: marker.direction, color, offset });
        const end = sample.ends.get(segmentId);
        if (!end) continue;
        if (end.vertex === line.geometry.coordinates.length - 1) {
          features.push(line);
          continue;
        }
        const coordinates = line.geometry.coordinates.slice(0, end.vertex + 1);
        if (end.point) coordinates.push(end.point);
        if (coordinates.length > 1) features.push({ ...line, geometry: { type: "LineString", coordinates } });
      }
      frame = { lines: { type: "FeatureCollection", features }, markers };
    } else if (updateMap) frame = undefined;
    if (updateMap) {
      lastMapUpdate = now;
      for (const listener of frames) listener();
    }
    if (!updateView) return;
    lastUpdate = now;
    const notices = [...samples ?? []].flatMap(([routeId, sample]) => {
      if (!sample.stage || hidden.has(routeId)) return [];
      const label = sample.stage.kind === "stop" ? `محطة موثّقة: ${sample.stage.name}`
        : ["فجوة غير مرسومة", [sample.stage.from, sample.stage.to].filter(Boolean).join(" ← ")].filter(Boolean).join(" · ");
      return [{ routeId, label }];
    });
    snapshot = { cursor, plan, speed, reducedMotion, hidden: new Set(hidden), notices };
    for (const listener of views) listener();
  }

  function clearTick() {
    if (raf !== undefined) cancelAnimationFrame(raf);
    raf = undefined;
    previousTick = undefined;
  }

  function tick(now: number) {
    raf = undefined;
    if (!cursor || !plan || !bounds || cursor.status !== "playing") return;
    const previous = cursor;
    cursor = tickJourney(cursor, plan, Math.min(120, now - (previousTick ?? now)) * speed, bounds);
    previousTick = now;
    const changedYear = cursor.year !== previous.year;
    if (changedYear) {
      loadYear(cursor);
      onYear?.({ calendar, year: cursor.year });
    }
    update(changedYear || cursor.status !== previous.status, now);
    if (cursor.status === "playing") raf = requestAnimationFrame(tick);
    else previousTick = undefined;
  }

  function pause() {
    if (cursor?.status !== "playing") return;
    clearTick();
    cursor = { ...cursor, status: "paused" };
    update(true);
  }

  return {
    calendar, bounds,
    index,
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initial,
    getFrame: () => frame,
    subscribe(listener: () => void) { views.add(listener); return () => { views.delete(listener); }; },
    subscribeFrame(listener: () => void) { frames.add(listener); return () => { frames.delete(listener); }; },
    start(year: number, replay: boolean, setYear: (year: HistoricalYear) => void) {
      if (!bounds || year < bounds.first || year > bounds.last) return;
      clearTick();
      cursor = startJourney(year, replay);
      onYear = setYear;
      const view = loadYear(cursor);
      onYear({ calendar, year });
      update(true);
      raf = requestAnimationFrame(tick);
      const current = new Set(view.routes.filter(entry => entry.time === "current").map(entry => entry.record.id));
      return lines?.features.flatMap(({ properties, geometry }) => current.has(properties.routeId) && !hidden.has(properties.routeId)
        ? (geometry.coordinates as Position[]).filter(inLocationMap) : []);
    },
    pause,
    resume() {
      if (cursor?.status !== "paused") return;
      clearTick();
      cursor = { ...cursor, status: "playing" };
      update(true);
      raf = requestAnimationFrame(tick);
    },
    seek(time: number) {
      if (!cursor || !plan) return;
      const elapsed = Math.max(0, Math.min(plan.duration, time));
      cursor = { ...cursor, elapsed, status: cursor.status === "ended" ? "paused" : cursor.status };
      if (cursor.status === "playing") previousTick = undefined;
      update(true);
    },
    reset() {
      clearTick();
      cursor = undefined;
      plan = undefined;
      lines = undefined;
      onYear = undefined;
      update(true);
    },
    setSpeed(value: Speed) {
      speed = value;
      previousTick = undefined;
      update(true);
    },
    setReducedMotion(value: boolean) {
      reducedMotion = value;
      update(true);
    },
    toggleRoute(id: string) {
      if (!hidden.delete(id)) hidden.add(id);
      update(true);
    },
  };
}

export type JourneyPlayback = ReturnType<typeof createJourneyPlayback>;
