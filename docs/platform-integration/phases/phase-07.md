# INT-07 · Integrated journey storytelling

**Approved 2026-12-14 · Ready for Manual PR.** The existing journey story and Route editor now support independently cited events at documented stops. [Review and reproduction notes](../INT-07-REVIEW.md)

## Entry, dependencies and scope

INT-06 accepted and INT-07 approved. Select the route parity cases and verify geometry provenance before editing any fixture.

**Existing capability to reuse.** Studio shared legs, route variants, geometry editor, playback and stage cards; Explorer progressive drawing and recorded event/stops.

**Contract, service and data work.** Add separately reviewed stop event associations in v6 alongside the existing journey-level links. Keep one playback controller per active surface. [Route parity audit](../INT-07-JOURNEY-PARITY.md)

## Implementation tasks

- [x] **INT-07-T01** Map journey stops and cited events to existing routes and shared legs. Compare both 13-position legacy examples against canonical routes without automatic geometry writes.
- [x] **INT-07-T02** Refine story and timeline handoffs for independent travelers, unknown gaps, alternatives and manual interruption.
- [x] **INT-07-T03** Extend route-editor preview and review for any authored story additions. Show shared impact, participation evidence and fork alternatives.

## Admin, public and evidence requirements

Edit a cited stop/story relation, validate endpoint and affected journeys, preview three revision states, require shared-impact confirmation and publish/restore.

Show progressive drawing, character color, known stops, following, speed disclosure and equivalently complete step controls with reduced motion.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-07-V01** Exercise forward/reverse shared direction, local fork, undrawn leg, pause, year switch, empty year and manual follow suspension.
- [x] **INT-07-V02** Play a shared journey with two people, inspect the gap, edit one cited stop in a disposable copy, verify the repeat after rollback. Capture frames and text alternative.
- [x] **INT-07-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [x] **INT-07-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [x] **INT-07-H01** Update the tracker after each task. Prepare local PR notes and evidence for owner review. Record acceptance only upon the owner’s confirmation; obtain separate authorization before the next phase.

## Rollback, risks and non-goals

Restore prior publication and check both travelers. Main risk is fabricating positional certainty or changing shared traces. Leave basemap and terrain sourcing untouched.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
