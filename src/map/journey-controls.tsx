import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Position } from "../domain/data-values";
import type { HistoricalYear } from "../domain/historical-year";
import { storyInterval } from "../domain/journey";
import { historicalDateText } from "../domain/history-presentation";
import { illustrativeRouteWarning, routeIndex, routeLegs } from "../domain/routes";
import type { StudioRecord } from "../domain/studio-data";
import { HistoricalEvidence } from "../shared/historical-evidence";
import type { JourneyPlayback } from "./journey-playback";
import { timelineYearText } from "./timeline-controls";

export function useJourneyEnvironment(playback: JourneyPlayback | undefined) {
  useEffect(() => {
    if (!playback) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    function setPreference() { playback?.setReducedMotion(preference.matches); }
    function pauseHidden() { if (document.hidden) playback?.pause(); }
    setPreference();
    preference.addEventListener("change", setPreference);
    document.addEventListener("visibilitychange", pauseHidden);
    return () => {
      preference.removeEventListener("change", setPreference);
      document.removeEventListener("visibilitychange", pauseHidden);
      playback.reset();
    };
  }, [playback]);
}

export function JourneyControls({ playback, year, onYear, onStart, onFit, detailsOpen, onPeople, demo }: {
  playback: JourneyPlayback; year?: HistoricalYear; onYear: (year: HistoricalYear) => void;
  onStart?: () => void; onFit?: (points: Position[]) => void; detailsOpen?: boolean;
  onPeople: (ids?: string[]) => void;
  demo?: { label: string; enabled: boolean; onChange: (enabled: boolean) => void };
}) {
  const { cursor, plan, speed, reducedMotion, followPersonId, followSuspended } =
    useSyncExternalStore(playback.subscribe, playback.getSnapshot, playback.getServerSnapshot);
  const { bounds, calendar } = playback;
  const characters = playback.dataset.collections.characters;
  const selectedIds = new Set(playback.people.map(person => person.id));
  const hasSelection = playback.people.length > 0 || characters.length === 0;
  const startYear = year?.year ?? bounds?.first;
  const inRange = !!bounds && startYear !== undefined && startYear >= bounds.first && startYear <= bounds.last;
  const enabled = !detailsOpen && inRange && hasSelection;
  const elapsed = cursor?.elapsed ?? 0;
  const playing = cursor?.status === "playing";
  const nextStep = plan?.steps.find(step => step > elapsed + 1);
  const previousStep = plan?.steps.findLast(step => step < elapsed - 1);
  function start(replaying: boolean) {
    if (startYear === undefined) return;
    onStart?.();
    const points = playback.start(startYear, replaying, onYear);
    if (points?.length) onFit?.(points);
  }
  function play() {
    if (playing) playback.pause();
    else if (cursor?.status === "paused") playback.resume();
    else start(false);
  }

  return <section className="map-journey-tools" aria-label="تشغيل الرحلات" data-journey-status={cursor?.status ?? "idle"}>
    <div className="map-journey-actions">
      {characters.length > 0 && <details className="map-journey-people">
        <summary className="map-action">اختيار الشخصيات <bdi>({selectedIds.size})</bdi></summary>
        <button type="button" className="map-action" onClick={() => onPeople()}>تحديد جميع الشخصيات</button>
        {characters.map(person => <label key={person.id}>
          <input type="checkbox" checked={selectedIds.has(person.id)} onChange={event => {
            const next = new Set(selectedIds);
            if (event.target.checked) next.add(person.id); else next.delete(person.id);
            onPeople(next.size === characters.length ? undefined : [...next]);
          }} />
          <span className="map-journey-swatch" style={{ backgroundColor: person.color }} aria-hidden="true" />
          <bdi>{person.name.ar}</bdi>
        </label>)}
      </details>}
      {demo && <label className="map-journey-demo"><input type="checkbox" checked={demo.enabled}
        onChange={event => demo.onChange(event.target.checked)} />{demo.label}</label>}
    </div>
    <div className="map-journey-actions">
      <button type="button" className="map-action" disabled={!enabled} onClick={play}>
        {playing ? "إيقاف مؤقت" : cursor?.status === "paused" ? "استئناف" : "تشغيل الرحلات"}
      </button>
      <button type="button" className="map-action" disabled={!enabled} onClick={() => start(true)}>إعادة عرض السنة</button>
      <label>السرعة <select dir="ltr" value={speed} onChange={event => playback.setSpeed(Number(event.target.value) as typeof speed)}>
        <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
      </select></label>
      {cursor && <button type="button" className="map-action" onClick={playback.reset}>إنهاء العرض</button>}
    </div>
    {!reducedMotion && playback.people.length > 0 && <div className="map-journey-actions">
      <label>متابعة شخصية <select value={followPersonId ?? ""} onChange={event => playback.setFollow(event.target.value || undefined)}>
        <option value="">إيقاف المتابعة</option>
        {playback.people.map(person => <option key={person.id} value={person.id}>{person.name.ar}</option>)}
      </select></label>
      {followPersonId && followSuspended && <button type="button" className="map-action"
        onClick={() => playback.setFollow(followPersonId)}>استئناف متابعة الخريطة</button>}
    </div>}
    {cursor && plan && <div className="map-journey-actions">
      {reducedMotion ? <>
        <button type="button" className="map-action" disabled={previousStep === undefined || detailsOpen}
          onClick={() => { playback.pause(); playback.seek(previousStep ?? 0); }}>الخطوة السابقة</button>
        <button type="button" className="map-action" disabled={nextStep === undefined || detailsOpen}
          onClick={() => { playback.pause(); playback.seek(nextStep ?? 0); }}>الخطوة التالية</button>
      </> : <label className="map-journey-seek">تقدّم العرض في السنة
        <input type="range" min={0} max={100} step={0.1} value={Math.round(elapsed / plan.duration * 1000) / 10} disabled={detailsOpen}
          aria-valuetext={`${Math.round(elapsed / plan.duration * 100)}٪ من العرض`}
          onPointerDown={event => { playback.beginScrub(); event.currentTarget.setPointerCapture(event.pointerId); }}
          onPointerUp={playback.endScrub} onPointerCancel={playback.endScrub} onLostPointerCapture={playback.endScrub}
          onChange={event => playback.seek(Number(event.target.value) / 100 * plan.duration)} />
      </label>}
      <bdi>{timelineYearText({ calendar, year: cursor.year })}</bdi>
    </div>}
    {!bounds && <p>لا توجد سنوات مؤرخة لعرضها.</p>}
    {bounds && !inRange && <p>اختر سنة ضمن نطاق البيانات لتشغيل الرحلات.</p>}
    {!hasSelection && <p>اختر شخصية واحدة على الأقل لتشغيل الرحلات.</p>}
    {cursor?.status === "ended" && <p role="status">انتهى العرض عند آخر سنة.</p>}
  </section>;
}

