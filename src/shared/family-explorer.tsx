import { useMemo, useState, type CSSProperties } from "react";
import { closestCommonAncestors, genealogyIndex, reachableAncestors, recordedSiblings, relatedPerson, visibleFamily,
  type GenealogyIndex, type RelationshipClaim } from "../domain/genealogy";
import { confidenceNames, historicalDateText } from "../domain/history-presentation";
import type { StudioDataset } from "../domain/studio-data";
import { HistoricalEvidence } from "./historical-evidence";
import { MiniGenealogy } from "./mini-genealogy";

function ClaimEvidence({ claim, index, dataset, highlight }: {
  claim: RelationshipClaim; index: GenealogyIndex; dataset: StudioDataset; highlight?: boolean;
}) {
  const name = claim.kind === "spouse" ? "زواج" : claim.parentRole === "father" ? "أب" : claim.parentRole === "mother" ? "أم" : "والد";
  return <details className="map-history-claims family-evidence" open={highlight}>
    <summary><bdi>{index.people.get(claim.fromPersonId)?.name.ar}</bdi> · {name} · <bdi>{index.people.get(claim.toPersonId)?.name.ar}</bdi></summary>
    <p>{confidenceNames[claim.confidence]}{claim.validDuring && <> · <bdi>{historicalDateText(claim.validDuring)}</bdi></>}</p>
    {claim.originalText && <blockquote dir="auto">{claim.originalText}</blockquote>}
    <HistoricalEvidence ids={claim.citationIds} dataset={dataset} exact />
  </details>;
}

