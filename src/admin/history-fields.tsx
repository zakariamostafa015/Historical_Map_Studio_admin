import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { convertedOverlap, eventPeriods, historicalDateIssue, eventTimeIssueText } from "../domain/event-time";
import { discoveryPeriods } from "../domain/historical-period";
import { categoryNames, historicalDateText, timelineYearText } from "../domain/history-presentation";
import { newRecordMetadata, unknownDate } from "./location-draft";
import { locationOptions, RelatedRecordButton } from "./record-reference";
import { EditorSection } from "./editor-section";
import { BiographyEditor } from "./biography-editor";
import type { BiographyPassage } from "../shared/character-profile";
import { FamilyClaimFields } from "./family-claim-fields";
import { EventRelationFields } from "./event-relation-fields";
import type { RelationshipClaim } from "../domain/genealogy";
import { ClaimChoices, ConfidenceField, LocalizedFields, MediaChoices, OptionsField,
  ReferenceField, RelationFields, SourceDate, TextField } from "./workbench-fields";

type Character = StudioRecord<"characters">;
type EventRecord = StudioRecord<"events">;
export type CharacterDraft = { collection: "characters"; record: Character; associations: StudioRecord<"person-locations">[];
  familyClaims: RelationshipClaim[] };
export type EventDraft = { collection: "events"; record: EventRecord;
  participants: StudioRecord<"event-participants">[]; locations: StudioRecord<"event-locations">[];
  related: StudioRecord<"event-relations">[] };

