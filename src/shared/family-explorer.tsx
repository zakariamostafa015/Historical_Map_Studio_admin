import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { closestCommonAncestors, genealogyIndex, reachableAncestors, recordedAncestry, recordedSiblings,
  relatedPerson, relationshipByGeneration, visibleFamily,
  type GenealogyIndex, type RelationshipClaim } from "../domain/genealogy";
import { confidenceNames, historicalDateText } from "../domain/history-presentation";
import { normalizeSearchText } from "../domain/search-text";
import type { StudioDataset } from "../domain/studio-data";
import { FamilyCanvas } from "./family-canvas";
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

function kinshipText(first: number, second: number) {
  const number = (value: number) => value.toLocaleString("ar-EG");
  const relationship = relationshipByGeneration(first, second);
  switch (relationship.kind) {
    case "direct": return `نَسَب مباشر · ${number(relationship.generations)} من أجيال الفصل`;
    case "shared-parent": return "يتشاركان والدًا مسجلًا";
    case "parent-sibling-line": return `أحدهما أخ أو أخت لسلف الآخر على بُعد ${number(relationship.generations)} من الأجيال منه`;
    case "cousins": return `قرابة أبناء عمومة من الدرجة ${number(relationship.degree)}${relationship.removal
      ? `، بفارق ${number(relationship.removal)} من الأجيال` : "، في الجيل نفسه"}`;
  }
}

const generationOptions = [4, 6, 8, 10, 12];

function FamilyPair({ dataset, index, first, second, matches }: {
  dataset: StudioDataset; index: GenealogyIndex; first: string; second: string;
  matches?: ReturnType<typeof closestCommonAncestors>;
}) {
  const [maxDepth, setMaxDepth] = useState(8);
  const common = useMemo(() => matches ?? closestCommonAncestors(index, first, second), [index, first, second, matches]);
  const result = useRef<HTMLElement>(null);
  useEffect(() => {
    result.current?.focus({ preventScroll: true });
  }, [first, second]);
  const number = (value: number) => value.toLocaleString("ar-EG");
  const name = (id: string) => index.people.get(id)?.name.ar;
  if (common.length) return <section ref={result} tabIndex={-1} className="family-pair" aria-label="نتيجة مقارنة النسب">
    <p role="status"><strong>أقرب سلف مشترك:</strong> {common.map(item => name(item.id)).join("، ")}
      {common.length > 1 ? " · أسلاف متساوون في القرب" : ` · ${kinshipText(common[0].paths[0].length, common[0].paths[1].length)}`}</p>
    <ul className="family-related">{common.map(({ id, paths: [left, right] }) => <li key={id}>
      {common.length > 1 && <p><strong><bdi>{name(id)}</bdi></strong> · {kinshipText(left.length, right.length)}</p>}
      {([first, second] as const).map((subject, position) => {
        const path = position === 0 ? left : right;
        return <details key={subject} className="family-evidence">
          <summary><bdi>{name(subject)}</bdi> · {path.length ? `السلف المشترك على بُعد ${number(path.length)} من الأجيال` : "هو السلف المشترك"}</summary>
          {path.map(claim => <ClaimEvidence key={claim.id} claim={claim} index={index} dataset={dataset} />)}
        </details>;
      })}
    </li>)}</ul>
  </section>;
  return <section ref={result} tabIndex={-1} className="family-pair" aria-label="نتيجة مقارنة النسب">
    <p role="status">لم يظهر سلف مشترك في الأنساب الموثقة المتاحة. هذه الأنساب المسجلة لكل شخصية.</p>
    <div className="family-controls"><label>أقصى عدد للأجيال المعروضة<select value={maxDepth} onChange={event => setMaxDepth(Number(event.target.value))}>
      {generationOptions.map(depth => <option key={depth} value={depth}>{number(depth)}</option>)}
    </select></label></div>
    <div className="family-ancestries">{[first, second].map(id => {
      const generations = Map.groupBy(recordedAncestry(index, id, maxDepth), row => row.distance);
      return <section key={id} aria-label={`نسب ${name(id)}`}>
        <h3><bdi>{name(id)}</bdi></h3>
        {generations.size ? <ol className="family-related">{[...generations].map(([distance, people]) =>
          <li key={distance} data-family-generation={distance}><strong>الجيل {number(distance)}</strong> · {people.map(person => name(person.id)).join("، ")}</li>)}</ol>
          : <p>لا توجد صلة والدية موثقة في البيانات الحالية.</p>}
      </section>;
    })}</div>
  </section>;
}

