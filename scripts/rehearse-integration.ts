import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join, relative } from "node:path";
import { z } from "zod";
import { canonicalJson, datasetDiff, serializeDataset, upgradeSnapshot } from "../src/domain/data-transfer";
import { stableId, type DatePoint, type HistoricalDate } from "../src/domain/data-values";
import { validateDataset } from "../src/domain/data-validation";
import { legacyCollections, migrationFileSchema, migrationReportSchema, sha256Text, type LegacyCollection, type MigrationReport } from "../src/domain/migration-report";
import { bindingTargetSchema, bindingCollection, collectionRecords, type StudioDataset } from "../src/domain/studio-data";
import { normalizePlaceName } from "../src/services/places/search";
import { inspectLegacyBiography, legacyInputSchemas, type LegacyDate } from "./legacy-rehearsal-input";
import { translateLegacyBiography } from "./legacy-biography";

export const evidenceRoot = "docs/platform-integration/evidence";
const digest = (content: string | Buffer) => createHash("sha256").update(content).digest("hex");
const compactDigest = (value: unknown) => digest(canonicalJson(value, 0).trimEnd());
const manifestSchema = z.object({ files: z.array(migrationFileSchema) });
const ledgerRowSchema = migrationReportSchema.shape.rows.element.pick({ collection: true, disposition: true, reason: true }).extend({
  legacyId: migrationReportSchema.shape.rows.element.shape.id, input: z.string(), rowSha256: sha256Text,
  candidates: z.array(z.string()), candidateBasis: z.string().nullable(), eligibility: z.literal("unassessed"),
  canonicalTargets: z.tuple([]), sourceLocator: z.string().nullable(), sourceIds: z.array(stableId),
  scope: z.enum(["historical-candidate", "configuration-review"]), proposedTarget: z.string(),
  decisionEvidence: z.tuple([]), reviewer: z.null(), reviewRevision: z.null(), releaseRevision: z.null(), wave: z.null(),
});
const snapshotHeader = z.object({ kind: z.enum(["draft", "published"]), revision: z.int().nonnegative(),
  workspaceRevision: z.int().nonnegative(), dataset: z.unknown() });
export type FrozenSnapshot = Omit<z.infer<typeof snapshotHeader>, "dataset"> & { dataset: StudioDataset };
type ReportRow = MigrationReport["rows"][number];
type LegacyRow = z.infer<(typeof legacyInputSchemas)[LegacyCollection]>;
type InputRow = { id: string; collection: LegacyCollection; path: string; sha256: string; record: LegacyRow };
const sourceKey = (collection: string, id: string) => `${collection}/${id}`;

function sameRecordedDate(legacy: LegacyDate, current: HistoricalDate) {
  if (legacy.calendar !== current.calendar) return false;
  if (current.kind === "unknown") return legacy.start.precision === "unknown" && legacy.end === null;
  const samePoint = (original: LegacyDate["start"], target: DatePoint) => original.precision === target.precision &&
    original.year === target.year && original.month === ("month" in target ? target.month : null) &&
    original.day === ("day" in target ? target.day : null);
  if (current.certainty !== (legacy.approximate ? "approximate" : "stated")) return false;
  return current.kind === "point" ? legacy.end === null && samePoint(legacy.start, current.date)
    : legacy.end !== null && samePoint(legacy.start, current.start) && samePoint(legacy.end, current.end);
}

function readInputFile(root: string, path: string) {
  const file = join(root, path);
  if (!lstatSync(file).isFile() || relative(root, realpathSync(file)).replaceAll("\\", "/") !== path) {
    throw new Error(`Expected a regular, contained Explorer input at ${path}`);
  }
  return readFileSync(file);
}

function readFrozenInput(explorer: string, manifest: z.infer<typeof manifestSchema>) {
  const root = realpathSync(explorer);
  const files = new Map(manifest.files.map(file => [file.path, file]));
  if (files.size !== legacyCollections.length || files.size !== manifest.files.length) throw new Error("The input manifest must account for all 11 files.");
  const inputs = new Map<string, InputRow>();
  for (const collection of legacyCollections) {
    const path = `src/data/${collection}.json`;
    const expected = files.get(path);
    if (!expected) throw new Error(`Missing manifest entry ${path}`);
    const bytes = readInputFile(root, path);
    if (digest(bytes) !== expected.sha256) throw new Error(`Source fingerprint changed for ${path}`);
    const payload: unknown = JSON.parse(bytes.toString("utf8"));
    const rows = collection === "settings" ? [payload] : z.array(z.unknown()).parse(payload);
    if (rows.length !== expected.rows) throw new Error(`Source row count changed for ${path}`);
    rows.forEach(raw => {
      const checked = legacyInputSchemas[collection].safeParse(raw);
      if (!checked.success) throw new Error(`${path}: unrepresentable input ${canonicalJson(checked.error.issues)}`);
      const record = checked.data;
      const id = "id" in record ? record.id : "@singleton";
      const key = sourceKey(collection, id);
      if (inputs.has(key)) throw new Error(`Duplicate source key ${key}`);
      inputs.set(key, { id, collection, path, sha256: compactDigest(raw), record });
    });
  }
  return inputs;
}

