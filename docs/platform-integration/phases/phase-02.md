# INT-02 · Canonical compatibility and migration foundation

**Proposed.** Produce a deterministic, read-only migration rehearsal with a complete reviewer-visible report.

## Entry, dependencies and scope

INT-01 accepted and INT-02 explicitly authorized. Owner approves the proposed versioning and ID-mapping contract before any schema modification.

**Existing capability to reuse.** Existing v1 reader, strict shape/semantic checks, canonical JSON export, base revision, preview fingerprint and import conflict reporting.

**Contract, service and data work.** Define legacy input models, compatibility reader, versioned external IDs and migration ledger ports. Old snapshots must load. New-format fields must survive a full round trip.

## Implementation tasks

- [ ] **INT-02-T01** Freeze source and target fingerprints. Enumerate every input including configuration, empty collections and source anchors.
- [ ] **INT-02-T02** Implement a reviewable candidate crosswalk and loss/conflict report. Extend the existing import preview with eligible, withheld and unresolved counts.
- [ ] **INT-02-T03** Use a disposable target to prove deterministic proposal, repeat with zero changes, stale-preview rejection and recovery. No production catalog release in this phase.

## Admin, public and evidence requirements

Admin can inspect candidates and evidence, decide eligibility, review the preview and test existing save/review/publish/restore on a synthetic mapping group. Any new managed mapping record gets the six-capability gate.

Public reader accepts supported old/new snapshots. A rehearsal or draft mapping never exposes historical claims.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [ ] **INT-02-V01** Reconcile both sides of the source-key join. Exercise duplicate names, ID collisions, one-to-many source/citation mapping, unknown version and rejected lossy input.
- [ ] **INT-02-V02** Give an editor two candidate identities, reject one, freeze an approved synthetic mapping and inspect published visibility before/after. Capture ledger and diffs with fingerprints.
- [ ] **INT-02-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [ ] **INT-02-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [ ] **INT-02-H01** Update the tracker after each task. Prepare local PR notes and evidence for owner review. Record acceptance only upon the owner’s confirmation; obtain separate authorization before the next phase.

## Rollback, risks and non-goals

Discard the disposable rehearsal or restore its baseline snapshots. Risk is destabilizing v1 exports or carrying a dropped field. Historical catalog writes require later authority.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