export function FamilyExplorer({ dataset, personId, onProfile, claimId }: {
  dataset: StudioDataset; personId: string; onProfile?: (id: string) => void; claimId?: string;
}) {
  const index = useMemo(() => genealogyIndex(dataset), [dataset]);
  const [direction, setDirection] = useState<"ancestors" | "descendants">("ancestors");
  const [rootChoice, setRootChoice] = useState(personId);
  const [mode, setMode] = useState<"tree" | "list">("tree");
  const [expansion, setExpansion] = useState<{ key: string; ids: Set<string> }>();
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [compare, setCompare] = useState("");
  const ancestors = useMemo(() => reachableAncestors(index, personId), [index, personId]);
  const root = direction === "descendants" || !ancestors.includes(rootChoice) ? personId : rootChoice;
  const viewKey = direction + "/" + root;
  const expanded = expansion?.key === viewKey ? expansion.ids : new Set([root]);
  const rows = visibleFamily(index, root, direction, expanded);
  const subjectClaims = index.claims.get(personId) ?? [];
  const selectedClaim = subjectClaims.find(claim => claim.id === claimId);
  const spouses = subjectClaims.filter(claim => claim.kind === "spouse" && claim.confidence === "documented");
  const uncertain = new Map<string, RelationshipClaim>();
  for (const claim of subjectClaims) {
    if (claim.confidence === "documented") continue;
    for (const alternative of claim.disputeId ? index.disputes.get(claim.disputeId) ?? [claim] : [claim]) {
      uncertain.set(alternative.id, alternative);
    }
  }
  const siblings = recordedSiblings(index, personId);
  const common = comparisonOpen && compare ? closestCommonAncestors(index, personId, compare) : [];
  const relatives = { full: "أخوة أشقاء", half: "أخوة لأب أو لأم", recorded: "والد مشترك موثّق" } as const;

  function name(id: string) {
    const person = index.people.get(id);
    if (!person) return null;
    return onProfile && id !== personId
      ? <button type="button" className="map-action" data-family-profile={id} onClick={() => onProfile(id)}><bdi>{person.name.ar}</bdi></button>
      : <strong><bdi>{person.name.ar}</bdi></strong>;
  }
  const evidence = (claim: RelationshipClaim) =>
    <ClaimEvidence key={claim.id} claim={claim} index={index} dataset={dataset} />;
  if (!index.people.has(personId)) return <p role="status">الشخصية غير متاحة في هذه النسخة.</p>;

  return <section className="family-explorer" aria-label="شجرة القرابة">
    <MiniGenealogy dataset={dataset} personId={personId} />
    {selectedClaim && <ClaimEvidence claim={selectedClaim} index={index} dataset={dataset} highlight />}
    {subjectClaims.length === 0 ? <p role="status">لا توجد روابط قرابة موثقة في سجل الشخصية.</p> : <>
      <div className="family-controls">
        <label>اتجاه الشجرة<select aria-label="اتجاه الشجرة" value={direction}
          onChange={event => setDirection(event.target.value === "descendants" ? "descendants" : "ancestors")}>
          <option value="ancestors">الأسلاف</option><option value="descendants">الذرية</option>
        </select></label>
        {direction === "ancestors" && ancestors.length > 1 && <label>جذر العرض<select aria-label="جذر العرض"
          value={root} onChange={event => setRootChoice(event.target.value)}>
          {ancestors.map(id => <option key={id} value={id}>{index.people.get(id)?.name.ar}</option>)}
        </select></label>}
        <button type="button" className="map-action" onClick={() => setMode(mode === "tree" ? "list" : "tree")}>
          {mode === "tree" ? "عرض قائمة القرابة" : "عرض شجرة القرابة"}
        </button>
      </div>
      <ul className="family-branches" data-family-layout={mode} aria-label={direction === "ancestors" ? "فروع الأسلاف" : "فروع الذرية"}>
        {rows.map(row => {
          const label = index.people.get(row.id)?.name.ar;
          return <li key={row.id} data-person-id={row.id} style={{ "--family-depth": Math.min(row.depth, 3) } as CSSProperties}>
            <div className="family-node">{name(row.id)}
              {!!row.depth && <span className="family-generation">الجيل {row.depth}</span>}
              {index[direction].has(row.id) && <button type="button" className="map-action" aria-expanded={expanded.has(row.id)}
                aria-label={(expanded.has(row.id) ? "طي فرع " : "توسيع فرع ") + label} onClick={() => {
                  const ids = new Set(expanded);
                  if (ids.has(row.id)) ids.delete(row.id);
                  else ids.add(row.id);
                  setExpansion({ key: viewKey, ids });
                }}>{expanded.has(row.id) ? "طي الفرع" : "توسيع الفرع"}</button>}
            </div>
            {row.claims.map(evidence)}
          </li>;
        })}
      </ul>
      {!index[direction].has(root) && <p>لا توجد روابط موثقة في هذا الاتجاه.</p>}
      {!!spouses.length && <section><h3>الزواج</h3><ul className="family-related">{spouses.map(claim => <li key={claim.id}>
        {name(relatedPerson(claim, personId))}{evidence(claim)}
      </li>)}</ul></section>}
      {!!siblings.length && <section><h3>الإخوة والأخوات</h3><ul className="family-related">{siblings.map(sibling => <li key={sibling.id}>
        <div className="family-node">{name(sibling.id)}<span>{relatives[sibling.kind]}</span></div>{sibling.claims.map(evidence)}
      </li>)}</ul></section>}
      {!!uncertain.size && <details className="map-history-claims family-evidence">
        <summary>الأقوال المتعارضة والعلاقات غير المؤكدة</summary>
        {[...uncertain.values()].map(evidence)}
      </details>}
      <details className="map-history-claims family-evidence" onToggle={event => setComparisonOpen(event.currentTarget.open)}>
        <summary>أقرب الأسلاف المشتركين</summary>
        {comparisonOpen && <>
          <label className="family-controls">قارن مع شخصية<select aria-label="قارن مع شخصية"
            value={compare} onChange={event => setCompare(event.target.value)}>
            <option value="">اختر شخصية</option>
            {[...index.people.values()].filter(person => person.id !== personId && index.claims.has(person.id)).map(person =>
              <option key={person.id} value={person.id}>{person.name.ar}</option>)}
          </select></label>
          {compare && (common.length ? <ul className="family-related">{common.map(result => <li key={result.id}>
            {name(result.id)}
            {result.paths.map((path, i) => <div key={i}><p>المسار إلى <bdi>{index.people.get(i === 0 ? personId : compare)?.name.ar}</bdi></p>
              {path.length ? path.map(evidence) : <small>الشخصية نفسها هي السلف المشترك.</small>}
            </div>)}
          </li>)}</ul> : <p role="status">لا يظهر سلف مشترك في الروابط الموثقة.</p>)}
        </>}
      </details>
    </>}
  </section>;
}
