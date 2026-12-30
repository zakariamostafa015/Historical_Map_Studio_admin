import type { Position } from "../domain/data-values";
import type { HistoricalCalendar, HistoricalYear } from "../domain/historical-year";
import { journeyTracks, planJourneyYear, sampleJourney, startJourney, tickJourney, type JourneyCursor, type JourneyYear, type RouteSample } from "../domain/journey";
import type { StudioDataset } from "../domain/studio-data";
import { deriveTimeline, timelineBounds, type TimelineFilters, type TimelineMode, type timelineIndex } from "../domain/timeline";
import { inLocationMap } from "./location-layers";
import { routeFeatures, routeMapData, type JourneyMarker, type RouteLine, type RouteMapData } from "./route-features";

type JourneyFrame = { data: RouteMapData; follow?: Pick<JourneyMarker, "id" | "point" | "confidence"> };
type Speed = 0.5 | 1 | 2;
type JourneySnapshot = {
  cursor?: JourneyCursor;
  plan?: JourneyYear;
  speed: Speed;
  reducedMotion: boolean;
  hidden: ReadonlySet<string>;
  hiddenPeople: ReadonlySet<string>;
  followPersonId?: string;
  followSuspended: boolean;
  samples: ReadonlyMap<string, RouteSample>;
  notices: { routeId: string; label: string }[];
};

