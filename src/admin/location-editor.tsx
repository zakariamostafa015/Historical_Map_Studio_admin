import { useMemo, useState } from "react";
import { Star } from "lucide-react";
import { canonicalJson } from "../domain/data-transfer";
import { previewLocationMerge } from "../domain/dataset-maintenance";
import type { Position } from "../domain/data-values";
import type { StudioDataset } from "../domain/studio-data";
import { locationAccuracy, locationConfidence } from "../map/location-presentation";
import { normalizePlaceName, placeCategories, type PlaceCandidate } from "../services/places/search";
import { StudioDataError } from "../services/studio/data-error";
import { EditorSection, EditorSections, revealInvalidField } from "./editor-section";
import { ValidatedText } from "./editor-fields";
import { LocationDateFields } from "./location-date";
import { newRecordMetadata, findLocationDuplicates, locationMergeReferences, unknownDate, type Location, type LocationEvidence, type LocationSourceDraft } from "./location-draft";
import { CitationChoices, LocationSourceFields } from "./location-evidence";
import { acceptModernReference, emptyModernReference, formGeometry, materializeLocation, setManualModernPoint, type LocationForm, type MapTarget } from "./location-form";
import { LocationAreaFields, LocationPointFields } from "./location-geometry";
import { LocationReferenceSearch } from "./location-reference";
import { LocationStyleFields } from "./location-style-editor";
import { AdminHistoryPreview } from "./history-preview";
import { homeMediaRights, publicMediaUrl } from "../domain/home-curation";
import { useEditorLinks } from "./editor-view";
import { RelatedRecordButton } from "./record-reference";
import { LocationSymbol } from "../map/location-symbol";
import type { AdminDraft } from "./use-admin-draft";

export type LocationPreview = { geometry: NonNullable<Location["geometry"]>; kind: "historical" | "modern" | "uncertainty" };

const emptyProvenance = { description: "", citationIds: [] };

function LocationDuplicates({ dataset, form, state, onReview }: {
  dataset: StudioDataset; form: LocationForm; state: AdminDraft; onReview: () => void;
}) {
  const [preview, setPreview] = useState<{ id: string; base: StudioDataset; result: ReturnType<typeof previewLocationMerge> }>();
  const geometry = formGeometry(form);
  const location = { ...form.record, geometry };
  const matches = findLocationDuplicates(dataset, location, form.aliases);
  const canMerge = state.reviewEnabled && !form.dirty && dataset.collections.locations.some(row => row.id === location.id);
  if (!matches.length) return null;
  return (
    <details className="admin-change">
      <summary>مواقع متشابهة ({matches.length})</summary>
      <p className="admin-note">افحص الأسماء والموقع والمراجع قبل اعتماد أي دمج.</p>
      {matches.slice(0, 25).map(({ record, sameName, nearby }) => {
        const result = preview?.id === record.id && preview.base === dataset ? preview.result : undefined;
        return (
        <details key={record.id} className="admin-change">
          <summary>معاينة دمج مع {record.name.ar}</summary>
          <p>{[sameName && "اسم مشترك", nearby && "نقطتان متقاربتان من الفئة نفسها"].filter(Boolean).join(" · ")}</p>
          <div className="admin-comparison">
            <div><h4>الموقع الذي سيبقى</h4><bdi>{location.name.ar}</bdi></div>
            <div><h4>الموقع المقترح دمجه</h4><bdi>{record.name.ar}</bdi></div>
          </div>
          <details className="admin-change">
            <summary>بيانات الموقعين الدقيقة</summary>
            <p>الموقع الذي سيبقى</p><pre dir="ltr">{canonicalJson(location)}</pre>
            <p>الموقع المقترح دمجه</p><pre dir="ltr">{canonicalJson(record)}</pre>
          </details>
          <h4>المراجع المرتبطة بالموقعين</h4>
          <ul>{locationMergeReferences(dataset, record.id, location.id).map(({ collection, id }) => (
            <li key={`${collection}:${id}`}><bdi dir="ltr">{collection} / {id}</bdi></li>
          ))}</ul>
          <div className="admin-stack">
            <button type="button" className="admin-button" disabled={!canMerge}
              onClick={() => setPreview({ id: record.id, base: dataset, result: previewLocationMerge(dataset, location.id, record.id) })}>
              معاينة الدمج مع الاحتفاظ بالموقع الحالي
            </button>
            {result?.ok === false && <div role="status"><p>تعذّر الدمج بسبب تعارض في الروابط أو الهندسة.</p>
              <ul>{result.issues.map(({ collection, recordId, code, path }) => <li key={[collection, recordId, code, ...path].join("/")}>
                <bdi dir="ltr">{[collection, recordId, ...path].join(" / ")}</bdi>
              </li>)}</ul>
            </div>}
            {preview?.id === record.id && !result && <p role="status">تغيّرت نسخة العمل. أعد معاينة الدمج.</p>}
            {result?.ok && <>
              <p>التأكيد ينقل الروابط إلى <bdi>{location.name.ar}</bdi> ويزيل السجل الآخر من نسخة العمل.
                تبقى المسودة <bdi>{state.confirmed?.revision}</bdi> محفوظة حتى تختار الحفظ.</p>
              <ul>{result.changes.map(({ collection, id, after }) => <li key={`${collection}/${id}`}>
                {after ? "تعديل الرابط" : "إزالة السجل"} · <bdi dir="ltr">{collection} / {id}</bdi>
              </li>)}</ul>
              <button type="button" className="admin-button" disabled={!canMerge} onClick={() => {
                if (window.confirm(`هل تؤكد دمج «${record.name.ar}» في «${location.name.ar}» في نسخة العمل؟ تبقى المسودة ${state.confirmed?.revision} محفوظة حتى تختار الحفظ.`) &&
                    state.stageLocation(result.dataset)) onReview();
              }}>تأكيد الدمج وإضافته إلى التغييرات</button>
            </>}
          </div>
        </details>
      ); })}
    </details>
  );
}

