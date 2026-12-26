# INT-09 · Full eligible catalog waves and editorial completeness

Account for and review the remaining source catalog, publishing only separately authorized, evidence-complete batches.

The owner accepted INT-08 and approved the first INT-09 checkpoint on 2026-12-14. Its deliverables are the refreshed catalog, the [six-row pilot decision packet](../INT-09-PILOT.md), a private Admin coverage queue, and a synthetic release and restore in a disposable workspace. Stop at the owner's review of those results. Historical apply and publication require separate explicit approval.

The owner accepted the catalog checkpoint PR on 2026-12-15 and authorized preparation of the Asmāʾ pilot release candidate and disposable rehearsal. [Catalog handoff](../INT-09-REVIEW.md) · [Pilot release handoff](../INT-09-PILOT-RELEASE.md)

The owner accepted the pilot handoff PR on 2026-12-15 and retained full phase acceptance as the next-phase gate. Continue through the [catalog wave handoff](../INT-09-CATALOG-WAVES.md).

## Entry, dependencies and scope

INT-08 accepted, INT-09 approved, reviewed pilot evaluated and wave scope, target revision, backup and editorial owners explicitly confirmed before each historical apply.

**Existing capability to reuse.** INT-02 mapping tools and coverage ledger, existing approved feature editors and snapshot operations.

**Contract, service and data work.** Target only the approved contracts of INT-03–08. Keep the original source+collection+ID and full canonical target set, including one-to-many splits.

## Implementation tasks

- [ ] **INT-09-T01** Freeze the refreshed source manifest and target revision. Reconcile pilot outcomes and decide historical eligibility or configuration disposition per input.
- [ ] **INT-09-T02** Run dependency-closed waves for remaining works/locators and people/family, places/events/stays, then journeys and product defaults. Revisit unresolved candidates with editors.
- [ ] **INT-09-T03** Reconcile every row and its evidence after publish or restore. Supply per-wave, per-collection and eligibility totals, open claims and named revisit conditions.

## Admin, public and evidence requirements

Provide a review queue with reasons, mapping provenance and citations; validate identities, graph edges and rights; preview and publish exact reviewed revisions. Inspect downstream effects.

Each release exposes only published facts. Sample profiles, family, shared events, unlocated places and journey gaps plus every exceptional mapping class.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [ ] **INT-09-V01** Assert no lost/duplicate inputs, active disposition counts match, all migrated/merged targets resolve, repeat gives zero changes, and batch rollback restores the previous public fingerprint.
- [ ] **INT-09-V02** Review a split citation, same-name ambiguity and a withheld claim. Export a coverage report before and after rollback and record evidence per decided row.
- [ ] **INT-09-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [ ] **INT-09-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [ ] **INT-09-H01** Update the tracker after each task. Prepare local PR notes and evidence for owner review. Record acceptance only upon the owner’s confirmation; obtain separate authorization before the next phase.

## Rollback, risks and non-goals

Restore one wave without losing source-key or review history. Block dependent waves on invalid references. Bulk overwrite or destructive action requires backup and approval.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