export function createJourneyPlayback(dataset: StudioDataset, index: ReturnType<typeof timelineIndex>, calendar: HistoricalCalendar,
  mode: TimelineMode, filters: Omit<TimelineFilters, "year">, preview = false) {
  const bounds = timelineBounds(index.dates, calendar);
  const tracks = journeyTracks(dataset.collections, preview);
  const people = dataset.collections.characters.filter(person => !filters.personIds || filters.personIds.includes(person.id));
  const owner = new Map(index.routes.map(route => [route.id, route.personId]));
  const views = new Set<() => void>();
  const frames = new Set<() => void>();
  const hidden = new Set<string>();
  const hiddenPeople = new Set<string>();
  const routeHidden = (id: string) => hidden.has(id) || hiddenPeople.has(owner.get(id) ?? "");
  let cursor: JourneyCursor | undefined;
  let plan: JourneyYear | undefined;
  let lines: ReturnType<typeof routeFeatures> | undefined;
  let speed: Speed = 1;
  let reducedMotion = false;
  let frame: JourneyFrame | undefined;
  let raf: number | undefined;
  let previousTick: number | undefined;
  let lastUpdate = -Infinity;
  let lastMapUpdate = -Infinity;
  let onYear: ((year: HistoricalYear) => void) | undefined;
  let resumeAfterScrub: boolean | undefined;
  let followPersonId: string | undefined;
  let followSuspended = false;
  let snapshot: JourneySnapshot = { speed, reducedMotion, hidden: new Set(), hiddenPeople: new Set(), followSuspended,
    samples: new Map(), notices: [] };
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
    if (updateMap && samples && lines && plan) {
      const markers: JourneyMarker[] = [];
      const features: RouteLine[] = [];
      for (const line of lines.features) {
        const { routeId, color, offset, confidence } = line.properties;
        if (routeHidden(routeId)) continue;
        const sample = samples.get(routeId);
        if (reducedMotion) {
          features.push(line);
          continue;
        }
        if (!sample) {
          if (plan.staticRouteIds.has(routeId)) features.push({ ...line, properties: { ...line.properties, journeyState: "completed" } });
          continue;
        }
        const segmentId = String(line.id);
        const marker = sample.marker;
        if (marker?.segmentId === segmentId && inLocationMap(marker.point)) markers.push({
          id: routeId, personId: owner.get(routeId) ?? "", ...marker, color, offset, confidence,
        });
        const end = sample.ends.get(segmentId);
        if (!end) continue;
        const properties: RouteLine["properties"] = { ...line.properties,
          journeyState: sample.activeSegment === segmentId && sample.stage?.kind !== "gap" ? "drawing" : "completed" };
        if (end.vertex === line.geometry.coordinates.length - 1) {
          features.push({ ...line, properties });
          continue;
        }
        const coordinates = line.geometry.coordinates.slice(0, end.vertex + 1);
        if (end.point) coordinates.push(end.point);
        if (coordinates.length > 1) features.push({ ...line, properties, geometry: { type: "LineString", coordinates } });
      }
      frame = { data: routeMapData({ type: "FeatureCollection", features }, markers),
        follow: cursor?.status === "playing" && !followSuspended && !reducedMotion
          ? markers.find(marker => marker.personId === followPersonId && !marker.stopped) : undefined };
    } else if (updateMap) frame = undefined;
    if (updateMap) {
      lastMapUpdate = now;
      for (const listener of frames) listener();
    }
    if (!updateView) return;
    lastUpdate = now;
    const notices = [...samples ?? []].flatMap(([routeId, sample]) => {
      if (!sample.stage || routeHidden(routeId)) return [];
      const label = sample.stage.kind === "stop"
        ? `${sample.stage.confidence === "documented" ? "محطة موثّقة" : "محطة"}: ${sample.stage.name}`
        : ["هذا الجزء غير موثّق جغرافيًا", [sample.stage.from, sample.stage.to].filter(Boolean).join(" ← ")]
          .filter(Boolean).join(" · ");
      return [{ routeId, label }];
    });
    snapshot = { cursor, plan, speed, reducedMotion, hidden: new Set(hidden), hiddenPeople: new Set(hiddenPeople),
      followPersonId, followSuspended, samples: samples ?? new Map(), notices };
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
    // Reaching a documented stop pauses for its story and evidence; the
    // visitor resumes explicitly. Seeking into a stop does not retrigger.
    if (cursor.status === "playing" && cursor.year === previous.year && plan.tracks.some(track =>
      !routeHidden(track.route.id) && track.stages.some(stage => stage.kind === "stop" &&
        stage.confidence === "documented" && track.start + stage.start > previous.elapsed &&
        track.start + stage.start <= cursor!.elapsed))) {
      cursor = { ...cursor, status: "paused" };
    }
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

  function resume() {
    if (cursor?.status !== "paused" || reducedMotion) return;
    clearTick();
    cursor = { ...cursor, status: "playing" };
    update(true);
    raf = requestAnimationFrame(tick);
  }

  function focusLines(routeId: string, showIllustrative: boolean, staticTraces: boolean) {
    if (!plan || !lines || routeHidden(routeId)) return [];
    const track = plan.tracks.find(candidate => candidate.route.id === routeId);
    const drawable = new Set(track?.stages.filter(stage => stage.kind === "draw").map(stage => stage.segmentId));
    const staticTrace = staticTraces || plan.staticRouteIds.has(routeId);
    return lines.features.filter(line => line.properties.routeId === routeId &&
      (showIllustrative || line.properties.confidence !== "illustrative") && (staticTrace || drawable.has(String(line.id))));
  }

  return {
    calendar, bounds,
    index, people, dataset, preview,
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initial,
    getFrame: () => frame,
    getRouteFocusPoints(routeId: string, showIllustrative: boolean) {
      return focusLines(routeId, showIllustrative, reducedMotion)
        .flatMap(line => (line.geometry.coordinates as Position[]).filter(inLocationMap));
    },
    hasRouteFocusPoints(routeId: string, showIllustrative: boolean, staticTraces: boolean) {
      return focusLines(routeId, showIllustrative, staticTraces)
        .some(line => (line.geometry.coordinates as Position[]).some(inLocationMap));
    },
    subscribe(listener: () => void) { views.add(listener); return () => { views.delete(listener); }; },
    subscribeFrame(listener: () => void) { frames.add(listener); return () => { frames.delete(listener); }; },
    start(year: number, replay: boolean, setYear: (year: HistoricalYear) => void) {
      if (!bounds || year < bounds.first || year > bounds.last || filters.personIds?.length === 0) return;
      clearTick();
      resumeAfterScrub = undefined;
      cursor = startJourney(year, replay);
      // Reduced motion is a static text-step presentation, not auto-play.
      if (reducedMotion) cursor = { ...cursor, status: "paused" };
      onYear = setYear;
      const view = loadYear(cursor);
      onYear({ calendar, year });
      update(true);
      if (cursor.status === "playing") raf = requestAnimationFrame(tick);
      const current = new Set(view.routes.filter(entry => entry.time === "current").map(entry => entry.record.id));
      return lines?.features.flatMap(({ properties, geometry }) => current.has(properties.routeId) && !routeHidden(properties.routeId)
        ? (geometry.coordinates as Position[]).filter(inLocationMap) : []);
    },
    pause,
    resume,
    beginScrub() {
      if (!cursor || resumeAfterScrub !== undefined) return;
      resumeAfterScrub = cursor.status === "playing";
      pause();
    },
    endScrub() {
      const restart = resumeAfterScrub;
      resumeAfterScrub = undefined;
      if (restart && !document.hidden) resume();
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
      resumeAfterScrub = undefined;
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
      // Switching mid-leg retains the current stage and its evidence.
      if (value && cursor?.status === "playing") {
        clearTick();
        cursor = { ...cursor, status: "paused" };
      }
      update(true);
    },
    toggleRoute(id: string) {
      if (!hidden.delete(id)) {
        hidden.add(id);
        if (frame?.follow?.id === id) followSuspended = true;
      }
      update(true);
    },
    togglePerson(id: string) {
      if (!hiddenPeople.delete(id)) {
        hiddenPeople.add(id);
        if (followPersonId === id) followSuspended = true;
      }
      update(true);
    },
    setFollow(id?: string) {
      followPersonId = id;
      followSuspended = false;
      update(true);
    },
    suspendFollow() {
      if (!followPersonId || followSuspended) return;
      followSuspended = true;
      update(true);
    },
  };
}

export type JourneyPlayback = ReturnType<typeof createJourneyPlayback>;