export function LocationEditor({ form, dataset, base, state, onChange, onReview, onMap, onPreview, onMapPreview, onCancel, favorite, onFavorite }: {
  form: LocationForm; dataset: StudioDataset; base?: StudioDataset; state: AdminDraft; onChange: (form: LocationForm) => void;
  onReview: () => void; onMap: (target: MapTarget) => void; onPreview: (preview: LocationPreview) => void;
  onCancel: () => void; favorite?: boolean; onFavorite?: () => void;
  onMapPreview?: () => void;
}) {
  const [error, setError] = useState("");
  const [relatedEvent, setRelatedEvent] = useState("");
  const [relatedPerson, setRelatedPerson] = useState("");
  const editorLinks = useEditorLinks();
  const { record } = form;
  const modern = record.modernReference ?? emptyModernReference;
  const provenance = record.coordinateProvenance ?? emptyProvenance;
  const citations = useMemo(() => Array.from(new Map([...dataset.collections.citations,
    ...form.evidence.map(entry => entry.citation)].map(citation => [citation.id, citation])).values()), [dataset, form.evidence]);
  const historicalCitations = citations.filter(citation => !citation.sourceId.startsWith("gazetteer-"));
  const sources = useMemo(() => Array.from(new Map([...dataset.collections.sources,
    ...form.evidence.flatMap(entry => entry.source ?? [])].map(source => [source.id, source])).values()), [dataset, form.evidence]);
  const query = normalizePlaceName(record.name.ar);
  const aliasSuggestions = query.length < 2 ? [] : dataset.collections["location-names"].filter(alias =>
    alias.locationId !== record.id && alias.citationIds.length && normalizePlaceName(alias.name).startsWith(query) &&
    !form.aliases.some(row => row.name === alias.name && row.language === alias.language)).slice(0, 5);
  const eventLinks = dataset.collections["event-locations"].filter(link => link.locationId === record.id);
  const personLinks = dataset.collections["person-locations"].filter(link => link.locationId === record.id);

  function update(recordChanges: Partial<Location>) {
    onChange({ ...form, record: { ...record, ...recordChanges }, dirty: true });
  }

  function addEvidence(evidence: LocationEvidence, sourceDraft: LocationSourceDraft) {
    const next = { ...record };
    const { target } = sourceDraft;
    const id = evidence.citation.id;
    if (target === "location") next.citationIds = [...record.citationIds, id];
    if (target === "history") next.coordinateProvenance = { ...provenance, citationIds: [...provenance.citationIds, id] };
    if (target === "modern") next.modernReference = { ...modern, citationIds: [...modern.citationIds, id] };
    onChange({ ...form, record: next, sourceDraft, evidence: [...form.evidence, evidence], modernEnabled: form.modernEnabled || target === "modern", dirty: true });
  }

  function previewCandidate(candidate: PlaceCandidate) {
    onChange({ ...form, candidate });
    onPreview({ kind: "modern", geometry: { type: "Point", coordinates: candidate.position } });
  }

  function previewPoint(kind: "historical" | "modern", coordinates: Position) {
    onPreview({ kind, geometry: { type: "Point", coordinates } });
  }

  function review() {
    try {
      const next = materializeLocation(base ?? dataset, form);
      if (state.stageLocation(next, base)) { setError(""); onReview(); }
    } catch (error) {
      if (error instanceof StudioDataError) { setError(""); state.reportError(error); }
      else setError(error instanceof Error ? error.message : "تعذّرت مراجعة الموقع.");
    }
  }

  return (
    <form className="admin-stack" data-studio-record={record.id} onInvalidCapture={revealInvalidField} onSubmit={event => { event.preventDefault(); review(); }}>
      <div className="admin-record-heading">
        <h3 dir="auto">{record.name.ar.trim() || "موقع جديد"}</h3>
        {onFavorite && <button type="button" className="admin-icon-button" aria-label="المفضلة" aria-pressed={favorite} onClick={onFavorite}>
          <Star fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
        </button>}
      </div>
      <fieldset className="admin-stack" disabled={state.busy || !!state.conflict}>
        <legend>تحرير الموقع</legend>
        <EditorSections>
        <EditorSection title="الاسم والفئة" fields="name featureType" initial
          missing={[record.name.ar.trim() ? "" : "الاسم بالعربية"]} optional={record.name.en ? undefined : "الاسم بالإنجليزية"}
          complete={record.name.en ? "الاسم والفئة محددان" : undefined}>
        <ValidatedText label="اسم الموقع بالعربية" language="ar" value={record.name.ar} required
          onChange={ar => update({ name: { ...record.name, ar } })} />
        <ValidatedText label="اسم الموقع بالإنجليزية" language="en" value={record.name.en ?? ""}
          onChange={en => update({ name: { ar: record.name.ar, en: en.trim() ? en : undefined } })} />
        <label className="admin-field">فئة الموقع
          <select value={record.featureType} onChange={event => update({ featureType: event.target.value })}>
            {Object.entries(placeCategories).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            {!Object.hasOwn(placeCategories, record.featureType) && <option value={record.featureType}>{record.featureType}</option>}
          </select>
        </label>
        <div className="admin-atlas-marker"><LocationSymbol category={record.featureType} />
          <p className="admin-note">أيقونة الفئة. اختر شكل إطار العلامة من إعدادات المظهر.</p></div>
        </EditorSection>
        <EditorSection title="المرجع الحديث" fields="modernReference"
          missing={form.modernEnabled ? [modern.name.ar.trim() ? "" : "اسم المرجع"] : undefined}
          optional={form.modernEnabled ? undefined : "يمكن حفظ مرجع معاصر مستقل"}
          complete={form.modernEnabled && modern.name.ar.trim() ? modern.name.ar : undefined}>
        <LocationReferenceSearch candidate={form.candidate} onPreview={previewCandidate}
          onConfirm={candidate => onChange({ ...acceptModernReference(form, candidate), candidate: undefined })} />
        <div className="admin-stack">
            <label className="admin-checkbox"><input type="checkbox" checked={form.modernEnabled}
              onChange={event => onChange({ ...form, modernEnabled: event.target.checked, dirty: true })} /> حفظ مرجع حديث</label>
            {form.modernEnabled && <>
              <p className="admin-note">يحفظ المرجع الحديث في حقل مستقل عن الموضع التاريخي.</p>
              <ValidatedText label="اسم المرجع الحديث بالعربية" language="ar" value={modern.name.ar}
                onChange={ar => update({ modernReference: { ...modern, name: { ...modern.name, ar } } })} />
              <ValidatedText label="اسم المرجع الحديث بالإنجليزية" language="en" value={modern.name.en ?? ""}
                onChange={en => update({ modernReference: { ...modern, name: { ...modern.name, en: en.trim() ? en : undefined } } })} />
              <LocationPointFields label="النقطة المرجعية الحديثة" value={form.modernPoint} onMap={() => onMap("modern")}
                onChange={point => onChange(setManualModernPoint(form, point))} onPreview={point => previewPoint("modern", point)} />
              <CitationChoices dataset={dataset} sources={sources} label="استشهادات المرجع الحديث" citations={citations} value={modern.citationIds}
                onChange={citationIds => update({ modernReference: { ...modern, citationIds } })} />
            </>}
          </div>
        </EditorSection>
        <EditorSection title="الموضع التاريخي" fields="geometry coordinateProvenance accuracy uncertaintyRadiusMeters uncertaintyArea"
          missing={form.shape === "unknown" ? [] : [formGeometry(form) ? "" : form.shape === "point" ? "الإحداثيات" : "حدود المساحة",
            provenance.description.trim() ? "" : "مصدر الإحداثيات",
            record.accuracy !== "unknown" || record.geometry ? "" : "دقة الموضع"]}
          complete={form.shape === "unknown" ? "الموضع غير معروف" : form.shape === "point" ? "نقطة تاريخية" : "مساحة تاريخية"}>
        <fieldset className="admin-stack" data-studio-field="geometry">
          <legend>الموضع التاريخي</legend>
          <label className="admin-field">نوع الهندسة التاريخية
            <select value={form.shape} onChange={event => onChange({ ...form, shape: event.target.value as LocationForm["shape"], dirty: true })}>
              <option value="unknown">موضع غير معروف</option><option value="point">نقطة</option><option value="area">مضلع</option>
            </select>
          </label>
          {form.shape === "point" && <LocationPointFields label="النقطة التاريخية" value={form.point} onMap={() => onMap("point")}
            onPreview={point => previewPoint("historical", point)} onChange={point => onChange({ ...form, point, dirty: true })} />}
          {form.shape === "area" && <LocationAreaFields label="المساحة التاريخية" target="area" form={form} onChange={onChange}
            onMap={onMap} onPreview={geometry => onPreview({ kind: "historical", geometry })} />}
          <div className="admin-style-fields">
            <label className="admin-field">دقة الموضع
              <select value={form.shape === "unknown" ? "unknown" : record.accuracy} disabled={form.shape === "unknown"}
                onChange={event => update({ accuracy: event.target.value as Location["accuracy"] })}>
                {Object.entries(locationAccuracy).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="admin-field">درجة التوثيق
              <select value={record.confidence} onChange={event => update({ confidence: event.target.value as Location["confidence"] })}>
                {Object.entries(locationConfidence).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          {form.shape !== "unknown" && <div className="admin-stack" data-studio-field="coordinateProvenance">
            <label className="admin-field">مصدر الإحداثيات التاريخية
              <textarea rows={2} dir="auto" value={provenance.description} onChange={event => update({
                coordinateProvenance: { ...provenance, description: event.target.value },
              })} />
            </label>
            <CitationChoices dataset={dataset} sources={sources} label="استشهادات الإحداثيات التاريخية" citations={historicalCitations} value={provenance.citationIds}
              onChange={citationIds => update({ coordinateProvenance: { ...provenance, citationIds } })} />
          </div>}
          <details className="admin-change">
            <summary>مساحة عدم اليقين</summary>
            <div className="admin-stack">
              {(form.shape === "point" || form.radius) && <label className="admin-field">نصف قطر عدم اليقين بالأمتار
                <input dir="ltr" inputMode="decimal" value={form.radius} onChange={event => onChange({ ...form, radius: event.target.value, dirty: true })} />
              </label>}
              <LocationAreaFields label="مساحة عدم اليقين" target="uncertainty" form={form} onChange={onChange} onMap={onMap}
                onPreview={geometry => onPreview({ kind: "uncertainty", geometry })} />
            </div>
          </details>
        </fieldset>
        </EditorSection>
        <EditorSection title="المظهر والإعدادات المتقدمة" fields="appearance id" optional="المظهر والمعرّف الثابت">
          <LocationStyleFields category={record.featureType} value={record.appearance}
            styles={dataset.collections.settings[0]?.locationAppearance} onChange={appearance => update({ appearance })} />
        <details className="admin-change"><summary>المعرّف الثابت</summary><bdi dir="ltr">{record.id}</bdi></details>
        </EditorSection>
        <EditorSection title="الأسماء البديلة والفترة والملاحظات" fields="validDuring notes"
          optional="الأسماء والفترة والملاحظات" complete={form.aliases.length ? `الأسماء المرتبطة (${form.aliases.length})` : undefined}>
          <div className="admin-stack">
            <LocationDateFields label="فترة استخدام الموقع" field="validDuring" optional value={record.validDuring} onChange={validDuring => update({ validDuring })} />
            {form.aliases.map((alias, index) => {
              const changeAlias = (changes: Partial<typeof alias>) => onChange({ ...form, dirty: true,
                aliases: form.aliases.map(row => row.id === alias.id ? { ...row, ...changes } : row) });
              return <fieldset key={alias.id} className="admin-stack admin-change" data-studio-record={alias.id} data-studio-related={"location-names:" + alias.id}>
                <legend>اسم بديل {index + 1}</legend>
                <label className="admin-field">الاسم البديل<input data-studio-field="name" value={alias.name} dir="auto" onChange={event => changeAlias({ name: event.target.value })} /></label>
                <div className="admin-style-fields">
                  <label className="admin-field">رمز اللغة<input data-studio-field="language" value={alias.language} dir="ltr" onChange={event => changeAlias({ language: event.target.value })} /></label>
                  <label className="admin-field">رمز نظام الكتابة<input data-studio-field="script" value={alias.script} dir="ltr" onChange={event => changeAlias({ script: event.target.value })} /></label>
                </div>
                <LocationDateFields draftKey={alias.id} label="فترة استخدام الاسم" value={alias.validDuring} onChange={validDuring => changeAlias({ validDuring: validDuring ?? unknownDate })} />
                <CitationChoices dataset={dataset} sources={sources} label="استشهادات الاسم" citations={historicalCitations} value={alias.citationIds}
                  onChange={citationIds => changeAlias({ citationIds })} />
                <button type="button" className="admin-button" onClick={() => onChange({ ...form, dirty: true,
                  aliases: form.aliases.filter(row => row.id !== alias.id) })}>إزالة الاسم البديل من المسودة</button>
              </fieldset>;
            })}
            <button type="button" className="admin-button" onClick={() => onChange({ ...form, dirty: true, aliases: [...form.aliases, {
              ...newRecordMetadata(`location-name-${crypto.randomUUID()}`), locationId: record.id, name: "", language: "ar",
              script: "Arab", validDuring: unknownDate, citationIds: [],
            }] })}>إضافة اسم بديل</button>
            {aliasSuggestions.length > 0 && <div className="admin-stack">
              <p>أسماء موثقة مشابهة</p>
              {aliasSuggestions.map(alias => <button key={alias.id} type="button" className="admin-button" onClick={() => onChange({
                ...form, dirty: true, aliases: [...form.aliases, { ...alias, ...newRecordMetadata(`location-name-${crypto.randomUUID()}`), locationId: record.id }],
              })}>{alias.name}</button>)}
            </div>}
            <label className="admin-field">ملاحظات بالعربية<textarea rows={2} value={record.notes?.ar ?? ""} onChange={event => update({
              notes: event.target.value.trim() || record.notes?.en ? { ...record.notes, ar: event.target.value } : undefined,
            })} /></label>
            <label className="admin-field">ملاحظات بالإنجليزية<textarea rows={2} dir="ltr" value={record.notes?.en ?? ""} onChange={event => update({
              notes: event.target.value.trim() || record.notes?.ar ? { ar: record.notes?.ar ?? "", en: event.target.value.trim() ? event.target.value : undefined } : undefined,
            })} /></label>
          </div>
        </EditorSection>
        <EditorSection title="الأحداث والشخصيات المرتبطة" fields="related-records"
          complete={eventLinks.length + personLinks.length ? `الارتباطات (${eventLinks.length + personLinks.length})` : "يمكن إضافة ارتباط موثّق"}>
          {eventLinks.map(link => <RelatedRecordButton key={link.id} collection="event-locations" id={link.id}>
            {dataset.collections.events.find(event => event.id === link.eventId)?.title.ar ?? link.eventId}
          </RelatedRecordButton>)}
          {personLinks.map(link => <RelatedRecordButton key={link.id} collection="person-locations" id={link.id}>
            {dataset.collections.characters.find(person => person.id === link.personId)?.name.ar ?? link.personId}
          </RelatedRecordButton>)}
          {editorLinks && <details className="admin-change">
            <summary>إدارة ارتباط جديد</summary>
            <p className="admin-note">افتح السجل المالك وأضف ارتباط الموقع ودوره وشاهده.</p>
            <label className="admin-field">الحدث المالك
              <select value={relatedEvent} onChange={event => setRelatedEvent(event.target.value)}>
                <option value="">اختر حدثًا</option>
                {dataset.collections.events.map(event => <option key={event.id} value={event.id}>{event.title.ar}</option>)}
              </select>
            </label>
            <RelatedRecordButton collection="events" id={relatedEvent}>فتح محرر الحدث</RelatedRecordButton>
            <label className="admin-field">الشخصية المالكة
              <select value={relatedPerson} onChange={event => setRelatedPerson(event.target.value)}>
                <option value="">اختر شخصية</option>
                {dataset.collections.characters.map(person => <option key={person.id} value={person.id}>{person.name.ar}</option>)}
              </select>
            </label>
            <RelatedRecordButton collection="characters" id={relatedPerson}>فتح محرر الشخصية</RelatedRecordButton>
          </details>}
        </EditorSection>
        <EditorSection title="الأدلة والوسائط" fields="citationIds mediaIds"
          complete={record.citationIds.length ? `الاستشهادات المرفقة (${record.citationIds.length})` : "لم يُرفق دليل وصف الموقع"}>
        <CitationChoices dataset={dataset} sources={sources} label="استشهادات وصف الموقع" citations={historicalCitations} value={record.citationIds}
          onChange={citationIds => update({ citationIds })} />
        <LocationSourceFields sources={sources} onAdd={addEvidence} draft={form.sourceDraft}
          onChange={sourceDraft => onChange({ ...form, sourceDraft })} />
        <details className="admin-change">
          <summary>الوسائط المرتبطة ({record.mediaIds?.length ?? 0})</summary>
          {dataset.collections.media.length ? dataset.collections.media.map(media => {
            const linked = !!record.mediaIds?.includes(media.id);
            const rights = homeMediaRights(dataset, media.id);
            const publicLink = media.allowPublicLink && media.editorialStatus !== "rejected" && publicMediaUrl(media.url);
            return <div className="admin-atlas-media" key={media.id}>
              <label className="admin-checkbox"><input type="checkbox" checked={linked}
                onChange={event => update({ mediaIds: event.target.checked ? [...(record.mediaIds ?? []), media.id] : record.mediaIds?.filter(id => id !== media.id) })} />
                {media.title.ar}</label>
              <p className="admin-note">{rights ? "عرض مصوّر في مختارات الأطلس مع الإسناد" : publicLink ?
                "الإحالة الخارجية متاحة مع رمز بديل" : "العرض العام غير متاح؛ يظهر الرمز البديل"}</p>
              {linked && <>
                <p dir="auto">{media.attribution} · {media.rights}</p>
                <p dir="auto">{media.restrictions}</p>
                <RelatedRecordButton collection="media" id={media.id}>تحرير حقوق الوسيط</RelatedRecordButton>
              </>}
            </div>;
          }) : <p className="admin-note">لا توجد وسائط في مساحة العمل.</p>}
        </details>
        </EditorSection>
        </EditorSections>
        <LocationDuplicates dataset={dataset} form={form} state={state} onReview={onReview} />
      </fieldset>
      <AdminHistoryPreview subject="locations" id={record.id} confirmed={state.confirmed} published={state.published}
        working={() => {
          try { return materializeLocation(dataset, form); }
          catch { return undefined; }
        }} />
      {error && <p className="admin-field-error" role="alert">{error}</p>}
      <div className="admin-actions admin-primary-actions">
        <button type="submit" className="admin-button admin-primary" disabled={!form.dirty || state.busy || !!state.conflict}>مراجعة وحفظ الموقع</button>
        {onMapPreview && <button type="button" className="admin-button" onClick={onMapPreview}>عرض معاينة الخريطة</button>}
        <button type="button" className="admin-button" onClick={onCancel}>{form.dirty ? "تجاهل تعديلات الموقع" : "إغلاق محرر الموقع"}</button>
      </div>
    </form>
  );
}