function inspectInput(input: InputRow, inputs: Map<string, InputRow>) {
  const { collection, id, record } = input;
  const key = sourceKey(collection, id);
  const values = record as Record<string, unknown>;
  const findings: ReportRow["findings"] = [];
  const references: { path: string; key: string; exists: boolean }[] = [];
  const refs: Record<string, LegacyCollection> = { personId: "persons", rootPersonIds: "persons", parentId: "persons", childId: "persons",
    eventId: "events", eventIds: "events", relatedEventIds: "events", startLocationId: "locations", endLocationId: "locations",
    locationId: "locations", locationIds: "locations", mediaIds: "media", sourceIds: "sources", coordinateSourceIds: "sources" };
  function inspectReference(path: string, key: string) {
    const exists = inputs.has(key);
    references.push({ path, key, exists });
    return exists;
  }
  for (const [field, stream] of Object.entries(refs)) {
    const value = values[field];
    for (const reference of Array.isArray(value) ? value : typeof value === "string" ? [value] : []) {
      const key = sourceKey(stream, reference);
      if (!inspectReference(`/${field}`, key)) findings.push({ path: `/${field}`, detail: `Missing source key ${key}.` });
    }
  }
  function locator(sourceId: string) {
    const source = inputs.get(sourceKey("sources", sourceId))?.record;
    return source && "locator" in source ? source.locator : undefined;
  }
  const citationIds = new Set("sourceIds" in record ? record.sourceIds : []);
  if ("coordinateSourceIds" in record) for (const sourceId of record.coordinateSourceIds) citationIds.add(sourceId);
  if (collection === "sources") citationIds.add(id);
  const anchors: ReportRow["anchors"] = [];
  if ("biography" in record) {
    try {
      const inspected = inspectLegacyBiography(record.biography);
      findings.push(...inspected.findings);
      for (const { path, sourceId } of inspected.anchors) {
        inspectReference(path, sourceKey("sources", sourceId));
        const value = locator(sourceId);
        if (value === undefined) findings.push({ path, detail: `Missing biography source ${sourceId}.` });
        else anchors.push({ path, sourceId, locator: value });
        citationIds.add(sourceId);
      }
    } catch (cause) {
      throw new Error(`${key}: unrepresentable biography`, { cause });
    }
  }
  if (collection === "genealogy-configurations" || collection === "settings") {
    findings.push({ path: "/", detail: "Presentation configuration requires a product decision." });
  }
  if (collection === "locations" && "coordinates" in record && record.coordinates === null) {
    findings.push({ path: "/coordinates", detail: "Historical coordinates are unknown. Preserve null geometry." });
  }
  const citations = [...citationIds].flatMap(sourceId => {
    const value = locator(sourceId);
    return value === undefined ? [] : [{ id: sourceId, locator: value }];
  });
  return { citations, anchors, findings, sourceIds: [...citationIds].sort(), references };
}

