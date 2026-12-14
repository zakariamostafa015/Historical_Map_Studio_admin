# INT-06 · Events, historical time and place cross-navigation

**Approved 2026-12-14 · Ready for Manual PR.** Discovery and chronology for events, roles, locations and region periods are verified. [Review and reproduction notes](../INT-06-REVIEW.md)

## Entry, dependencies and scope

INT-05 accepted; INT-06 approved with event relation and date compatibility choices.

**Existing capability to reuse.** Studio historical-year, timeline index, region versions, event workbench and map selection. Explorer discovery, chronology and date tests.

**Contract, service and data work.** Author independently reviewed directed event links through an explicit v5 snapshot upgrade. Read and export v1–v4, preserve source dates and uncertainty, and verify editorial actions in a disposable workspace.

## Implementation tasks

- [x] **INT-06-T01** Map role, place and event associations separately. Add related-event checks and prevent orphaned or self references where invalid.
- [x] **INT-06-T02** Extend event and place forms, source selection, completeness and preview to the new associations and time filters.
- [x] **INT-06-T03** Integrate public filters, historical progress/year snapshot, calendar switching, shared events and searchable unlocated places using the Studio clock.

## Admin, public and evidence requirements

Editors manage and validate associations, attach exact evidence, compare affected records across years, submit/reject/approve and restore a released revision.

Selected person → shared event → location → dated region works in both calendars. Undated items remain visible in their dedicated list.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-06-V01** Test BH/AH boundary, unknown dates, partial ranges, labelled approximate cross-calendar overlap, no events in year and deduplication of shared event roles.
- [x] **INT-06-V02** At a fixed year select two participants, inspect a shared event, switch calendar, visit an unlocated place, and return. Compare approved/public state to draft. Capture both modes.
- [x] **INT-06-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [x] **INT-06-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [x] **INT-06-H01** Update the tracker after each task and prepare local PR notes and evidence for owner review. Owner acceptance and next-phase authorization remain separate.

## Rollback, risks and non-goals

Restore the previous publication and retain historical calendar/geometry. Main risk is changing time interpretation. A second clock and backfilling coordinates are out of scope.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
