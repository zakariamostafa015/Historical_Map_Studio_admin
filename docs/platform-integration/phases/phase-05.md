# INT-05 · Derived character comparison

**Ready for Manual PR on 2026-12-13.** The comparison and disposable editorial workflow passed local verification. [Review and evidence](../INT-05-REVIEW.md)

## Entry, dependencies and scope

The approved public and Admin roster holds up to four canonical characters. Results require two available people.

**Existing capability to reuse.** Explorer roster and grouping behavior, Studio event joins, genealogy paths, dates and citations.

**Contract, service and data work.** Add comparison read projections keyed by ordered canonical IDs, filters and snapshot revision. Authoritative underlying editors own data corrections.

## Implementation tasks

- [x] **INT-05-T01** Resolve and deduplicate selected IDs. Compute shared event roles, dated and undated place groups, journeys and common ancestor paths.
- [x] **INT-05-T02** Integrate comparison from profiles, family and map. Preserve the roster on deep links and give it a keyboard-accessible compact layout.
- [x] **INT-05-T03** Preview comparison in Characters, Events and Routes. Show the cited source or relationship behind each displayed claim.

## Admin, public and evidence requirements

Correct a contributing participant or relationship, validate its evidence, review, preview the roster and publish through the same record editor.

Two to four selected people show one shared event and independently cited roles. Removing a subject restores a valid focus. Empty intersections retain context.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-05-V01** Test cap and deduplication, missing subjects, tied ancestry, unknown dates and stable results under reordered view inputs.
- [x] **INT-05-V02** Follow a shared event from a comparison, edit its role in disposable Admin and observe all three preview versions. Capture phone and desktop evidence.
- [x] **INT-05-A01** Provide commands, results, revisions, screenshots and coverage limits. [Local handoff](../INT-05-REVIEW.md)
- [x] **INT-05-A02** Verify the existing owning editors and record management, validation, evidence, review, preview and publication. [Admin receipts](../INT-05-REVIEW.md#admin-capability-receipts)
- [x] **INT-05-H01** Update the tracker and prepare the local PR handoff. Phase acceptance remains with the owner.

## Rollback, risks and non-goals

Revert the display projection or restore the underlying record publication. Exclude persisted comparison fact copies and curate prose only under separate approval.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
