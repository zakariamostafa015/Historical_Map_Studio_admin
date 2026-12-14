import { useEffect, useRef, useState } from "react";
import { activeCoverageDecision, coverageDispositions, coverageEligibility, coverageKey, coverageWaves, revertedReleases,
  type CatalogCoverage } from "../domain/catalog-coverage";
import { legacyCollections } from "../domain/migration-report";
import { collectionRecords, type StudioDataset } from "../domain/studio-data";
import { explorerCollectionLabels } from "./identity-bindings";
import { MigrationEvidence, MigrationTargetLabel, type MigrationTarget, type OpenMigrationTarget } from "./migration-report";

const waveLabels = { pilot: "دراسة أسماء", 1: "الموجة الأولى", 2: "الموجة الثانية", 3: "الموجة الثالثة", configuration: "الإعدادات" };
const eligibilityLabels = { unassessed: "لم تُقيّم", eligible: "مؤهّل", ineligible: "غير مؤهّل" };
const dispositionLabels = { "pending-review": "بانتظار المراجعة", migrated: "رُحّل", merged: "دُمج", deferred: "مؤجّل", rejected: "مرفوض", excluded: "مستبعد" };

function CoverageFilter<Key extends string>({ label, value, choices, labels, onChange }: {
  label: string; value: string; choices: readonly Key[]; labels: Record<Key, string>; onChange: (value: string) => void;
}) {
  return <label className="admin-field">{label}<select value={value} onChange={event => onChange(event.target.value)}>
    <option value="">الكل</option>{choices.map(choice => <option key={choice} value={choice}>{labels[choice]}</option>)}
  </select></label>;
}

export function CatalogCoverageView({ report, stale, draft, onOpen }: {
  report: CatalogCoverage; stale: boolean; draft: StudioDataset; onOpen: OpenMigrationTarget;
}) {
  const [filters, setFilters] = useState({ query: "", stream: "", wave: "", eligibility: "", disposition: "" });
  const [limit, setLimit] = useState(20);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const reverted = revertedReleases(report);
  const term = filters.query.trim().toLowerCase();
  const matches = report.rows.map(row => ({ row, active: activeCoverageDecision(row, reverted) })).filter(({ row, active }) =>
    (!filters.stream || row.collection === filters.stream) && (!filters.wave || row.wave === filters.wave) &&
    (!filters.eligibility || (active?.eligibility ?? "unassessed") === filters.eligibility) &&
    (!filters.disposition || (active?.disposition ?? "pending-review") === filters.disposition) &&
    [coverageKey(row), row.label].some(text => text.toLowerCase().includes(term)));
  const change = (field: keyof typeof filters) => (value: string) => {
    setFilters(current => ({ ...current, [field]: value }));
    setLimit(20);
  };
  const owner = (target: MigrationTarget) => !stale && collectionRecords(draft, target.collection).some(record => record.id === target.id)
    ? onOpen : undefined;

  return <section className="admin-stack admin-coverage" aria-label="مراجعة تغطية الفهرس">
    <h4 ref={heading} tabIndex={-1}>مراجعة تغطية الفهرس</h4>
    {stale && <p role="status">تغيّرت مساحة العمل. أنشئ تقرير تغطية جديدًا للمراجعات الحالية.</p>}
    <dl className="admin-review-revisions">
      <div><dt>المسودة</dt><dd>{report.target.draft.revision} · الإصدار {report.target.draft.schemaVersion}</dd></div>
      <div><dt>النسخة المنشورة</dt><dd>{report.target.published.revision} · الإصدار {report.target.published.schemaVersion}</dd></div>
    </dl>
    <label className="admin-field">ابحث في تغطية الفهرس<input type="search" dir="auto" value={filters.query}
      onChange={event => change("query")(event.target.value)} /></label>
    <CoverageFilter label="مجموعة المصدر" value={filters.stream} choices={legacyCollections} labels={explorerCollectionLabels} onChange={change("stream")} />
    <CoverageFilter label="موجة الترحيل" value={filters.wave} choices={coverageWaves} labels={waveLabels} onChange={change("wave")} />
    <CoverageFilter label="الأهلية" value={filters.eligibility} choices={coverageEligibility} labels={eligibilityLabels} onChange={change("eligibility")} />
    <CoverageFilter label="القرار الحالي" value={filters.disposition} choices={coverageDispositions} labels={dispositionLabels} onChange={change("disposition")} />
    <p role="status">النتائج: {matches.length} من {report.rows.length}</p>
    {matches.slice(0, limit).map(({ row, active }) => <details className="admin-change" key={coverageKey(row)} data-coverage-key={coverageKey(row)}>
      <summary><bdi>{row.label}</bdi> · {explorerCollectionLabels[row.collection]} · {dispositionLabels[active?.disposition ?? "pending-review"]}</summary>
      <div className="admin-stack">
        <p><bdi dir="ltr">{coverageKey(row)}</bdi> · {waveLabels[row.wave]} · {eligibilityLabels[active?.eligibility ?? "unassessed"]}</p>
        <p><bdi>{active?.reason ?? row.reason}</bdi></p>
        <MigrationEvidence row={row} open={stale ? undefined : onOpen} />
        {row.existingBindings.length > 0 && <div><strong>الروابط الخارجية في النسخة المنشورة</strong><ul>{row.existingBindings.map(target =>
          <li key={coverageKey(target)}><MigrationTargetLabel target={target} open={owner(target)} /></li>)}</ul></div>}
        {row.history.length > 0 && <div><strong>سجل القرارات</strong><ol>{row.history.map(decision =>
          <li key={decision.revision} className="admin-stack">
            <p>{dispositionLabels[decision.disposition]} · {eligibilityLabels[decision.eligibility]} · {decision.revision} · <bdi>{decision.reviewer}</bdi></p>
            <p><bdi>{decision.reason}</bdi></p>
            {decision.releaseRevision !== undefined && <p>النشر {decision.releaseRevision}{reverted.has(decision.releaseRevision) && " · استُعيدت النسخة السابقة"}</p>}
            {decision.evidence.map((text, index) => <p key={index}><bdi>{text}</bdi></p>)}
            {decision.targets.length > 0 && <ul>{decision.targets.map(target => <li key={coverageKey(target)}>
              {target.role === "primary" ? "السجل الأساسي" : "سجل تابع"} · <MigrationTargetLabel target={target} open={owner(target)} />
            </li>)}</ul>}
            {decision.citations.length > 0 && <ul>{decision.citations.map(({ id, locator }) => <li key={id}><bdi>{id}</bdi> · <bdi>{locator}</bdi></li>)}</ul>}
            {decision.revisit && <p>متابعة <bdi>{decision.revisit.owner}</bdi> · <bdi>{decision.revisit.condition}</bdi></p>}
          </li>)}</ol></div>}
      </div>
    </details>)}
    {matches.length > limit && <button type="button" className="admin-button" onClick={() => setLimit(limit + 20)}>عرض نتائج أخرى</button>}
  </section>;
}
