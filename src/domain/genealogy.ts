import type { DataIssue } from "./data-validation";
import type { DatePoint } from "./data-values";
import type { RecordDiff } from "./data-transfer";
import { datesDisjoint } from "./historical-year";
import { collectionRecords, relationshipCollection, type StudioDataset, type StudioRecord } from "./studio-data";

export type RelationshipClaim = StudioRecord<typeof relationshipCollection>;
type Parentage = Extract<RelationshipClaim, { kind: "parentage" }>;
type Direction = "ancestors" | "descendants";

export function relatedPerson(claim: RelationshipClaim, personId: string) {
  return claim.fromPersonId === personId ? claim.toPersonId : claim.fromPersonId;
}

export function personClaims(dataset: StudioDataset, personId: string) {
  return collectionRecords(dataset, relationshipCollection).filter(claim =>
    claim.fromPersonId === personId || claim.toPersonId === personId);
}

export function paternalLine(dataset: StudioDataset, personId: string) {
  const people = new Map(dataset.collections.characters.map(person => [person.id, person]));
  const sources = new Set(dataset.collections.sources.filter(row => row.editorialStatus !== "rejected").map(row => row.id));
  const evidence = new Set(dataset.collections.citations.filter(row => row.editorialStatus !== "rejected" &&
    row.locator.value.trim() && sources.has(row.sourceId)).map(row => row.id));
  const claims = collectionRecords(dataset, relationshipCollection).filter(claim =>
    claim.kind === "parentage" && claim.parentRole === "father" && claim.editorialStatus !== "rejected");
  const line: { person: StudioRecord<"characters">; generation: number; citationIds: string[] }[] = [];
  const subject = people.get(personId);
  if (!subject) return line;
  line.push({ person: subject, generation: 0, citationIds: [] });
  const seen = new Set([personId]);
  for (let generation = 1; generation <= 3; generation++) {
    const child = line.at(-1)!.person;
    const candidates = claims.filter(claim => claim.toPersonId === child.id);
    const fathers = new Set(candidates.map(claim => claim.fromPersonId));
    if (fathers.size !== 1) break;
    const father = people.get([...fathers][0]);
    if (!father || father.editorialStatus === "rejected" || seen.has(father.id)) break;
    const ids = candidates.filter(isLineage).flatMap(claim => {
      return claim.citationIds.length && claim.citationIds.every(id => evidence.has(id)) ? claim.citationIds : [];
    });
    if (!ids.length || candidates.some(claim => claim.disputeId || claim.confidence === "disputed")) break;
    seen.add(father.id);
    line.push({ person: father, generation, citationIds: [...new Set(ids)] });
  }
  return line.reverse();
}

function isLineage(claim: RelationshipClaim): claim is Parentage {
  return claim.kind === "parentage" && claim.confidence === "documented" && !claim.disputeId;
}

function periodKey(claim: RelationshipClaim) {
  const period = claim.validDuring;
  if (!period || period.kind === "unknown") return null;
  const point = (value: DatePoint) => [value.year,
    value.precision === "year" ? null : value.month, value.precision === "day" ? value.day : null];
  return period.kind === "point" ? [period.calendar, point(period.date), point(period.date)]
    : [period.calendar, point(period.start), point(period.end)];
}