export function JourneyStory({ playback, hidden, onEvent }: {
  playback: JourneyPlayback; hidden?: boolean; onEvent: (event: StudioRecord<"events">) => void;
}) {
  const { cursor, plan, notices, samples, hidden: hiddenRoutes, hiddenPeople, reducedMotion } =
    useSyncExternalStore(playback.subscribe, playback.getSnapshot, playback.getServerSnapshot);
  const [focusPerson, setFocusPerson] = useState<string>();
  const index = useMemo(() => routeIndex(playback.dataset.collections), [playback.dataset]);
  const activeCard = cursor && plan ? plan.events[Math.min(plan.events.length - 1, Math.floor(cursor.elapsed / storyInterval))] : undefined;
  const eventId = activeCard?.record.id;
  if (!cursor || !plan) return null;
  const visible = playback.people.filter(person => !hiddenPeople.has(person.id));
  const routeVisible = (route: JourneyYearRoute) => !hiddenRoutes.has(route.id) && !hiddenPeople.has(route.personId);
  const person = visible.find(person => person.id === focusPerson) ??
    visible.find(person => plan.tracks.some(track => track.route.personId === person.id && routeVisible(track.route) &&
      samples.get(track.route.id)?.status === "active")) ?? visible[0];
  const tracks = plan.tracks.filter(track => track.route.personId === person?.id && routeVisible(track.route));
  const track = tracks.find(track => samples.get(track.route.id)?.status === "active") ??
    tracks.find(track => samples.get(track.route.id)?.status === "upcoming") ?? tracks.at(-1);
  const sample = track && samples.get(track.route.id);
  const focusedEvents = track ? plan.events.filter(({ record }) => record.id !== eventId &&
    playback.index.links.routesByEvent.get(record.id)?.some(link => link.routeId === track.route.id)) : [];
  const linked = new Set(playback.index.links.routesByEvent.get(eventId ?? "")?.map(link => link.routeId));
  const eventRoutes = plan.routes.filter(route => linked.has(route.id) && routeVisible(route));
  const hasIllustration = plan.routes.some(route => routeVisible(route) && (
    route.confidence === "illustrative" || route.interpretation === "illustrative" ||
    routeLegs(route, index).some(leg => leg.record.confidence === "illustrative" || leg.segment.confidence === "illustrative")));
  return <section className="map-location-details map-journey-story" aria-label="قصة الرحلات" hidden={hidden}>
    <h2>قصة الرحلات <bdi>{timelineYearText({ calendar: playback.calendar, year: cursor.year })}</bdi></h2>
    {playback.preview && <p className="map-location-alt">معاينة مؤقتة لهذه الجلسة.</p>}
    {visible.length > 1 && <label className="map-journey-focus">الشخصية في القصة
      <select value={person?.id ?? ""} onChange={event => setFocusPerson(event.target.value)}>
        {visible.map(person => <option key={person.id} value={person.id}>{person.name.ar}</option>)}
      </select>
    </label>}
    <p className="map-location-alt">{reducedMotion ? "عرض ثابت للمسارات مع خطوات نصية." :
      "المؤشر رمزي وسرعة العرض تعليمية. لا يحددان زمن السفر أو موضع الشخصية في تاريخ بعينه."}</p>
    {hasIllustration && <p className="map-route-warning">{illustrativeRouteWarning}</p>}
    <div role="status" className="map-journey-notices">
      {reducedMotion && <span className="sr-only">{timelineYearText({ calendar: playback.calendar, year: cursor.year })}
        {activeCard && ` · ${activeCard.record.title.ar}`}</span>}
      {notices.map(({ routeId, label }) => <p key={routeId}>
        <bdi>{plan.routes.find(route => route.id === routeId)?.title.ar}</bdi> · {label}
      </p>)}
    </div>
    {person && <div className="map-journey-summary">
      <h3><span className="map-journey-swatch" style={{ backgroundColor: person.color }} aria-hidden="true" /> <bdi>{person.name.ar}</bdi></h3>
      {track && sample ? <>
        <p data-journey-active={track.route.id}><bdi>{track.route.title.ar}</bdi>{track.route.variantOfRouteId && " · رواية بديلة"}
          {" · "}{({ active: "قيد العرض", completed: "مكتملة", upcoming: "قادمة" })[sample.status]}</p>
        <dl>
          <dt>المحطة الحالية أو الأخيرة</dt><dd>{sample.currentStop?.name ?? "—"}</dd>
          <dt>المحطة الموثّقة التالية</dt><dd>{sample.nextStop?.name ?? "—"}</dd>
        </dl>
        {sample.stage?.kind === "stop" && <article className="map-journey-stop" data-journey-stop={sample.stage.id}>
          <h4>محطة موثّقة · <bdi>{sample.stage.name}</bdi></h4>
          <details>
            <summary onClick={event => {
              if (!event.currentTarget.parentElement?.hasAttribute("open")) playback.pause();
            }}>مصادر المحطة</summary>
            <HistoricalEvidence ids={sample.stage.citationIds} dataset={playback.dataset} />
          </details>
        </article>}
        {focusedEvents.map(({ record }) => <button type="button" className="map-action" key={record.id}
          onClick={() => { playback.pause(); onEvent(record); }}>حدث مرتبط · <bdi>{record.title.ar}</bdi></button>)}
        <details className="map-journey-segments">
          <summary>مراحل الرحلة</summary>
          <ol>{routeLegs(track.route, index).map(({ segment, coordinates }) => {
            const end = sample.ends.get(segment.id);
            const stage = track.stages.find(stage => stage.segmentId === segment.id && stage.kind === "draw");
            const state = !stage || !coordinates ? "gap" : sample.activeSegment === segment.id && sample.stage?.kind !== "gap"
              ? "drawing" : end && end.vertex === coordinates.length - 1 ? "completed" : "upcoming";
            const label = { gap: "غير مرسومة", drawing: "قيد العرض", completed: "مكتملة", upcoming: "قادمة" }[state];
            return <li key={segment.id} data-journey-segment-state={state}><bdi>
              {playback.index.links.places.get(segment.startLocationId)?.name.ar ?? "—"} · {
                playback.index.links.places.get(segment.endLocationId)?.name.ar ?? "—"}</bdi> <span>{label}</span></li>;
          })}</ol>
        </details>
      </> : <p className="map-location-alt">لا توجد رحلة متحركة لهذه الشخصية في هذه السنة.</p>}
    </div>}
    {activeCard ? <article className="map-timeline-card" data-journey-event={eventId}>
      <h3><bdi>{activeCard.record.title.ar}</bdi></h3>
      <p className="map-location-alt"><bdi>{historicalDateText(activeCard.record.date)}</bdi>
        {activeCard.estimated && " · تداخل تقريبي"}</p>
      <p dir="auto">{activeCard.record.summary.ar}</p>
      {!!eventRoutes.length && <p className="map-location-alt">المسارات المرتبطة · <bdi>{eventRoutes.map(route => route.title.ar).join("، ")}</bdi></p>}
      <button type="button" className="map-action" onFocus={playback.pause} onClick={() => { playback.pause(); onEvent(activeCard.record); }}>
        تفاصيل الحدث ومصادره
      </button>
    </article> : <p>لا توجد أحداث مؤرخة تطابق هذه السنة.</p>}
    {plan.routes.length > 0 && <details className="map-journey-visibility">
      <summary className="map-action">المسارات المعروضة</summary>
      {playback.people.map(person => <label key={person.id}>
        <input type="checkbox" checked={!hiddenPeople.has(person.id)} onChange={() => playback.togglePerson(person.id)} />
        عرض مسارات <bdi>{person.name.ar}</bdi>
      </label>)}
      <div>{plan.routes.map(route => <label key={route.id}>
        <input type="checkbox" disabled={hiddenPeople.has(route.personId)} checked={!hiddenRoutes.has(route.id)} onChange={() => playback.toggleRoute(route.id)} />
        <bdi>{route.title.ar}</bdi>{route.variantOfRouteId && " · رواية بديلة"}
      </label>)}</div>
    </details>}
  </section>;
}

type JourneyYearRoute = StudioRecord<"routes">;

export function JourneyTimelineCards({ playback, children }: { playback: JourneyPlayback; children: ReactNode }) {
  const active = useSyncExternalStore(playback.subscribe, () => !!playback.getSnapshot().cursor, () => false);
  return active ? null : children;
}
