import { useEffect, useState } from "react";
import type { Area } from "../domain/data-values";
import { writeRouteGeoJson } from "../domain/route-geojson";
import { validateDataset } from "../domain/data-validation";
import { illustrativeRouteWarning, routeIndex, routeInterpretationNames, type Route, type SharedLeg } from "../domain/routes";
import { oceanAreas } from "../domain/route-water";
import type { StudioDataset } from "../domain/studio-data";
import type { StudioSnapshot } from "../services/studio/protocol";
import { HistoricalEvidence } from "../shared/historical-evidence";
import { AdminComparisonPreview } from "./comparison-preview";
import { EditorSections, EditorSection, type RelatedRecordFocus } from "./editor-section";
import { RouteImport } from "./route-import";
import { RouteStopEventFields } from "./route-stop-event-fields";
import { LegFields, moveItem, optionalRouteText } from "./route-leg-fields";
import { assembleRoute, editSharedLeg, forkSegment, linkSharedLeg, mergeSegments, newRouteEvent, newSegment, promoteSegment, reverseRoute,
  reverseSegment, splitSegment, type RouteForm, type RouteMapTarget, type SharedLegForm } from "./route-form";
import { ClaimChoices, ConfidenceField, LocalizedFields, OptionsField, ReferenceField, SourceDate } from "./workbench-fields";

