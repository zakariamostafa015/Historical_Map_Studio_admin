import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import type { Position } from "../domain/data-values";
import type { HistoricalYear } from "../domain/historical-year";
import type { JourneyPlayback } from "./journey-playback";
import { timelineYearText } from "./timeline-controls";

const seekKeys = /^(Arrow(Left|Right|Up|Down)|Page(Up|Down)|Home|End)$/;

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
      <button type="button" className="map-action studio-button-primary" disabled={!enabled} onClick={play}>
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
          onKeyDown={event => { if (seekKeys.test(event.key)) playback.beginScrub(); }}
          onKeyUp={event => { if (seekKeys.test(event.key)) playback.endScrub(); }}
          onBlur={playback.endScrub}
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

export function JourneyTimelineCards({ playback, children }: { playback: JourneyPlayback; children: ReactNode }) {
  const active = useSyncExternalStore(playback.subscribe, () => !!playback.getSnapshot().cursor, () => false);
  return active ? null : children;
}