export function relationshipIssues(claims: RelationshipClaim[]): DataIssue[] {
  const issues: DataIssue[] = [];
  const seen = new Set<string>();
  const indegree = new Map<string, number>();
  const children = new Map<string, Parentage[]>();
  const parentRoles = new Map<string, Parentage[]>();
  const disputeSubjects = new Map<string, { child: string; role: string | undefined }>();

  function issue(claim: RelationshipClaim, field: string, code: string, message: string) {
    issues.push({ collection: relationshipCollection, recordId: claim.id, path: [field], code, message });
  }

  for (const claim of claims) {
    const { fromPersonId: from, toPersonId: to, disputeId } = claim;
    if (from === to) issue(claim, "toPersonId", "self_relationship", "Choose two different characters.");
    const endpoints = claim.kind === "spouse" ? [from, to].sort() : [from, to];
    const key = JSON.stringify([claim.kind, endpoints, claim.kind === "parentage" ? claim.parentRole : null, periodKey(claim)]);
    if (seen.has(key)) issue(claim, "toPersonId", "duplicate_relationship", "Attach independent evidence to the existing proposition.");
    seen.add(key);

    if (disputeId) {
      if (claim.kind !== "parentage" || claim.confidence !== "disputed") {
        issue(claim, "disputeId", "invalid_dispute", "An alternative group contains disputed parentage claims.");
      } else {
        const subject = disputeSubjects.get(disputeId);
        if (subject && (subject.child !== to || subject.role !== claim.parentRole)) {
          issue(claim, "disputeId", "invalid_dispute", "Alternatives must describe the same child and parent role.");
        }
        disputeSubjects.set(disputeId, { child: to, role: claim.parentRole });
      }
    }
    if (claim.kind === "parentage" && claim.parentRole) {
      const slot = `${to}/${claim.parentRole}`;
      const siblings = parentRoles.get(slot) ?? [];
      for (const other of siblings) {
        const disjoint = claim.validDuring && other.validDuring && claim.validDuring.calendar === other.validDuring.calendar &&
          datesDisjoint(claim.validDuring, other.validDuring);
        if (from !== other.fromPersonId && !disjoint && (!disputeId || disputeId !== other.disputeId)) {
          issue(claim, "disputeId", "competing_parentage", "Group overlapping alternatives for the same parent role before saving.");
          break;
        }
      }
      siblings.push(claim);
      parentRoles.set(slot, siblings);
    }
    if (!isLineage(claim) || from === to) continue;
    indegree.set(from, indegree.get(from) ?? 0);
    indegree.set(to, (indegree.get(to) ?? 0) + 1);
    const edges = children.get(from) ?? [];
    edges.push(claim);
    children.set(from, edges);
  }

  const queue = [...indegree].filter(([, count]) => count === 0).map(([id]) => id);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    for (const edge of children.get(queue[cursor]) ?? []) {
      const id = edge.toPersonId;
      const count = indegree.get(id)! - 1;
      indegree.set(id, count);
      if (count === 0) queue.push(id);
    }
  }
  for (const [id, edges] of children) {
    if (indegree.get(id) === 0) continue;
    for (const edge of edges) if (indegree.get(edge.toPersonId) !== 0) {
      issue(edge, "toPersonId", "lineage_cycle", "This lineage contains a parentage cycle.");
    }
  }
  return issues;
}

export function genealogyEvidenceIssues(changes: RecordDiff[], draft: StudioDataset): DataIssue[] {
  const groups = Map.groupBy(collectionRecords(draft, relationshipCollection).filter(claim => claim.disputeId), claim => claim.disputeId);
  return changes.flatMap(({ collection, id, before, after }): DataIssue[] => {
    if (collection !== relationshipCollection) return [];
    const issues: DataIssue[] = [];
    if (after && "fromPersonId" in after && !after.citationIds.length) {
      issues.push({ collection, recordId: id, path: ["citationIds"], code: "missing_genealogy_evidence",
        message: "Attach a claim-specific citation with an exact locator." });
    }
    const disputeIds = new Set([before, after].flatMap(row => row && "disputeId" in row && row.disputeId ? [row.disputeId] : []));
    for (const disputeId of disputeIds) {
      const group = groups.get(disputeId);
      if (group && (new Set(group.map(row => row.fromPersonId)).size < 2 || group.some(row => !row.citationIds.length))) {
        issues.push({ collection, recordId: id, path: ["disputeId"], code: "incomplete_genealogy_dispute",
          message: "A published dispute needs at least two competing propositions, each with its own evidence." });
      }
    }
    return issues;
  });
}