export function CharacterFields({ draft, dataset, onChange, onUpgrade, onPreview }: {
  draft: CharacterDraft; dataset: StudioDataset; onChange: (draft: CharacterDraft) => void; onUpgrade: () => void;
  onPreview: (passage: BiographyPassage, opener: HTMLButtonElement) => void;
}) {
  const { record, associations } = draft;
  const update = (values: Partial<Character>) => onChange({ ...draft, record: { ...record, ...values } });
  const locations = locationOptions(dataset);
  return <>
    <EditorSection title="الهوية والأسماء" fields="name aliases citationIds" initial
      missing={[record.name.ar.trim() ? "" : "اسم الشخصية"]} complete={record.name.en ? "الاسم متاح باللغتين" : undefined} optional="الاسم بالإنجليزية">
    <LocalizedFields label="الاسم" value={record.name} onChange={name => update({ name })} />
    <fieldset className="admin-stack">
      <legend>الأسماء البديلة</legend>
      {record.aliases.map((alias, index) => <div className="admin-stack" key={index} data-studio-index={index}>
        <LocalizedFields label={"الاسم البديل " + (index + 1)} value={alias}
          onChange={name => update({ aliases: record.aliases.map((row, i) => i === index ? name : row) })} />
        <button type="button" className="admin-button" onClick={() =>
          update({ aliases: record.aliases.filter((_, i) => i !== index) })}>إزالة الاسم البديل</button>
      </div>)}
      <button type="button" className="admin-button" onClick={() => update({ aliases: [...record.aliases, { ar: "" }] })}>إضافة اسم بديل</button>
    </fieldset>
    <ClaimChoices dataset={dataset} label="استشهادات هوية الشخصية" ids={record.citationIds} onChange={citationIds => update({ citationIds })} />
    </EditorSection>
    <EditorSection title="الملف والسيرة المنسّقة" fields="profile" optional="السيرة وتاريخا الميلاد والوفاة">
      {dataset.schemaVersion >= 3 ? <BiographyEditor profile={record.profile} dataset={dataset} onPreview={onPreview} onChange={profile => update({ profile })} />
        : <><p className="admin-note">رقِّ المسودة إلى الإصدار 3 لتحرير السيرة المنسّقة وتاريخي الميلاد والوفاة.</p>
          <button type="button" className="admin-button" onClick={onUpgrade}>فتح الاستيراد والترقية</button></>}
    </EditorSection>
    <EditorSection title="السيرة والأدلة" fields="biography biographyUrl biographyCitationIds mediaIds"
      optional="السيرة والرابط والوسائط" complete={record.biography?.ar ? "أضيف نص السيرة" : undefined}>
    <LocalizedFields label="نبذة السيرة" value={record.biography} area optional
      onChange={biography => update({ biography: biography.ar || biography.en ? biography : undefined })} />
    <TextField label="رابط السيرة" ltr url value={record.biographyUrl} onChange={url => update({ biographyUrl: url || undefined })} />
    <ClaimChoices dataset={dataset} label="استشهادات السيرة" required={!!(record.biography || record.biographyUrl)} ids={record.biographyCitationIds}
      onChange={biographyCitationIds => update({ biographyCitationIds })} />
    <MediaChoices dataset={dataset} value={record.mediaIds} onChange={mediaIds => update({ mediaIds })} />
    </EditorSection>
    <EditorSection title="ارتباطات المواقع" fields="locationId role" optional="لا توجد ارتباطات"
      complete={associations.length ? "ارتباطات المواقع (" + associations.length + ")" : undefined}>
    <RelationFields<StudioRecord<"person-locations">> collection="person-locations" title="ارتباطات الشخصية بالمواقع" addLabel="إضافة ارتباط بموقع" rows={associations} dataset={dataset}
      onChange={associations => onChange({ ...draft, associations })}
      create={() => ({ ...newRecordMetadata("person-location-" + crypto.randomUUID()), personId: record.id, locationId: "",
        role: "", date: unknownDate, confidence: "unknown", citationIds: [] })}>
      {(row, updateRow) => <>
        <ReferenceField collection="locations" label="الموقع" options={locations} value={row.locationId} onChange={locationId => updateRow({ locationId })} />
        <SourceDate draftKey={row.id} label="تاريخ ارتباط الشخصية بالموقع" value={row.date} onChange={date => updateRow({ date })} />
        <ConfidenceField value={row.confidence} onChange={confidence => updateRow({ confidence })} />
      </>}
    </RelationFields>
    </EditorSection>
    <FamilyClaimFields personId={record.id} claims={draft.familyClaims} dataset={dataset}
      onChange={familyClaims => onChange({ ...draft, familyClaims })} onUpgrade={onUpgrade} />
    <EditorSection title="الأحداث والرحلات المرتبطة" fields="eventId routeId" optional="تعرض الروابط من سجلات الأحداث والرحلات">
      {dataset.collections.events.filter(event => dataset.collections["event-participants"].some(row => row.eventId === event.id && row.personId === record.id))
        .map(event => <RelatedRecordButton key={event.id} collection="events" id={event.id}><bdi>{event.title.ar}</bdi></RelatedRecordButton>)}
      {dataset.collections.routes.filter(route => route.personId === record.id)
        .map(route => <RelatedRecordButton key={route.id} collection="routes" id={route.id}><bdi>{route.title.ar}</bdi></RelatedRecordButton>)}
      <p className="admin-note">عدّل المشاركة في محرر الحدث أو الرحلة.</p>
    </EditorSection>
    <EditorSection title="معرّف المستكشف واللون" fields="explorerId color"
      missing={[record.color.trim() ? "" : "لون الشخصية"]} optional="معرّف الربط بالمستكشف">
      <TextField label="معرّف الشخصية في المستكشف" ltr value={record.explorerId} onChange={id => update({ explorerId: id || undefined })} />
      <TextField label="لون الشخصية" ltr value={record.color} required onChange={color => update({ color })} />
    </EditorSection>
  </>;
}

