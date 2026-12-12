# Migration coverage report · planning baseline

**787 of 787 source inputs inventoried.** There are 780 historical candidates, six genealogy view configurations and one settings object. Eligibility awaits editorial assessment. The current source has zero media rows. A count of zero remains in the inventory so future additions are detectable. No historical record has a migration outcome or confirmed target yet.

[One row per input, JSON Lines](evidence/legacy-records.jsonl) · [source byte hashes and counts](evidence/source-manifest.json) · [identity decisions](ID_MAPPING.md)

| Source collection | Inputs | Intake scope | Candidate destination |
| --- | ---: | --- | --- |
| persons | 122 | Historical | Characters, cited biographies |
| relationships | 92 | Historical | Directed parentage claims |
| sources | 195 | Historical | Source works and individual claim citations |
| locations | 45 | Historical | Historical places and separate modern references |
| events | 67 | Historical | Events, narrative, dated associations |
| event-participants | 178 | Historical | Cited participation and roles |
| person-locations | 79 | Historical | Cited stays |
| routes | 2 | Historical | Journeys, route parts and event links |
| media | 0 | Historical | Rights-reviewed media |
| genealogy-configurations | 6 | Configuration review | Tree view roots and notes |
| settings | 1 | Configuration review | Product defaults; reserved singleton source key |
| **Total** | **787** | **780 + 7** | **11 input files** |

## Outcome definitions and reconciliation

| Disposition | Baseline | Required reason, identity and decision evidence |
| --- | ---: | --- |
| Pending review | 787 | Intake only. Source key, row hash, source references and origin retained; target candidates labelled as suggestions. |
| Migrated | 0 | Approved creation of canonical content present at the identified public revision. Record complete typed target set and claim/locator evidence. |
| Merged | 0 | Approved mapping into an existing canonical identity. Record pre-existing target, identity rationale, resulting revision, all dependent target IDs and evidence. An unchanged existing target needs an explicit equivalence decision. |
| Deferred | 0 | Potentially eligible but blocked. Record actionable reason, evidence gap, known candidates, dependency or rights issue, owner and revisit condition. |
| Rejected | 0 | An editor examined the proposal and rejected it on evidence, integrity or compatibility grounds. Preserve claim, reasoning, reviewer and decision revision. Reopening creates a new decision. |
| Excluded | 0 | Outside the approved content scope or prohibited use confirmed. Record scope or rights basis and reviewer decision. Configuration is assessed before exclusion. |

For each input collection and the total, **input = pending + migrated + merged + deferred + rejected + excluded**. Eligibility (unassessed, eligible or ineligible) is a separate axis: report the same cross-tab by eligibility and wave. Eligible-but-withheld records remain visible. Each release report identifies the frozen source and target revision, timestamp, reviewer, counts by outcome and eligibility, reasons, unresolved references and rollback status. A pending record prevents claiming final catalog reconciliation. A deferred record requires an owner, evidence and a revisit condition. Final acceptance lists outstanding deferred decisions explicitly.

## Row semantics

The baseline row contains the original collection and ID, a canonicalized content SHA-256 (sorted object keys; array order retained), the original file, available source IDs, a verbatim locator on source rows, proposed destination family, candidate mappings and their basis. Source references resolve through the source rows. Configuration and source-free records retain their input pointer and hash. The separately captured file hash describes original bytes. Empty canonicalTargets or decisionEvidence are explicit during planning.

For a future decided row, use typed canonical target collection/ID pairs, primary-target role plus dependent roles, historical evidence IDs and locators, decision rationale, reviewer, decision revision, wave, and public release revision where applicable. Store a stable pointer to an append-only decision history and capture any needed follow-up owner/condition. When one input creates several targets, classify by the primary historical identity once and list the entire target set. When several inputs map to one target, classify each input once and record their common canonical key. Derivations such as sibling pairs never enter the source denominator.

## Release checks

Join input keys to ledger keys in both directions. Require uniqueness of each pair, content-hash match and exactly one active disposition. Validate source IDs, target collection membership and review evidence. For migrated/merged outcomes, independently read the recorded published snapshot and resolve every target and citation. For withheld outcomes verify the reason-specific evidence, including an explicit reason for an empty mapping. Re-run after rollback; retain former release history while reporting actual current visibility. Report candidate IDs separately from identity mappings approved by an editor. [Verification and test design](TEST_STRATEGY.md)
