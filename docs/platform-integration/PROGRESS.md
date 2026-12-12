# Historical Platform Integration Program progress

| Field | Current state |
| --- | --- |
| Phase and status | INT-01 · Ready for Manual PR. INT-00 accepted by the owner. |
| Authorization | On 2026-12-12 the owner confirmed acceptance of the INT-00 PR and explicitly authorized the INT-01 boundary, preview and verification plan. |
| Decision authority | Studio owns canonical content. The owner handles all Git and GitHub actions and explicitly accepts phases. |
| Implementation | INT-01 authorized. INT-02 through INT-11 are Proposed and require separate owner approval. |
| Completed | INT-00 accepted. INT-01-T01 through T03 and V01/V02 verified. [INT-01 review and evidence](INT-01-REVIEW.md). |
| Pending approval | INT-01 manual PR review and phase acceptance after local verification. |
| Blockers and risks | Preparation complete. Historical eligibility, pilot evidence, claim semantics, UI-08 device/terrain results and future deployment prerequisites remain open for their respective owners. |
| Next authorized action | Owner reviews and handles the INT-01 PR. INT-02 requires separate explicit authorization. |
| Current dependencies | See [decisions](ARCHITECTURE_DECISIONS.md), [risks](RISK_REGISTER.md), [phase brief](phases/phase-01.md), [roadmap](ROADMAP.md) and [acceptance](ACCEPTANCE.md). |

Use Proposed → Awaiting Approval → Approved → In Progress → Verification → Ready for Manual PR → Accepted. Blocked records the missing evidence, responsible party and recovery condition. Track approval date, approved scope, results or blockers, remaining work and next authorized action after each task. Only the owner supplies PR and acceptance information.

| Date | Task | Outcome and evidence |
| --- | --- | --- |
| 2026-12-07 | INT-00-T01 | Inspected both repository roots, original blueprints, route and service trees, both root instruction pairs, five UI skills and phase records. Captured an external SHA-256 baseline for 350 Studio and 188 Explorer protected files before edits. |
| 2026-12-07 | INT-00-T02 | Recorded 22 feature decisions against linked source and test files and indexed 787 Explorer inputs. See [matrix](FEATURE_MATRIX.md) and [intake](evidence/legacy-records.jsonl). |
| 2026-12-07 | INT-00-T03 | Documented the permitted dependency matrix, current implementation, eight measured coupling edges and extraction alternatives. Added a read-only import probe and feature-specific Admin acceptance gates. |
| 2026-12-07 | INT-00-T04 | Delivered canonical data, pilot identity candidates, coverage semantics and four migration waves. Frozen input manifest covers all eleven files. Every source key has a pending row with evidence pointers. |
| 2026-12-07 | INT-00-T05 | Completed the 12-phase roadmap, individual briefs, UX journeys, acceptance and regression strategy. Added decision log, risk owners and future approval checkpoints. |
| 2026-12-07 | INT-00-T06 | Added six project skills, indexed all eleven and updated both Studio instruction files. Retained owner-only Git and original constraints while superseding the legacy integration direction. |
| 2026-12-07 | INT-00-V01 | Local links and heading anchors, all 12 phase files, 99 unique task IDs, feature source/test traceability, residue-free ledger and 11 skill definitions validated. Rendered eight Mermaid diagrams locally. |
| 2026-12-07 | INT-00-V02 | Fresh disposable suites passed 68/68 and 84/84, both data validators passed, import probe measured eight existing findings, and all 538 protected paths matched the pre-edit inventory. |
| 2026-12-07 | INT-00-H01 | Prepared [review notes](ACCEPTANCE.md) and [verification evidence](VERIFICATION.md). INT-00 is ready for the owner-managed handoff. Await owner blueprint decision and separate INT-01 approval. |
| 2026-12-12 | INT-00 acceptance | Owner confirmed PR acceptance. The PR number was not supplied. |
| 2026-12-12 | INT-01 approval | Owner authorized the implementation plan for the shared map composition, published-only reads, Admin previews and verification. |
| 2026-12-12 | INT-01-T01 | Reproduced eight findings across 124 modules with the pinned runtime. Added route import chains and passed all seven analyzer fixtures. The recorded direct edges are temporarily allowed in baseline mode. Next is shared view extraction. |
| 2026-12-12 | INT-01-T02 | Atlas navigation and lazy panels now live in the public composition. Extracted the shared choosers, event evidence and journey views. TypeScript and the planning-package link check passed. The import probe reports only the public transport edge, owned by T03. |
| 2026-12-12 | INT-01-T03 | Injected the published reader and the Admin editor port. Preview resolution distinguishes workspace edits, confirmed draft and publication, including during an in-flight save. The 71-test suite, data validator, typecheck and production build passed. Strict source boundaries report zero findings. Browser and built asset checks follow. |
| 2026-12-12 | INT-01-V01 | Strict probe found zero violations across 134 modules. Eight boundary fixtures passed. The production atlas manifest and 20 loaded JS assets passed the editorial isolation checks. The built editor provided a positive command-signature control. The production published GET returned 200 and draft/history/write attempts returned 403. |
| 2026-12-12 | INT-01-V02 | Chromium verified the parked region form, stale save/review rejections, exact revision approval and local publication visibility. Four-width atlas and Admin checks, all three Admin journey previews, basemap switches, RTL, keyboard and reduced motion, coincident chooser and offline reopening passed. |
| 2026-12-12 | INT-01-H01 | Prepared [PR notes, reproducible commands and evidence paths](INT-01-REVIEW.md). Matched 226 protected file digests. Owner acceptance pending. |
