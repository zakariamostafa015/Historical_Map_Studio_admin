# Acceptance and owner checkpoints

## Master blueprint checkpoint

On 2026-12-12 the owner accepted the INT-00 PR and separately authorized INT-01. The [tracker](PROGRESS.md) records the approvals and the [INT-01 handoff](INT-01-REVIEW.md) supplies local verification. Mark each phase accepted only on owner confirmation and obtain separate explicit approval before starting the next phase.

The owner accepted INT-01, selected the v2 snapshot envelope and authorized INT-02 on 2026-12-12. The selected contract was recorded before implementation. [INT-02 phase decisions](phases/phase-02.md#approved-compatibility-and-migration-decisions)

The owner accepted INT-02 and authorized INT-03 on 2026-12-13. The approved profile contract uses v3 for structured biographies and inline claim citations while preserving v1 and v2 reads. [INT-03 phase decisions](phases/phase-03.md)

The owner accepted INT-03 and authorized INT-04 on 2026-12-13. The phase uses v4, keeps reviewed disputed alternatives in a public evidence disclosure, and uses the existing React and CSS stack. Historical pilot apply retains its separate gate. [INT-04 phase decisions](phases/phase-04.md)

The owner accepted the INT-04 PR and authorized INT-05 on 2026-12-13. Public comparison and Admin preview use the same four-person limit and derive results from the canonical records in their selected snapshot. [INT-05 phase decisions](phases/phase-05.md)

The owner accepted the INT-05 PR and authorized INT-06 on 2026-12-14. Each directed event link has independent evidence and revision review. [INT-06 phase decisions](phases/phase-06.md)

The owner accepted the INT-06 PR and authorized INT-07 on 2026-12-14. A stop association requires its own exact citation and review, and the story surfaces it at the documented stop. [INT-07 phase decisions](phases/phase-07.md)

The owner accepted the INT-07 PR and authorized INT-08 on 2026-12-14. Search defaults to all published periods and preserves Atlas context until the visitor requests a change. [INT-08 phase decisions](phases/phase-08.md)

The owner accepted the INT-08 PR and authorized the INT-09 catalog review checkpoint on 2026-12-14. It includes the refreshed catalog, pilot decision packet, Admin queue and a disposable release and restore. Each live historical apply and publication requires separate explicit approval. [INT-09 checkpoint](phases/phase-09.md)

On 2026-12-15 the owner accepted the INT-09 catalog checkpoint PR and authorized pilot release preparation and disposable rehearsal. The pilot's six editorial decisions and exact batch remain at the owner gate. [Pilot release handoff](INT-09-PILOT-RELEASE.md)

On 2026-12-15 the owner accepted the pilot handoff PR and retained full INT-09 acceptance as the entry gate for INT-10 planning. Each live draft apply and live publication requires separate explicit authorization.

On 2026-12-15 the owner confirmed full INT-09 acceptance and authorized the INT-10 Admin extraction readiness plan. The local pilot review still records six pending decisions, with separate authorization for historical writes. [INT-10 phase brief](phases/phase-10.md) · [INT-09 pilot review](INT-09-PILOT-RELEASE.md)

| Owner decision | At what point | Consequence |
| --- | --- | --- |
| Accept or request revisions to this blueprint, module ownership and roadmap | Master checkpoint | Closes preparation on acceptance. Implementation phase authorization is separate. |
| Approve INT-01 and its dependency and public-read scope | Before any implementation | Start only the boundary work and its tests. Original Phase 14 is superseded. |
| Approve contract evolution and mapping/report semantics | Before INT-02 schema work | Preserve v1 contract support; authorize only the specified additive changes. |
| Approve biography source anchors, claim semantics/dispute visibility, and any renderer pin proposal | Relevant INT-03/04 entry | Resolve meaningful evidence loss and validate graph behavior before public release. |
| Confirm pilot identity/evidence and authorize historical writes | Pilot milestone | Two cited claims require independent editorial review. Unsupported claims stay held. |
| Authorize each wider wave, any bulk/destructive action with backup, and unresolved historical dispositions | INT-09 and applicable releases | Review ledger, target revision, preview, conflicts and recovery evidence before apply. |
| Decide open UI-08 physical, speech and terrain items, plus any remote writes or physical Admin extraction | Separate owner decisions | Preserve each program's recorded approval history and current deployment limits. |

## Feature-phase gates and handoff

1. Verify domain rules, typed contracts, data compatibility and services through their ordinary entry points.
2. For each new domain feature supply evidence of **Admin management, validation, evidence attachment, review, preview and publication** in the same phase. Link the six receipts to named tasks and accepted records. Verify rollback and published-only public access.
3. Attach public flow results, accessibility and motion coverage, migration/reconciliation evidence where relevant, screenshots for visible changes and any unavailable environment. Resolve failures or record an explicit owner disposition in the relevant tracker.
4. Update progress after each task. At Ready for Manual PR, give the owner the change list, test commands, results, risks, external prerequisites and suggested PR notes. The owner handles every Git/GitHub action, including read-only checks. Acceptance and next-phase authorization are distinct.

## INT-00 manual handoff notes

Suggested title: **Document Studio reverse integration, Admin extraction boundaries and full catalog coverage**. Include the integration documentation workspace, six new skill folders and both Studio root instruction edits according to the owner's staging decision.

The current Studio root [.gitignore](../../.gitignore) contains no entry for either root instruction filename. The earlier UI handoff describes older rules. Explorer's root [.gitignore](<../../../Islamic History/.gitignore>) explicitly excludes both filenames. Its files are read-only reference material. Global or repository-private excludes and current tracking status were outside this audit. If a desired Studio instruction file is excluded in the owner's checkout, the owner can explicitly stage that file, including force-staging if required. [Verification evidence](VERIFICATION.md)
