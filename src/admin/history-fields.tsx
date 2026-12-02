import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { categoryNames, historicalDateText } from "../domain/history-presentation";
import { newRecordMetadata, unknownDate } from "./location-draft";
import { EditorSection } from "./editor-section";
import { ClaimChoices, ConfidenceField, LocalizedFields, MediaChoices, OptionsField,
  ReferenceField, RelationFields, SourceDate, TextField } from "./workbench-fields";

type Character = StudioRecord<"characters">;
type EventRecord = StudioRecord<"events">;
export type CharacterDraft = { collection: "characters"; record: Character; associations: StudioRecord<"person-locations">[] };
export type EventDraft = { collection: "events"; record: EventRecord;
  participants: StudioRecord<"event-participants">[]; locations: StudioRecord<"event-locations">[] };

export function CharacterFields({ draft, dataset, onChange }: {
  draft: CharacterDraft; dataset: StudioDataset; onChange: (draft: CharacterDraft) => void;
}) {
  const { record, associations } = draft;
  const update = (values: Partial<Character>) => onChange({ ...draft, record: { ...record, ...values } });
  const locations = dataset.collections.locations.map(row => ({ id: row.id, label: row.name.ar }));
  return <>
    <EditorSection title="هوية الشخصية" fields="name explorerId color aliases citationIds">
    <LocalizedFields label="الاسم" value={record.name} onChange={name => update({ name })} />
    <div className="admin-style-fields">
      <TextField label="معرّف الشخصية في المستكشف" ltr value={record.explorerId} onChange={id => update({ explorerId: id || undefined })} />
      <TextField label="لون الشخصية" ltr value={record.color} required onChange={color => update({ color })} />
    </div>
    <fieldset className="admin-stack">
      <legend>الأسماء البديلة</legend>
      {record.aliases.map((alias, index) => <div className="admin-stack" key={index}>
        <LocalizedFields label={"الاسم البديل " + (index + 1)} value={alias}
          onChange={name => update({ aliases: record.aliases.map((row, i) => i === index ? name : row) })} />
        <button type="button" className="admin-button" onClick={() =>
          update({ aliases: record.aliases.filter((_, i) => i !== index) })}>إزالة الاسم البديل</button>
      </div>)}
      <button type="button" className="admin-button" onClick={() => update({ aliases: [...record.aliases, { ar: "" }] })}>إضافة اسم بديل</button>
    </fieldset>
    <ClaimChoices dataset={dataset} label="استشهادات هوية الشخصية" ids={record.citationIds} onChange={citationIds => update({ citationIds })} />
    </EditorSection>
    <EditorSection title="السيرة والأدلة" fields="biography biographyUrl biographyCitationIds mediaIds">
    <LocalizedFields label="نبذة السيرة" value={record.biography} area optional
      onChange={biography => update({ biography: biography.ar || biography.en ? biography : undefined })} />
    <TextField label="رابط السيرة" ltr url value={record.biographyUrl} onChange={url => update({ biographyUrl: url || undefined })} />
    <ClaimChoices dataset={dataset} label="استشهادات السيرة" ids={record.biographyCitationIds}
      onChange={biographyCitationIds => update({ biographyCitationIds })} />
    <MediaChoices dataset={dataset} value={record.mediaIds} onChange={mediaIds => update({ mediaIds })} />
    </EditorSection>
    <EditorSection title="ارتباطات المواقع" fields="locationId role">
    <RelationFields<StudioRecord<"person-locations">> collection="person-locations" title="ارتباطات الشخصية بالمواقع" addLabel="إضافة ارتباط بموقع" rows={associations} dataset={dataset}
      onChange={associations => onChange({ ...draft, associations })}
      create={() => ({ ...newRecordMetadata("person-location-" + crypto.randomUUID()), personId: record.id, locationId: "",
        role: "", date: unknownDate, confidence: "unknown", citationIds: [] })}>
      {(row, updateRow) => <>
        <ReferenceField label="الموقع" options={locations} value={row.locationId} onChange={locationId => updateRow({ locationId })} />
        <SourceDate value={row.date} onChange={date => updateRow({ date })} />
        <ConfidenceField value={row.confidence} onChange={confidence => updateRow({ confidence })} />
      </>}
    </RelationFields>
    </EditorSection>
  </>;
}

