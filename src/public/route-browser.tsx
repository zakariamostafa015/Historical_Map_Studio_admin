import { useDeferredValue, useState } from "react";
import { confidenceNames, historicalDateText } from "../domain/history-presentation";
import { illustrativeRouteWarning, legDisplayConfidence, routeIndex, routeInterpretationNames, routeLegs, travelModeNames, type Route } from "../domain/routes";
import type { StudioDataset } from "../domain/studio-data";
import type { TimelineView } from "../domain/timeline";
import { HistoricalEvidence } from "../shared/historical-evidence";
import type { HistoryNavigation } from "./history-browser";
import { normalizePlaceName } from "../services/places/search";

export function RouteList({ routes, onChoose }: { routes: Route[]; onChoose: HistoryNavigation["onChoose"] }) {
  return <ul className="map-history-list">{routes.map(route => <li key={route.id}>
    <button type="button" className="map-action" onClick={() => onChoose({ collection: "routes", id: route.id })}>
      <bdi>{route.title.ar}</bdi> <small><bdi>{historicalDateText(route.date)}</bdi></small>
    </button>
  </li>)}</ul>;
}

export function RouteDirectory({ dataset, timeline, hasYear, ids, onChoose }: {
  dataset: StudioDataset; timeline: TimelineView; hasYear: boolean; ids?: string[]; onChoose: HistoryNavigation["onChoose"];
}) {
  const [query, setQuery] = useState("");
  const search = useDeferredValue(normalizePlaceName(query));
  const people = new Map(dataset.collections.characters.map(person => [person.id, person.name]));
  const routes = dataset.collections.routes.filter(route => route.visible && (!ids || ids.includes(route.id)));
  const matches = new Set(routes.filter(route => [route.id, route.title.ar, route.title.en, people.get(route.personId)?.ar,
    people.get(route.personId)?.en].some(value => value && normalizePlaceName(value).includes(search))).map(route => route.id));
  const dated = timeline.routes.flatMap(({ record }) => matches.has(record.id) ? [record] : []);
  const undated = timeline.undatedRoutes.flatMap(({ record }) => matches.has(record.id) ? [record] : []);
  return <div className="map-location-list">
    {!!routes.length && <label>البحث في المسارات
      <input type="search" dir="auto" value={query} onChange={event => setQuery(event.target.value)} />
    </label>}
    {dated.length > 0 && <RouteList routes={dated} onChoose={onChoose} />}
    {undated.length > 0 && <section><h3>مسارات غير مؤرخة</h3>
      {hasYear && <p>تظل هذه المسارات متاحة للقراءة خارج نتائج السنة المختارة.</p>}
      <RouteList routes={undated} onChoose={onChoose} />
    </section>}
    {!dated.length && !undated.length && <p>{routes.length ? "لا توجد مسارات تطابق البحث والفترة." : "لا توجد مسارات منشورة."}</p>}
  </div>;
}

