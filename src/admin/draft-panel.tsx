import { useId } from "react";
import { Download, X } from "lucide-react";
import { canonicalJson, type RecordDiff } from "../domain/data-transfer";
import type { StudioRecord } from "../domain/studio-data";
import type { AdminDraft } from "./use-admin-draft";

export function DraftFeedback({ notice, onDismiss }: {
  notice: AdminDraft["notice"];
  onDismiss: () => void;
}) {
  if (!notice) return null;
  return (
    <div className="admin-notice" data-kind={notice.kind}>
      <div role={notice.kind === "error" ? "alert" : "status"}>
        <p>{notice.message}</p>
        {notice.issues && (
          <ul>{notice.issues.map((issue, index) => (
            <li key={index}><bdi dir="ltr">{[issue.collection, issue.recordId, ...issue.path].filter(part => part !== null).join(" / ")}</bdi></li>
          ))}</ul>
        )}
      </div>
      <button type="button" className="admin-icon-button" aria-label="إخفاء الرسالة" onClick={onDismiss}><X aria-hidden="true" /></button>
    </div>
  );
}

function LabelComparison({ before, after, beforeTitle, afterTitle }: {
  before?: StudioRecord<"maps">["label"];
  after?: StudioRecord<"maps">["label"];
  beforeTitle: string;
  afterTitle: string;
}) {
  return (
    <dl className="admin-comparison">
      <div><dt>{beforeTitle}</dt><dd><bdi>{before?.ar || "—"}</bdi>{before?.en && <bdi lang="en">{before.en}</bdi>}</dd></div>
      <div><dt>{afterTitle}</dt><dd><bdi>{after?.ar || "—"}</bdi>{after?.en && <bdi lang="en">{after.en}</bdi>}</dd></div>
    </dl>
  );
}

function ChangeList({ changes }: { changes: RecordDiff[] }) {
  if (!changes.length) return <p className="admin-note">لا توجد فروق عن النسخة المنشورة.</p>;
  return (
    <ul className="admin-stack">
      {changes.map(({ collection, id, before, after }) => (
        <li className="admin-change" key={`${collection}:${id}`}>
          <bdi dir="ltr">{id}</bdi>
          {collection === "maps" && (
            <LabelComparison before={before && "label" in before ? before.label : undefined}
              after={after && "label" in after ? after.label : undefined} beforeTitle="المنشور" afterTitle="المسودة" />
          )}
          <details>
            <summary>بيانات السجل قبل التعديل وبعده</summary>
            <p>المنشور</p><pre dir="ltr">{canonicalJson(before)}</pre>
            <p>المسودة</p><pre dir="ltr">{canonicalJson(after)}</pre>
          </details>
        </li>
      ))}
    </ul>
  );
}

