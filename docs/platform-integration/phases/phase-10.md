# INT-10 · Admin extraction readiness and architecture hardening

**Ready for Manual PR · 2026-12-15.** Demonstrate independent Admin and Atlas composition within the Studio application.

## Entry, dependencies and scope

INT-09 accepted; INT-10 approved with the dependency matrix and known blocker list.

The owner confirmed full INT-09 acceptance and authorized this phase. The production routes retain their existing ports, handlers and revision contracts. The disposable harness replaces the entry adapters and exercises the existing workspace rules. [Extraction audit](../ADMIN_EXTRACTION.md) · [Verification and handoff](../INT-10-REVIEW.md)

**Existing capability to reuse.** INT-01 probe, shared GIS controls, typed services, revision-aware adapters and existing test fixtures.

**Contract, service and data work.** Exercise API/version contracts and public-only versus privileged construction. No new historical models are planned.

## Implementation tasks

- [x] **INT-10-T01** Resolve remaining mixed ownership and dynamic/transitive imports. Inspect shared CSS, fonts, workers, licenses and coordinate conventions.
- [x] **INT-10-T02** Mount Admin with disposable ports, independently mount public with a published reader, and measure build/chunk coupling and operational requirements.
- [x] **INT-10-T03** Rehearse migrating the composition root on paper and document remaining effort, code owners, deployment implications and rollback boundaries.

## Admin, public and evidence requirements

Exercise edit→evidence→review→preview→publish→restore entirely through isolated Admin composition. Verify session state never enters public data.

Load the published atlas/profile with no Admin-only chunks, state or writable adapter. Confirm shared renderer and map attribution parity.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-10-V01** Strict import check passes with zero exceptions. A negative fixture in each direction fails. Verify graph reachability, isolated mounts and contract compatibility.
- [x] **INT-10-V02** Inspect bundle evidence for both entries and replay the same disposable record lifecycle with an alternate test adapter. Record measured costs and open blockers.
- [x] **INT-10-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [x] **INT-10-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [x] **INT-10-H01** Update the tracker after each task. Prepare local PR notes and evidence for owner review. Record acceptance only upon the owner’s confirmation; obtain separate authorization before the next phase.

## Rollback, risks and non-goals

Roll back wiring independently of stored data. Physical application split, production authentication and database deployment need a separate program.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