type FamilyExplorerProps = {
  dataset: StudioDataset; personId: string; onProfile?: (id: string) => void; claimId?: string; overview?: boolean;
};

export function FamilyExplorer(props: FamilyExplorerProps) {
  return props.overview ? <OverviewFamily {...props} /> : <ScopedFamily {...props} />;
}

function OverviewFamily({ dataset, personId, onProfile, claimId }: FamilyExplorerProps) {
  const index = useMemo(() => genealogyIndex(dataset), [dataset]);
  const [selection, setSelection] = useState<string[]>([]);
  const [mode, setMode] = useState<"tree" | "list">("tree");
  const [listScope, setListScope] = useState<"all" | "ancestors" | "descendants">("all");
  const [listRoot, setListRoot] = useState(personId);
  const [search, setSearch] = useState("");
  const [locate, setLocate] = useState<{ id: string }>();
  const [notice, setNotice] = useState("");
  const selected = selection.filter(id => index.people.has(id));
  const first = selected.at(0);
  const second = selected.at(1);
  const common = first && second ? closestCommonAncestors(index, first, second) : [];
  const highlighted = new Set(selected);
  const pathClaims = new Set<string>();
  for (const ancestor of common) for (const path of ancestor.paths) for (const claim of path) {
    highlighted.add(claim.fromPersonId);
    highlighted.add(claim.toPersonId);
    pathClaims.add(claim.id);
  }
  const people = useMemo(() => [...index.people.values()].map(person => ({ person, keys: [person.name, ...person.aliases]
    .flatMap(name => [name.ar, name.en ?? ""]).map(normalizeSearchText) })), [index]);
  const roots = useMemo(() => reachableAncestors(index, personId), [index, personId]);
  const activeRoot = listScope === "ancestors" && roots.includes(listRoot) ? listRoot : personId;
  const listIds = mode === "list" && listScope !== "all" ? new Set(visibleFamily(index, activeRoot, listScope,
    new Set(index.people.keys())).map(row => row.id)) : undefined;
  const query = normalizeSearchText(search);
  const results = query ? people.filter(({ keys }) => keys.some(key => key.includes(query)))
    .sort((a, b) => Number(b.keys.includes(query)) - Number(a.keys.includes(query))).slice(0, 8) : [];
  const evidence = claimId ? [...index.claims.values()].flat().find(claim => claim.id === claimId) : undefined;
  const focusedClaims = first && !second ? [...new Map((index.claims.get(first) ?? []).flatMap(claim =>
    claim.disputeId ? index.disputes.get(claim.disputeId) ?? [claim] : [claim]).map(claim => [claim.id, claim])).values()] : [];

  function choose(id: string) {
    setNotice("");
    if (selected.includes(id)) setSelection(selected.filter(key => key !== id));
    else if (selected.length < 2) setSelection([...selected, id]);
    else setNotice("ألغِ اختيار أحد الشخصين لتختار شخصية أخرى.");
  }

  function find(id: string) {
    setMode("tree");
    setLocate({ id });
    setSearch("");
    if (!selected.includes(id) && selected.length < 2) choose(id);
    setNotice(`تم إظهار ${index.people.get(id)?.name.ar}`);
  }

  return <section className="family-overview" aria-label="الأنساب">
    <div className="family-overview-controls">
      <div className="family-tree-search">
        <label className="family-sr-only" htmlFor={`${personId}-family-search`}>ابحث في شجرة القرابة</label>
        <input id={`${personId}-family-search`} type="search" value={search} placeholder="ابحث عن اسم أو كنية"
          onChange={event => setSearch(event.target.value)} onKeyDown={event => {
            if (event.key === "Escape" && search) { event.stopPropagation(); setSearch(""); }
            if (event.key === "Enter" && results.length) { event.preventDefault(); find(results[0].person.id); }
          }} />
        {!!query && <div className="family-search-results" aria-label="نتائج البحث في الشجرة">
          {results.length ? results.map(({ person }) => <button type="button" className="map-action" key={person.id}
            onClick={() => find(person.id)}><bdi>{person.name.ar}</bdi></button>) : <p role="status">لا توجد أسماء مطابقة.</p>}
        </div>}
      </div>
      <div className="family-canvas-actions" role="group" aria-label="طريقة عرض الأنساب">
        <button type="button" className="map-action" aria-pressed={mode === "tree"} onClick={() => { setLocate(undefined); setMode("tree"); }}>الشجرة</button>
        <button type="button" className="map-action" aria-pressed={mode === "list"} onClick={() => setMode("list")}>القائمة</button>
      </div>
    </div>
    <div className="family-overview-layout" data-selection={selected.length || evidence ? "active" : undefined}>
      {mode === "tree" ? <FamilyCanvas index={index} selected={selected} highlighted={highlighted} pathClaims={pathClaims} locate={locate} onChoose={choose} />
        : <div className="family-overview-list">
          <div className="family-controls">
            <label>نطاق القائمة<select value={listScope} onChange={event => setListScope(event.target.value as typeof listScope)}>
              <option value="all">الشجرة الكاملة</option><option value="ancestors">الأسلاف</option><option value="descendants">الذرية</option>
            </select></label>
            {listScope === "ancestors" && roots.length > 1 && <label>جذر العرض<select value={activeRoot} onChange={event => setListRoot(event.target.value)}>
              {roots.map(id => <option key={id} value={id}>{index.people.get(id)?.name.ar}</option>)}
            </select></label>}
          </div>
          <ul className="family-branches" data-family-selection={selected.length || undefined}
            aria-label={listScope === "all" ? "قائمة القرابة الكاملة" : listScope === "ancestors" ? "فروع الأسلاف" : "فروع الذرية"}>
            {(listIds ? people.filter(({ person }) => listIds.has(person.id)) : people).map(({ person }) => {
              const id = person.id;
              const active = selected.includes(id);
              const claims = index.claims.get(id) ?? [];
              return <li key={id} data-person-id={id} data-family-selected={active}>
                <div className="family-node"><button type="button" className="map-action family-person" aria-pressed={active}
                  aria-disabled={selected.length === 2 && !active || undefined} onClick={() => choose(id)}><bdi>{person.name.ar}</bdi></button>
                {onProfile && <button type="button" className="map-action" data-family-profile={id}
                  aria-label={`عرض ملف ${person.name.ar}`} onClick={() => onProfile(id)}>الملف</button>}</div>
                {claims.length > 0 && <details className="family-evidence"><summary>أدلة القرابة · {claims.length.toLocaleString("ar-EG")}</summary>
                  {claims.map(claim => <ClaimEvidence key={claim.id} claim={claim} index={index} dataset={dataset} />)}
                </details>}
              </li>;
            })}
          </ul>
        </div>}
      <aside className="family-overview-result" aria-label="تفاصيل اختيار الأنساب">
        <h3>{second ? "صلة النسب" : first ? "الشخصية المختارة" : "مقارنة شخصين"}</h3>
        {selected.length > 0 && <div className="family-selected-people">
          {selected.map(id => <div key={id}><bdi>{index.people.get(id)?.name.ar}</bdi>
            <button type="button" className="map-action" aria-label={`إلغاء اختيار ${index.people.get(id)?.name.ar}`} onClick={() => choose(id)}>إلغاء</button>
          </div>)}
        </div>}
        <p className="family-sr-only" role="status">{notice}</p>
        {first && second ? <FamilyPair dataset={dataset} index={index} first={first} second={second} matches={common} />
          : <p>{first ? "اختر شخصًا ثانيًا لإظهار صلة النسب." : "اختر شخصين من الشجرة لمعرفة صلة النسب."}</p>}
        {first && !second && onProfile && <button type="button" className="map-action" data-family-profile={first} onClick={() => onProfile(first)}>عرض الملف الشخصي</button>}
        {focusedClaims.length > 0 && <details className="family-evidence"><summary>أدلة القرابة</summary>
          {focusedClaims.map(claim => <ClaimEvidence key={claim.id} claim={claim} index={index} dataset={dataset} />)}
        </details>}
        {first && !second && !focusedClaims.length && <p>لا توجد روابط قرابة موثقة في سجل الشخصية.</p>}
        {evidence && <ClaimEvidence key={evidence.id} claim={evidence} index={index} dataset={dataset} highlight />}
      </aside>
    </div>
  </section>;
}

