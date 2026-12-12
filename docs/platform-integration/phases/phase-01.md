# INT-01 · Boundary-safe public reads and Admin previews

**Approved on 2026-12-12 · Ready for Manual PR.** Isolate the existing Admin and public composition boundaries while preserving editorial and map behavior. [Review and verification](../INT-01-REVIEW.md)

## Entry, dependencies and scope

Owner accepts the master blueprint and explicitly approves INT-01. Capture the current eight-edge baseline.

**Existing capability to reuse.** Typed repositories, StudioOperation, StudioEditingSession, map workspace, shared historical evidence and the route handler.

**Contract, service and data work.** Introduce published-only reads and explicit preview inputs. Keep current JSON and external response compatibility. Scope the first change to existing capabilities.

## Implementation tasks

- [x] **INT-01-T01** Classify modules and transitive entry-point dependencies. Add positive and negative import fixtures for aliases, type-only, re-export and lazy paths.
- [x] **INT-01-T02** Separate shared region controls, event details and story/transport rendering from public navigation. Inject public-only panels from the public caller.
- [x] **INT-01-T03** Compose a published-only reader and Admin preview adapter. Cover working/saved/published labels, revision conflicts and visible map parity.

## Admin, public and evidence requirements

Exercise the existing region editor and journey preview with fake ports and then the disposable editor. Verify evidence links, exact-revision review and public isolation.

Atlas, timeline, region chooser and journey keep current labels, camera, keyboard focus and reduced-motion behavior.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-01-V01** Resolve baseline direct edges; show zero Admin↔public UI transitive paths and domain→UI paths. Assert an intentionally forbidden import fails.
- [x] **INT-01-V02** Visit both routes, select a region, edit and park a draft, preview the journey at three revisions, then restore focus on return. Capture paired atlas/Admin screens and bundle/import reports.
- [x] **INT-01-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [x] **INT-01-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [x] **INT-01-H01** Update the tracker after each task. Prepare local PR notes and evidence for owner review. Record acceptance only upon the owner’s confirmation; obtain separate authorization before the next phase.

## Rollback, risks and non-goals

Switch the composition back to the previous adapters. No historical writes or physical package/app split. Main risk is loss of map selection during injection.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
