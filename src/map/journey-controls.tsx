import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import type { Position } from "../domain/data-values";
import type { HistoricalYear } from "../domain/historical-year";
import { storyInterval } from "../domain/journey";
import { historicalDateText } from "../domain/history-presentation";
import { illustrativeRouteWarning } from "../domain/routes";
import type { StudioRecord } from "../domain/studio-data";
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

export function JourneyControls({ playback, year, onYear, onStart, onFit, detailsOpen }: {
  playback: JourneyPlayback; year?: HistoricalYear; onYear: (year: HistoricalYear) => void;
  onStart?: () => void; onFit?: (points: Position[]) => void; detailsOpen?: boolean;
}) {
  const { cursor, plan, speed, reducedMotion } = useSyncExternalStore(playback.subscribe, playback.getSnapshot, playback.getServerSnapshot);
  const { bounds, calendar } = playback;
  const startYear = year?.year ?? bounds?.first;
  const enabled = !detailsOpen && !!bounds && startYear !== undefined && startYear >= bounds.first && startYear <= bounds.last;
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
      <button type="button" className="map-action" disabled={!enabled} onClick={play}>
        {playing ? "إيقاف مؤقت" : cursor?.status === "paused" ? "استئناف" : "تشغيل الرحلات"}
      </button>
      <button type="button" className="map-action" disabled={!enabled} onClick={() => start(true)}>إعادة عرض السنة</button>
      <label>السرعة <select dir="ltr" value={speed} onChange={event => playback.setSpeed(Number(event.target.value) as typeof speed)}>
        <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
      </select></label>
      {cursor && <button type="button" className="map-action" onClick={playback.reset}>إنهاء العرض</button>}
    </div>
    {cursor && plan && <div className="map-journey-actions">
      {reducedMotion ? <>
        <button type="button" className="map-action" disabled={previousStep === undefined || detailsOpen}
          onClick={() => { playback.pause(); playback.seek(previousStep ?? 0); }}>الخطوة السابقة</button>
        <button type="button" className="map-action" disabled={nextStep === undefined || detailsOpen}
          onClick={() => { playback.pause(); playback.seek(nextStep ?? 0); }}>الخطوة التالية</button>
      </> : <label className="map-journey-seek">تقدّم العرض في السنة
        <input type="range" min={0} max={100} value={Math.round(elapsed / plan.duration * 100)} disabled={detailsOpen}
          aria-valuetext={`${Math.round(elapsed / plan.duration * 100)}٪ من العرض`}
          onChange={event => playback.seek(Number(event.target.value) / 100 * plan.duration)} />
      </label>}
      <bdi>{timelineYearText({ calendar, year: cursor.year })}</bdi>
    </div>}
    {!bounds && <p>لا توجد سنوات مؤرخة لعرضها.</p>}
    {bounds && !enabled && !detailsOpen && <p>اختر سنة ضمن نطاق البيانات لتشغيل الرحلات.</p>}
    {cursor?.status === "ended" && <p role="status">انتهى العرض عند آخر سنة.</p>}
  </section>;
}

export function JourneyStory({ playback, fallback, hidden, onEvent }: {
  playback: JourneyPlayback; fallback?: ReactNode; hidden?: boolean;
  onEvent: (event: StudioRecord<"events">) => void;
}) {
  const { cursor, plan, notices, hidden: hiddenRoutes, reducedMotion } =
    useSyncExternalStore(playback.subscribe, playback.getSnapshot, playback.getServerSnapshot);
  const activeCard = cursor && plan ? plan.events[Math.min(plan.events.length - 1, Math.floor(cursor.elapsed / storyInterval))] : undefined;
  const eventId = activeCard?.record.id;
  if (!cursor || !plan) return fallback;
  const linked = new Set(playback.index.links.routesByEvent.get(eventId ?? "")?.map(link => link.routeId));
  const eventRoutes = plan.routes.filter(route => linked.has(route.id) && !hiddenRoutes.has(route.id));
  const hasIllustration = plan.routes.some(route => !hiddenRoutes.has(route.id) && (
    route.confidence === "illustrative" || route.interpretation === "illustrative"));
  return <section className="map-location-details map-journey-story" aria-label="قصة الرحلات" hidden={hidden}>
    <h2>قصة الرحلات <bdi>{timelineYearText({ calendar: playback.calendar, year: cursor.year })}</bdi></h2>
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
      <div>{plan.routes.map(route => <label key={route.id}>
        <input type="checkbox" checked={!hiddenRoutes.has(route.id)} onChange={() => playback.toggleRoute(route.id)} />
        <bdi>{route.title.ar}</bdi>
      </label>)}</div>
    </details>}
  </section>;
}
