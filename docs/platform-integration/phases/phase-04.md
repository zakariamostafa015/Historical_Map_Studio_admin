# INT-04 · Genealogy editor, public family tree and pilot

**Ready for Manual PR on 2026-12-13.** The v4 contract, relationship editor, public family view, read-only historical dry run and disposable synthetic publication passed local verification. Historical apply requires separate authorization. [Review and evidence](../INT-04-REVIEW.md)

## Entry, dependencies and scope

INT-03 accepted and INT-04 approved. Owner approves claim semantics, renderer/pins if needed and the pilot write scope independently before any historical apply.

**Existing capability to reuse.** Explorer graph indexing, cycle checks, root bounds, common-ancestor path tests and kinship projections. Studio source, character, review and publication services.

**Contract, service and data work.** Add versioned claim and evidence relations, disputed alternatives, directed parentage and symmetric spouse semantics. Keep view defaults separate.

## Implementation tasks

- [x] **INT-04-T01** Implement structural validation, duplicate detection, inverse browsing, reachable roots and evidence-aware traversals for contested lineages.
- [x] **INT-04-T02** Extend Characters with family claim creation, correction and retirement, affected-person comparison, exact-locator selection and scoped publication checks.
- [x] **INT-04-T03** Render tree and equivalent keyboard list, branches, ancestors/descendants and common paths. Rehearse the Asmāʾ family batch and reconcile before any separately authorized release.

## Admin, public and evidence requirements

Edit from both endpoints, attach independent locators, review competing claims, reject an invalid cycle and preview either person's tree. Confirm prior approval invalidates on edit and deletion is reviewed.

Open a cited family link from a profile, switch root, expand and collapse, inspect disputed paths, return to the initiating person. Support narrow RTL and reduced motion.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-04-V01** Test self-parent, reversed direction, spouse symmetry, disconnected cycle, duplicate, missing source, tie for closest ancestor and branches with incomplete evidence.
- [x] **INT-04-V02** Read-only research located separate pages for the two historical claims. All six pilot rows remain pending owner review. A disposable fixture supplied before/after previews and a reversible publication. [Pilot findings](../INT-04-PILOT.md)
- [x] **INT-04-A01** Verify the two surfaces and record test commands, results, revision IDs and browser evidence. [Local handoff](../INT-04-REVIEW.md)
- [x] **INT-04-A02** Record Admin management, validation, evidence, review, preview and publication, with the outstanding historical decisions. [Admin receipts](../INT-04-REVIEW.md#admin-capability-receipts)
- [x] **INT-04-H01** Updated the tracker and prepared local PR notes and evidence. Owner acceptance and next-phase authorization remain separate.

## Rollback, risks and non-goals

Rollback the pilot publication without losing saved evidence; retain its decision trail. No broad migration or invented spouse assertions. Layout dependency requires a written proposal.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