function ScopedFamily({ dataset, personId, onProfile, claimId }: FamilyExplorerProps) {
  const index = useMemo(() => genealogyIndex(dataset), [dataset]);
  const [direction, setDirection] = useState<"ancestors" | "descendants">("ancestors");
  const [rootChoice, setRootChoice] = useState(personId);
  const [mode, setMode] = useState<"tree" | "list">("tree");
  const [expansion, setExpansion] = useState<{ key: string; ids: Set<string> }>();
  const [selection, setSelection] = useState<string[]>([]);
  const selected = selection.filter(id => index.people.has(id));
  const ancestors = useMemo(() => reachableAncestors(index, personId), [index, personId]);
  const root = direction !== "ancestors" || !ancestors.includes(rootChoice) ? personId : rootChoice;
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
  const relatives = { full: "أخوة أشقاء", half: "أخوة لأب أو لأم", recorded: "والد مشترك موثّق" } as const;

  function choose(id: string) {
    setSelection(current => {
      const valid = current.filter(key => index.people.has(key));
      if (valid.includes(id)) return valid.filter(key => key !== id);
      return valid.length < 2 ? [...valid, id] : valid;
    });
  }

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
    {subjectClaims.length === 0 && <p>لا توجد روابط قرابة موثقة في سجل الشخصية.</p>}
    {subjectClaims.length > 0 && <>
      <div className="family-controls">
        <label>اتجاه الشجرة<select aria-label="اتجاه الشجرة" value={direction}
          onChange={event => setDirection(event.target.value as typeof direction)}>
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
      <div className="family-controls">
        <label>اختيار شخص للمقارنة<select value="" disabled={selected.length === 2} onChange={event => choose(event.target.value)}>
          <option value="">اختر من السجلات</option>
          {[...index.people.values()].filter(person => !selected.includes(person.id)).map(person =>
            <option key={person.id} value={person.id}>{person.name.ar}</option>)}
        </select></label>
        {selected.map(id => <button className="map-action" type="button" key={id} onClick={() => choose(id)}>
          إلغاء اختيار <bdi>{index.people.get(id)?.name.ar}</bdi>
        </button>)}
      </div>
      {selected.length === 1 && <p role="status">اختر شخصًا ثانيًا لإظهار صلة النسب.</p>}
      {selected.length === 2 && <FamilyPair dataset={dataset} index={index} first={selected[0]} second={selected[1]} />}
      <ul className="family-branches" data-family-layout={mode} data-family-selection={selected.length || undefined}
        aria-label={direction === "ancestors" ? "فروع الأسلاف" : "فروع الذرية"}>
        {rows.map(row => {
          const label = index.people.get(row.id)?.name.ar;
          const active = selected.includes(row.id);
          return <li key={row.id} data-person-id={row.id} data-family-selected={active} style={{ "--family-depth": Math.min(row.depth, 3) } as CSSProperties}>
            <div className="family-node"><button type="button" className="map-action family-person" aria-pressed={active}
              aria-disabled={selected.length === 2 && !active || undefined} onClick={() => choose(row.id)}><bdi>{label}</bdi></button>
              {onProfile && row.id !== personId && <button type="button" className="map-action" aria-label={`عرض ملف ${label}`}
                data-family-profile={row.id} onClick={() => onProfile(row.id)}>الملف</button>}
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
    </>}
  </section>;
}
