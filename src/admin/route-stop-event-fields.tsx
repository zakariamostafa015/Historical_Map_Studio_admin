import { useState } from "react";
import { documentedRouteStops, stopAnchorKey, type StopEvent } from "../domain/route-stop-events";
import { routeIndex } from "../domain/routes";
import type { StudioDataset } from "../domain/studio-data";
import { EditorSection } from "./editor-section";
import { RelatedRecordButton } from "./record-reference";
import { assembleRoute, newStopEvent, type RouteForm } from "./route-form";
import { ClaimChoices, ReferenceField } from "./workbench-fields";

const stopLabels = { start: "بداية المرحلة", end: "نهاية المرحلة", waypoint: "محطة داخل المرحلة" };

export function RouteStopEventFields({ dataset, form, onChange, onUpgrade, related, disabled }: {
  dataset: StudioDataset; form: RouteForm; onChange: (form: RouteForm) => void; onUpgrade: () => void;
  related?: string; disabled: boolean;
}) {
  const [added, setAdded] = useState<string>();
  const index = routeIndex(assembleRoute(dataset, form).collections);
  const stops = documentedRouteStops({ ...form.route, segmentIds: form.legs.map(leg => leg.record.id) }, index);
  const events = dataset.collections.events;
  const firstStop = stops[0]?.anchor;
  const title = "أحداث محطات الرحلة";

  function update(link: StopEvent) {
    onChange({ ...form, stopLinks: form.stopLinks.map(row => row.id === link.id ? link : row) });
  }

  return <EditorSection title={title} fields="segmentId locationId waypointId stopKind eventId citationIds"
    optional="ربط حدث بمحطة موثّقة" complete={form.stopLinks.length ? `${title} (${form.stopLinks.length})` : undefined}>
    {dataset.schemaVersion < 6 ? <>
      <p className="admin-note">يتطلب ربط الأحداث بمحطات موثّقة ترقية المسودة إلى الإصدار 6.</p>
      <button type="button" className="admin-button" onClick={onUpgrade}>فتح الاستيراد والترقية</button>
    </> : <fieldset className="admin-stack" disabled={disabled}>
      <legend>{title}</legend>
      <p className="admin-note">اختر محطة موثّقة وأرفق مرجعًا يثبت وقوع الحدث فيها. يمكن ربط الحدث بالرحلة أعلاه إذا بقي موقعه غير مؤكد.</p>
      {form.stopLinks.map(link => {
        const key = stopAnchorKey(link);
        const current = stops.find(({ anchor }) => stopAnchorKey(anchor) === key);
        const event = events.find(row => row.id === link.eventId);
        return <details className="admin-change admin-detail-group" key={link.id} data-studio-record={link.id}
          data-studio-related={`route-stop-event-links:${link.id}`} open={added === link.id || related === `route-stop-event-links:${link.id}` || undefined}>
          <summary><bdi>{event?.title.ar ?? "ارتباط محطة جديد"}</bdi> · <bdi>{index.places.get(link.locationId)?.name.ar}</bdi></summary>
          <label className="admin-field" data-studio-field="segmentId locationId waypointId stopKind">المحطة الموثّقة
            <select value={current ? key : ""} onChange={event => {
              const chosen = stops.find(({ anchor }) => stopAnchorKey(anchor) === event.target.value);
              if (!chosen) return;
              const next = { ...link, ...chosen.anchor };
              if (chosen.anchor.stopKind !== "waypoint") Reflect.deleteProperty(next, "waypointId");
              update(next);
            }}>
              {!current && <option value="" disabled>اختر محطة بديلة أو أزل الارتباط</option>}
              {stops.map(({ anchor, legNumber }) => <option key={stopAnchorKey(anchor)} value={stopAnchorKey(anchor)}>
                {index.places.get(anchor.locationId)?.name.ar} · المرحلة {legNumber} · {stopLabels[anchor.stopKind]}
              </option>)}
            </select>
          </label>
          {!current && <p className="admin-field-error" role="status">تغيّرت المحطة أو لم تعد موثّقة في هذه الرحلة.</p>}
          <div data-studio-field="eventId"><ReferenceField collection="events" label="حدث المحطة" value={link.eventId}
            options={events.filter(row => row.id === link.eventId || !form.stopLinks.some(other => other.eventId === row.id))
              .map(row => ({ id: row.id, label: row.title.ar, search: row.title.en }))} onChange={eventId => update({ ...link, eventId })} /></div>
          <div data-studio-field="citationIds"><ClaimChoices dataset={dataset} label="استشهادات ارتباط الحدث بالمحطة"
            ids={link.citationIds} onChange={citationIds => update({ ...link, citationIds })} /></div>
          <button type="button" className="admin-button" onClick={() => onChange({ ...form,
            stopLinks: form.stopLinks.filter(row => row.id !== link.id) })}>إزالة ارتباط حدث المحطة</button>
        </details>;
      })}
      {!firstStop && <p className="admin-note">أضف محطة موثّقة واستشهادها أولًا.</p>}
      <button type="button" className="admin-button" disabled={!firstStop || !events.length} onClick={() => {
        if (!firstStop) return;
        const link = newStopEvent(form, firstStop);
        setAdded(link.id);
        onChange({ ...form, stopLinks: [...form.stopLinks, link] });
      }}>ربط حدث بمحطة</button>
    </fieldset>}
  </EditorSection>;
}

export function EventStopLinks({ dataset, eventId }: { dataset: StudioDataset; eventId: string }) {
  const rows = dataset.collections;
  const links = rows["route-stop-event-links"]?.filter(link => link.eventId === eventId) ?? [];
  if (!links.length) return null;
  return <EditorSection title="ارتباطات الحدث بمحطات الرحلات" fields="eventId">
    <ul className="admin-stack">{links.map(link => <li key={link.id}>
      <RelatedRecordButton collection="route-stop-event-links" id={link.id}>
        <bdi>{rows.routes.find(route => route.id === link.routeId)?.title.ar}</bdi> · <bdi>{rows.locations.find(place => place.id === link.locationId)?.name.ar}</bdi>
      </RelatedRecordButton>
    </li>)}</ul>
  </EditorSection>;
}