export function DraftPanel({ state }: { state: AdminDraft }) {
  const saveHelp = useId();
  const review = state.conflict === "stale" ? undefined : state.conflict;
  const blocked = review?.pending.some(record => record.blocked);
  return (
    <div className="admin-stack">
      {state.sharedImpactLabels.length > 0 && <section className="admin-notice" aria-label="تأثير تعديل المراحل المشتركة">
        <h3>الرحلات والشخصيات المتأثرة</h3>
        {state.sharedImpactLabels.map(({ id, name, journeys }) => <div key={id}>
          <p dir="auto">{name}</p>
          {journeys.length ? <ul>{journeys.map(journey => <li key={journey.key}><bdi>{journey.label}</bdi></li>)}</ul>
            : <p>لا توجد رحلات مرتبطة.</p>}
        </div>)}
      </section>}
      <div className="admin-actions">
        <button type="button" className={state.writable ? "admin-button admin-primary" : "admin-button"}
          disabled={!state.canSave} aria-describedby={!state.writable && state.dataset ? saveHelp : undefined}
          onClick={() => void state.save()}>حفظ المسودة</button>
        {state.writable ? (
          <button type="button" className="admin-button" disabled={!state.canPublish} onClick={() => void state.publish()}>نشر المسودة</button>
        ) : (
          <ProposalDownloadButton state={state} />
        )}
        {state.writable && state.rollbackTarget !== undefined && (
          <button type="button" className="admin-button" disabled={state.dirty || state.busy || !!state.conflict}
            onClick={() => void state.rollbackPublication()}>
            {state.rollbackIncludesWorkbench ? "استعادة النشر السابق" :
              state.rollbackIncludesRegions ? "استعادة النشر السابق للخريطة" : "استعادة النشر السابق للمواقع"}
          </button>
        )}
        <button type="button" className="admin-button" disabled={!state.dirty || state.busy} onClick={() => void state.discard()}>
          تجاهل التعديلات
        </button>
      </div>
      {!state.writable && state.dataset && <DraftSaveHelp id={saveHelp} />}
      {state.dirty && state.issues.length > 0 && <p className="admin-note">صحّح الحقول المحدّدة قبل الحفظ أو التصدير.</p>}
      {state.regionPublicationIssues.length > 0 && <div className="admin-notice" data-kind="error" role="status">
        <p>راجع فترات الأقاليم والاستشهادات قبل النشر.</p>
        <ul>{state.regionPublicationIssues.map(({ recordId, path }) => <li key={`${recordId}/${path.join("/")}`}>
          <bdi dir="ltr">{recordId} / {path.join(" / ")}</bdi>
        </li>)}</ul>
      </div>}
      {state.workbenchPublicationIssues.length > 0 && <div className="admin-notice" data-kind="error" role="status">
        <p>أكمل استشهادات الادعاءات أو راجع بدائل الأدلة المرتبطة قبل النشر.</p>
        <ul>{state.workbenchPublicationIssues.map(({ collection, recordId, path }) => <li key={[collection, recordId, ...path].join("/")}>
          <bdi dir="ltr">{[collection, recordId, ...path].join(" / ")}</bdi>
        </li>)}</ul>
      </div>}
      {state.routeIssues.length > 0 && <div className="admin-notice" data-kind="error" role="status">
        <p>راجع استشهادات الرحلة والمشاركة والمراحل واعتمد المراجعات التصورية قبل النشر.</p>
        <ul>{state.routeIssues.map(({ collection, recordId, path, code }) => <li key={[collection, recordId, ...path, code].join("/")}>
          <bdi dir="ltr">{[collection, recordId, ...path].join(" / ")}</bdi>
        </li>)}</ul>
      </div>}
      {state.publicationBlockers.length > 0 && (
        <div className="admin-notice" data-kind="error">
          <div role="status">
            <p>تتضمن المسودة تغييرات خارج نطاق النشر. راجع السجلات التالية قبل النشر.</p>
            <ul>{state.publicationBlockers.map(({ collection, id }) => (
              <li key={`${collection}:${id}`}><bdi dir="ltr">{collection} / {id}</bdi></li>
            ))}</ul>
          </div>
        </div>
      )}
      {state.conflict === "stale" && (
        <button type="button" className="admin-button" disabled={state.busy} onClick={() => void state.loadLatest()}>تحميل أحدث نسخة</button>
      )}
      {review && (
        <section className="admin-stack admin-change" aria-labelledby="admin-conflict-title">
          <h3 id="admin-conflict-title">مراجعة أحدث نسخة</h3>
          {review.pending.map(({ collection, id, latest, after, overlapping, blocked, fields }) => (
            <div key={`${collection}:${id}`}>
              <bdi dir="ltr">{id}</bdi>
              {fields.length > 0 && <p className="admin-note">الحقول المعدّلة <bdi dir="ltr">{fields.join(", ")}</bdi></p>}
              {overlapping && !blocked && <p className="admin-note">تغيّر حقل عدّلته أيضًا. إعادة التطبيق تستخدم قيمتك لهذا الحقل.</p>}
              {collection === "maps" && after && "label" in after ? (
                <LabelComparison before={latest && "label" in latest ? latest.label : undefined}
                  after={after.label} beforeTitle="أحدث نسخة محفوظة" afterTitle="تعديلك" />
              ) : (
                <details>
                  <summary>مقارنة أحدث نسخة بتعديلك</summary>
                  <p>أحدث نسخة محفوظة</p><pre dir="ltr">{canonicalJson(latest)}</pre>
                  <p>تعديلك</p><pre dir="ltr">{canonicalJson(after)}</pre>
                </details>
              )}
            </div>
          ))}
          {blocked && <p className="admin-note">حُذف سجل معدّل أو استُخدم معرّف جديد في أحدث نسخة. يمكنك تنزيل مقترحك قبل تجاهل التعديلات.</p>}
          <button type="button" className="admin-button" disabled={blocked || state.busy} onClick={state.reapply}>
            إعادة تطبيق تعديلاتي
          </button>
          {blocked && <ProposalDownloadButton state={state} />}
        </section>
      )}
      <ChangeList changes={state.changes} />
    </div>
  );
}

export function DraftSaveHelp({ id }: { id: string }) {
  return (
    <p id={id} className="admin-note">
      وضع المعاينة. حفظ المسودة متاح في محرر الاستوديو المحلي.
      {process.env.NODE_ENV === "development" && (
        <> شغّل <bdi dir="ltr"><code>npm run dev:edit</code></bdi> وافتح عنوان <bdi dir="ltr">127.0.0.1</bdi> الذي يظهر في الطرفية.</>
      )}
    </p>
  );
}

export function ProposalDownloadButton({ state }: { state: AdminDraft }) {
  return (
    <button type="button" className="admin-button admin-primary" onClick={state.download}
      disabled={!state.dataset || state.issues.length > 0 || state.busy}>
      <Download aria-hidden="true" /> تنزيل JSON
    </button>
  );
}

export function ExportPanel({ state }: { state: AdminDraft }) {
  return (
    <div className="admin-stack">
      <p>ينزّل هذا الإجراء نسخة JSON من البيانات المعروضة في المحرر، بما فيها تعديلاتك الحالية.</p>
      {state.issues.length > 0 && <p className="admin-note">صحّح الحقول المحدّدة قبل تنزيل الملف.</p>}
      <ProposalDownloadButton state={state} />
    </div>
  );
}