export function reconcileLegacyIntake(explorer: string, draft: FrozenSnapshot, published: FrozenSnapshot, manifestJson: string, ledgerJson: string) {
  if (draft.kind !== "draft" || published.kind !== "published" || draft.workspaceRevision !== published.workspaceRevision ||
      draft.revision > draft.workspaceRevision || published.revision > draft.workspaceRevision) {
    throw new Error("Freeze a matching draft and publication from the same workspace revision.");
  }
  const manifest = manifestSchema.parse(JSON.parse(manifestJson));
  const inputs = readFrozenInput(explorer, manifest);
  const lines = ledgerJson.trimEnd().split(/\r?\n/u);
  const ledger = new Map(lines.map(line => {
    const row = ledgerRowSchema.parse(JSON.parse(line));
    return [sourceKey(row.collection, row.legacyId), row] as const;
  }));
  if (ledger.size !== lines.length) throw new Error("Duplicate keys in the intake ledger.");
  for (const key of ledger.keys()) if (!inputs.has(key)) throw new Error(`Ledger row has no source input: ${key}`);
  const rows: Omit<ReportRow, "disposition">[] = [];
  const reviewInputs = new Map<string, { sourceRecord: LegacyRow; references: ReturnType<typeof inspectInput>["references"] }>();
  for (const [key, input] of [...inputs].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    const joined = ledger.get(key);
    if (!joined || joined.rowSha256 !== input.sha256 || joined.input !== input.path) throw new Error(`Missing or changed ledger row for ${key}`);
    const { record, collection, id, path, sha256 } = input;
    const { sourceIds, references: inputReferences, ...inspected } = inspectInput(input, inputs);
    reviewInputs.set(key, { sourceRecord: record, references: inputReferences });
    if (canonicalJson(sourceIds) !== canonicalJson(joined.sourceIds) ||
        joined.sourceLocator !== ("locator" in record ? record.locator : null)) throw new Error(`Ledger evidence differs for ${key}`);
    const candidates = joined.candidates.map(reference => {
      const [collection, id, ...rest] = reference.split("/");
      if (rest.length) throw new Error(`Invalid candidate for ${key}`);
      const target = bindingTargetSchema.parse({ collection, id });
      return { target, basis: joined.candidateBasis ?? "Intake candidate", exists: collectionRecords(draft.dataset, target.collection).some(row => row.id === id) };
    });
    if (collection === "persons" && "birth" in record) {
      const name = normalizePlaceName(record.name);
      for (const person of draft.dataset.collections.characters) {
        const match = name && [person.name, ...person.aliases].some(value =>
          [value.ar, value.en ?? ""].some(label => normalizePlaceName(label) === name));
        if (person.explorerId !== id && person.id !== id && !match) continue;
        if (!candidates.some(candidate => candidate.target.collection === "characters" && candidate.target.id === person.id)) {
          const basis = person.explorerId === id ? "Existing character explorerId" : match ? "Name or alias matches" : "Stable ID matches";
          candidates.push({ target: { collection: "characters", id: person.id }, basis, exists: true });
        }
        if (!match && person.id === id) inspected.findings.push({ path: "/name", detail: `Shared ID ${id} has a different canonical name.` });
      }
      if (candidates.filter(candidate => candidate.exists && candidate.target.collection === "characters").length > 1) {
        inspected.findings.push({ path: "/name", detail: "Multiple candidates. Resolve the identity using independently cited evidence." });
      }
    }
    for (const { target, exists } of [...candidates]) {
      if (!exists) {
        inspected.findings.push({ path: "/id", detail: `Candidate ${sourceKey(target.collection, target.id)} is absent from the frozen draft.` });
        continue;
      }
      const candidate = collectionRecords(draft.dataset, target.collection).find(row => row.id === target.id);
      if ("date" in record && candidate && "date" in candidate && !sameRecordedDate(record.date, candidate.date)) {
        inspected.findings.push({ path: "/date", detail: `Check date, calendar, precision and certainty against ${sourceKey(target.collection, target.id)}.` });
      }
      if (collection === "sources" && "locator" in record && target.collection === "sources") {
        const exact = draft.dataset.collections.citations.filter(citation => citation.sourceId === target.id && citation.locator.value === record.locator);
        if (!exact.length) inspected.findings.push({ path: "/locator", detail: `No exact citation locator on the candidate work ${target.id}.` });
        for (const citation of exact) candidates.push({ target: { collection: "citations", id: citation.id },
          basis: "Exact locator on a candidate work. Check the edition and claim independently.", exists: true });
      }
    }
    candidates.sort((a, b) => sourceKey(a.target.collection, a.target.id).localeCompare(sourceKey(b.target.collection, b.target.id), "en"));
    const publishedBinding = collectionRecords(published.dataset, bindingCollection).find(binding =>
      binding.source.collection === collection && binding.source.id === id);
    rows.push({ collection, id, input: path, sha256, label: "name" in record ? record.name : "title" in record ? record.title : id,
      reason: joined.reason, candidates, approvedTargets: publishedBinding ?
        [publishedBinding.primary, ...publishedBinding.dependents] : [], ...inspected });
  }
  const snapshotDigest = ({ revision, dataset }: FrozenSnapshot) => ({ revision, schemaVersion: dataset.schemaVersion,
    sha256: digest(serializeDataset(dataset)) });
  return { files: manifest.files, sourceFingerprint: digest(canonicalJson(manifest.files)), ledgerFingerprint: digest(ledgerJson),
    target: { workspaceRevision: draft.workspaceRevision, draft: snapshotDigest(draft), published: snapshotDigest(published) },
    counts: { total: rows.length, eligible: 0, withheld: rows.length, unresolved: rows.filter(row => !row.approvedTargets.length).length }, rows, reviewInputs };
}