export function EventFields({ draft, dataset, onChange }: {
  draft: EventDraft; dataset: StudioDataset; onChange: (draft: EventDraft) => void;
}) {
  const { record, participants, locations } = draft;
  const update = (values: Partial<EventRecord>) => onChange({ ...draft, record: { ...record, ...values } });
  const people = dataset.collections.characters.map(row => ({ id: row.id, label: row.name.ar }));
  const sites = dataset.collections.locations.map(row => ({ id: row.id, label: row.name.ar }));
  const periods = dataset.collections.regions.map(row => ({ id: row.id,
    label: [row.name.ar, row.era?.ar, historicalDateText(row.validDuring)].filter(Boolean).join(" · ") }));
  const narrative = record.narrative ?? [];
  return <>
    <EditorSection title="هوية الحدث وتاريخه" fields="title category confidence regionIds citationIds">
    <LocalizedFields label="العنوان" value={record.title} onChange={title => update({ title })} />
    <div className="admin-style-fields">
      <label className="admin-field">الفئة
        <select value={record.category} onChange={event => update({ category: event.target.value })}>
          {!Object.hasOwn(categoryNames, record.category) && <option value={record.category}>{record.category}</option>}
          {Object.entries(categoryNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <ConfidenceField value={record.confidence} onChange={confidence => update({ confidence })} />
    </div>
    <SourceDate value={record.date} onChange={date => update({ date })} />
    <OptionsField label="فترات الأقاليم المرتبطة" options={periods} value={record.regionIds ?? []}
      onChange={regionIds => update({ regionIds })} empty="لا توجد أقاليم لاختيارها." />
    <ClaimChoices dataset={dataset} label="استشهادات الحدث وتاريخه" ids={record.citationIds} onChange={citationIds => update({ citationIds })} />
    </EditorSection>
    <EditorSection title="السرد والأدلة" fields="summary summaryCitationIds detail detailCitationIds narrative mediaIds">
    <LocalizedFields label="الملخص" value={record.summary} area onChange={summary => update({ summary })} />
    <ClaimChoices dataset={dataset} label="استشهادات الملخص" ids={record.summaryCitationIds} onChange={summaryCitationIds => update({ summaryCitationIds })} />
    {record.detail && <fieldset className="admin-stack">
      <legend>التفاصيل النصية</legend>
      <LocalizedFields label="التفاصيل" value={record.detail} area optional
        onChange={detail => update({ detail: detail.ar || detail.en ? detail : undefined })} />
      <ClaimChoices dataset={dataset} label="استشهادات التفاصيل" ids={record.detailCitationIds}
        onChange={detailCitationIds => update({ detailCitationIds })} />
    </fieldset>}
    <fieldset className="admin-stack">
      <legend>أقسام السرد</legend>
      {narrative.length > 0 && <p className="admin-note">ضع كل فقرة أو بند في سطر. للصياغة استخدم <bdi dir="ltr"># title, **bold**, *emphasis*, - item, [label](https://example.com)</bdi>.</p>}
      {narrative.map((entry, index) => {
        function change(values: Partial<typeof entry>) {
          update({ narrative: narrative.map(section => section.id === entry.id ? { ...section, ...values } : section) });
        }
        return <fieldset key={entry.id} className="admin-stack admin-detail-group">
          <legend>قسم السرد {index + 1}</legend>
          <LocalizedFields label="عنوان القسم" value={entry.heading} optional
            onChange={heading => change({ heading: heading.ar || heading.en ? heading : undefined })} />
          <LocalizedFields label="نص القسم" value={entry.body} area onChange={body => change({ body })} />
          <ClaimChoices dataset={dataset} label="استشهادات القسم" ids={entry.citationIds} onChange={citationIds => change({ citationIds })} />
          <button type="button" className="admin-button" onClick={() =>
            update({ narrative: narrative.filter(section => section.id !== entry.id) })}>إزالة القسم</button>
        </fieldset>;
      })}
      <button type="button" className="admin-button" onClick={() => update({ narrative: [...narrative,
        { id: "section-" + crypto.randomUUID(), body: { ar: "" }, citationIds: [] }] })}>إضافة قسم سرد</button>
    </fieldset>
    <MediaChoices dataset={dataset} value={record.mediaIds} onChange={mediaIds => update({ mediaIds })} />
    </EditorSection>
    <EditorSection title="المشاركون والمواقع" fields="personId locationId role">
    <RelationFields collection="event-participants" title="مشاركو الحدث" addLabel="إضافة مشارك" rows={participants} dataset={dataset}
      onChange={participants => onChange({ ...draft, participants })}
      create={() => ({ ...newRecordMetadata("participant-" + crypto.randomUUID()), eventId: record.id, personId: "", role: "", citationIds: [] })}>
      {(row, updateRow) => <ReferenceField label="الشخصية" options={people} value={row.personId} onChange={personId => updateRow({ personId })} />}
    </RelationFields>
    <RelationFields<StudioRecord<"event-locations">> collection="event-locations" title="مواقع الحدث" addLabel="إضافة موقع للحدث" rows={locations} dataset={dataset}
      onChange={locations => onChange({ ...draft, locations })}
      create={() => ({ ...newRecordMetadata("event-location-" + crypto.randomUUID()), eventId: record.id, locationId: "", role: "",
        confidence: "unknown", citationIds: [] })}>
      {(row, updateRow) => <>
        <ReferenceField label="الموقع" options={sites} value={row.locationId} onChange={locationId => updateRow({ locationId })} />
        <ConfidenceField value={row.confidence} onChange={confidence => updateRow({ confidence })} />
      </>}
    </RelationFields>
    </EditorSection>
  </>;
}
