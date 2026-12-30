import type { ReactNode } from "react";
import type { HistoricalDate } from "../domain/data-values";
import type { HistoricalCalendar, HistoricalYear } from "../domain/historical-year";
import { placeHistory, relatedEventClaims, type HistoryLinks } from "../domain/history-links";
import { confidenceNames, historicalDateText, roleLabels } from "../domain/history-presentation";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { timelineTiming, type TimelineMode } from "../domain/timeline";
import { HistoricalEvidence } from "./historical-evidence";

export type HistoryPeriod = { calendar: HistoricalCalendar; mode: TimelineMode; year?: HistoricalYear };
export type HistoryRecordLink = (collection: "characters" | "events" | "locations" | "regions", id: string, label: string, contextId?: string) => ReactNode;

export function HistoryPeriodStatus({ date, period }: { date: HistoricalDate; period: HistoryPeriod }) {
  const timing = timelineTiming(date, period.year, period.mode, period.calendar);
  if (!timing) return <small>خارج الفترة الحالية</small>;
  if (timing.time === "undated") return <small>غير مؤرّخ</small>;
  if (timing.time === "overview") return null;
  return <small>{timing.time === "current" ? "ضمن السنة المحددة" : "قبل السنة المحددة"}
    {timing.estimated && " · مطابقة تقريبية في التقويم الآخر"}</small>;
}

export function EventRelationList({ eventId, dataset, links, period, link }: {
  eventId: string; dataset: StudioDataset; links: HistoryLinks; period: HistoryPeriod; link: HistoryRecordLink;
}) {
  const groups = Map.groupBy(relatedEventClaims(links, eventId), row => row.fromEventId === eventId ? row.toEventId : row.fromEventId);
  const rows = [...groups].flatMap(([id, claims]) => {
    const event = links.events.get(id);
    return event ? [{ event, claims }] : [];
  });
  if (!rows.length) return null;
  return <section><h3>الأحداث المرتبطة</h3><ul className="map-history-list">
    {rows.map(({ event, claims }) => <li key={event.id}>
      {link("events", event.id, event.title.ar)}
      <p><bdi>{historicalDateText(event.date)}</bdi> <HistoryPeriodStatus date={event.date} period={period} /></p>
      {claims.map(row => <details className="map-history-claims" key={row.id}>
        <summary>{row.fromEventId === eventId ? "استشهادات الرابط إلى هذا الحدث" : "استشهادات الرابط من هذا الحدث"}</summary>
        {row.originalText && <blockquote dir="auto">{row.originalText}</blockquote>}
        <HistoricalEvidence ids={row.citationIds} dataset={dataset} exact />
      </details>)}
    </li>)}
  </ul></section>;
}

