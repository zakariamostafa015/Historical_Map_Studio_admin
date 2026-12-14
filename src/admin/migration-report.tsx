import { useEffect, useRef, useState } from "react";
import { serializeDataset } from "../domain/data-transfer";
import { legacyCollections, type LegacyCollection, type MigrationReport } from "../domain/migration-report";
import type { CollectionName, StudioDataset } from "../domain/studio-data";
import { explorerCollectionLabels } from "./identity-bindings";
import { collectionLabels } from "./record-discovery";

export async function migrationSnapshotDigest(dataset: StudioDataset) {
  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(serializeDataset(dataset)));
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function MigrationReportView({ report, stale }: { report: MigrationReport; stale: boolean }) {
  const [stream, setStream] = useState<LegacyCollection | "">("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(20);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const term = query.trim().toLowerCase();
  const matches = report.rows.filter(row => (!stream || row.collection === stream) &&
    [row.id, row.label].some(text => text.toLowerCase().includes(term)));
  return <section className="admin-stack" aria-label="تقرير تجربة الترحيل">
    <h4 ref={heading} tabIndex={-1}>تقرير تجربة الترحيل</h4>
    {stale && <p role="status">تغيّرت نسخة الدراسة المستهدفة. أنشئ تقريرًا جديدًا للمراجعات الحالية.</p>}
    <dl className="admin-review-counts">
      <div><dt>المدخلات</dt><dd>{report.counts.total}</dd></div>
      <div><dt>المؤهلة</dt><dd>{report.counts.eligible}</dd></div>
      <div><dt>المعلّقة</dt><dd>{report.counts.withheld}</dd></div>
      <div><dt>غير المحسومة</dt><dd>{report.counts.unresolved}</dd></div>
    </dl>
    <dl className="admin-review-revisions">
      <div><dt>المسودة</dt><dd>{report.target.draft.revision} · الإصدار {report.target.draft.schemaVersion}</dd></div>
      <div><dt>النسخة المنشورة</dt><dd>{report.target.published.revision} · الإصدار {report.target.published.schemaVersion}</dd></div>
    </dl>
    <details className="admin-change">
      <summary>ملفات المدخلات وبصماتها</summary>
      <ul>{report.files.map(file => <li key={file.path} className="admin-stack">
        <span><bdi>{file.path}</bdi> ({file.rows})</span><code dir="ltr" style={{ overflowWrap: "anywhere" }}>{file.sha256}</code>
      </li>)}</ul>
    </details>
    <label className="admin-field">مجموعة التقرير<select aria-label="مجموعة التقرير" value={stream} onChange={event => {
      setStream(event.target.value as LegacyCollection | ""); setLimit(20);
    }}><option value="">كل المجموعات</option>{legacyCollections.map(name =>
      <option key={name} value={name}>{explorerCollectionLabels[name]}</option>)}</select></label>
    <label className="admin-field">ابحث في التقرير<input type="search" dir="auto" value={query}
      onChange={event => { setQuery(event.target.value); setLimit(20); }} /></label>
    <p role="status">النتائج: {matches.length}</p>
    {matches.slice(0, limit).map(row => <details className="admin-change" key={`${row.collection}/${row.id}`}>
      <summary><bdi>{row.label}</bdi> · {explorerCollectionLabels[row.collection]}</summary>
      <div className="admin-stack">
        <p><bdi dir="ltr">{row.collection}/{row.id}</bdi></p>
        <p>بانتظار المراجعة · <bdi>{row.reason}</bdi></p>
        {row.approvedTargets.length > 0 && <div><strong>السجلات المرتبطة في النسخة المنشورة</strong><ul>
          {row.approvedTargets.map(target => <li key={`${target.collection}/${target.id}`}><bdi>{target.collection}/{target.id}</bdi></li>)}</ul></div>}
        <MigrationEvidence row={row} />
      </div>
    </details>)}
    {matches.length > limit && <button type="button" className="admin-button" onClick={() => setLimit(limit + 20)}>عرض نتائج أخرى</button>}
  </section>;
}

export type MigrationTarget = { collection: CollectionName; id: string };
export type OpenMigrationTarget = (target: MigrationTarget) => void;

export function MigrationTargetLabel({ target, open }: { target: MigrationTarget; open?: OpenMigrationTarget }) {
  const label = <>{collectionLabels[target.collection]} · <bdi>{target.id}</bdi></>;
  return open ? <button type="button" className="admin-button" onClick={() => open(target)}>{label}</button> : label;
}

type Evidence = Pick<MigrationReport["rows"][number], "candidates" | "citations" | "anchors" | "findings">;
export function MigrationEvidence({ row, open }: { row: Evidence; open?: OpenMigrationTarget }) {
  return <>
    <div><strong>السجلات المرشحة</strong>{row.candidates.length ? <ul>{row.candidates.map(({ target, basis, exists }, index) =>
      <li key={target.collection + "/" + target.id + "/" + index}><MigrationTargetLabel target={target} open={exists ? open : undefined} /> ·
        {exists ? " موجود في المسودة" : " غير موجود في المسودة"} · <bdi>{basis}</bdi></li>)}</ul> : <p>لا توجد مطابقة مرشحة.</p>}</div>
    {row.citations.length > 0 && <div><strong>مواضع الأدلة</strong><ul>{row.citations.map(({ id, locator }) =>
      <li key={id}><bdi>{id}</bdi> · <bdi>{locator}</bdi></li>)}</ul></div>}
    {row.anchors.length > 0 && <div><strong>مواضع الإحالات في السيرة</strong><ul>{row.anchors.map(({ path, sourceId, locator }) =>
      <li key={path}><bdi dir="ltr">{path}</bdi> · <bdi>{sourceId}</bdi> · <bdi>{locator}</bdi></li>)}</ul></div>}
    {row.findings.length > 0 && <div><strong>حقول تتطلب مراجعة</strong><ul>{row.findings.map(({ path, detail }, index) =>
      <li key={path + "/" + index}><bdi dir="ltr">{path}</bdi> · <bdi>{detail}</bdi></li>)}</ul></div>}
  </>;
}
