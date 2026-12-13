# INT-03 · Canonical character profiles and biographies

**Ready for Manual PR on 2026-12-13.** The published profile, v3 contract and Admin workbench passed local verification. [Review and evidence](../INT-03-REVIEW.md)

## Entry, dependencies and scope

The owner accepted INT-02 and approved INT-03 with structured biographies, inline citation markers and a v3 snapshot contract. Reuse the local editorial workflow and rehearse writes with synthetic content in a disposable workspace.

**Existing capability to reuse.** Studio character workbench, aliases, historical dates, evidence usage and narrative renderer. Explorer person tabs and safe rich-text semantics.

**Contract, service and data work.** Extend typed profile queries and versioned biography/claim references only where the existing model loses source context. Keep optional fields compatible.

## Implementation tasks

- [x] **INT-03-T01** Build a canonical profile projection covering aliases, life dates, events, stays, journeys, known family links and citations. Keep absent sections honest.
- [x] **INT-03-T02** Extend the character workspace to edit and validate narrative blocks, inline evidence and associated records. Show affected links and exact revision decisions.
- [x] **INT-03-T03** Add accessible profile entry points and return context. Preserve source wording on supported fragments and hold lossy conversions for review.

## Admin, public and evidence requirements

Create and correct a biography, attach a claim and locator, reject/resubmit, preview three states, publish and roll back. Verify evidence replacement impact.

Directory → profile → evidence → return. A person without coordinates or biography remains reachable. Family actions disclose available evidence.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-03-V01** Test glyph/RTL preservation, unsafe markup, inline references, absence of a bio, stale approval and old v1 profile loading.
- [x] **INT-03-V02** Open a fixture profile by Arabic alias on phone and desktop, edit a cited phrase, compare previews, publish then restore. Capture the claim, locator and focus return.
- [x] **INT-03-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [x] **INT-03-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [x] **INT-03-H01** Update the tracker after each task and prepare local PR notes and evidence for owner review. Phase acceptance and INT-04 authorization remain separate owner decisions.

## Rollback, risks and non-goals

Restore the preceding publication and keep saved draft. Optional new fields need compatibility coverage. Defer genealogy authoring and broad legacy ingestion.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
