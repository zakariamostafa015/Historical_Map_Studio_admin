import { useState } from "react";
import { eventRelationIssues, eventRelationIssueText } from "../domain/event-time";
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
  const sourceTitle = dataset.collections.events.find(event => event.id === eventId)?.title.ar ?? eventId;
  const issues = eventRelationIssues(rows, eventId, new Set(dataset.collections.events.map(event => event.id)));
  return <EditorSection title="روابط الأحداث" fields="fromEventId toEventId originalText"
    missing={rows.flatMap(row => (issues.get(row.id) ?? []).map(issue => eventRelationIssueText[issue]))}
    optional={rows.length || incoming.length ? undefined : "لا توجد روابط مسجّلة"}>
    {dataset.schemaVersion < 5 ? <>
      <p className="admin-note">رقِّ المسودة إلى الإصدار 5 لتحرير روابط الأحداث.</p>
      <button type="button" className="admin-button" onClick={onUpgrade}>فتح استيراد روابط الأحداث والترقية</button>
    </> : <>
      {rows.map(row => {
        const target = options.find(option => option.id === row.toEventId);
        const rowIssues = issues.get(row.id) ?? [];
        const update = (fields: Partial<EventRelation>) => onChange(rows.map(item => item.id === row.id ? { ...item, ...fields } : item));
        return <details key={row.id} className="admin-change admin-detail-group" data-studio-record={row.id}
          data-studio-related={`event-relations:${row.id}`} open={added === row.id || rowIssues.length > 0 || undefined}>
          <summary><bdi>{target?.label ?? "رابط حدث جديد"}</bdi>{rowIssues.length > 0 && " · يحتاج تصحيحًا"}</summary>
          <div className="admin-stack">
            <div data-studio-field="fromEventId toEventId">
              <ReferenceField collection="events" label="الحدث المشار إليه" options={options} value={row.toEventId}
                onChange={toEventId => update({ toEventId })} />
            </div>
            {rowIssues.map(issue => <p key={issue} role="alert" className="admin-field-error"
              data-event-relation-issue={issue}>{eventRelationIssueText[issue]}</p>)}
            {target && !rowIssues.some(issue => issue !== "missing-citation") && <p className="admin-note" role="status">
              معاينة الاتجاه: يظهر في «<bdi>{sourceTitle}</bdi>» رابطًا صادرًا إلى «<bdi>{target.label}</bdi>»،
              ويظهر في الحدث المشار إليه رابطًا واردًا من «<bdi>{sourceTitle}</bdi>».
            </p>}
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
      {!!incoming.length && <section className="admin-stack"><h4>روابط واردة من أحداث أخرى</h4>
        <p className="admin-note">تُحرَّر هذه الروابط من حدثها المصدر؛ تظهر هنا كما يراها الزائر في هذا الحدث.</p><ul>
        {incoming.map(row => <li key={row.id}>
          <RelatedRecordButton collection="event-relations" id={row.id}>
            رابط وارد من <bdi>{options.find(option => option.id === row.fromEventId)?.label ?? row.fromEventId}</bdi>
          </RelatedRecordButton>
        </li>)}
      </ul></section>}
    </>}
  </EditorSection>;
}