export function buildRehearsal(explorer: string, draft: FrozenSnapshot, published: FrozenSnapshot, manifestJson: string, ledgerJson: string) {
  const { files, sourceFingerprint, ledgerFingerprint, target, counts, rows } =
    reconcileLegacyIntake(explorer, draft, published, manifestJson, ledgerJson);
  const proposal = upgradeSnapshot(draft.dataset);
  if (datasetDiff(draft.dataset, proposal).length) throw new Error("A format upgrade may change only the envelope.");
  const report = migrationReportSchema.parse({ kind: "studio-migration-rehearsal", reportVersion: 1,
    files, sourceFingerprint, ledgerFingerprint, target, counts,
    rows: rows.map(row => ({ ...row, disposition: "pending-review", findings: row.collection === "relationships"
      ? [...row.findings, { path: "/type", detail: "Canonical parentage claims require the genealogy phase." }] : row.findings })),
    upgrade: { from: draft.dataset.schemaVersion, to: proposal.schemaVersion, sha256: digest(serializeDataset(proposal)), recordChanges: 0 } });
  return { report, proposal };
}

export function buildBiographyRehearsal(explorer: string, manifestJson: string, ledgerJson: string) {
  const manifest = manifestSchema.parse(JSON.parse(manifestJson));
  const inputs = readFrozenInput(explorer, manifest);
  const ledger = new Map(ledgerJson.trimEnd().split(/\r?\n/u).map(line => {
    const row = ledgerRowSchema.parse(JSON.parse(line));
    return [sourceKey(row.collection, row.legacyId), row] as const;
  }));
  const rows = [...inputs].flatMap(([key, { record, sha256 }]) => {
    if (!("biography" in record) || record.biography === null) return [];
    if (ledger.get(key)?.rowSha256 !== sha256) throw new Error(`Missing or changed ledger row for ${key}`);
    const { anchors, findings } = translateLegacyBiography(record.biography, () => undefined);
    return [{ key, sha256, disposition: "pending-review", anchors: anchors.map(({ sourceId, path }) => {
      const source = inputs.get(sourceKey("sources", sourceId))?.record;
      return { sourceId, path, locator: source && "locator" in source ? source.locator : null };
    }), findings }];
  });
  return { kind: "studio-biography-rehearsal", reportVersion: 1, targetVersion: 3, sourceFingerprint: digest(canonicalJson(manifest.files)),
    ledgerFingerprint: digest(ledgerJson), biographies: rows.length, anchorPositions: rows.reduce((count, row) => count + row.anchors.length, 0), rows };
}

const siyar287 = { locator: "ج 2، ص 287، أول ترجمة أسماء بنت أبي بكر", url: "https://ablibrary.net/book_content/b/4838/287?lang=en" };
const siyar288 = { locator: "ج 2، ص 288، أول فقرة من ترجمة أسماء بنت أبي بكر", url: "https://ablibrary.net/book_content/b/4838/288?lang=en" };
const bukhari3905 = { locator: "صحيح البخاري، حديث 3905، خبر تجهيز الهجرة", url: "https://sunnah.com/bukhari/63/130" };
const edition = "مؤسسة الرسالة، الطبعة الثالثة، 1405 هـ / 1985 م، تحقيق بإشراف شعيب الأرناؤوط";
const editionEvidence = { locator: edition, url: "https://babelmadina.com/livre/s_siyar/473" };
const pilotReview = {
  "persons/asma-bint-abi-bakr": { evidence: [bukhari3905, siyar287],
    finding: "The migration-provisions episode and Dhat al-Nitaqayn epithet support the same-ID candidate independently of the parentage rows." },
  "persons/abu-bakr": { evidence: [bukhari3905, siyar287],
    finding: "The migration companion in al-Bukhari and the names given in the Siyar heading support checking the different-ID Studio candidate." },
  "persons/qutayla-bint-abd-al-uzza": { evidence: [siyar288],
    finding: "The passage identifies Qutayla al-Amiriyya by name and descent. An editor must decide whether to reuse a candidate or create a new Studio character." },
  "relationships/rel-asma-bint-abi-bakr-father-abu-bakr": { evidence: [siyar287, bukhari3905],
    finding: "The heading gives Asma's patronymic and Abu Bakr's names. Al-Bukhari independently identifies her in the migration account." },
  "relationships/rel-asma-bint-abi-bakr-mother-qutayla-bint-abd-al-uzza": { evidence: [siyar288],
    finding: "The continuation explicitly names Qutayla as Asma's mother. This claim needs its own citation at p. 288." },
  "sources/siyar-asma-abi-bakr": { evidence: [editionEvidence, siyar287, siyar288],
    finding: "The numbered transcription and digital volume agree on the split locators. Confirm bibliographic equivalence and rights before approving a source and its separate claim citations." },
};

