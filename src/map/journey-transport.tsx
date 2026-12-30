import { BookOpen, ChevronLeft, ChevronRight, Pause, Play, Settings2 } from "lucide-react";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import type { Position } from "../domain/data-values";
import type { HistoricalYear } from "../domain/historical-year";
import type { JourneyPlayback } from "./journey-playback";
import { timelineYearText } from "./timeline-view";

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

type JourneyControlsProps = {
  playback: JourneyPlayback; year?: HistoricalYear; onYear: (year: HistoricalYear) => void;
  onStart?: () => void; onFit?: (points: Position[]) => void; detailsOpen?: boolean;
  onPeople: (ids?: string[]) => void;
  onOptions?: React.MouseEventHandler<HTMLButtonElement>;
  onStory?: React.MouseEventHandler<HTMLButtonElement>;
  activePanel?: string;
  panelId?: string;
  demo?: { label: string; enabled: boolean; onChange: (enabled: boolean) => void };
};

export function JourneyControls({ playback, year, onYear, onStart, onFit, detailsOpen, onPeople, demo, onOptions, onStory,
  activePanel, panelId, optionsOnly }: JourneyControlsProps & { optionsOnly?: boolean }) {
  const { cursor, plan, speed, reducedMotion, followPersonId, followSuspended } =
    useSyncExternalStore(playback.subscribe, playback.getSnapshot, playback.getServerSnapshot);
  const { bounds } = playback;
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
    else if (reducedMotion && cursor && plan) {
      // Static presentation advances one text step at a time.
      if (nextStep !== undefined) playback.seek(nextStep);
      else start(true);
    }
    else if (cursor?.status === "paused") playback.resume();
    else start(false);
  }
  const stepIndex = plan ? Math.max(0, plan.steps.filter(step => step <= elapsed + 1).length - 1) : 0;
  const hasDrawable = !!plan?.tracks.some(track => track.stages.some(stage => stage.kind === "draw"));

  const options = (optionsOnly || !onOptions) && <div className="atlas-journey-options">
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
      <button type="button" className="map-action" disabled={!enabled} onClick={() => start(true)}>إعادة عرض السنة</button>
      <label>سرعة العرض التعليمية <select dir="ltr" value={speed} onChange={event => playback.setSpeed(Number(event.target.value) as typeof speed)}>
        <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
      </select></label>
      {cursor && <button type="button" className="map-action" onClick={playback.reset}>إنهاء العرض</button>}
    </div>
    {!reducedMotion && hasDrawable && playback.people.length > 0 && <div className="map-journey-actions">
      <label>متابعة شخصية <select value={followPersonId ?? ""} onChange={event => playback.setFollow(event.target.value || undefined)}>
        <option value="">إيقاف المتابعة</option>
        {playback.people.map(person => <option key={person.id} value={person.id}>{person.name.ar}</option>)}
      </select></label>
      {followPersonId && followSuspended && <button type="button" className="map-action"
        onClick={() => playback.setFollow(followPersonId)}>استئناف متابعة الخريطة</button>}
    </div>}
  </div>;

  if (optionsOnly) return options;

  const playLabel = playing ? "إيقاف مؤقت"
    : reducedMotion && cursor ? "تقدّم خطوة نصية"
    : cursor?.status === "paused" ? "استئناف" : "تشغيل الرحلات";
  return <section className="map-journey-tools atlas-transport" aria-label="تشغيل الرحلات" data-journey-status={cursor?.status ?? "idle"}>
    <div className="atlas-transport-actions">
      <button type="button" className="map-action studio-button-primary atlas-play" disabled={!enabled} onClick={play}
        aria-label={playLabel} title={playLabel}>
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        <span>{playLabel}</span>
      </button>
      {cursor && plan && <div className="atlas-transport-progress">
        <button type="button" className="map-action" disabled={previousStep === undefined || detailsOpen}
          aria-label="الخطوة السابقة" title="الخطوة السابقة"
          onClick={() => { if (previousStep !== undefined) { playback.pause(); playback.seek(previousStep); } }}>
          <ChevronRight aria-hidden="true" />
        </button>
        <button type="button" className="map-action" disabled={nextStep === undefined || detailsOpen}
          aria-label="الخطوة التالية" title="الخطوة التالية"
          onClick={() => { if (nextStep !== undefined) { playback.pause(); playback.seek(nextStep); } }}>
          <ChevronLeft aria-hidden="true" />
        </button>
      </div>}
      {cursor && onStory && <button type="button" className="map-action atlas-story-button" aria-label="قصة الرحلات" title="قصة الرحلات"
        aria-expanded={activePanel === "story"} aria-controls={activePanel === "story" ? panelId : undefined} onClick={onStory}>
        <BookOpen aria-hidden="true" /><span>القصة والمصادر</span>
      </button>}
      {onOptions && <button type="button" className="map-action atlas-option-button" aria-label="خيارات الرحلات" title="خيارات الرحلات"
        aria-expanded={activePanel === "journey"} aria-controls={activePanel === "journey" ? panelId : undefined} onClick={onOptions}>
        <Settings2 aria-hidden="true" /><span>خيارات الرحلات</span>
      </button>}
    </div>
    {cursor && plan && <div className="atlas-transport-position">
      <bdi>{timelineYearText({ calendar: playback.calendar, year: cursor.year })}</bdi>
      <span className="map-location-alt" data-journey-step-count>خطوة {stepIndex + 1} من {plan.steps.length}</span>
      {reducedMotion ? <span className="map-location-alt">خطوات نصية · عرض ثابت</span> : <label className="map-journey-seek"><span className="sr-only">تقدّم العرض في السنة</span>
        <input type="range" min={0} max={100} step={0.1} value={Math.round(elapsed / plan.duration * 1000) / 10} disabled={detailsOpen}
          aria-valuetext={`${Math.round(elapsed / plan.duration * 100)}٪ من العرض`}
          onPointerDown={event => { playback.beginScrub(); event.currentTarget.setPointerCapture(event.pointerId); }}
          onPointerUp={playback.endScrub} onPointerCancel={playback.endScrub} onLostPointerCapture={playback.endScrub}
          onKeyDown={event => { if (seekKeys.test(event.key)) playback.beginScrub(); }}
          onKeyUp={event => { if (seekKeys.test(event.key)) playback.endScrub(); }}
          onBlur={playback.endScrub}
          onChange={event => playback.seek(Number(event.target.value) / 100 * plan.duration)} />
      </label>}
    </div>}
    {!onOptions && <details className="map-journey-settings">
      <summary className="map-action">خيارات الرحلات</summary>
      {options}
    </details>}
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
