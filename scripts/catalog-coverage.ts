import { readFileSync } from "node:fs";
import { join } from "node:path";
import { activeCoverageDecision, catalogCoverageSchema, coverageJournalSchema, coverageKey, coverageWaves,
  revertedReleases, unresolvedCoverageTargets, type CatalogCoverage, type CoverageJournal, type CoverageRow } from "../src/domain/catalog-coverage";
import { canonicalJson } from "../src/domain/data-transfer";
import { evidenceRoot, genealogyPilotRows, readSnapshot, reconcileLegacyIntake } from "./rehearse-integration";

type Intake = ReturnType<typeof reconcileLegacyIntake>;
const initialWave: Record<CoverageRow["collection"], CoverageRow["wave"]> = {
  persons: "1", relationships: "1", sources: "1", locations: "2", events: "2", "event-participants": "2",
  "person-locations": "2", media: "2", routes: "3", "genealogy-configurations": "configuration", settings: "configuration",
};
const reviewOrder = ["sources", "persons", "relationships", "locations", "events", "event-participants",
  "person-locations", "media", "routes", "genealogy-configurations", "settings"] as const satisfies readonly CoverageRow["collection"][];
const reviewPacketSize = 25;
const pilotQuestions = [
  "Confirm the same-ID identity using the epithet and episode independently of proposed parentage.",
  "Confirm the different-ID identity and keep the current Studio stable ID if approved.",
  "Confirm identity and decide whether to reuse an evidenced candidate or assign a new Studio ID.",
  "Confirm the father claim and its page 287 locator separately from the mother claim.",
  "Resolve Qutayla's identity and confirm the mother claim and its page 288 locator.",
  "Confirm the work and edition, usage rights, and the two precise citations while retaining the original broad locator.",
];

export function createCatalogCoverage(intake: Omit<Intake, "counts" | "reviewInputs">, pilotKeys: ReadonlySet<string>, journal?: CoverageJournal) {
  const { files, sourceFingerprint, ledgerFingerprint, target } = intake;
  if (journal && (journal.sourceFingerprint !== sourceFingerprint || journal.ledgerFingerprint !== ledgerFingerprint)) {
    throw new Error("The decision journal belongs to a different source manifest or intake ledger.");
  }
  const decisions = new Map<string, CoverageRow["history"]>();
  const inputs = new Map(intake.rows.map(row => [coverageKey(row), row.sha256]));
  for (const entry of journal?.decisions ?? []) {
    const key = coverageKey(entry);
    if (inputs.get(key) !== entry.sha256) throw new Error(`Unmatched decision source key or row fingerprint: ${key}`);
    const history = decisions.get(key) ?? [];
    history.push(entry.decision);
    decisions.set(key, history);
  }
  const rows = intake.rows.map(({ approvedTargets, ...row }) => {
    const key = coverageKey(row);
    const findings = row.citations.some(citation => citation.locator.trim()) || initialWave[row.collection] === "configuration"
      ? row.findings : [...row.findings, { path: "/sourceIds", detail: "No legacy claim locator resolved. Review source evidence before release." }];
    return { ...row, findings, wave: pilotKeys.has(key) ? "pilot" : initialWave[row.collection],
      existingBindings: approvedTargets, history: decisions.get(key) ?? [] };
  });
  return catalogCoverageSchema.parse({ kind: "studio-catalog-coverage", reportVersion: 1, files, sourceFingerprint, ledgerFingerprint,
    target, rows, receipts: journal?.receipts ?? [] });
}

export function catalogReviewPackets(coverage: CatalogCoverage, inputs: Intake["reviewInputs"]) {
  const reverted = revertedReleases(coverage);
  const reviewRows = coverage.rows.map(row => {
    const input = inputs.get(coverageKey(row));
    if (!input) throw new Error(`Missing review input for ${coverageKey(row)}.`);
    return { ...row, ...input, activeDisposition: activeCoverageDecision(row, reverted)?.disposition ?? "pending-review" };
  });
  const packets = coverageWaves.flatMap(wave => {
    const waveRows = reviewRows.filter(row => row.wave === wave);
    const streams = wave === "pilot" ? ["all" as const] : reviewOrder;
    return streams.flatMap(stream => {
      const rows = waveRows.filter(row => stream === "all" || row.collection === stream);
      const packets = [];
      for (let start = 0; start < rows.length; start += reviewPacketSize) {
        packets.push({ id: `${wave}-${stream}-${start / reviewPacketSize + 1}`, wave, rows: rows.slice(start, start + reviewPacketSize) });
      }
      return packets;
    });
  });
  const packetKeys = new Set(packets.flatMap(packet => packet.rows.map(coverageKey)));
  if (packetKeys.size !== coverage.rows.length) throw new Error("Review packets do not account for every source key.");
  return { kind: "studio-catalog-review-packets", reportVersion: 1, files: coverage.files, target: coverage.target,
    sourceFingerprint: coverage.sourceFingerprint, ledgerFingerprint: coverage.ledgerFingerprint, packets };
}

export function draftCatalogReview(explorer: string, draft: ReturnType<typeof readSnapshot>, published: ReturnType<typeof readSnapshot>,
  manifest: string, ledger: string, journal?: CoverageJournal) {
  const intake = reconcileLegacyIntake(explorer, draft, published, manifest, ledger);
  const pilot = genealogyPilotRows(intake.rows, draft);
  const coverage = createCatalogCoverage(intake, new Set(pilot.map(row => row.key)), journal);
  const unresolved = unresolvedCoverageTargets(coverage, published.dataset);
  if (unresolved.length) throw new Error(`Release targets or locators absent from frozen publication: ${unresolved.join(", ")}`);
  return { coverage, reviewInputs: intake.reviewInputs, pilot: { kind: "studio-pilot-decision-packet", reportVersion: 1, target: coverage.target,
    sourceFingerprint: coverage.sourceFingerprint, ledgerFingerprint: coverage.ledgerFingerprint,
    rows: pilot.map((row, index) => ({ ...row, decisionRequired: pilotQuestions[index] })) } };
}

if (require.main === module) {
  const [explorer, draftPath, publishedPath, output, journalPath] = process.argv.slice(2);
  if (!explorer || !draftPath || !publishedPath || (output !== "coverage" && output !== "pilot" && output !== "packets") || (output === "pilot" && journalPath)) {
    throw new Error("Usage: catalog-coverage <Explorer root> <draft.json> <published.json> <coverage|pilot|packets> [journal.json]");
  }
  const journal = journalPath && coverageJournalSchema.parse(JSON.parse(readFileSync(journalPath, "utf8")));
  const result = draftCatalogReview(explorer, readSnapshot(draftPath), readSnapshot(publishedPath),
    readFileSync(join(evidenceRoot, "source-manifest.json"), "utf8"), readFileSync(join(evidenceRoot, "legacy-records.jsonl"), "utf8"),
    journal || undefined);
  const report = output === "packets" ? catalogReviewPackets(result.coverage, result.reviewInputs) : result[output];
  process.stdout.write(canonicalJson(report));
}
