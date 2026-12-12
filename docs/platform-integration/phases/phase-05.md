# INT-05 · Derived character comparison

**Proposed.** Expose source-backed differences and shared events, places, journeys and ancestors for a selected roster.

## Entry, dependencies and scope

INT-04 accepted, INT-05 approved and roster maximum confirmed. Four is the verified Explorer default.

**Existing capability to reuse.** Explorer roster and grouping behavior, Studio event joins, genealogy paths, dates and citations.

**Contract, service and data work.** Add comparison read projections keyed by ordered canonical IDs, filters and snapshot revision. Authoritative underlying editors own data corrections.

## Implementation tasks

- [ ] **INT-05-T01** Resolve and deduplicate selected IDs; compute shared event roles, dated/undated place groups, journeys and common ancestor paths.
- [ ] **INT-05-T02** Integrate compare from profiles, family and map. Preserve roster on deep links and give a keyboard-accessible compact layout.
- [ ] **INT-05-T03** Add a compare preview to the relevant owning editors. Show which cited source/relationship contributes to each displayed row.

## Admin, public and evidence requirements

Correct a contributing participant or relationship, validate its evidence, review, preview the roster and publish through the same record editor.

Two to four selected people show one shared event and independently cited roles. Removing a subject restores a valid focus. Empty intersections retain context.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [ ] **INT-05-V01** Test cap/deduplication, missing subjects, tied ancestry, unknown dates and stable results under reordered view inputs.
- [ ] **INT-05-V02** Follow a shared event from a comparison, edit its role in the disposable Admin and observe working, saved and published comparison versions. Capture phone and desktop evidence.
- [ ] **INT-05-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [ ] **INT-05-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [ ] **INT-05-H01** Update the tracker after each task. Prepare local PR notes and evidence for owner review. Record acceptance only upon the owner’s confirmation; obtain separate authorization before the next phase.

## Rollback, risks and non-goals

Revert the display projection or restore the underlying record publication. Exclude persisted comparison fact copies and curate prose only under separate approval.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
