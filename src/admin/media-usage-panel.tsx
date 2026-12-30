"use client";

import { useMemo, useState } from "react";
import {
  applyMediaReplacement, mediaDisplay, mediaReplacementImpact, mediaUsages,
  type MediaRightsIssue,
} from "../domain/media-usage";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { collectionLabels } from "./record-discovery";
import { RelatedRecordButton } from "./record-reference";

const issueLabels: Record<MediaRightsIssue, string> = {
  rejected: "السجل مرفوض تحريريًا، فلا يظهر للزائر",
  "missing-attribution": "النسبة غير مسجلة",
  "missing-rights": "حقوق الاستخدام غير مسجلة",
  "missing-restrictions": "قيود الاستخدام غير مسجلة",
  "public-link-denied": "لا تسمح الحقوق بإظهار رابط للزائر؛ يظهر العنوان والنسبة فقط",
  "invalid-public-url": "رابط الوسائط لا يصلح رابطًا عامًا آمنًا",
  "embed-denied": "لا تسمح الحقوق بتضمين الصورة في واجهة الأطلس؛ تظهر الأيقونة البديلة",
  "crop-denied": "لا يسمح الترخيص بالاقتصاص",
  "offline-denied": "لا يسمح الترخيص بالتوزيع دون اتصال",
  "missing-source": "مصدر الوسائط غير متاح أو مرفوض",
  "missing-rights-proof": "دليل حقوق التضمين غير مرفق",
};
const lostLabels = { publicLink: "الرابط العام", embed: "التضمين في الواجهة",
  crop: "الاقتصاص", offline: "التوزيع دون اتصال" } as const;

/** Usage, rights and replacement impact for one media asset (UX-10).
 *  Replacement stages every dependent use into the working copy for
 *  review; it never saves or publishes by itself. */
export function MediaUsagePanel({ dataset, record, dirty, disabled, onStage }: {
  dataset: StudioDataset;
  record: StudioRecord<"media">;
  dirty: boolean;
  disabled: boolean;
  onStage: (next: StudioDataset) => void;
}) {
  const [replacementId, setReplacementId] = useState("");
  const uses = useMemo(() => mediaUsages(dataset, record.id), [dataset, record.id]);
  const display = useMemo(() => mediaDisplay(dataset, record), [dataset, record]);
  const candidates = dataset.collections.media.filter(row => row.id !== record.id);
  const impact = replacementId ? mediaReplacementImpact(dataset, record.id, replacementId) : undefined;
  const replacement = candidates.find(row => row.id === replacementId);
  return <section className="admin-stack" data-media-usage aria-label="استخدام الوسائط وحقوقها">
    <h4>أين تُستخدم هذه الوسائط؟</h4>
    <p className="admin-note" role="status">
      {uses.length
        ? <>تُستخدم في {uses.length.toLocaleString("ar")} موضع في نسخة العمل الحالية.</>
        : "لا يستخدمها أي سجل أو مختارات في نسخة العمل الحالية."}
    </p>
    {!!uses.length && <ul className="admin-stack">
      {uses.map((use, index) => <li key={index}>
        {use.kind === "record"
          ? <><RelatedRecordButton collection={use.collection} id={use.id}>
              <bdi>{use.name}</bdi></RelatedRecordButton>
            <small> · {collectionLabels[use.collection]}</small></>
          : <span><bdi>{use.title}</bdi><small> · مختارات واجهة الأطلس
              {use.stepId ? " · خطوة في مسار الاستكشاف" : ""} · البديل المصوّر عند غياب الصورة:
              {" "}<bdi dir="ltr">{use.fallbackIcon}</bdi> · النص البديل: <bdi>{use.alt}</bdi></small></span>}
      </li>)}
    </ul>}
    <h4>ما الذي يراه الزائر؟</h4>
    <ul>
      <li>{display.publicLink ? "يظهر رابط الوسائط مع النسبة." : "لا يظهر رابط؛ يظهر العنوان والنسبة فقط."}</li>
      <li>{display.embed ? "تُضمّن الصورة في واجهة الأطلس مع النسبة."
        : "لا تُضمّن في واجهة الأطلس؛ تظهر الأيقونة البديلة المصوّرة."}</li>
      {display.embed && <li>{display.crop ? "الاقتصاص مسموح." : "الاقتصاص غير مسموح؛ تُعرض الصورة كاملة."}
        {" "}{display.offline ? "التوزيع دون اتصال مسموح." : "التوزيع دون اتصال غير مسموح."}</li>}
    </ul>
    {!!display.issues.length && <div className="admin-notice" data-media-rights-issues>
      <p><strong>قيود العرض الحالية</strong></p>
      <ul>{display.issues.map(issue => <li key={issue}>{issueLabels[issue]}</li>)}</ul>
    </div>}
    <details className="admin-change">
      <summary>القيم التقنية الدقيقة</summary>
      <ul>
        <li>المعرّف الثابت <bdi dir="ltr">{record.id}</bdi></li>
        <li>المصدر <bdi dir="ltr">{record.sourceId}</bdi></li>
        <li>الرابط <bdi dir="ltr">{record.url}</bdi></li>
        <li>مراجعة السجل <bdi dir="ltr">{record.revision}</bdi></li>
      </ul>
    </details>
    <h4>استبدال الوسائط في كل المواضع</h4>
    {candidates.length ? <div className="admin-stack">
      <label className="admin-field">الوسائط البديلة
        <select value={replacementId} onChange={event => setReplacementId(event.target.value)}>
          <option value="">اختر وسائط بديلة من المكتبة</option>
          {candidates.map(row => <option key={row.id} value={row.id}>{row.title.ar} · {row.rights}</option>)}
        </select>
      </label>
      {impact && replacement && <div className="admin-stack" data-media-replacement-impact role="status">
        <p>سيتغيّر {impact.uses.length.toLocaleString("ar")} موضع إلى «<bdi>{replacement.title.ar}</bdi>»
          في نسخة العمل، وتبقى هذه الوسائط في المكتبة. النص البديل والأيقونة البديلة في المختارات لا يتغيّران.</p>
        {!!impact.lostRights.length && <p className="admin-field-error">
          تنبيه الأثر: البديل لا يمنح {impact.lostRights.map(right => lostLabels[right]).join(" و")}.
          {impact.homeFallsBack && " ستظهر الأيقونة البديلة المصوّرة في واجهة الأطلس بدل الصورة."}
        </p>}
        {!!impact.replacementIssues.length && <ul>
          {impact.replacementIssues.map(issue => <li key={issue}>{issueLabels[issue]}</li>)}
        </ul>}
        {dirty && <p className="admin-note">أضف تعديلات هذا السجل إلى المراجعة أو تجاهلها قبل الاستبدال، حتى لا تضيع مدخلاتك.</p>}
        <button type="button" className="admin-button" disabled={disabled || dirty || !impact.uses.length}
          onClick={() => onStage(applyMediaReplacement(dataset, record.id, replacementId))}>
          إضافة الاستبدال إلى مراجعة التغييرات
        </button>
      </div>}
    </div> : <p className="admin-note">
      لا توجد وسائط أخرى في المكتبة للاستبدال. أضف سجل وسائط جديدًا بحقوقه ونسبته أولًا،
      ثم عد إلى هنا لمعاينة أثر الاستبدال على كل المواضع.
    </p>}
  </section>;
}
