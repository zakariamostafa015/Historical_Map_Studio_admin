# INT-08 · Unified public discovery and navigation

**Ready for Manual PR.** The owner authorized implementation on 2026-12-14. The [local handoff](../INT-08-REVIEW.md) records verification and remaining limits.

## Entry, dependencies and scope

INT-07 accepted and INT-08 authorized. Use the existing Studio visual direction and open UI-08 evidence independently.

**Existing capability to reuse.** Studio directories, styles, history links, evidence views, Explorer global search and profile navigation.

**Contract, service and data work.** Use a published-only index keyed to snapshot revision; index canonical labels, aliases, roles and relationship references. Keep editorial search scoped to an explicitly selected revision.

Search spans all published periods by default. The optional current-year filter includes source dates and estimated alignments. Out-of-year and unknown-date results remain discoverable by default. Opening a result preserves the map, year and filters. A dated event supplies an explicit timeline action.

## Implementation tasks

- [x] **INT-08-T01** Join characters, events, places, regions, periods, journeys and family links. Include records without geometry and avoid indexing private decisions.
- [x] **INT-08-T02** Implement explicit return context for profile, family, compare, event, place, citation and journey. Handle removed targets and invalid query inputs.
- [x] **INT-08-T03** Provide matching revision-scoped Admin discovery, field ownership links and public previews for corrections, using existing forms and source selectors.

## Admin, public and evidence requirements

Verify an alias or linked term corrected in its owning editor has proper evidence, review, draft/private preview, publication and rollback behavior.

Site search → biography → family → comparison → shared event → map → evidence → return preserves roster, year and focus; compact layout uses explicit pane switching.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-08-V01** Test Arabic normalization, English aliases, same-name candidates, empty results, direct links, unlocated records and public snapshot isolation.
- [x] **INT-08-V02** Perform the visitor circuit by keyboard at desktop and at 320 px with enlarged text. Repeat after previewing an alias correction. Record context fields and focus on return.
- [x] **INT-08-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [x] **INT-08-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [x] **INT-08-H01** Update the tracker after each task. Prepare local PR notes and evidence for owner review. Record acceptance only upon the owner’s confirmation; obtain separate authorization before the next phase.

## Rollback, risks and non-goals

Rebuild the derived index from the restored published revision. No separate search database or duplicated curated labels. Watch performance on cold entry.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
