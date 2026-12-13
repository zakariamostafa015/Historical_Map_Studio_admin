# Historical Platform Integration Program progress

| Field | Current state |
| --- | --- |
| Phase and status | INT-03 · Ready for Manual PR. INT-00 through INT-02 accepted by the owner. |
| Authorization | On 2026-12-13 the owner confirmed INT-02 acceptance, selected structured rich biographies and a v3 snapshot contract, and authorized INT-03 implementation. |
| Decision authority | Studio owns canonical content. The owner handles all Git and GitHub actions and explicitly accepts phases. |
| Implementation | INT-03 authorized. INT-04 through INT-11 are Proposed and require separate owner approval. |
| Completed | INT-00 through INT-02 accepted. INT-03 tasks and acceptance checks verified. [INT-03 review and evidence](INT-03-REVIEW.md). |
| Pending approval | Owner-managed INT-03 PR and phase acceptance. |
| Blockers and risks | Preparation complete. Historical eligibility, pilot evidence, claim semantics, UI-08 device/terrain results and future deployment prerequisites remain open for their respective owners. |
| Next authorized action | Owner handles the INT-03 PR and acceptance. INT-04 requires separate explicit authorization. |
| Current dependencies | See [decisions](ARCHITECTURE_DECISIONS.md), [risks](RISK_REGISTER.md), [phase brief](phases/phase-03.md), [roadmap](ROADMAP.md) and [acceptance](ACCEPTANCE.md). |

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
| 2026-12-12 | INT-01 acceptance | Owner confirmed PR acceptance. The PR number was not supplied. |
| 2026-12-12 | INT-02 approval | Owner chose v2 with full v1 reads and authorized implementation, including the disposable-only rehearsal. |
| 2026-12-13 | INT-02-T01 | Froze the v1 seed target and matched all 11 file fingerprints, 787 source keys and row hashes against the intake ledger. Preserved 201 inline citation positions. |
| 2026-12-13 | INT-02-T02 | Added v2 canonical bindings, mixed-version reads, the Admin report and binding workflow. Both generated contracts validate against the packaged v1 seed. Editorial and recovery verification follows. |
| 2026-12-13 | INT-02-T03 | The disposable rehearsal produced identical report and proposal bytes on repeat. Format-only apply created one generation, repeat created none, and stale inputs and interrupted activation preserved the active state. Draft and publication restored independently across versions. |
| 2026-12-13 | INT-02-V01 | All 76 application tests passed, including strict contracts, the source-key join, ambiguous identities, citation splits and mixed history. Data validation, lint, typecheck, pinned production build and the strict boundary probe passed. |
| 2026-12-13 | INT-02-V02 | Chromium passed four RTL widths and the synthetic reject, correct, approve, publish and restore journey. Record revision 6 became visible at publication 8. Restore 10 returned to v1 while keeping saved draft 9 on v2. Production access and atlas asset checks passed. |
| 2026-12-13 | INT-02-H01 | Matched all 96 protected file paths and hashes. [Handoff notes](INT-02-REVIEW.md) include commands, screenshots, evidence and the remaining owner checkpoints. |
| 2026-12-13 | INT-02 acceptance | Owner confirmed PR acceptance. The PR number was not supplied. |
| 2026-12-13 | INT-03 approval | Owner approved structured rich biographies in Admin and public profiles, v3 snapshot authoring, and compatibility with v1 and v2. |
| 2026-12-13 | INT-03-T01 | Added the v3 contract, shared profile query, and private compatibility rehearsal. The packaged v1 seed and the generated v1, v2 and v3 contracts passed data validation. |
| 2026-12-13 | INT-03-T02 | Extended the Character workbench with structured fields, source links, editorial evidence checks and the three preview modes. The disposable browser workflow is pending. |
| 2026-12-13 | INT-03-T03 | Wired the shared profile renderer into atlas discovery, stable character links, and return navigation. Responsive and offline evidence is pending. |
| 2026-12-13 | INT-03-V01 | All 80 application tests passed. Pinned lint, typecheck, data validation, build, package audit and strict dependency checks passed. Two private rehearsals matched byte for byte and reconciled 95 biographies and 201 source positions against INT-02. |
| 2026-12-13 | INT-03-V02 | Chromium passed all four RTL widths, the 320 px enlarged-text check, the WebGL-disabled profile and the production offline reopen. Corrected record 6 reached publication 8. Restore 9 returned the public view to v1 and retained saved draft 5 on v3. |
| 2026-12-13 | INT-03-H01 | Matched 98 protected paths and hashes. [Handoff notes](INT-03-REVIEW.md) record the six Admin receipts, commands, screenshots and coverage limits. Owner PR and acceptance are pending. |