export function genealogyPilotRows(intakeRows: ReturnType<typeof reconcileLegacyIntake>["rows"], draft: FrozenSnapshot) {
  const rows = new Map(intakeRows.map(row => [sourceKey(row.collection, row.id), row]));
  return Object.entries(pilotReview).map(([key, research]) => {
    const input = rows.get(key);
    if (!input) throw new Error(`Missing genealogy pilot input ${key}.`);
    const candidates = [...input.candidates];
    if (key === "persons/qutayla-bint-abd-al-uzza") {
      const term = normalizePlaceName("قتيلة");
      for (const person of draft.dataset.collections.characters) {
        if (![person.name, ...person.aliases].some(name => normalizePlaceName(name.ar).split(" ").includes(term))) continue;
        if (!candidates.some(row => row.target.collection === "characters" && row.target.id === person.id)) {
          candidates.push({ target: { collection: "characters", id: person.id }, basis: "Given name matches. Check identity context.", exists: true });
        }
      }
    }
    candidates.sort((a, b) => sourceKey(a.target.collection, a.target.id).localeCompare(sourceKey(b.target.collection, b.target.id), "en"));
    return { key, input: input.input, sha256: input.sha256, legacyCitations: input.citations,
      candidates, priorPublishedBindings: input.approvedTargets, reviewedTargets: [], ...research,
      disposition: "pending-review", releaseRevision: null };
  });
}

export function buildGenealogyRehearsal(explorer: string, draft: FrozenSnapshot, published: FrozenSnapshot, manifestJson: string, ledgerJson: string) {
  const report = reconcileLegacyIntake(explorer, draft, published, manifestJson, ledgerJson);
  const pilot = genealogyPilotRows(report.rows, draft);
  const proposal = {
    kind: "studio-genealogy-pilot-review-proposal", targetVersion: 4, target: report.target,
    sourceFingerprint: report.sourceFingerprint, ledgerFingerprint: report.ledgerFingerprint,
    records: pilot, changes: [], stage: "held-for-editorial-decisions",
  };
  const proposalSha256 = digest(canonicalJson(proposal));
  return { proposal, report: {
    kind: "studio-genealogy-pilot-rehearsal", reportVersion: 1, target: report.target,
    sourceFingerprint: report.sourceFingerprint, ledgerFingerprint: report.ledgerFingerprint, proposalSha256,
    files: report.files, counts: { intake: report.counts.total, pilot: pilot.length, pendingPilot: pilot.length,
      outOfPilot: report.counts.total - pilot.length, materialChanges: 0 }, rows: pilot,
  } };
}

export function readSnapshot(path: string): FrozenSnapshot {
  const snapshot = snapshotHeader.parse(JSON.parse(readFileSync(path, "utf8")));
  const checked = validateDataset(snapshot.dataset);
  if (!checked.ok) throw new Error(`${path}: invalid Studio snapshot ${canonicalJson(checked.issues)}`);
  return { ...snapshot, dataset: checked.data };
}

if (require.main === module) {
  const [explorer, draft, published, option] = process.argv.slice(2);
  const biographies = draft === "--biographies" && !published;
  const genealogy = option === "--genealogy" || option === "--genealogy-proposal";
  if (!explorer || (!biographies && (!draft || !published || (option && option !== "--proposal" && !genealogy)))) {
    throw new Error("Usage: rehearse-integration <Explorer root> [--biographies | <draft.json> <published.json> [--proposal | --genealogy | --genealogy-proposal]]");
  }
  const manifest = readFileSync(join(evidenceRoot, "source-manifest.json"), "utf8");
  const ledger = readFileSync(join(evidenceRoot, "legacy-records.jsonl"), "utf8");
  if (biographies) process.stdout.write(canonicalJson(buildBiographyRehearsal(explorer, manifest, ledger)));
  else if (genealogy) {
    const result = buildGenealogyRehearsal(explorer, readSnapshot(draft), readSnapshot(published), manifest, ledger);
    process.stdout.write(canonicalJson(option === "--genealogy" ? result.report : result.proposal));
  }
  else {
    const result = buildRehearsal(explorer, readSnapshot(draft), readSnapshot(published), manifest, ledger);
    process.stdout.write(option === "--proposal" ? serializeDataset(result.proposal) : canonicalJson(result.report));
  }
}
