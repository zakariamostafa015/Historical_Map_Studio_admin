import type { TimelineView } from "../domain/timeline";
import type { HistoryNavigation } from "./history-browser";
import { RouteList } from "./route-browser";

export function UndatedTimeline({ view, navigation, hidden }: { view: TimelineView; navigation: HistoryNavigation; hidden: boolean }) {
  const { undatedEvents, undatedRoutes, undatedLocations, undatedRegions } = view;
  if (!(undatedEvents.length || undatedRoutes.length || undatedLocations.length || undatedRegions.length)) return null;
  return <details className="map-location-details map-undated-timeline" hidden={hidden}>
    <summary className="map-action">سجلات غير مؤرخة</summary>
    {undatedEvents.length > 0 && <section><h3>أحداث غير مؤرخة</h3><ul className="map-history-list">
      {undatedEvents.map(({ record }) => <li key={record.id}>
        <button type="button" className="map-action" onClick={() => navigation.onChoose({ collection: "events", id: record.id })}>
          <bdi>{record.title.ar}</bdi>
        </button>
      </li>)}
    </ul></section>}
    {undatedRoutes.length > 0 && <section><h3>مسارات غير مؤرخة</h3>
      <RouteList routes={undatedRoutes.map(entry => entry.record)} onChoose={navigation.onChoose} />
    </section>}
    {undatedLocations.length > 0 && <section><h3>مواقع غير مؤرخة</h3><ul className="map-history-list">
      {undatedLocations.map(record => <li key={record.id}>
        <button type="button" className="map-action" onClick={() => navigation.onPlace(record.id)}><bdi>{record.name.ar}</bdi></button>
      </li>)}
    </ul></section>}
    {undatedRegions.length > 0 && <section><h3>أقاليم غير مؤرخة</h3><ul className="map-history-list">
      {undatedRegions.map(record => <li key={record.id}>
        <button type="button" className="map-action" onClick={() => navigation.onRegion(record.id)}><bdi>{record.name.ar}</bdi></button>
      </li>)}
    </ul></section>}
  </details>;
}