export function RouteDetails({ route, dataset, inView, estimated, navigation, onFocus }: {
  route: Route; dataset: StudioDataset; inView: boolean; estimated?: boolean; navigation: HistoryNavigation; onFocus?: () => void;
}) {
  const index = routeIndex(dataset.collections);
  const legs = routeLegs(route, index);
  const person = dataset.collections.characters.find(row => row.id === route.personId);
  const events = new Map(dataset.collections.events.map(event => [event.id, event]));
  const eventLinks = dataset.collections["route-event-links"].filter(link => link.routeId === route.id);
  const stopLinks = (dataset.collections["route-stop-event-links"] ?? []).filter(link => link.routeId === route.id);
  const eventIds = new Set([...eventLinks, ...stopLinks].map(link => link.eventId));
  const regions = dataset.collections.regions.filter(region => route.regionIds?.includes(region.id));
  const alternatives = dataset.collections.routes.filter(row => row.visible &&
    (row.id === route.variantOfRouteId || row.variantOfRouteId === route.id));
  const illustrative = route.interpretation === "illustrative" || route.confidence === "illustrative" ||
    legs.some(leg => legDisplayConfidence(route, leg) === "illustrative");
  const place = (id: string) => {
    const location = index.places.get(id);
    return location ? <button type="button" className="map-action" onClick={() => navigation.onPlace(id)}>
      <bdi>{location.name.ar}</bdi>
    </button> : <bdi>{id}</bdi>;
  };
  return <>
    <p><bdi>{historicalDateText(route.date)}</bdi> · {routeInterpretationNames[route.interpretation]} · {confidenceNames[route.confidence]}</p>
    {estimated && <p>مطابقة السنة تقريبية في التقويم الآخر.</p>}
    {!inView && <p>هذا المسار خارج نتائج الفترة الحالية.</p>}
    {illustrative && <p className="map-route-warning">{illustrativeRouteWarning}</p>}
    {route.movementContext && <p dir="auto">{route.movementContext.ar}</p>}
    {route.explanation && <p dir="auto">{route.explanation.ar}</p>}
    {person && <button type="button" className="map-action" onClick={() => navigation.onChoose({ collection: "characters", id: person.id })}>
      <span className="map-character-color" style={{ backgroundColor: person.color }} aria-hidden="true" /> <bdi>{person.name.ar}</bdi>
    </button>}
    {onFocus && inView && <button type="button" className="map-action" onClick={onFocus}>إظهار المسار على الخريطة</button>}
    <details className="map-history-claims"><summary>استشهادات السياق والتاريخ</summary><HistoricalEvidence ids={route.citationIds} dataset={dataset} /></details>
    <details className="map-history-claims"><summary>استشهادات مشاركة الشخصية</summary>
      <HistoricalEvidence ids={route.participationCitationIds ?? []} dataset={dataset} />
    </details>
    {legs.length > 0 && <section><h3>المحطات ومراحل المسار</h3><ol className="map-history-list">{legs.map(leg => {
      const { segment, record, shared, coordinates } = leg;
      return (
      <li key={segment.id}>
        <div className="map-location-actions">{place(segment.startLocationId)} <span aria-hidden="true">←</span> {place(segment.endLocationId)}</div>
        <p>{coordinates ? confidenceNames[legDisplayConfidence(route, leg)] : "محطات معروفة دون خط مرسوم"}
          {shared && <> · <bdi>{shared.title.ar}</bdi></>}
          {record.travelMode && record.travelMode !== "unknown" && <> · {travelModeNames[record.travelMode]}</>}
        </p>
        {shared && <p>توثيق الأصل {confidenceNames[shared.confidence]} · توثيق استخدامه في الرحلة {confidenceNames[segment.confidence]}</p>}
        {record.explanation && <p dir="auto">{record.explanation.ar}</p>}
        <details className="map-history-claims"><summary>{shared ? "استشهادات استخدام المرحلة المشتركة" : "استشهادات المرحلة"}</summary>
          <HistoricalEvidence ids={segment.citationIds} dataset={dataset} />
        </details>
        {shared && <details className="map-history-claims"><summary>استشهادات المرحلة المشتركة</summary>
          <HistoricalEvidence ids={shared.citationIds} dataset={dataset} />
        </details>}
      </li>);
    })}</ol></section>}
    {eventIds.size > 0 && <section><h3>الأحداث المرتبطة</h3><ul className="map-history-list">{[...eventIds].map(id => {
      const event = events.get(id);
      const journey = eventLinks.find(link => link.eventId === id);
      const stop = stopLinks.find(link => link.eventId === id);
      return event && <li key={id}><button type="button" className="map-action" onClick={() => navigation.onChoose({ collection: "events", id: event.id })}>
        <bdi>{event.title.ar}</bdi>
      </button>{journey && <details className="map-history-claims"><summary>استشهادات العلاقة</summary><HistoricalEvidence ids={journey.citationIds} dataset={dataset} /></details>}
        {stop && <><p>محطة موثّقة · {place(stop.locationId)}</p>
          <details className="map-history-claims"><summary>استشهادات ارتباط الحدث بالمحطة</summary>
            <HistoricalEvidence ids={stop.citationIds} dataset={dataset} /></details></>}
      </li>;
    })}</ul></section>}
    {regions.length > 0 && <section><h3>فترات الأقاليم المرتبطة</h3><ul className="map-history-list">{regions.map(region => <li key={region.id}>
      <button type="button" className="map-action" onClick={() => navigation.onRegion(region.id)}><bdi>{region.name.ar}</bdi>
        {region.era && <> · <bdi>{region.era.ar}</bdi></>}</button>
    </li>)}</ul></section>}
    {alternatives.length > 0 && <section><h3>روايات المسار</h3><RouteList routes={alternatives} onChoose={navigation.onChoose} /></section>}
  </>;
}
