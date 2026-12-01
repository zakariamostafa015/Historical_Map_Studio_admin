import { useId, useState } from "react";
import { Download, X } from "lucide-react";
import { canonicalJson, type RecordDiff } from "../domain/data-transfer";
import { recordDependencies } from "../domain/dataset-maintenance";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { FieldComparison, ReviewQueue } from "./editorial-panel";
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

function ChangeList({ changes, published }: { changes: RecordDiff[]; published?: StudioDataset }) {
  if (!changes.length) return <p className="admin-note">لا توجد فروق عن النسخة المنشورة.</p>;
  return (
    <ul className="admin-stack">
      {changes.map(({ collection, id, before, after }) => {
        const affected = !after && published ? recordDependencies(published, collection, id) : [];
        return (
        <li className="admin-change" key={`${collection}:${id}`}>
          <bdi dir="ltr">{id}</bdi>
          {collection === "maps" && (
            <LabelComparison before={before && "label" in before ? before.label : undefined}
              after={after && "label" in after ? after.label : undefined} beforeTitle="المنشور" afterTitle="المسودة" />
          )}
          <FieldComparison collection={collection} id={id} before={before} after={after} />
          {affected.length > 0 && <details>
            <summary>السجلات المرتبطة بالحذف ({affected.length})</summary>
            <ul>{affected.map(item => <li key={`${item.collection}/${item.id}`}><bdi dir="ltr">{item.collection} / {item.id}</bdi></li>)}</ul>
          </details>}
          <details>
            <summary>بيانات السجل قبل التعديل وبعده</summary>
            <p>المنشور</p><pre dir="ltr">{canonicalJson(before)}</pre>
            <p>المسودة</p><pre dir="ltr">{canonicalJson(after)}</pre>
          </details>
        </li>
      ); })}
    </ul>
  );
}

export function DraftPanel({ state }: { state: AdminDraft }) {
  const saveHelp = useId();
  const review = state.conflict === "stale" ? undefined : state.conflict;
  const blocked = review?.pending.some(record => record.blocked);
  const evidence = state.evidence;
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
      {evidence && [evidence.regions, evidence.workbench, evidence.routes, evidence.locations].some(group => group.length > 0) &&
        <div className="admin-change" role="status">
          <p>راجع حقول الأدلة التالية قبل النشر.</p>
          <ul>{[...evidence.regions, ...evidence.workbench, ...evidence.routes, ...evidence.locations]
            .map(({ collection, recordId, path, code }) => <li key={[collection, recordId, ...path, code].join("/")}>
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
      <ReviewQueue state={state} />
      <ChangeList changes={state.changes} published={state.published?.dataset} />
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
    <button type="button" className="admin-button admin-primary" onClick={() => state.download()}
      disabled={!state.dataset || state.issues.length > 0 || state.busy}>
      <Download aria-hidden="true" /> تنزيل JSON
    </button>
  );
}

export function ExportPanel({ state }: { state: AdminDraft }) {
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const [preview, setPreview] = useState<Awaited<ReturnType<AdminDraft["previewImport"]>>>();
  const [revision, setRevision] = useState("");
  const currentPreview = preview?.report.baseRevision === state.confirmed?.workspaceRevision ? preview : undefined;
  const revisions = [...new Set([...(state.confirmed?.history?.map(entry => entry.draftRevision) ?? []), 0])]
    .filter(value => value < (state.confirmed?.revision ?? 0)).sort((a, b) => b - a);
  async function previewFile() {
    if (!file || reading) return;
    setReading(true);
    setPreview(undefined);
    setFileError("");
    try { setPreview(await state.previewImport(await file.text())); }
    catch { setFileError("تعذّرت قراءة الملف."); }
    finally { setReading(false); }
  }
  return (
    <div className="admin-stack">
      <p>ينزّل هذا الإجراء نسخة JSON من البيانات المعروضة في المحرر، بما فيها تعديلاتك الحالية.</p>
      {state.issues.length > 0 && <p className="admin-note">صحّح الحقول المحدّدة قبل تنزيل الملف.</p>}
      <ProposalDownloadButton state={state} />
      <div className="admin-actions">
        {state.writable && <button type="button" className="admin-button" disabled={!state.confirmed || state.busy}
          onClick={() => state.download("draft")}>تنزيل المسودة المحفوظة</button>}
        <button type="button" className="admin-button" disabled={!state.published || state.busy}
          onClick={() => state.download("published")}>تنزيل النسخة المنشورة</button>
      </div>
      {state.writable && <>
        <section className="admin-stack" aria-label="استيراد البيانات">
          <h3>استيراد JSON</h3>
          <label className="admin-field">ملف JSON<input type="file" accept=".json,application/json" disabled={reading || state.busy}
            onChange={event => { setFile(event.target.files?.[0]); setPreview(undefined); setFileError(""); }} /></label>
          <button type="button" className="admin-button" disabled={!file || !state.reviewEnabled || reading}
            onClick={() => void previewFile()}>معاينة الاستيراد</button>
          {fileError && <p role="alert">{fileError}</p>}
          {preview && !currentPreview && <p role="status">تغيّرت مساحة العمل. أعد معاينة الملف.</p>}
          {currentPreview && <>
            <ChangeList changes={currentPreview.report.diff} />
            <button type="button" className="admin-button" disabled={!state.reviewEnabled || !currentPreview.report.diff.length}
              onClick={async () => { if (await state.applyImport(currentPreview)) setPreview(undefined); }}>تطبيق الاستيراد على المسودة</button>
          </>}
        </section>
        {revisions.length > 0 && <section className="admin-stack" aria-label="استعادة نسخة محفوظة">
          <h3>استعادة المسودة</h3>
          <label className="admin-field">المراجعة السابقة<select value={revision} onChange={event => setRevision(event.target.value)}>
            <option value="">اختر مراجعة</option>
            {revisions.map(value => <option key={value} value={value}>{value}</option>)}
          </select></label>
          <button type="button" className="admin-button" disabled={!state.reviewEnabled || !revision || !revisions.includes(Number(revision))}
            onClick={() => void state.restoreDraft(Number(revision))}>استعادة إلى مسودة جديدة</button>
        </section>}
      </>}
    </div>
  );
}
