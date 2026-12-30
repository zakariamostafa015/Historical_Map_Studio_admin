import { useId, useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import { catalogCoverageSchema, unresolvedCoverageTargets, type CatalogCoverage } from "../domain/catalog-coverage";
import type { RecordDiff } from "../domain/data-transfer";
import type { DataIssue } from "../domain/data-validation";
import { homeCurationCollection, type HomeCuration } from "../domain/home-curation-schema";
import { migrationReportSchema, type MigrationReport } from "../domain/migration-report";
import { draftRestoreOptions, importPreviewSummary, releaseBlockers, safeImportFilename } from "../domain/review-recovery";
import { sharedLegImpacts } from "../domain/route-publication";
import { snapshotCollections, type SnapshotVersion } from "../domain/studio-data";
import { ReviewQueue } from "./editorial-panel";
import { CatalogCoverageView } from "./catalog-coverage";
import { IdentityBindings } from "./identity-bindings";
import { migrationSnapshotDigest, MigrationReportView } from "./migration-report";
import { collectionLabels } from "./record-discovery";
import {
  changeKind, DeletionImpact, RecordComparison, reviewRecordName, reviewSnapshot, SharedRouteImpact,
  type ComparisonPair, type ReviewIssueHandler,
} from "./review-comparison";
import { ReviewIssues } from "./review-issues";
import { publicationIssues, ReviewSummary, reviewActionHint, snapshotNames } from "./review-summary";
import type { AdminDraft } from "./use-admin-draft";

function ChangeList({ changes, pair }: { changes: RecordDiff[]; pair: ComparisonPair }) {
  if (!changes.length) return <p className="admin-note">لا توجد فروق بين النسختين.</p>;
  return <ul className="admin-stack admin-review-list">
    {changes.map(change => <li className="admin-review-card admin-stack" key={change.collection + ":" + change.id}>
      <ChangeCard change={change} pair={pair} />
      <DeletionImpact change={change} snapshot={pair.before} />
    </li>)}
  </ul>;
}

function ChangeCard({ change, pair }: { change: RecordDiff; pair: ComparisonPair }) {
  const [expanded, setExpanded] = useState(false);
  const { collection, id, before, after } = change;
  const kind = changeKind(change);
  const name = reviewRecordName(after ? pair.after : pair.before, change, after ?? before ?? undefined);
  return <details className="admin-change" data-review-record={collection + ":" + id}
    onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary><bdi>{name}</bdi><span className="admin-review-card-meta"> · {kind.label}</span></summary>
    {expanded && <div className="admin-stack">
      <p className="admin-review-card-meta">{collectionLabels[collection]} · <bdi dir="ltr">{id}</bdi></p>
      <RecordComparison change={change} pair={pair} />
    </div>}
  </details>;
}

function labelAt(name: string, revision: number) {
  return name + " · " + revision;
}

function CurationOrder({ title, value }: { title: string; value: HomeCuration | null }) {
  return <div><h5>{title}</h5>
    {value?.items.length ? <ol>{value.items.map(item => <li key={item.id}>
      <bdi>{item.title?.ar || item.id}</bdi> <bdi dir="ltr">{item.id}</bdi>
      {item.kind === "path" && <ol>{item.steps.map(step => <li key={step.id}>
        <bdi>{step.introduction.ar}</bdi> <bdi dir="ltr">{step.id}</bdi>
      </li>)}</ol>}
    </li>)}</ol> : <p>لا توجد مختارات.</p>}
  </div>;
}

export function DraftPanel({ state, hasPendingEditors, onIssue }: {
  state: AdminDraft; hasPendingEditors: boolean; onIssue: ReviewIssueHandler;
}) {
  const saveHelp = useId();
  const reviewHeadingId = useId();
  const actionHint = useId();
  const publishHelp = useId();
  const panel = useRef<HTMLDivElement>(null);
  const { confirmed, published, dataset, writable, dirty, conflict } = state;
  const latest = conflict === "stale" ? undefined : conflict;
  const pairs = useMemo(() => {
    if (!dataset || !published || !confirmed) return undefined;
    const current = reviewSnapshot(dirty ? snapshotNames.working : labelAt(writable ? snapshotNames.saved : snapshotNames.published, confirmed.revision), dataset);
    const publicSide = reviewSnapshot(labelAt(snapshotNames.published, published.revision), published.dataset);
    const saved = writable ? { before: publicSide, after: dirty
      ? reviewSnapshot(labelAt(snapshotNames.saved, confirmed.revision), confirmed.dataset) : current } : undefined;
    return {
      current: { before: publicSide, after: current },
      saved,
      conflict: latest ? { before: reviewSnapshot(labelAt("أحدث نسخة محفوظة", latest.draft.revision), latest.draft.dataset),
        after: reviewSnapshot("تعديلاتك غير المحفوظة", dataset) } : undefined,
    };
  }, [dataset, published, confirmed, dirty, writable, latest]);
  const currentImpacts = useMemo(() => published && dataset ? sharedLegImpacts(published.dataset, dataset) : [], [published, dataset]);
  const savedImpacts = useMemo(() => dirty && published && confirmed && writable
    ? sharedLegImpacts(published.dataset, confirmed.dataset) : [], [confirmed, dirty, published, writable]);
  const evidenceIssues = publicationIssues(state);
  const blockers = releaseBlockers(state.pendingReviews, evidenceIssues.length,
    state.publicationBlockers.length);
  const [restoreRevision, setRestoreRevision] = useState("");
  const restoreOptions = writable && confirmed
    ? draftRestoreOptions(confirmed.history, confirmed.revision) : [];
  const blockedReapply = latest?.pending.some(record => record.blocked);
  const curationConflict = latest?.pending.some(record => record.collection === homeCurationCollection && record.overlapping);
  const conflictPair = pairs?.conflict;
  const savedPair = pairs?.saved;

  function openComparison(card: HTMLDetailsElement | null | undefined) {
    if (!card) return false;
    card.open = true;
    card.querySelector("summary")?.focus();
    return true;
  }

  function openOutstandingReview() {
    const card = panel.current?.querySelector<HTMLDetailsElement>('[data-review-status]:not([data-review-status="approved"])');
    if (!openComparison(card)) document.getElementById(reviewHeadingId)?.focus();
  }

  function showIssueComparison({ collection, recordId }: DataIssue) {
    if (!collection || !recordId) return;
    const key = CSS.escape(collection + ":" + recordId);
    const savedCard = panel.current?.querySelector<HTMLDetailsElement>('[data-review-status][data-review-record="' + key + '"]');
    const card = savedCard ?? panel.current?.querySelector<HTMLDetailsElement>('[data-review-record="' + key + '"]');
    openComparison(card);
  }

  return (
    <div ref={panel} className="admin-stack">
      <ReviewSummary state={state} hasPendingEditors={hasPendingEditors} />
      {dataset && <p id={actionHint} className="admin-note">{reviewActionHint(state)}</p>}
      <div className="admin-actions admin-review-actions">
        <button type="button" className={state.canSave ? "admin-button admin-primary" : "admin-button"}
          disabled={!state.canSave} aria-describedby={writable ? actionHint : saveHelp} onClick={() => void state.save()}>حفظ المسودة</button>
        {!writable && <ProposalDownloadButton state={state} />}
        {conflict === "stale" && <button type="button" className="admin-button admin-primary" disabled={state.busy}
          aria-describedby={actionHint} onClick={() => void state.loadLatest()}>تحميل أحدث نسخة</button>}
        {state.reviewItems.length > 0 && <button type="button"
          className={state.reviewEnabled && state.pendingReviews && !evidenceIssues.length && !state.publicationBlockers.length ? "admin-button admin-primary" : "admin-button"}
          onClick={openOutstandingReview}>انتقل إلى المراجعة</button>}
      </div>
      {!writable && dataset && <DraftSaveHelp id={saveHelp} />}
      {conflict === "stale" && <p className="admin-note">يحمّل هذا الإجراء أحدث نسخة للمقارنة مع المراجعة {confirmed?.revision} الحالية.
        تبقى التعديلات غير المحفوظة متاحة للمقارنة. لا يكتب التحميل في المسودة أو النسخة المنشورة.</p>}
      {pairs && state.issues.length > 0 && <section className="admin-stack">
        <h3>حقول تحتاج إلى تصحيح قبل الحفظ</h3>
        <ReviewIssues issues={state.issues} snapshot={pairs.current.after} onIssue={onIssue} />
      </section>}
      {latest && conflictPair && <section className="admin-stack admin-change" aria-labelledby="admin-conflict-title">
        <h3 id="admin-conflict-title">مراجعة أحدث نسخة</h3>
        <p>أحدث مسودة محفوظة هي المراجعة <bdi>{latest.draft.revision}</bdi>. راجع ما سيُعاد إلى نسخة العمل قبل المتابعة.</p>
        <p className="admin-note" data-conflict-effect>المقارنة بين تعديلاتك غير المحفوظة والمراجعة <bdi>{latest.draft.revision}</bdi> المحفوظة.
          النسخة المنشورة <bdi>{published?.revision}</bdi> لم تتغير، ولن تُحفظ أي إعادة تطبيق إلا إذا اخترت الحفظ بعدها.
          طرق الاستعادة: إعادة تطبيق تعديلاتك فوق الأحدث، أو تنزيل مقترحك، أو تجاهل التعديلات والانتقال إلى الأحدث.</p>
        {latest.pending.map(conflictRecord => {
          const { collection, id, before, latest, after, overlapping, blocked, fields } = conflictRecord;
          const change: RecordDiff = { collection, id, before: latest, after };
          return <div className="admin-stack" key={collection + ":" + id}>
            <h4>{collectionLabels[collection]} · <bdi>{reviewRecordName(after ? conflictPair.after : conflictPair.before, change, after ?? latest ?? undefined)}</bdi></h4>
            <p><bdi dir="ltr">{id}</bdi></p>
            {collection === homeCurationCollection && <div className="admin-curation-copy">
              <CurationOrder title="الترتيب قبل التعديل" value={before && "items" in before ? before : null} />
              <CurationOrder title="أحدث ترتيب محفوظ" value={latest && "items" in latest ? latest : null} />
              <CurationOrder title="ترتيب نسخة العمل" value={after && "items" in after ? after : null} />
              {fields.length > 0 && <ul>{fields.map(field => <li key={field}><bdi dir="ltr">{field}</bdi></li>)}</ul>}
            </div>}
            {overlapping && !blocked && <p className="admin-note">{collection === homeCurationCollection
              ? "تداخلت تعديلات المختارات. اختر الاحتفاظ بمختارات نسخة عملك كاملة أو تجاهلها بعد المقارنة."
              : "تغيّر حقل عدّلته أيضًا. ستستخدم نسخة العمل قيمتك لهذا الحقل عند إعادة التطبيق."}</p>}
            {blocked && <p className="admin-note">يتعذر تطبيق هذا التغيير تلقائيًا بسبب اختلاف السجل أو معرّفه في أحدث مسودة.</p>}
            <RecordComparison change={change} pair={conflictPair} fields={fields} />
          </div>;
        })}
        {blockedReapply ? <p>يمكنك تنزيل مقترحك قبل تجاهل التعديلات والانتقال إلى أحدث مسودة محفوظة.</p>
          : <p>ستُعاد تعديلاتك إلى نسخة العمل فوق المراجعة <bdi>{latest.draft.revision}</bdi>. تبقى هذه المسودة محفوظة حتى تختار الحفظ.</p>}
        <div className="admin-actions">
          <button type="button" className="admin-button admin-primary" disabled={blockedReapply || state.busy}
            onClick={() => state.reapply(!!curationConflict)}>{curationConflict ? "الاحتفاظ بمختارات نسخة العمل" : "إعادة تطبيق تعديلاتي"}</button>
          {blockedReapply && <ProposalDownloadButton state={state} />}
        </div>
      </section>}
      {pairs?.saved && confirmed && published && <section className="admin-stack admin-review-publication" aria-labelledby="admin-publication-title">
        <h3 id="admin-publication-title">النشر المحلي</h3>
        <p id={publishHelp}>ستصبح المسودة المحفوظة <bdi>{confirmed.revision}</bdi> النسخة التي تعرضها الخريطة العامة المحلية،
          بدلًا من المراجعة المنشورة <bdi>{published.revision}</bdi>. تبقى المسودة المحفوظة متاحة.</p>
        {state.versionChanged && <p>إصدار البيانات المنشورة سيتغير من <bdi>{published.dataset.schemaVersion}</bdi> إلى <bdi>{confirmed.dataset.schemaVersion}</bdi>.</p>}
        {blockers.total > 0 && <p className="admin-note" data-blocked-release role="status">
          النشر محظور الآن: {blockers.pendingReviews} بانتظار الاعتماد،
          و{blockers.evidenceIssues} من أدلة مطلوبة، و{blockers.scopeBlockers} خارج نطاق النشر.
          الزائر ما زال يرى النسخة المنشورة <bdi>{published.revision}</bdi>؛
          الخطوة التالية هي استكمال المراجعة والأدلة أدناه، ولا يُنشر شيء جزئيًا.
        </p>}
        {(evidenceIssues.length > 0 || state.publicationBlockers.length > 0) && <section className="admin-stack">
          <h4>عوائق النشر</h4>
          <ReviewIssues issues={evidenceIssues} snapshot={pairs.saved.after} onIssue={onIssue} onReviewRecord={showIssueComparison} />
          <ReviewIssues issues={state.publicationBlockers.map(({ collection, id }) =>
            ({ collection, recordId: id, path: [], code: "mixed_publication", message: "This record is outside the publication scope." }))}
            snapshot={pairs.saved.after} onReviewRecord={showIssueComparison} />
        </section>}
        <div className="admin-actions">
          <button type="button" className={state.canPublish ? "admin-button admin-primary" : "admin-button"}
            aria-describedby={publishHelp + " " + actionHint} disabled={!state.canPublish} onClick={() => void state.publish()}>نشر المسودة</button>
        </div>
      </section>}
      {pairs && (dirty || !writable) && <section className="admin-stack">
        <h3>{dirty ? "تغييرات نسخة العمل" : "مقارنة التغييرات"}</h3>
        {currentImpacts.map(impact => <SharedRouteImpact key={impact.legId} impact={impact} pair={pairs.current} />)}
        <ChangeList changes={state.changes} pair={pairs.current} />
      </section>}
      {savedPair && <>
        {(dirty ? savedImpacts : currentImpacts).map(impact => <SharedRouteImpact key={impact.legId} impact={impact} pair={savedPair} />)}
        <ReviewQueue state={state} headingId={reviewHeadingId} pair={savedPair} onIssue={onIssue} />
      </>}
      {(dirty || writable && (state.rollbackTarget !== undefined || restoreOptions.length > 0)) &&
        <section className="admin-change admin-review-recovery admin-stack" data-review-recovery>
        <h3>استعادة النسخ أو تجاهل التعديلات</h3>
        <p className="admin-note">كل استعادة مستقلة: استعادة المسودة لا تمس النسخة المنشورة،
          واستعادة النشر لا تمس المسودة المحفوظة، وتجاهل العمل غير المحفوظ لا يمس أيًّا منهما.
          كل إجراء ينشئ مراجعة جديدة ولا يمحو سجل الاستعادة.</p>
        <div className="admin-stack">
          {dirty && <div className="admin-stack">
            <h4>تجاهل العمل غير المحفوظ</h4>
            <p>سيُزال العمل غير المحفوظ وتعود إلى {latest ? "أحدث مسودة محفوظة" : writable ? "المسودة المحفوظة" : "النسخة المنشورة"}
              {" "}<bdi>{latest?.draft.revision ?? confirmed?.revision}</bdi>. تبقى النسخ المحفوظة والمنشورة على القرص.</p>
            <button type="button" className="admin-button" disabled={state.busy} onClick={() => void state.discard()}>تجاهل التعديلات</button>
          </div>}
          {writable && restoreOptions.length > 0 && <div className="admin-stack">
            <h4>استعادة المسودة المحفوظة</h4>
            <label className="admin-field">المراجعة السابقة<select value={restoreRevision}
              onChange={event => setRestoreRevision(event.target.value)}>
              <option value="">اختر مراجعة</option>
              {restoreOptions.map(option => <option key={option.revision} value={option.revision}>
                {option.revision}{option.at ? " · " + option.at.slice(0, 10) : ""}
                {option.changedRecords !== undefined ? " · " + option.changedRecords + " سجلًا" : ""}
              </option>)}
            </select></label>
            {restoreRevision !== "" && <p>سيصبح محتوى المسودة <bdi>{restoreRevision}</bdi> مسودة جديدة.
              تبقى المسودة الحالية <bdi>{confirmed?.revision}</bdi> في سجل الاستعادة، وتظل النسخة المنشورة <bdi>{published?.revision}</bdi> كما هي للزائر.</p>}
            <button type="button" className="admin-button"
              disabled={!state.reviewEnabled || !restoreRevision ||
                !restoreOptions.some(option => option.revision === Number(restoreRevision))}
              onClick={() => void state.restoreDraft(Number(restoreRevision))}>استعادة إلى مسودة جديدة</button>
            {!state.reviewEnabled && <p className="admin-note">تتاح استعادة المسودة عند استقرار المسودة المحفوظة بلا تعديلات غير محفوظة.</p>}
          </div>}
          {writable && state.rollbackTarget !== undefined && <div className="admin-stack">
            <h4>استعادة النسخة المنشورة</h4>
            <p>تعرض الخريطة العامة المحلية محتوى المراجعة المنشورة السابقة <bdi>{state.rollbackTarget}</bdi>
              {" "}في إصدار جديد بدلًا من المراجعة <bdi>{published?.revision}</bdi>. تبقى المسودة المحفوظة <bdi>{confirmed?.revision}</bdi> متاحة كما هي.</p>
            <button type="button" className="admin-button" disabled={dirty || state.busy || !!conflict}
              onClick={() => void state.rollbackPublication()}>
              {state.rollbackIncludesWorkbench ? "استعادة النشر السابق" :
                state.rollbackIncludesRegions ? "استعادة النشر السابق للخريطة" : "استعادة النشر السابق للمواقع"}
            </button>
            {(dirty || conflict) && <p className="admin-note">احفظ أو تجاهل تعديلات العمل أولًا قبل استعادة النشر.</p>}
          </div>}
        </div>
      </section>}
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

export function ExportPanel({ state, bindingRequest, onChanges, onIssue }: { state: AdminDraft;
  bindingRequest?: { id: string; sequence: number }; onChanges: () => void; onIssue: ReviewIssueHandler }) {
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const [preview, setPreview] = useState<Awaited<ReturnType<AdminDraft["previewImport"]>>>();
  const [rehearsal, setRehearsal] = useState<MigrationReport | CatalogCoverage>();
  const confirmed = state.writable ? state.confirmed : undefined;
  const reportIsStale = rehearsal?.target.workspaceRevision !== confirmed?.workspaceRevision ||
    rehearsal?.target.draft.revision !== confirmed?.revision || rehearsal?.target.published.revision !== state.published?.revision;
  const previewSuccess = preview && "report" in preview ? preview : undefined;
  const importIssues = preview && "issues" in preview ? preview.issues : undefined;
  const currentPreview = previewSuccess?.report.baseRevision === confirmed?.workspaceRevision
    ? previewSuccess : undefined;
  const importSummary = currentPreview ? importPreviewSummary(currentPreview.report.diff) : undefined;
  const importPair = useMemo(() => currentPreview && confirmed ? {
    before: reviewSnapshot(labelAt(snapshotNames.saved, confirmed.revision), confirmed.dataset),
    after: reviewSnapshot("الإضافات المقترحة", confirmed.dataset, currentPreview.report.diff),
  } : undefined, [confirmed, currentPreview]);
  const importActionHint = useId();
  async function previewFile() {
    if (!file || reading) return;
    setReading(true);
    setPreview(undefined);
    setRehearsal(undefined);
    setFileError("");
    try {
      const text = await file.text();
      const json: unknown = JSON.parse(text);
      if (typeof json === "object" && json && "kind" in json &&
          (json.kind === "studio-migration-rehearsal" || json.kind === "studio-catalog-coverage")) {
        const schema = json.kind === "studio-catalog-coverage" ? catalogCoverageSchema : migrationReportSchema;
        const result = schema.safeParse(json);
        if (!result.success) { setFileError("تقرير الترحيل غير صالح."); return; }
        if (!confirmed || !state.published) return;
        const [draft, published] = await Promise.all([migrationSnapshotDigest(confirmed.dataset), migrationSnapshotDigest(state.published.dataset)]);
        const target = result.data.target;
        if (target.workspaceRevision !== confirmed.workspaceRevision ||
            target.draft.revision !== confirmed.revision || target.published.revision !== state.published.revision ||
            target.draft.schemaVersion !== confirmed.dataset.schemaVersion || target.published.schemaVersion !== state.published.dataset.schemaVersion ||
            target.draft.sha256 !== draft || target.published.sha256 !== published) {
          setFileError("التقرير مخصص لنسخ أخرى. أنشئ تقريرًا للمسودة والنسخة المنشورة الحاليتين."); return;
        }
        if (result.data.kind === "studio-catalog-coverage" && unresolvedCoverageTargets(result.data, state.published.dataset).length) {
          setFileError("توجد سجلات أو مواضع أدلة لا تطابق النسخة المنشورة."); return;
        }
        setRehearsal(result.data);
      } else setPreview(await state.previewImport(text));
    }
    catch { setFileError("تعذّرت قراءة الملف."); }
    finally { setReading(false); }
  }
  async function previewUpgrade(version: Exclude<SnapshotVersion, 1>) {
    setRehearsal(undefined);
    setFileError("");
    setPreview(await state.previewImport(JSON.stringify({ schemaVersion: version,
      collections: Object.fromEntries(snapshotCollections(version).map(name => [name, []])) })));
  }
  return (
    <div className="admin-stack">
      <p>التنزيل للقراءة فقط: لا يحفظ ولا ينشر ولا يغيّر أي مراجعة.
        «تنزيل JSON» يصدّر البيانات المعروضة في المحرر بما فيها تعديلاتك الحالية غير المحفوظة.</p>
      {state.issues.length > 0 && <p className="admin-note">صحّح الحقول المحدّدة قبل تنزيل الملف.</p>}
      <ProposalDownloadButton state={state} />
      <div className="admin-actions">
        {state.writable && <button type="button" className="admin-button" disabled={!state.confirmed || state.busy}
          onClick={() => state.download("draft")}>تنزيل المسودة المحفوظة {state.confirmed?.revision}</button>}
        <button type="button" className="admin-button" disabled={!state.published || state.busy}
          onClick={() => state.download("published")}>تنزيل النسخة المنشورة {state.published?.revision}</button>
      </div>
      <p className="admin-note">استعادة المسودة أو النشر في قسم «استعادة النسخ» داخل التغييرات،
        وكل استعادة مستقلة عن الأخرى.</p>
      <button type="button" className="admin-button" onClick={onChanges}>فتح الاستعادة في التغييرات</button>
      {state.writable && <>
        <section className="admin-stack" aria-label="استيراد البيانات">
          <h3>استيراد JSON</h3>
          <p className="admin-note">المعاينة لا تغيّر أي سجل: تتحقق من الملف وتعرض الإضافات فقط.
            أي معرّف موجود ببيانات مختلفة يُرفض، والتطبيق يضيف إلى المسودة المحفوظة للمراجعة ولا ينشر شيئًا للزائر.</p>
          <label className="admin-field">ملف JSON<input type="file" accept=".json,application/json" disabled={reading || state.busy}
            onChange={event => {
              const chosen = event.target.files?.[0];
              setPreview(undefined); setRehearsal(undefined);
              if (chosen && !safeImportFilename(chosen.name)) {
                setFile(undefined);
                setFileError("اسم الملف غير مقبول. اختر ملفًا باسم بسيط ينتهي بـ .json؛ لم يتغير أي سجل.");
              } else { setFile(chosen); setFileError(""); }
            }} /></label>
          {file && <p className="admin-note">الملف المختار: <bdi dir="ltr">{file.name}</bdi>
            {" "}({Math.max(1, Math.round(file.size / 1024))} كيلوبايت)</p>}
          <button type="button" className="admin-button" disabled={!file || !state.reviewEnabled || reading}
            onClick={() => void previewFile()}>معاينة الاستيراد</button>
          {confirmed?.dataset.schemaVersion === 1 && <button type="button" className="admin-button" disabled={!state.reviewEnabled || reading}
            onClick={() => void previewUpgrade(2)}>معاينة الترقية إلى الإصدار 2</button>}
          {confirmed && confirmed.dataset.schemaVersion < 3 && <button type="button" className="admin-button"
            disabled={!state.reviewEnabled || reading} onClick={() => void previewUpgrade(3)}>معاينة الترقية إلى الإصدار 3</button>}
          {confirmed && confirmed.dataset.schemaVersion < 4 && <button type="button" className="admin-button"
            disabled={!state.reviewEnabled || reading} onClick={() => void previewUpgrade(4)}>معاينة الترقية إلى الإصدار 4</button>}
          {confirmed && confirmed.dataset.schemaVersion < 5 && <button type="button" className="admin-button"
            disabled={!state.reviewEnabled || reading} onClick={() => void previewUpgrade(5)}>معاينة الترقية إلى الإصدار 5</button>}
          {confirmed && confirmed.dataset.schemaVersion < 6 && <button type="button" className="admin-button"
            disabled={!state.reviewEnabled || reading} onClick={() => void previewUpgrade(6)}>معاينة الترقية إلى الإصدار 6</button>}
          {confirmed?.dataset.schemaVersion === 6 && <button type="button" className="admin-button"
            disabled={!state.reviewEnabled || reading} onClick={() => void previewUpgrade(7)}>معاينة الإصدار 7 بواجهة مختارات فارغة</button>}
          {fileError && <p role="alert">{fileError}</p>}
          {rehearsal?.kind === "studio-migration-rehearsal" && <MigrationReportView report={rehearsal} stale={reportIsStale} />}
          {confirmed && rehearsal?.kind === "studio-catalog-coverage" && <CatalogCoverageView report={rehearsal} stale={reportIsStale}
            draft={confirmed.dataset} onOpen={({ collection, id }) => onIssue({ collection, recordId: id, path: [], code: "open_record", message: "" })} />}
          {importIssues && <div className="admin-stack" data-import-issues>
            <p role="alert">رُفضت معاينة الاستيراد ولم يتغير أي سجل في المسودة أو النسخة المنشورة.
              صحّح الملف ثم أعد المعاينة.</p>
            <ReviewIssues issues={importIssues} />
          </div>}
          {previewSuccess && !currentPreview && <p role="status">تغيّرت مساحة العمل منذ المعاينة. أعد معاينة الملف قبل التطبيق.</p>}
          {currentPreview && importPair && importSummary && <>
            <div className="admin-stack" data-import-summary>
              <p>معاينة آمنة على المسودة المحفوظة <bdi>{confirmed?.revision}</bdi>:
                ستُضاف {importSummary.added} من السجلات الجديدة
                {importSummary.byCollection.length > 0 && <> ({importSummary.byCollection
                  .map(row => collectionLabels[row.collection] + " " + row.count).join("، ")})</>}.
                لم يتغير أي سجل بعد، والزائر ما زال يرى النسخة المنشورة <bdi>{state.published?.revision}</bdi>.</p>
              <details className="admin-change">
                <summary>بصمة المعاينة الدقيقة</summary>
                <p>مراجعة مساحة العمل <bdi>{currentPreview.report.baseRevision}</bdi> ·
                  البصمة <bdi dir="ltr">{currentPreview.report.fingerprint.slice(0, 16)}…</bdi>
                  {" "}— أي تغيير في المسودة أو الملف بعد المعاينة يبطل التطبيق ويطلب معاينة جديدة.</p>
              </details>
            </div>
            <p id={importActionHint}>عند التطبيق ستُضاف السجلات الجديدة إلى المسودة المحفوظة <bdi>{confirmed?.revision}</bdi> في مراجعة جديدة تحتاج اعتمادًا قبل النشر.
              تبقى السجلات الحالية في المسودة متاحة وتستمر الخريطة العامة في عرض المراجعة <bdi>{state.published?.revision}</bdi>.</p>
            {currentPreview.report.fromVersion !== currentPreview.report.toVersion && <p role="status">إصدار المسودة سيتغير من <bdi>{currentPreview.report.fromVersion}</bdi> إلى <bdi>{currentPreview.report.toVersion}</bdi>.</p>}
            {currentPreview.report.diff.length ? <ChangeList changes={currentPreview.report.diff} pair={importPair} />
              : <p>تغييرات السجلات: 0.</p>}
            <button type="button" className="admin-button" aria-describedby={importActionHint}
              disabled={!state.reviewEnabled || (!currentPreview.report.diff.length && currentPreview.report.fromVersion === currentPreview.report.toVersion)}
              onClick={async () => { if (await state.applyImport(currentPreview)) setPreview(undefined); }}>تطبيق الاستيراد على المسودة</button>
          </>}
        </section>
        <IdentityBindings key={bindingRequest?.sequence ?? 0} state={state} requested={bindingRequest?.id} onChanges={onChanges} />
      </>}
    </div>
  );
}