export function EventHistoryConnections({ event, dataset, links, period, link }: {
  event: StudioRecord<"events">; dataset: StudioDataset; links: HistoryLinks; period: HistoryPeriod; link: HistoryRecordLink;
}) {
  const people = links.participantsByEvent.get(event.id) ?? [];
  const places = links.placesByEvent.get(event.id) ?? [];
  const regions = (event.regionIds ?? []).flatMap(id => links.regions.get(id) ?? []);
  return <>
    {!people.length && <section data-event-gap="participants"><h3>المشاركون</h3>
      <p>لا مشاركون موثّقون لهذا الحدث في البيانات بعد؛ تُترك الفجوة ظاهرة ولا تُملأ بتخمين.</p></section>}
    {!!people.length && <section><h3>المشاركون</h3><ul className="map-history-list">{people.map(row => {
      const person = links.people.get(row.personId);
      return person && <li key={row.id}>
        {link("characters", person.id, person.name.ar, row.id)} <bdi>{roleLabels[row.role] ?? row.role}</bdi>
        <details className="map-history-claims"><summary>استشهادات المشاركة</summary>
          <HistoricalEvidence ids={row.citationIds} dataset={dataset} exact />
        </details>
      </li>;
    })}</ul></section>}
    {!places.length && <section data-event-gap="places"><h3>المواقع المرتبطة</h3>
      <p>لا موقع مرتبط بهذا الحدث في البيانات بعد؛ لا يظهر له دبوس على الخريطة.</p></section>}
    {!!places.length && <section><h3>المواقع المرتبطة</h3><ul className="map-history-list">{places.map(row => {
      const place = links.places.get(row.locationId);
      return place && <li key={row.id}>
        {link("locations", place.id, place.name.ar, row.id)} <bdi>{roleLabels[row.role] ?? row.role}</bdi>
        <p>{confidenceNames[row.confidence]}{!place.geometry && " · الموضع غير معروف"}</p>
        <details className="map-history-claims"><summary>استشهادات العلاقة</summary>
          <HistoricalEvidence ids={row.citationIds} dataset={dataset} exact />
        </details>
      </li>;
    })}</ul></section>}
    {!!regions.length && <section><h3>فترات الأقاليم</h3><ul className="map-history-list">{regions.map(region => <li key={region.id}>
      {link("regions", region.id, region.name.ar)}
      <p><bdi>{historicalDateText(region.validDuring)}</bdi> <HistoryPeriodStatus date={region.validDuring} period={{ ...period, mode: "year-snapshot" }} /></p>
    </li>)}</ul></section>}
    <EventRelationList eventId={event.id} dataset={dataset} links={links} period={period} link={link} />
  </>;
}

export function PlaceHistoryList({ placeId, contextEventId, dataset, links, period, link }: {
  placeId: string; contextEventId?: string; dataset: StudioDataset; links: HistoryLinks; period: HistoryPeriod; link: HistoryRecordLink;
}) {
  const { events, periods, stays } = placeHistory(links, placeId, contextEventId);
  if (!(events.length || stays.length)) return <p>لا توجد أحداث أو ارتباطات شخصيات مسجّلة لهذا الموقع.</p>;
  return <>
    {!!periods.length && <section><h3>فترات الأقاليم عبر الأحداث</h3><ul className="map-history-list">
      {periods.map(({ region, events }) => <li key={region.id}>
        {link("regions", region.id, region.name.ar)}
        <p><bdi>{historicalDateText(region.validDuring)}</bdi> <HistoryPeriodStatus date={region.validDuring} period={{ ...period, mode: "year-snapshot" }} /></p>
        <p>مرتبطة بالأحداث {events.map(event => event.title.ar).join("، ")}</p>
      </li>)}
    </ul></section>}
    {!!events.length && <section><h3>الأحداث في هذا الموقع</h3><ul className="map-history-list">
      {events.map(({ event, roles }) => <li key={event.id}>
        {link("events", event.id, event.title.ar)}
        <p><bdi>{historicalDateText(event.date)}</bdi> <HistoryPeriodStatus date={event.date} period={period} /></p>
        {roles.map(row => <details className="map-history-claims" key={row.id}>
          <summary><bdi>{roleLabels[row.role] ?? row.role}</bdi> · {confidenceNames[row.confidence]}</summary>
          <HistoricalEvidence dataset={dataset} ids={row.citationIds} exact />
        </details>)}
      </li>)}
    </ul></section>}
    {!!stays.length && <section><h3>ارتباطات الشخصيات بالموقع</h3><ul className="map-history-list">
      {stays.map(({ stay, person }) => <li key={stay.id}>
        {link("characters", person.id, person.name.ar, stay.id)}
        <p><bdi>{roleLabels[stay.role] ?? stay.role}</bdi> · <bdi>{historicalDateText(stay.date)}</bdi> <HistoryPeriodStatus date={stay.date} period={period} /></p>
        <details className="map-history-claims"><summary>استشهادات الارتباط</summary>
          <HistoricalEvidence dataset={dataset} ids={stay.citationIds} exact />
        </details>
      </li>)}
    </ul></section>}
  </>;
}