export function RouteEditor({ form, dataset, related, saved, confirmed, published, onChange, onMap, onStage, onReview, onUpgrade, onVariant, onDelete, onFit,
  onUndo, onRedo, disabled, dirty, choice, onChooseLeg }: {
  related?: RelatedRecordFocus;
  choice?: { id: string; related?: string }; onChooseLeg: (choice: { id: string; related?: string }) => void;
  form: RouteForm; dataset: StudioDataset; saved?: StudioDataset; disabled: boolean; dirty: boolean;
  confirmed?: StudioSnapshot; published?: StudioSnapshot;
  onChange: (form: RouteForm) => void; onMap: (target: RouteMapTarget) => void; onStage: () => void;
  onReview: () => void; onUpgrade: () => void;
  onVariant?: () => void; onDelete?: () => void; onFit?: () => void; onUndo?: () => void; onRedo?: () => void;
}) {
  const activeId = choice && choice.related === related?.key ? choice.id : related?.legId;
  const setActiveId = (id: string) => onChooseLeg({ id, related: related?.key });
  const [sharedId, setSharedId] = useState("");
  const [ocean, setOcean] = useState<Area[] | null>();
  const [exportError, setExportError] = useState("");
  const { route, legs } = form;
  const rows = dataset.collections;
  const active = legs.find(leg => leg.record.id === activeId) ?? legs[0];
  const index = active ? legs.indexOf(active) : -1;
  const shared = [...rows["shared-route-legs"].filter(leg => !form.shared.some(item => item.record.id === leg.id)),
    ...form.shared.map(item => item.record)];
  const sharedRecord = active?.record.sharedLegId ? shared.find(item => item.id === active.record.sharedLegId) : undefined;
  const sharedDraft = sharedRecord && form.shared.find(item => item.record.id === sharedRecord.id);
  const sharedView = sharedDraft ?? (sharedRecord && related?.sharedId === sharedRecord.id && active?.record.id === related.legId
    ? editSharedLeg(dataset, sharedRecord) : undefined);
  const illustrative = route.interpretation === "illustrative" || route.confidence === "illustrative";
  const people = rows.characters.map(row => ({ id: row.id, label: row.name.ar,
    search: [row.name.en, ...row.aliases.flatMap(alias => [alias.ar, alias.en])].filter(Boolean).join(" ") }));
  const places = new Map(rows.locations.map(row => [row.id, row.name.ar]));
  const repeated = legs.some((leg, i) => legs.slice(0, i).some(other => other.record.startLocationId === leg.record.startLocationId &&
    other.record.endLocationId === leg.record.endLocationId && other.record.status === leg.record.status));

  useEffect(() => {
    const request = new AbortController();
    void fetch("/maps/route-ocean.geojson", { signal: request.signal }).then(async response => {
      if (!response.ok) throw new Error("Ocean reference unavailable.");
      const areas = oceanAreas(await response.json());
      if (!request.signal.aborted) setOcean(areas);
    }).catch(() => { if (!request.signal.aborted) setOcean(null); });
    return () => request.abort();
  }, []);

  function updateRoute(values: Partial<Route>) { onChange({ ...form, route: { ...route, ...values } }); }
  function updateShared(draft: SharedLegForm) {
    onChange({ ...form, shared: [...form.shared.filter(item => item.record.id !== draft.record.id), draft] });
  }
  function updateLeg(leg: NonNullable<typeof active>) {
    onChange({ ...form, legs: legs.map(item => item.record.id === leg.record.id ? leg : item) });
  }
  function addLeg(leg = newSegment(form)) {
    onChange({ ...form, legs: [...legs, leg] });
    setActiveId(leg.record.id);
  }
  function review(collection: "routes" | "route-segments" | "shared-route-legs", id: string) {
    const record = saved?.collections[collection].find(item => item.id === id);
    if (!record || dirty) return <p className="admin-note">احفظ التعديلات أولًا لاعتماد المراجعة التصورية.</p>;
    return <button type="button" className="admin-button" onClick={onReview}>فتح مراجعة المسارات التصورية</button>;
  }
  function download() {
    setExportError("");
    const checked = validateDataset(assembleRoute(dataset, form));
    if (!checked.ok) { setExportError("أكمل حقول المسار وصحّح هندسة المراحل قبل تنزيلها."); return; }
    const assembled = checked.data;
    const record = assembled.collections.routes.find(row => row.id === route.id);
    const source = record && writeRouteGeoJson(record, routeIndex(assembled.collections));
    if (!source) return;
    const url = URL.createObjectURL(new Blob([source], { type: "application/geo+json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${route.id}.geojson`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function attach(leg: SharedLeg, reverse: boolean) {
    addLeg(linkSharedLeg(newSegment(form), leg, reverse));
    setSharedId("");
  }
  const selectedShared = shared.find(leg => leg.id === sharedId);
  const merge = index >= 0 ? mergeSegments(form, index) : undefined;

  return <div className="admin-stack" data-studio-record={route.id}>
    <h3 dir="auto">{route.title.ar || "محرر المسار"}</h3>
    <EditorSections>
    <EditorSection title="هوية الرحلة وتاريخها" fields="title personId date movementContext" initial
      missing={[route.title.ar.trim() ? "" : "عنوان المسار", route.personId ? "" : "شخصية الرحلة"]} optional="سياق الرحلة">
    <fieldset className="admin-stack" disabled={disabled}>
      <legend>بيانات الرحلة</legend>
      <LocalizedFields label="عنوان المسار" value={route.title} onChange={title => updateRoute({ title })} />
      <ReferenceField collection="characters" label="شخصية المسار" options={people} value={route.personId} onChange={personId => updateRoute({ personId })} />
      <SourceDate label="تاريخ الرحلة في المصدر" value={route.date} onChange={date => updateRoute({ date })} />
      <LocalizedFields label="سياق الرحلة" value={route.movementContext} area onChange={movementContext => updateRoute({ movementContext })} />
    </fieldset>
    </EditorSection>
    <EditorSection title="الأدلة وطريقة العرض" fields="explanation citationIds participationCitationIds sourceIds interpretation confidence"
      complete={route.citationIds.length ? "استشهادات سياق الرحلة (" + route.citationIds.length + ")" : "دليل سياق الرحلة غير مرفق"}>
    <fieldset className="admin-stack" disabled={disabled}>
      <legend>توثيق الرحلة</legend>
      <label className="admin-field">تفسير المسار
        <select value={route.interpretation} onChange={event => updateRoute({ interpretation: event.target.value as Route["interpretation"] })}>
          {Object.entries(routeInterpretationNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <ConfidenceField value={route.confidence} onChange={confidence => updateRoute({ confidence })} />
      <LocalizedFields label="شرح التفسير وملاحظات البحث" value={route.explanation} area optional
        onChange={value => updateRoute({ explanation: optionalRouteText(value) })} />
      {illustrative && <><p className="admin-note map-route-warning">{illustrativeRouteWarning}</p>{review("routes", route.id)}</>}
      <ClaimChoices dataset={dataset} label="استشهادات سياق الرحلة وتاريخها" ids={route.citationIds} onChange={citationIds => updateRoute({ citationIds })} />
      <ClaimChoices dataset={dataset} label="استشهادات مشاركة هذه الشخصية" ids={route.participationCitationIds}
        onChange={participationCitationIds => updateRoute({ participationCitationIds })} />
      <OptionsField collection="sources" label="المصادر المرجعية" options={rows.sources.map(row => ({ id: row.id, label: row.title.ar, search: row.title.en }))}
        value={route.sourceIds} onChange={sourceIds => updateRoute({ sourceIds })} empty="أضف مصدرًا من قسم المصادر والوسائط." />
      <OptionsField collection="regions" label="فترات الأقاليم المرتبطة" options={rows.regions.map(row => ({ id: row.id,
        label: row.name.ar + (row.era ? ` · ${row.era.ar}` : ""), search: row.name.en }))} value={route.regionIds ?? []}
        onChange={regionIds => updateRoute({ regionIds })} empty="أضف فترة من قسم الأقاليم." />
      <label className="admin-checkbox"><input type="checkbox" checked={route.visible} onChange={event => updateRoute({ visible: event.target.checked })} />
        إظهار المسار للزوار عند النشر
      </label>
      <label className="admin-checkbox"><input type="checkbox" checked={route.allowAnimation}
        onChange={event => updateRoute({ allowAnimation: event.target.checked })} />السماح بتشغيل المسار في الخط الزمني</label>
      <div className="admin-note" data-journey-readiness>
        <p>ما يراه الزائر: {route.interpretation === "stops-only"
          ? "محطات مسمّاة وخطوات نصية، دون خط سير أو مؤشر متحرك بين المحطات."
          : route.allowAnimation ? "تتبّع مرسوم من الرؤوس المحفوظة مع مؤشر رمزي وسرعة عرض تعليمية."
          : "المسار مسجّل دون تشغيل متحرك في الخط الزمني."}
          {" "}المراحل: {legs.length} · مرسومة أو مشتركة {legs.filter(leg => leg.record.status !== "undrawn").length}
          {" "}· غير مرسومة {legs.filter(leg => leg.record.status === "undrawn").length}
          {" "}· أحداث محطات مرتبطة {form.stopLinks.length}.</p>
        <p>تمييز المسافر بلونه واسمه
          {rows.characters.find(person => person.id === route.personId) &&
            <> <span className="map-journey-swatch" aria-hidden="true"
              style={{ backgroundColor: rows.characters.find(person => person.id === route.personId)!.color }} />
              <bdi>{rows.characters.find(person => person.id === route.personId)!.name.ar}</bdi></>}
          ؛ يُحرَّر اللون من سجل الشخصية. لا يحمل مخطط البيانات الحالي أيقونة مسافر أو صورة محطة،
          فيظهر البديل النصي بدل اختراع صورة.</p>
      </div>
    </fieldset>
    </EditorSection>
    <EditorSection title="المحطات والمراحل والهندسة" fields="segmentIds geometry startLocationId endLocationId"
      missing={legs.length ? [] : ["محطات الرحلة"]} complete={legs.length ? "مراحل الرحلة (" + legs.length + ")" : undefined}>
    <fieldset className="admin-stack" disabled={disabled}>
      <legend>مراحل المسار</legend>
      {!!legs.length && <p>بداية الرحلة <bdi>{places.get(legs[0].record.startLocationId) ?? "—"}</bdi> · نهاية الرحلة <bdi>{places.get(legs.at(-1)!.record.endLocationId) ?? "—"}</bdi></p>}
      <div className="admin-actions">
        <button type="button" className="admin-button" onClick={() => addLeg()}>إضافة مرحلة</button>
        <button type="button" className="admin-button" disabled={legs.length === 0} onClick={() => onChange(reverseRoute(form))}>عكس اتجاه الرحلة</button>
        <button type="button" className="admin-button" disabled={!onUndo} onClick={onUndo}>تراجع عن تعديل المسار</button>
        <button type="button" className="admin-button" disabled={!onRedo} onClick={onRedo}>إعادة تعديل المسار</button>
        <button type="button" className="admin-button" disabled={!onFit} onClick={onFit}>ملاءمة المسار في الخريطة</button>
      </div>
      {!!shared.length && <details className="admin-change"><summary>إضافة مرحلة مشتركة</summary>
        <ReferenceField label="المرحلة المشتركة" value={sharedId} options={shared.map(item => ({ id: item.id, label: item.title.ar }))} onChange={setSharedId} />
        <div className="admin-actions">
          <button type="button" className="admin-button" disabled={!selectedShared} onClick={() => { if (selectedShared) attach(selectedShared, false); }}>ربط بنفس الاتجاه</button>
          <button type="button" className="admin-button" disabled={!selectedShared} onClick={() => { if (selectedShared) attach(selectedShared, true); }}>ربط بالاتجاه العكسي</button>
        </div>
      </details>}

      {repeated && <p className="admin-note" role="status">تظهر مرحلة مكررة بين المحطتين نفسيهما. راجع الترتيب ومصادر التكرار.</p>}
      {!!legs.length && <ReferenceField label="تحرير مرحلة" value={active?.record.id ?? ""}
        options={legs.map(({ record }, i) => ({ id: record.id, label: `${i + 1}. ${places.get(record.startLocationId) ?? "—"} ← ${places.get(record.endLocationId) ?? "—"} · ${record.status === "shared" ? "مشتركة" : record.status === "undrawn" ? "دون خط" : "مرسومة"}` }))}
        onChange={setActiveId} />}
      {active && <fieldset className="admin-stack admin-detail-group" data-studio-record={active.record.id} data-studio-related={"route-segments:" + active.record.id}
        data-studio-field="geometry startLocationId endLocationId citationIds" key={active.record.id}>
        <legend>المرحلة {index + 1}</legend>
        <div className="admin-actions">
          <button type="button" className="admin-button" disabled={index === 0} onClick={() => onChange({ ...form, legs: moveItem(legs, index, -1) })}>تقديم المرحلة</button>
          <button type="button" className="admin-button" disabled={index === legs.length - 1} onClick={() => onChange({ ...form, legs: moveItem(legs, index, 1) })}>تأخير المرحلة</button>
          <button type="button" className="admin-button" onClick={() => updateLeg(reverseSegment(active))}>عكس المرحلة</button>
          <button type="button" className="admin-button" disabled={!merge} onClick={() => { if (merge) onChange(merge); }}>دمج مع المرحلة التالية</button>
          <button type="button" className="admin-button" onClick={() => onChange({ ...form, legs: legs.filter(item => item !== active) })}>إزالة المرحلة</button>
        </div>
        {sharedRecord ? <>
          <p>المرحلة المشتركة <bdi>{sharedRecord.title.ar}</bdi></p>
          <fieldset className="admin-stack">
            <legend>توثيق استخدام المرحلة في هذه الرحلة</legend>
            <ConfidenceField value={active.record.confidence} onChange={confidence => updateLeg({ ...active, record: { ...active.record, confidence } })} />
          </fieldset>
          {active.record.confidence === "illustrative" && <><p className="admin-note map-route-warning">{illustrativeRouteWarning}</p>
            <LocalizedFields label="ملاحظة الاستخدام التصوري" value={active.record.explanation} optional area
              onChange={value => updateLeg({ ...active, record: { ...active.record, explanation: optionalRouteText(value) } })} />
            {review("route-segments", active.record.id)}
          </>}
          <ClaimChoices dataset={dataset} label="استشهادات استخدام المرحلة في هذه الرحلة" ids={active.record.citationIds}
            onChange={citationIds => updateLeg({ ...active, record: { ...active.record, citationIds } })} />
          <HistoricalEvidence ids={sharedRecord.citationIds} dataset={dataset} />
          <div className="admin-actions">
            {!sharedDraft && <button type="button" className="admin-button" onClick={() => updateShared(editSharedLeg(dataset, sharedRecord))}>تحرير أصل المرحلة المشتركة</button>}
            <button type="button" className="admin-button" disabled={!rows["shared-route-legs"].some(item => item.id === sharedRecord.id)}
              onClick={() => {
                const savedRevision = rows["shared-route-legs"].find(item => item.id === sharedRecord.id)?.revision;
                const fork = forkSegment(active, sharedDraft ?? editSharedLeg(dataset, sharedRecord), savedRevision);
                onChange({ ...form, legs: legs.map(item => item === active ? fork : item),
                  shared: form.shared.filter(item => item.record.id !== sharedRecord.id) });
              }}>فصل المرحلة إلى نسخة مستقلة</button>
          </div>
          {sharedView && <fieldset className="admin-stack admin-detail-group" data-studio-record={sharedView.record.id}
            data-studio-related={"shared-route-legs:" + sharedView.record.id}>
            <legend>أصل المرحلة المشتركة</legend>
            <p>تعديل الأصل يؤثر في الرحلات التي تستخدمه. يُطلب تأكيد التعديل في التغييرات قبل الحفظ.</p>
            <div data-shared-leg-impact>
              <p>معاينة الاتجاهين: بنفس الاتجاه <bdi>{places.get(sharedView.record.startLocationId) ?? "—"}</bdi>
                {" ← "}<bdi>{places.get(sharedView.record.endLocationId) ?? "—"}</bdi>
                {" · بالاتجاه العكسي "}<bdi>{places.get(sharedView.record.endLocationId) ?? "—"}</bdi>
                {" ← "}<bdi>{places.get(sharedView.record.startLocationId) ?? "—"}</bdi>
                {" · "}{sharedView.vertices.length} رأسًا بالترتيب
                {sharedView.record.status === "undrawn" ? " · دون خط مرسوم" : ""}.</p>
              <ul>{rows["route-segments"].filter(segment => segment.sharedLegId === sharedView.record.id)
                .map(segment => {
                  const journey = rows.routes.find(item => item.id === segment.routeId);
                  const traveler = journey && rows.characters.find(person => person.id === journey.personId);
                  return <li key={segment.id}>
                    <bdi>{journey?.title.ar ?? segment.routeId}</bdi>
                    {traveler && <> · <bdi>{traveler.name.ar}</bdi></>}
                    {" · المرحلة "}{segment.sequence + 1}
                    {" · "}{segment.sharedDirection === "reverse" ? "بالاتجاه العكسي" : "بنفس الاتجاه"}
                    {segment.routeId === route.id ? " · الرحلة الحالية" : ""}
                  </li>;
                })}</ul>
              {sharedDraft && JSON.stringify(sharedDraft.record) !== JSON.stringify(rows["shared-route-legs"].find(item => item.id === sharedDraft.record.id)) &&
                <p className="admin-notice" role="status">تنبيه الأثر: تغيّر أصل المرحلة المشتركة في نسخة العمل؛
                  سينعكس التعديل على كل الرحلات المذكورة أعلاه عند الحفظ والمراجعة.</p>}
            </div>
            <LocalizedFields label="اسم المرحلة المشتركة" value={sharedView.record.title}
              onChange={title => updateShared({ ...sharedView, record: { ...sharedView.record, title } })} />
            <LegFields leg={sharedView.record} vertices={sharedView.vertices} dataset={dataset} ocean={ocean} onMap={target => { if (!sharedDraft) updateShared(sharedView); onMap(target); }} lockedStops
              onChange={record => updateShared({ ...sharedView, record })} onVertices={vertices => updateShared({ ...sharedView, vertices })} />
          </fieldset>}
          {sharedRecord.confidence === "illustrative" && sharedRecord.status === "drawn" && review("shared-route-legs", sharedRecord.id)}
        </> : <>
          <LegFields leg={active.record} vertices={active.vertices} dataset={dataset} ocean={ocean} onMap={onMap} illustrativeRoute={illustrative}
            onChange={record => updateLeg({ ...active, record })} onVertices={vertices => updateLeg({ ...active, vertices })}
            onSplit={(vertex, place) => { const split = splitSegment(form, index, vertex, place); if (split) onChange(split); }} />
          {active.record.status === "drawn" && (illustrative || active.record.confidence === "illustrative") && review("route-segments", active.record.id)}
          {active.record.forkedFrom && <p>نسخة مستقلة من <bdi dir="ltr">{active.record.forkedFrom.id}</bdi> · المراجعة {active.record.forkedFrom.revision}</p>}
          <button type="button" className="admin-button" disabled={!active.record.startLocationId || !active.record.endLocationId}
            onClick={() => {
              const origin = promoteSegment(active, { ar: `${places.get(active.record.startLocationId)} ← ${places.get(active.record.endLocationId)}` });
              const next = linkSharedLeg({ ...active, record: { ...active.record, citationIds: [], confidence: "unknown" } }, origin.record);
              onChange({ ...form, shared: [...form.shared, origin], legs: legs.map(item => item === active ? next : item) });
            }}>إتاحة هذه المرحلة لإعادة الاستخدام</button>
        </>}
      </fieldset>}
    </fieldset>
    </EditorSection>
    <EditorSection title="الأحداث المرتبطة" fields="eventId" optional="ربط أحداث بالرحلة"
      complete={form.links.length ? "الأحداث المرتبطة (" + form.links.length + ")" : undefined}>
    <fieldset className="admin-stack" disabled={disabled}>
      <legend>الأحداث المرتبطة</legend>
      {form.links.map(link => {
        const change = (values: Partial<typeof link>) => onChange({ ...form, links: form.links.map(item => item.id === link.id ? { ...item, ...values } : item) });
        return <div key={link.id} className="admin-stack admin-detail-group" data-studio-record={link.id}
          data-studio-related={"route-event-links:" + link.id}>
          <ReferenceField collection="events" label="الحدث" value={link.eventId} options={rows.events.map(event => ({ id: event.id, label: event.title.ar, search: event.title.en }))}
            onChange={eventId => change({ eventId })} />
          <ClaimChoices dataset={dataset} label="استشهادات ارتباط الحدث بالمسار" ids={link.citationIds} onChange={citationIds => change({ citationIds })} />
          <button type="button" className="admin-button" onClick={() => onChange({ ...form, links: form.links.filter(item => item !== link) })}>إزالة ارتباط الحدث</button>
        </div>;
      })}
      <button type="button" className="admin-button" disabled={!rows.events.length}
        onClick={() => onChange({ ...form, links: [...form.links, newRouteEvent(form)] })}>ربط حدث</button>
    </fieldset>
    </EditorSection>
    <RouteStopEventFields dataset={dataset} form={form} onChange={onChange} onUpgrade={onUpgrade} related={related?.key} disabled={disabled} />
<EditorSection title="الروايات البديلة والأدوات المتقدمة" fields="id variantOfRouteId" optional="المعرّف واستيراد الهندسة وتنزيلها">
      <p>المعرّف الثابت <bdi dir="ltr">{route.id}</bdi></p>
      <RouteImport places={rows.locations} onApply={parts => {
        const imported = parts.map(part => newSegment(form, part.start, part.end, part.points));
        onChange({ ...form, legs: [...legs, ...imported] });
        setActiveId(imported[0]?.record.id ?? "");
      }} />
    <div className="admin-actions">
      <button type="button" className="admin-button" disabled={!legs.some(leg => leg.record.status === "drawn" || leg.record.status === "shared")}
        onClick={download}>تنزيل هندسة GeoJSON</button>
      {onVariant && <button type="button" className="admin-button" disabled={disabled} onClick={onVariant}>إنشاء رواية بديلة</button>}
      {onDelete && <button type="button" className="admin-button" disabled={disabled} onClick={onDelete}>إزالة المسار من المسودة</button>}
    </div>
    {exportError && <p role="alert" className="admin-field-error">{exportError}</p>}
    </EditorSection>
    </EditorSections>
    <AdminComparisonPreview working={() => assembleRoute(dataset, form)} confirmed={confirmed} published={published} dirty={dirty}
      initialIds={[route.personId]} />
    <div className="admin-actions admin-primary-actions">
      <button type="button" className="admin-button admin-primary" disabled={disabled} onClick={onStage}>إضافة المسار إلى مراجعة التغييرات</button>
    </div>
  </div>;
}
