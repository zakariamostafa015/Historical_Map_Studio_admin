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
  const latest = new Map(review?.draft.dataset.collections.maps.map(record => [record.id, record.label]));
  const missingRecord = review?.pending.some(record => !latest.has(record.id));
  return (
    <div className="admin-stack">
      <div className="admin-actions">
        <button type="button" className={state.writable ? "admin-button admin-primary" : "admin-button"}
          disabled={!state.canSave} aria-describedby={!state.writable && state.dataset ? saveHelp : undefined}
          onClick={() => void state.save()}>حفظ المسودة</button>
        {state.writable ? (
          <button type="button" className="admin-button" disabled={!state.canPublish} onClick={() => void state.publish()}>نشر المسودة</button>
        ) : (
          <ProposalDownloadButton state={state} />
        )}
        <button type="button" className="admin-button" disabled={!state.dirty || state.busy} onClick={() => void state.discard()}>
          تجاهل التعديلات
        </button>
      </div>
      {!state.writable && state.dataset && <DraftSaveHelp id={saveHelp} />}
      {state.dirty && !state.validLabels && <p className="admin-note">صحّح أسماء الخرائط قبل الحفظ أو التصدير.</p>}
      {state.conflict === "stale" && (
        <button type="button" className="admin-button" disabled={state.busy} onClick={() => void state.loadLatest()}>تحميل أحدث نسخة</button>
      )}
      {review && (
        <section className="admin-stack admin-change" aria-labelledby="admin-conflict-title">
          <h3 id="admin-conflict-title">مراجعة أحدث نسخة</h3>
          {review.pending.map(record => (
            <div key={record.id}>
              <bdi dir="ltr">{record.id}</bdi>
              <LabelComparison before={latest.get(record.id)} after={record.label} beforeTitle="أحدث نسخة محفوظة" afterTitle="تعديلك" />
            </div>
          ))}
          {missingRecord && <p className="admin-note">حُذف سجل معدّل من أحدث نسخة. يمكنك تنزيل مقترحك قبل تجاهل التعديلات.</p>}
          <button type="button" className="admin-button" disabled={missingRecord || state.busy} onClick={state.reapply}>
            إعادة تطبيق تعديلاتي
          </button>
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
      disabled={!state.dataset || !state.validLabels || state.busy}>
      <Download aria-hidden="true" /> تنزيل JSON
    </button>
  );
}

export function ExportPanel({ state }: { state: AdminDraft }) {
  return (
    <div className="admin-stack">
      <p>ينزّل هذا الإجراء نسخة JSON من البيانات المعروضة في المحرر، بما فيها تعديلاتك الحالية.</p>
      {!state.validLabels && <p className="admin-note">صحّح أسماء الخرائط قبل تنزيل الملف.</p>}
      <ProposalDownloadButton state={state} />
    </div>
  );
}
