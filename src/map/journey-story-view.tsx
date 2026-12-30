import { Fragment, memo, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { historicalDateStart, matchingHistoricalYear } from "../domain/historical-year";
import { storyInterval } from "../domain/journey";
import { confidenceNames, historicalDateText } from "../domain/history-presentation";
import { illustrativeRouteWarning, legDisplayConfidence, routeIndex, routeInterpretationNames, routeLegs } from "../domain/routes";
import type { StudioRecord } from "../domain/studio-data";
import { HistoricalEvidence } from "../shared/historical-evidence";
import type { JourneyPlayback } from "./journey-playback";
import { timelineYearText } from "./timeline-view";
import { JourneyMapFocusContext } from "./journey-map-focus";
import { inLocationMap } from "./location-layers";

export function JourneyStory({ playback, hidden, onEvent }: {
  playback: JourneyPlayback; hidden?: boolean; onEvent: (event: StudioRecord<"events">) => void;
}) {
  const { cursor, plan, notices, samples, hidden: hiddenRoutes, hiddenPeople, reducedMotion } =
    useSyncExternalStore(playback.subscribe, playback.getSnapshot, playback.getServerSnapshot);
  const [focusPerson, setFocusPerson] = useState<string>();
  const mapFocus = useContext(JourneyMapFocusContext);
  const index = useMemo(() => routeIndex(playback.dataset.collections), [playback.dataset]);
  const legsByRoute = useMemo(() => new Map(plan?.routes.map(route => [route.id, routeLegs(route, index)])), [plan, index]);
  const activeCard = cursor && plan ? plan.events[Math.min(plan.events.length - 1, Math.floor(cursor.elapsed / storyInterval))] : undefined;
  const eventId = activeCard?.record.id;
  const visible = playback.people.filter(person => !hiddenPeople.has(person.id));
  const routeVisible = (route: JourneyYearRoute) => !hiddenRoutes.has(route.id) && !hiddenPeople.has(route.personId);
  const person = visible.find(person => person.id === focusPerson) ??
    visible.find(person => plan?.tracks.some(track => track.route.personId === person.id && routeVisible(track.route) &&
      samples.get(track.route.id)?.status === "active")) ?? visible[0];
  function journeyFor(personId?: string) {
    const tracks = plan?.tracks.filter(track => track.route.personId === personId && routeVisible(track.route)) ?? [];
    const track = tracks.find(candidate => samples.get(candidate.route.id)?.status === "active") ??
      tracks.find(candidate => samples.get(candidate.route.id)?.status === "upcoming") ?? tracks.at(-1);
    if (track) return { track, route: track.route };
    const routes = plan?.routes.filter(route => route.personId === personId && routeVisible(route)) ?? [];
    routes.sort((a, b) => historicalDateStart(b.date) - historicalDateStart(a.date) || a.id.localeCompare(b.id, "en"));
    const current = cursor && routes.find(route => {
      const match = matchingHistoricalYear(route.date, { calendar: playback.calendar, year: cursor.year });
      return match === "source" || match === "estimated";
    });
    return { track, route: current ?? routes[0] };
  }
  const { track, route } = journeyFor(person?.id);
  const sample = track && samples.get(track.route.id);
  const stop = sample?.stage?.kind === "stop" ? sample.stage : undefined;
  const gapStage = sample?.stage?.kind === "gap" ? sample.stage : undefined;
  const nextStopStage = track && cursor ? track.stages.find(stage => stage.kind === "stop" &&
    track.start + stage.start > cursor.elapsed + 1) : undefined;
  const stopCards = (stop?.events ?? []).flatMap(link => {
    const entry = plan?.stopEvents.get(link.eventId);
    return entry ? [{ link, entry }] : [];
  });
  const showYearCard = activeCard && !stopCards.some(card => card.link.eventId === eventId);
  const legs = route && legsByRoute.get(route.id);
  const hasDrawableTrace = !!(mapFocus?.showRoutes && route &&
    playback.hasRouteFocusPoints(route.id, mapFocus.showIllustrative, reducedMotion));
  if (!cursor || !plan) return null;
  const focusedEvents = route ? plan.events.filter(({ record }) => record.id !== eventId &&
    !stopCards.some(card => card.link.eventId === record.id) &&
    playback.index.links.routesByEvent.get(record.id)?.some(link => link.routeId === route.id && !("stopKind" in link))) : [];
  const linked = new Set(playback.index.links.routesByEvent.get(eventId ?? "")?.map(link => link.routeId));
  const eventRoutes = plan.routes.filter(route => linked.has(route.id) && routeVisible(route));
  const hasIllustration = plan.routes.some(route => routeVisible(route) && (
    route.confidence === "illustrative" || route.interpretation === "illustrative" ||
    legsByRoute.get(route.id)?.some(leg => legDisplayConfidence(route, leg) === "illustrative")));
  return <section className="map-location-details map-journey-story" aria-label="قصة الرحلات" hidden={hidden}>
    <div className="map-journey-story-content">
    <h2 className="map-journey-year"><bdi key={cursor.year} className="journey-change">{timelineYearText({ calendar: playback.calendar, year: cursor.year })}</bdi></h2>
    {playback.preview && <p className="map-location-alt">معاينة مؤقتة لهذه الجلسة.</p>}
    {visible.length > 1 && <label className="map-journey-focus">الشخصية في القصة
      <select value={person?.id ?? ""} onChange={event => {
        const id = event.target.value;
        setFocusPerson(id);
        mapFocus?.requestFocus({ kind: "route", playback, routeId: journeyFor(id).route?.id });
      }}>
        {visible.map(person => <option key={person.id} value={person.id}>{person.name.ar}</option>)}
      </select>
    </label>}
    {person && <div className="map-journey-summary">
      <h3><span className="map-journey-swatch" style={{ backgroundColor: person.color }} aria-hidden="true" /> <bdi key={person.id} className="journey-change">{person.name.ar}</bdi></h3>
      {route ? <>
        <p data-journey-active={route.id}><bdi key={route.id} className="journey-change">{route.title.ar}</bdi>
          {route.variantOfRouteId && " · رواية بديلة"}
          {" · "}{sample ? ({ active: "قيد العرض", completed: "مكتملة", upcoming: "قادمة" })[sample.status] :
            plan.staticRouteIds.has(route.id) ? "من الرحلات السابقة" : "سجل الرحلة"}</p>
        <p className="map-location-alt"><bdi>{historicalDateText(route.date)}</bdi>
          {" · "}{routeInterpretationNames[route.interpretation]}
          {" · الثقة: "}{confidenceNames[route.confidence]}</p>
        {!!legs?.length && <p className="map-location-alt" data-journey-endpoints>
          من <bdi>{index.places.get(legs[0].segment.startLocationId)?.name.ar ?? "—"}</bdi>
          {" إلى "}<bdi>{index.places.get(legs.at(-1)!.segment.endLocationId)?.name.ar ?? "—"}</bdi>
          {" · "}{legs.filter(leg => !leg.coordinates).length} مرحلة غير مرسومة من {legs.length}
        </p>}
        {route.explanation?.ar && <p className="map-location-alt">{route.explanation.ar}</p>}
        {mapFocus && !hasDrawableTrace && legs && <KnownLocationFit legs={legs} index={index} playback={playback} />}
        {sample && <dl>
          <dt>المحطة الحالية أو الأخيرة</dt><dd>{sample.currentStop?.name ?? "—"}</dd>
          <dt>المحطة التالية</dt><dd>{sample.nextStop
            ? `${sample.nextStop.name}${sample.nextStop.confidence !== "documented" ? ` (${confidenceNames[sample.nextStop.confidence]})` : ""}`
            : "—"}</dd>
        </dl>}
        {gapStage && <article className="map-journey-stop" data-journey-gap={gapStage.segmentId}>
          <h4>هذا الجزء غير موثّق جغرافيًا</h4>
          <p>لا يُرسم خط بين <bdi>{gapStage.from ?? "المحطة السابقة"}</bdi> و<bdi>{gapStage.to ?? "المحطة التالية"}</bdi>،
            ولا يُستنتج طريق أو موضع للمسافر بينهما.</p>
          {nextStopStage && nextStopStage.kind === "stop" && track && <button type="button" className="map-action"
            onClick={() => { playback.pause(); playback.seek(track.start + nextStopStage.start); }}>
            الانتقال إلى المحطة التالية · <bdi>{nextStopStage.name}</bdi>
          </button>}
        </article>}
        {stop && <article className="map-journey-stop" data-journey-stop={stop.id}>
          <h4>{stop.confidence === "documented" ? "محطة موثّقة" : `محطة (${confidenceNames[stop.confidence]})`} · <bdi>{stop.name}</bdi></h4>
          <details>
            <summary onClick={event => {
              if (!event.currentTarget.parentElement?.hasAttribute("open")) playback.pause();
            }}>مصادر المحطة</summary>
            <HistoricalEvidence ids={stop.citationIds} dataset={playback.dataset} />
          </details>
          {stopCards.map(({ link, entry }) => <div key={link.id} className="map-timeline-card" data-journey-stop-event={entry.record.id}>
            <h5><bdi>{entry.record.title.ar}</bdi></h5>
            <p className="map-location-alt"><bdi>{historicalDateText(entry.record.date)}</bdi>
              {entry.estimated && " · تداخل تقريبي"}</p>
            <p dir="auto">{entry.record.summary.ar}</p>
            <details><summary onFocus={playback.pause}>استشهادات ارتباط الحدث بالمحطة</summary>
              <HistoricalEvidence ids={link.citationIds} dataset={playback.dataset} />
            </details>
            <button type="button" className="map-action" onFocus={playback.pause} onClick={() => {
              playback.pause(); onEvent(entry.record);
            }}>تفاصيل حدث المحطة</button>
          </div>)}
        </article>}
        {focusedEvents.map(({ record }) => <button type="button" className="map-action" key={record.id}
          onClick={() => { playback.pause(); onEvent(record); }}>حدث مرتبط · <bdi>{record.title.ar}</bdi></button>)}
    {hasIllustration && <p className="map-route-warning">{illustrativeRouteWarning}</p>}
        <details className="map-journey-segments">
          <summary>مراحل الرحلة</summary>
          <ol>{legs?.map(leg => {
            const { segment, coordinates } = leg;
            const end = sample?.ends.get(segment.id);
            const draw = track?.stages.find(stage => stage.segmentId === segment.id && stage.kind === "draw");
            const gap = track?.stages.find(stage => stage.segmentId === segment.id && stage.kind === "gap");
            const state = !coordinates || gap && !draw ? "gap"
              : sample?.activeSegment === segment.id && draw && sample.stage?.kind !== "gap" ? "drawing"
              : end && end.vertex === coordinates.length - 1 || plan.staticRouteIds.has(route.id) ? "completed"
              : track ? "upcoming" : "static";
            const label = { gap: "غير مرسومة", drawing: "قيد العرض", completed: "مكتملة", upcoming: "قادمة", static: "مرحلة مسجّلة" }[state];
            return <Fragment key={segment.id}>
              {gap && draw && <li data-journey-segment-state="gap">فجوة غير مرسومة قبل هذه المرحلة</li>}
              <li data-journey-segment-state={state} aria-current={sample?.activeSegment === segment.id ? "step" : undefined}>
                <JourneyLegEvidence route={route} leg={leg} index={index} dataset={playback.dataset} label={label}
                  pause={playback.pause} />
              </li>
            </Fragment>;
          })}</ol>
        </details>
      </> : <p className="map-location-alt">لا توجد رحلة لهذه الشخصية في هذه السنة.</p>}
    </div>}
    {showYearCard ? <article className="map-timeline-card" data-journey-event={eventId}>
      <h3><bdi key={eventId} className="journey-change">{activeCard.record.title.ar}</bdi></h3>
      <p className="map-location-alt"><bdi>{historicalDateText(activeCard.record.date)}</bdi>
        {activeCard.estimated && " · تداخل تقريبي"}</p>
      <p dir="auto">{activeCard.record.summary.ar}</p>
      {!!eventRoutes.length && <p className="map-location-alt">المسارات المرتبطة · <bdi>{eventRoutes.map(route => route.title.ar).join("، ")}</bdi></p>}
      <button type="button" className="map-action" onFocus={playback.pause} onClick={() => { playback.pause(); onEvent(activeCard.record); }}>
        تفاصيل الحدث ومصادره
      </button>
    </article> : !activeCard && !stopCards.length && <p>لا توجد أحداث مؤرخة تطابق هذه السنة.</p>}
    <p className="map-location-alt">{reducedMotion && "عرض ثابت للمسارات مع خطوات نصية. "}
      المؤشر رمزي وسرعة العرض تعليمية. لا يحددان زمن السفر أو موضع الشخصية في تاريخ بعينه.</p>
    <div role="status" className="map-journey-notices">
      {reducedMotion && <span className="sr-only">{timelineYearText({ calendar: playback.calendar, year: cursor.year })}
        {showYearCard && ` · ${activeCard.record.title.ar}`}
        {stopCards.map(({ entry }) => ` · ${entry.record.title.ar}`).join("")}</span>}
      {notices.map(({ routeId, label }) => <p key={routeId}>
        <bdi>{plan.routes.find(route => route.id === routeId)?.title.ar}</bdi> · {label}
      </p>)}
    </div>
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
    </div>
  </section>;
}

type JourneyYearRoute = StudioRecord<"routes">;

const JourneyLegEvidence = memo(function JourneyLegEvidence({ route, leg, index, dataset, label, pause }: {
  route: JourneyYearRoute; leg: ReturnType<typeof routeLegs>[number]; index: ReturnType<typeof routeIndex>;
  dataset: JourneyPlayback["dataset"]; label: string; pause: () => void;
}) {
  const { segment, shared } = leg;
  return <>
    <bdi>{index.places.get(segment.startLocationId)?.name.ar ?? "—"}</bdi> · <bdi>{index.places.get(segment.endLocationId)?.name.ar ?? "—"}</bdi>
    <p className="map-location-alt">{label}{` · الثقة: ${confidenceNames[legDisplayConfidence(route, leg)]}`}
      {shared && <> · مرحلة مشتركة · <bdi>{shared.title.ar}</bdi></>}</p>
    {segment.explanation?.ar && <p className="map-location-alt">{segment.explanation.ar}</p>}
    <details>
      <summary onClick={event => { if (!event.currentTarget.parentElement?.hasAttribute("open")) pause(); }}>
        {shared ? "استشهادات استخدام المرحلة المشتركة" : "استشهادات المرحلة"}
      </summary>
      <HistoricalEvidence ids={segment.citationIds} dataset={dataset} />
    </details>
    {shared && <details>
      <summary onClick={event => { if (!event.currentTarget.parentElement?.hasAttribute("open")) pause(); }}>
        استشهادات أصل المرحلة المشتركة
      </summary>
      <HistoricalEvidence ids={shared.citationIds} dataset={dataset} />
    </details>}
  </>;
});

const KnownLocationFit = memo(function KnownLocationFit({ legs, index, playback }: {
  legs: ReturnType<typeof routeLegs>; index: ReturnType<typeof routeIndex>; playback: JourneyPlayback;
}) {
  const mapFocus = useContext(JourneyMapFocusContext);
  const ids = new Set(legs.flatMap(({ segment, waypoints }) =>
    [segment.startLocationId, segment.endLocationId, ...waypoints.flatMap(point => point.locationId ?? [])]));
  const points = [...ids].flatMap(id => {
    const geometry = index.places.get(id)?.geometry;
    return geometry?.type === "Point" ? [geometry.coordinates] : geometry?.coordinates[0] ?? [];
  }).filter(inLocationMap);
  return <div className="map-journey-focus-help">
    <p className="map-location-alt">{points.length ? "لا يظهر خط لهذه الرحلة في العرض الحالي."
      : "لا تتوفر لهذه الرحلة مواقع معروفة قابلة للعرض على الخريطة."}</p>
    {points.length > 0 && <button className="map-action" type="button" disabled={!mapFocus?.ready}
      onClick={() => mapFocus?.requestFocus({ kind: "locations", playback, points })}>
      ملاءمة المواقع المعروفة على الخريطة
    </button>}
  </div>;
});
