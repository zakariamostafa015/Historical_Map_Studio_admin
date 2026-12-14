import { useState } from "react";
import { historicalDateText } from "../domain/history-presentation";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { EditorSection } from "./editor-section";
import { newRecordMetadata } from "./location-draft";
import { RelatedRecordButton } from "./record-reference";
import { ClaimChoices, ReferenceField, TextField } from "./workbench-fields";

type EventRelation = StudioRecord<"event-relations">;

export function EventRelationFields({ eventId, rows, dataset, onChange, onUpgrade }: {
  eventId: string; rows: EventRelation[]; dataset: StudioDataset;
  onChange: (rows: EventRelation[]) => void; onUpgrade: () => void;
}) {
  const [added, setAdded] = useState("");
  const options = dataset.collections.events.filter(event => event.id !== eventId).map(event => ({
    id: event.id, label: `${event.title.ar} · ${historicalDateText(event.date)}`, search: event.title.en,
  }));
  const incoming = (dataset.collections["event-relations"] ?? []).filter(row => row.toEventId === eventId);
  return <EditorSection title="روابط الأحداث" fields="fromEventId toEventId originalText"
    missing={rows.flatMap(row => [row.toEventId ? "" : "الحدث المشار إليه", row.citationIds.length ? "" : "استشهاد الرابط"])}
    optional={rows.length || incoming.length ? undefined : "لا توجد روابط مسجّلة"}>
    {dataset.schemaVersion < 5 ? <>
      <p className="admin-note">رقِّ المسودة إلى الإصدار 5 لتحرير روابط الأحداث.</p>
      <button type="button" className="admin-button" onClick={onUpgrade}>فتح استيراد روابط الأحداث والترقية</button>
    </> : <>
      {rows.map(row => {
        const target = options.find(option => option.id === row.toEventId);
        const update = (fields: Partial<EventRelation>) => onChange(rows.map(item => item.id === row.id ? { ...item, ...fields } : item));
        return <details key={row.id} className="admin-change admin-detail-group" data-studio-record={row.id}
          data-studio-related={`event-relations:${row.id}`} open={added === row.id || undefined}>
          <summary><bdi>{target?.label ?? "رابط حدث جديد"}</bdi></summary>
          <div className="admin-stack">
            <div data-studio-field="fromEventId toEventId">
              <ReferenceField collection="events" label="الحدث المشار إليه" options={options} value={row.toEventId}
                onChange={toEventId => update({ toEventId })} />
            </div>
            <div data-studio-field="originalText"><TextField label="لفظ المصدر" area value={row.originalText}
              onChange={value => update({ originalText: value.trim() ? value : undefined })} /></div>
            <div data-studio-field="citationIds"><ClaimChoices dataset={dataset} label="استشهادات رابط الحدث" ids={row.citationIds}
              onChange={citationIds => update({ citationIds })} /></div>
            <p className="admin-note">معرّف الرابط <bdi dir="ltr">{row.id}</bdi></p>
            <button type="button" className="admin-button" onClick={() => onChange(rows.filter(item => item.id !== row.id))}>
              إزالة رابط الحدث
            </button>
          </div>
        </details>;
      })}
      <button type="button" className="admin-button" disabled={!options.length} onClick={() => {
        const metadata = newRecordMetadata("event-relation-" + crypto.randomUUID());
        setAdded(metadata.id);
        onChange([...rows, { ...metadata, fromEventId: eventId, toEventId: "", citationIds: [] }]);
      }}>إضافة رابط حدث</button>
      {!!incoming.length && <section className="admin-stack"><h4>روابط من أحداث أخرى</h4><ul>
        {incoming.map(row => <li key={row.id}>
          <RelatedRecordButton collection="event-relations" id={row.id}>
            <bdi>{options.find(option => option.id === row.fromEventId)?.label ?? row.fromEventId}</bdi>
          </RelatedRecordButton>
        </li>)}
      </ul></section>}
    </>}
  </EditorSection>;
}