export function genealogyIndex(dataset: StudioDataset) {
  const people = new Map(dataset.collections.characters.filter(person => person.editorialStatus !== "rejected").map(person => [person.id, person]));
  const sources = new Set(dataset.collections.sources.filter(source => source.editorialStatus !== "rejected").map(source => source.id));
  const citations = new Set(dataset.collections.citations.filter(citation => citation.editorialStatus !== "rejected" &&
    citation.locator.value.trim() && sources.has(citation.sourceId)).map(citation => citation.id));
  const claims = new Map<string, RelationshipClaim[]>();
  const ancestors = new Map<string, Parentage[]>();
  const descendants = new Map<string, Parentage[]>();
  const disputes = new Map<string, RelationshipClaim[]>();
  const rows = collectionRecords(dataset, relationshipCollection).toSorted((a, b) => a.id.localeCompare(b.id, "en"));

  function append<T>(index: Map<string, T[]>, id: string, value: T) {
    const entries = index.get(id);
    if (entries) entries.push(value);
    else index.set(id, [value]);
  }

  for (const claim of rows) {
    const { fromPersonId: from, toPersonId: to } = claim;
    if (claim.editorialStatus === "rejected" || from === to || !people.has(from) || !people.has(to)) continue;
    if (!claim.citationIds.length || !claim.citationIds.every(id => citations.has(id))) continue;
    append(claims, from, claim);
    append(claims, to, claim);
    if (claim.disputeId) append(disputes, claim.disputeId, claim);
    if (isLineage(claim)) {
      append(ancestors, to, claim);
      append(descendants, from, claim);
    }
  }
  return { people, claims, ancestors, descendants, disputes };
}

export type GenealogyIndex = ReturnType<typeof genealogyIndex>;

export function fullFamily(index: GenealogyIndex) {
  const nodes = [...index.people.keys()].map(id => ({ id, depth: 0, claims: index.ancestors.get(id) ?? [] }));
  const people = new Map(nodes.map(node => [node.id, node]));
  const pending = new Map(nodes.map(node => [node.id, node.claims.length]));
  const order = nodes.filter(node => !node.claims.length);
  for (let cursor = 0; cursor < order.length; cursor++) {
    const node = order[cursor];
    for (const edge of index.descendants.get(node.id) ?? []) {
      const child = people.get(edge.toPersonId)!;
      child.depth = Math.max(child.depth, node.depth + 1);
      const remaining = pending.get(child.id)! - 1;
      pending.set(child.id, remaining);
      if (!remaining) order.push(child);
    }
  }
  // A working snapshot can contain a cycle before validation. Keep its people selectable.
  return [...order, ...nodes.filter(node => pending.get(node.id)! > 0)];
}

export function familyBranches(index: GenealogyIndex, personId: string, direction: Direction) {
  const grouped = Map.groupBy(index[direction].get(personId) ?? [], edge => relatedPerson(edge, personId));
  return [...grouped].map(([id, claims]) => ({ id, claims }));
}

export function visibleFamily(index: GenealogyIndex, root: string, direction: Direction, expanded: ReadonlySet<string>) {
  const first = { id: root, depth: 0, claims: [] as Parentage[] };
  const rows = [first];
  const byPerson = new Map([[root, first]]);
  for (let cursor = 0; cursor < rows.length; cursor++) {
    const row = rows[cursor];
    if (!expanded.has(row.id)) continue;
    for (const branch of familyBranches(index, row.id, direction)) {
      const existing = byPerson.get(branch.id);
      if (existing) {
        if (existing.depth) existing.claims.push(...branch.claims);
        continue;
      }
      const next = { ...branch, depth: row.depth + 1 };
      byPerson.set(next.id, next);
      rows.push(next);
    }
  }
  return rows;
}

function lineageSearch(index: GenealogyIndex, start: string, maxDepth = Infinity) {
  const results = new Map<string, { distance: number; towardSubject?: Parentage }>();
  if (!index.people.has(start)) return results;
  const queue = [start];
  results.set(start, { distance: 0 });
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const personId = queue[cursor];
    const distance = results.get(personId)!.distance + 1;
    if (distance > maxDepth) continue;
    for (const edge of index.ancestors.get(personId) ?? []) {
      if (results.has(edge.fromPersonId)) continue;
      results.set(edge.fromPersonId, { distance, towardSubject: edge });
      queue.push(edge.fromPersonId);
    }
  }
  return results;
}