export function EventFields({ draft, dataset, onChange, onUpgrade }: {
  draft: EventDraft; dataset: StudioDataset; onChange: (draft: EventDraft) => void; onUpgrade: () => void;
}) {
  const { record, participants, locations } = draft;
  const update = (values: Partial<EventRecord>) => onChange({ ...draft, record: { ...record, ...values } });
  const people = dataset.collections.characters.map(row => ({ id: row.id, label: row.name.ar,
    search: [row.name.en, ...row.aliases.flatMap(alias => [alias.ar, alias.en])].filter(Boolean).join(" ") }));
  const sites = dataset.collections.locations.map(row => ({ id: row.id, label: row.name.ar }));
  const periods = dataset.collections.regions.map(row => ({ id: row.id,
    label: [row.name.ar, row.era?.ar, historicalDateText(row.validDuring)].filter(Boolean).join(" · "),
    search: [row.name.en, row.era?.en, ...row.alternateNames.flatMap(alias => [alias.name.ar, alias.name.en])].filter(Boolean).join(" ") }));
  const narrative = record.narrative ?? [];
  return <>
    <EditorSection title="بيانات الحدث" fields="title category confidence" initial
      missing={[record.title.ar.trim() ? "" : "عنوان الحدث"]} optional={record.title.en ? undefined : "العنوان بالإنجليزية"}>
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
    </EditorSection>
    <EditorSection title="التاريخ التاريخي" fields="date citationIds" complete={historicalDateText(record.date)}
      missing={[historicalDateIssue(record.date) ? eventTimeIssueText[historicalDateIssue(record.date)!] : ""]}>
    <SourceDate label="تاريخ الحدث في المصدر" value={record.date} onChange={date => update({ date })} />
    {(() => {
      const issue = historicalDateIssue(record.date);
      const periods = eventPeriods(record.date);
      const overlap = convertedOverlap(record.date);
      return <>
        {issue && <p role="alert" className="admin-field-error" data-event-date-issue={issue}>{eventTimeIssueText[issue]}</p>}
        <p className="admin-note" role="status">أثر مرشّح الزمن: {record.date.kind === "unknown"
          ? "يظهر الحدث في مجموعة «سجلات غير مؤرخة» ولا يدخل لقطة سنة أو تدرّجًا تاريخيًا."
          : <>يظهر في حقب {periods.length
              ? periods.map(id => discoveryPeriods.find(period => period.id === id)?.label).join("، ")
              : "لا حقبة من الحقب الست"}؛ في لقطة السنة يظهر في سنواته فقط، وفي التدرّج التاريخي يبقى ظاهرًا بعدها بوصفه سابقًا.
            {overlap && <> التداخل التقريبي في التقويم الآخر: <bdi>{timelineYearText({ calendar: overlap.calendar, year: overlap.first })}</bdi>
              {overlap.last !== overlap.first && <> – <bdi>{timelineYearText({ calendar: overlap.calendar, year: overlap.last })}</bdi></>}.</>}
          </>}
        </p>
      </>;
    })()}
    <ClaimChoices dataset={dataset} label="استشهادات الحدث وتاريخه" ids={record.citationIds} onChange={citationIds => update({ citationIds })} />
    <p className="admin-note">مواضع الاستشهاد (الصفحة أو القسم أو الرواية) تُحرَّر في سجل الاستشهاد نفسه وتظهر للزائر مع الرابط.</p>
    </EditorSection>
    <EditorSection title="المواقع وفترات الأقاليم" fields="regionIds" optional="ربط فترة إقليمية">
    <OptionsField collection="regions" label="فترات الأقاليم المرتبطة" options={periods} value={record.regionIds ?? []}
      onChange={regionIds => update({ regionIds })} empty="لا توجد أقاليم لاختيارها." />
    </EditorSection>
    <EditorSection title="السرد والأدلة" fields="summary summaryCitationIds detail detailCitationIds narrative mediaIds"
      missing={[record.summary.ar.trim() ? "" : "ملخص الحدث"]} optional="التفاصيل وأقسام السرد والوسائط">
    <LocalizedFields label="الملخص" value={record.summary} area onChange={summary => update({ summary })} />
    <ClaimChoices dataset={dataset} label="استشهادات الملخص" ids={record.summaryCitationIds} onChange={summaryCitationIds => update({ summaryCitationIds })} />
    {!record.detail && <button type="button" className="admin-button" onClick={() => update({ detail: { ar: "" } })}>إضافة تفاصيل نصية</button>}
    {record.detail && <fieldset className="admin-stack">
      <legend>التفاصيل النصية</legend>
      <LocalizedFields label="التفاصيل" value={record.detail} area optional
        onChange={detail => update({ detail })} />
      <ClaimChoices dataset={dataset} label="استشهادات التفاصيل" ids={record.detailCitationIds}
        onChange={detailCitationIds => update({ detailCitationIds })} />
      <button type="button" className="admin-button" onClick={() => update({ detail: undefined })}>إزالة التفاصيل النصية</button>
    </fieldset>}
    <fieldset className="admin-stack">
      <legend>أقسام السرد</legend>
      {narrative.length > 0 && <p className="admin-note">ضع كل فقرة أو بند في سطر. للصياغة استخدم <bdi dir="ltr"># title, **bold**, *emphasis*, - item, [label](https://example.com)</bdi>.</p>}
      {narrative.map((entry, index) => {
        function change(values: Partial<typeof entry>) {
          update({ narrative: narrative.map(section => section.id === entry.id ? { ...section, ...values } : section) });
        }
        return <fieldset key={entry.id} data-studio-index={index} className="admin-stack admin-detail-group">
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
    <p className="admin-note">الصورة التوضيحية لا تظهر للزائر إلا بسجل وسائط موثّق الحقوق والإسناد؛ عند غيابها يبقى الحدث نصيًا بلا صورة مخترعة.</p>
    </EditorSection>
    <EditorSection title="المشاركون" fields="personId role"
      missing={participants.some(row => !row.personId || !row.role) ? ["اسم المشارك ودوره"] : []}
      optional="لا يوجد مشاركون مرتبطون" complete={participants.length ? "المشاركون (" + participants.length + ")" : undefined}>
    <RelationFields collection="event-participants" title="مشاركو الحدث" addLabel="إضافة مشارك" rows={participants} dataset={dataset}
      onChange={participants => onChange({ ...draft, participants })}
      create={() => ({ ...newRecordMetadata("participant-" + crypto.randomUUID()), eventId: record.id, personId: "", role: "", citationIds: [] })}>
      {(row, updateRow) => <ReferenceField collection="characters" label="الشخصية" options={people} value={row.personId} onChange={personId => updateRow({ personId })} />}
    </RelationFields>
    </EditorSection>
    <EditorSection title="مواقع الحدث" fields="locationId role" optional="لا توجد مواقع مرتبطة"
      missing={locations.some(row => !row.locationId || !row.role) ? ["الموقع ودوره في الحدث"] : []}
      complete={locations.length ? "المواقع (" + locations.length + ")" : undefined}>
    <RelationFields<StudioRecord<"event-locations">> collection="event-locations" title="مواقع الحدث" addLabel="إضافة موقع للحدث" rows={locations} dataset={dataset}
      onChange={locations => onChange({ ...draft, locations })}
      create={() => ({ ...newRecordMetadata("event-location-" + crypto.randomUUID()), eventId: record.id, locationId: "", role: "",
        confidence: "unknown", citationIds: [] })}>
      {(row, updateRow) => <>
        <ReferenceField collection="locations" label="الموقع" options={sites} value={row.locationId} onChange={locationId => updateRow({ locationId })} />
        <ConfidenceField value={row.confidence} onChange={confidence => updateRow({ confidence })} />
      </>}
    </RelationFields>
    </EditorSection>
    <EventRelationFields eventId={record.id} rows={draft.related} dataset={dataset}
      onChange={related => onChange({ ...draft, related })} onUpgrade={onUpgrade} />
  </>;
}
