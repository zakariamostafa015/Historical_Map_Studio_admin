import { useMemo } from "react";
import { catalogAudit, periodAudits, periodWalkthroughs, type AuditRef } from "../domain/catalog-audit";
import type { CollectionName, StudioDataset } from "../domain/studio-data";
import { workbenchRecordName } from "../domain/workbench";
import { collectionLabels } from "./record-discovery";

// UX-12 catalog audit inside «اكتمال البيانات»: six-period reconciliation
// and evidence findings over the working dataset. Every row opens the
// responsible editor; gaps are named, never filled with invented data.
export function CatalogAuditPanel({ dataset, onOpen }: {
  dataset: StudioDataset; onOpen: (collection: CollectionName, id: string) => void;
}) {
  const audit = useMemo(() => catalogAudit(dataset), [dataset]);
  const periods = useMemo(() => periodAudits(dataset), [dataset]);
  const walkthroughs = useMemo(() => periodWalkthroughs(dataset), [dataset]);
  const nameOf = (ref: AuditRef) => {
    const record = dataset.collections[ref.collection]?.find(row => row.id === ref.id);
    return record ? workbenchRecordName(record) : ref.id;
  };
  const refList = (rows: AuditRef[]) => rows.length
    ? <ul className="admin-stack">{rows.slice(0, 30).map((ref, index) => <li key={`${ref.collection}/${ref.id}/${index}`}>
        <button className="admin-button" type="button" onClick={() => onOpen(ref.collection, ref.id)}>
          <bdi>{nameOf(ref)}</bdi></button>
        <small> · {collectionLabels[ref.collection]}{ref.detail && <> · <bdi>{ref.detail}</bdi></>}</small>
      </li>)}</ul>
    : <p>لا توجد سجلات في هذه القائمة.</p>;
  const finding = (label: string, rows: AuditRef[], note?: string) =>
    <details className="admin-change" key={label}>
      <summary>{label} ({rows.length.toLocaleString("ar")})</summary>
      {note && <p className="admin-note">{note}</p>}
      {refList(rows)}
    </details>;

  return <section className="admin-stack" data-catalog-audit aria-label="تدقيق الفهرس عبر الحقب الست">
    <h3>تدقيق الفهرس عبر الحقب الست</h3>
    <p className="admin-note" role="status">
      مسارات مرتبطة موثّقة: {audit.linkedPaths.toLocaleString("ar")} · محدّدات دقيقة:{" "}
      {audit.preciseLocatorCount.toLocaleString("ar")} · محدّدات واسعة: {audit.broadLocators.length.toLocaleString("ar")}
      {" "}· سنوات هجرية بلا أحداث (١–٤٠هـ): {audit.emptyHijriYears.length.toLocaleString("ar")}
      {" "}· حالات تحريرية: {audit.editorialStatuses.map(row => `${row.status} ${row.count.toLocaleString("ar")}`).join("، ")}
    </p>
    <p className="admin-note">
      الأعداد التالية روابط موثّقة داخل نسخة العمل، لا مجاميع خام: حدث يقع في سنتين حدّيتين
      يظهر في الحقبتين المتجاورتين. الفجوة المذكورة تعني غياب الرابط أو الدليل في البيانات،
      ولا تُملأ بتخمين؛ افتح السجل من أي قائمة لتصحيحه في محرّره المسؤول.
    </p>
    {periods.map(period => {
      const walk = walkthroughs.find(row => row.period === period.period)!;
      return <details className="admin-change" key={period.period} data-audit-period={period.period}>
        <summary>{period.label} · أحداث {period.eventIds.length.toLocaleString("ar")}
          {" "}· شخصيات {period.peopleIds.length.toLocaleString("ar")}
          {" "}· مواقع {period.placeIds.length.toLocaleString("ar")}
          {" "}· رحلات {period.journeyIds.length.toLocaleString("ar")}</summary>
        <div className="admin-stack">
          <p className="admin-note">
            <bdi>{period.first}–{period.last} م</bdi> · استشهادات {period.citationIds.length.toLocaleString("ar")}
            {" "}· مصادر {period.sourceIds.length.toLocaleString("ar")}
            {" "}· متنازع {period.disputedEventIds.length.toLocaleString("ar")}
            {" "}· تقريبي {period.approximateEventIds.length.toLocaleString("ar")}
            {" "}· وسائط {period.mediaIds.length.toLocaleString("ar")}
          </p>
          {period.journeyIds.length === 0 &&
            <p className="admin-note" data-audit-gap="no-journey">فجوة: لا رحلات موثّقة في هذه الحقبة.</p>}
          {period.eventsWithoutParticipants.length > 0 && <>
            <p className="admin-note" data-audit-gap="no-participants">أحداث بلا مشاركين موثّقين:</p>
            {refList(period.eventsWithoutParticipants.map(id => ({ collection: "events" as const, id })))}
          </>}
          {period.eventsWithoutPlaces.length > 0 && <>
            <p className="admin-note" data-audit-gap="no-place">أحداث بلا موقع مرتبط:</p>
            {refList(period.eventsWithoutPlaces.map(id => ({ collection: "events" as const, id })))}
          </>}
          {period.unlocatedEventIds.length > 0 && <>
            <p className="admin-note" data-audit-gap="unlocated">أحداث مواقعها بلا هندسة (لا دبوس زائف):</p>
            {refList(period.unlocatedEventIds.map(id => ({ collection: "events" as const, id })))}
          </>}
          <p className="admin-note"><strong>مسار من شخصية:</strong>{" "}
            {walk.fromPerson.map(step => step.detail).join(" ← ")}</p>
          <p className="admin-note"><strong>مسار من حدث:</strong>{" "}
            {walk.fromEvent.map(step => step.detail).join(" ← ")}</p>
        </div>
      </details>;
    })}
    <h4>نتائج التدقيق</h4>
    {finding("معرّفات مكررة", audit.duplicateIds)}
    {finding("أسماء عربية مكررة", audit.duplicateNames)}
    {finding("روابط إلى سجلات مفقودة", audit.missingEndpoints)}
    {finding("سجلات بلا استشهاد", audit.uncitedRecords)}
    {finding("استشهادات غير مستخدمة", audit.unusedCitations)}
    {finding("مصادر بلا استشهاد", audit.uncitedSources)}
    {finding("محدّدات واسعة تحتاج تدقيقًا", audit.broadLocators,
      "محدّد قسم أو رابط بلا صفحة أو رقم رواية؛ يبقى كما هو حتى يُتحقق من موضع أدق في الطبعة.")}
    {finding("دقة ظاهرة تتجاوز اليقين المسجل", audit.inventedPrecision,
      "إحداثيات مرجعية حديثة بخانات كثيرة وموضع تاريخي تقريبي، أو تاريخ دقيق بيقين غير مثبت.")}
    {finding("قيود ترخيص وإعادة نشر", audit.licenseRestrictions)}
    {finding("وسائط بلا إسناد أو حقوق", audit.mediaWithoutAttribution)}
    {finding("رحلات بمحطات فقط بلا خط مرسوم", audit.stopsOnlyJourneys,
      `أرجل غير مرسومة: ${audit.undrawnLegs.toLocaleString("ar")}. لا يُرسم مسار مخترع بين المحطات.`)}
    {finding("شخصيات بلا أحداث مرتبطة", audit.peopleWithoutEvents)}
    {finding("شخصيات بلا قرابة موثّقة", audit.peopleWithoutKinship)}
    {finding("شخصيات بلا رحلة", audit.peopleWithoutJourney)}
    {finding("شخصيات بلا ارتباط بموقع", audit.peopleWithoutPlace)}
    {finding("أحداث بلا وسائط", audit.eventsWithoutMedia)}
    {finding("تسميات خاصة أو اختبارية داخل البيانات", audit.privateLabels,
      "سجلات اختبار هندسة لا تُعرض كدليل تاريخي؛ حذفها أو استبدالها قرار مالك منفصل.")}
  </section>;
}