export function reachableAncestors(index: GenealogyIndex, personId: string) {
  return [...lineageSearch(index, personId).keys()];
}

export function recordedAncestry(index: GenealogyIndex, personId: string, maxDepth: number) {
  return [...lineageSearch(index, personId, maxDepth)].flatMap(([id, { distance }]) => distance ? [{ id, distance }] : []);
}

export function closestCommonAncestors(index: GenealogyIndex, first: string, second: string) {
  return closestRosterAncestors(index, [first, second]);
}

export function relationshipByGeneration(first: number, second: number) {
  const nearer = Math.min(first, second);
  const farther = Math.max(first, second);
  if (!nearer) return { kind: "direct" as const, generations: farther };
  if (farther === 1) return { kind: "shared-parent" as const };
  if (nearer === 1) return { kind: "parent-sibling-line" as const, generations: farther - 1 };
  return { kind: "cousins" as const, degree: nearer - 1, removal: farther - nearer };
}

export function closestRosterAncestors(index: GenealogyIndex, subjects: readonly string[], { aboveRoster = false } = {}) {
  if (subjects.length < 2) return [];
  const searches = subjects.map(id => lineageSearch(index, id));
  const candidates = [...searches[0].keys()].flatMap(id => {
    if (aboveRoster && subjects.includes(id)) return [];
    const distances = searches.flatMap(search => search.get(id)?.distance ?? []);
    return distances.length === searches.length
      ? [{ id, max: Math.max(...distances), sum: distances.reduce((total, distance) => total + distance, 0) }] : [];
  }).sort((a, b) => a.max - b.max || a.sum - b.sum || a.id.localeCompare(b.id, "en"));
  const nearest = candidates[0];
  if (!nearest) return [];
  function path(id: string, search: ReturnType<typeof lineageSearch>) {
    const edges: Parentage[] = [];
    for (let edge = search.get(id)?.towardSubject; edge; edge = search.get(edge.toPersonId)?.towardSubject) edges.push(edge);
    return edges;
  }
  return candidates.filter(candidate => candidate.max === nearest.max && candidate.sum === nearest.sum)
    .map(({ id }) => ({ id, paths: searches.map(search => path(id, search)) }));
}

export function recordedSiblings(index: GenealogyIndex, personId: string) {
  const parents = index.ancestors.get(personId) ?? [];
  const others = new Set(parents.flatMap(edge => (index.descendants.get(edge.fromPersonId) ?? [])
    .map(child => child.toPersonId)).filter(id => id !== personId));
  function parentSet(edges: Parentage[]) {
    const fathers = new Set(edges.filter(edge => edge.parentRole === "father").map(edge => edge.fromPersonId));
    const mothers = new Set(edges.filter(edge => edge.parentRole === "mother").map(edge => edge.fromPersonId));
    return fathers.size === 1 && mothers.size === 1 && new Set(edges.map(edge => edge.fromPersonId)).size === 2
      ? [[...fathers][0], [...mothers][0]] : undefined;
  }
  const recorded = parentSet(parents);
  return [...others].map(id => {
    const otherEdges = index.ancestors.get(id) ?? [];
    const other = parentSet(otherEdges);
    const shared = new Set(parents.filter(edge => otherEdges.some(candidate => candidate.fromPersonId === edge.fromPersonId))
      .map(edge => edge.fromPersonId));
    const kind: "full" | "half" | "recorded" = recorded && other && recorded.some((parent, i) => parent === other[i])
      ? shared.size === 2 ? "full" : "half" : "recorded";
    return { id, kind, claims: kind === "recorded" ? [...parents, ...otherEdges].filter(edge => shared.has(edge.fromPersonId))
      : [...parents, ...otherEdges] };
  });
}
