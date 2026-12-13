# INT-02 · Canonical compatibility and migration foundation

**Ready for Manual PR on 2026-12-13.** Studio supports mixed-version history and the deterministic migration rehearsal is verified. [Review and evidence](../INT-02-REVIEW.md)

## Entry, dependencies and scope

The owner accepted INT-01, selected the v2 snapshot envelope and authorized this implementation. Rehearsal writes use a disposable workspace and synthetic records.

**Existing capability to reuse.** Existing v1 reader, strict shape/semantic checks, canonical JSON export, base revision, preview fingerprint and import conflict reporting.

**Contract, service and data work.** Define legacy input models, compatibility reader, versioned external IDs and migration ledger ports. Old snapshots must load. New-format fields must survive a full round trip.

## Approved compatibility and migration decisions

- V1 retains its existing envelope and record schemas, including the legacy missing `shared-route-legs` case. V2 adds the required `external-identity-bindings` collection. Existing records retain their original metadata and IDs. A binding uses the Explorer catalog, collection and original ID, typed primary and dependent Studio targets, a rationale and claim citations. Existing `explorerId` values nominate candidates.
- The shared snapshot decoder reads both versions in Admin, public Explorer, import/export and mixed workspace history. Older readers require v1 files. Preserve the snapshot's version on export. Unsupported versions, malformed v2 fields and lossy input produce explicit issues.
- Previewing a v1-to-v2 upgrade produces an empty binding collection and zero record changes. Applying the displayed transition requires the existing fingerprint and workspace revision under the write lock. V1 inputs never downgrade a v2 base. Publication is a separate explicit action. Restore takes the selected historical version, preserves earlier generations and uses the existing revision rules for restored records. A retry with no differences creates no generation.
- The Explorer manifest and canonical target digest anchor the private report. Its 787 real inputs remain pending review. The editor exercises eligibility decisions and the existing revision-bound workflow using a synthetic group. The public route reads only its published snapshot.

## Implementation tasks

- [x] **INT-02-T01** Freeze source and target fingerprints. Enumerate every input including configuration, empty collections and source anchors.
- [x] **INT-02-T02** Implement a reviewable candidate crosswalk and loss/conflict report. Extend the existing import preview with eligible, withheld and unresolved counts.
- [x] **INT-02-T03** Use a disposable target to prove deterministic proposal, repeat with zero changes, stale-preview rejection and recovery. No production catalog release in this phase.

## Admin, public and evidence requirements

Admin can inspect candidates and evidence, decide eligibility, review the preview and test existing save/review/publish/restore on a synthetic mapping group. Any new managed mapping record gets the six-capability gate.

Public reader accepts supported old/new snapshots. A rehearsal or draft mapping never exposes historical claims.

Apply the [six required Admin capabilities](../EDITORIAL_INTEGRATION.md) to every new domain feature within this phase. An absent capability blocks phase acceptance. Use exact locators, accessible Arabic RTL labels, keyboard operation and reduced motion. Spatial work must retain historical uncertainty and missing geometry.

## Verification, acceptance and manual PR

- [x] **INT-02-V01** Reconcile both sides of the source-key join. Exercise duplicate names, ID collisions, one-to-many source/citation mapping, unknown version and rejected lossy input.
- [x] **INT-02-V02** Give an editor two candidate identities, reject one, freeze an approved synthetic mapping and inspect published visibility before/after. Capture ledger and diffs with fingerprints.
- [x] **INT-02-A01** Demonstrate the phase goal and both surface outcomes above. Attach test commands, results, revision IDs and manual evidence, including any unavailable environment.
- [x] **INT-02-A02** Trace each domain addition to management, validation, evidence, review, preview and publication in this phase. For a derived view or architecture-only change, demonstrate its owning editor and regression outcome. Record outstanding historical decisions.
- [x] **INT-02-H01** Update the tracker after each task. Prepare local PR notes and evidence for owner review. Record acceptance only upon the owner’s confirmation; obtain separate authorization before the next phase.

## Rollback, risks and non-goals

Discard the disposable rehearsal or restore its baseline snapshots. Risk is destabilizing v1 exports or carrying a dropped field. Historical catalog writes require later authority.

[Roadmap](../ROADMAP.md) · [Test strategy](../TEST_STRATEGY.md) · [Coverage report](../MIGRATION_COVERAGE.md)
