# Historical Platform Integration Program progress

| Field | Current state |
| --- | --- |
| Phase and status | INT-08 · Ready for Manual PR. INT-00 through INT-07 accepted by the owner. |
| Authorization | On 2026-12-14 the owner confirmed INT-07 PR acceptance and authorized implementation of the INT-08 plan. |
| Decision authority | Studio owns canonical content. The owner handles all Git and GitHub actions and explicitly accepts phases. |
| Implementation | INT-08 adds shared snapshot discovery, Atlas links and return navigation, and revision-scoped Admin search previews. INT-09 through INT-11 require separate approval. |
| Completed | INT-00 through INT-07 accepted. INT-08 engineering, production, browser and disposable editorial verification completed. [INT-08 handoff](INT-08-REVIEW.md). |
| Pending approval | Owner-managed INT-08 PR and phase acceptance. The historical pilot has separate identity, evidence and apply decisions. |
| Blockers and risks | Six historical pilot decisions are pending. Throttled atlas terrain measured an 8.76 s median against the open 7 s target. Physical devices, spoken Arabic assistive technology and future deployment prerequisites remain open. |
| Next authorized action | Owner handles the INT-08 PR and phase acceptance. INT-09 requires separate authorization. |
| Current dependencies | See [decisions](ARCHITECTURE_DECISIONS.md), [risks](RISK_REGISTER.md), [phase brief](phases/phase-08.md), [roadmap](ROADMAP.md) and [acceptance](ACCEPTANCE.md). |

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
| 2026-12-13 | INT-03 acceptance | Owner confirmed PR acceptance. The PR number was not supplied. |
| 2026-12-13 | INT-04 approval | Owner authorized the phase plan with v4, cited relationship claims, reviewed public dispute disclosures and a native renderer. Historical apply remains a separate decision. |
| 2026-12-13 | INT-04-T01 | Added strict v4 reads and explicit upgrade alongside v1–v3. Focused tests passed for claim validation, ties, scale and disposable publication recovery. Updated the former unsupported-version case for the new contract. |
| 2026-12-13 | INT-04-T02 | Wired claim editing, evidence, linked endpoints, review and three previews into Characters. Four-width and editorial browser checks follow. |
| 2026-12-13 | INT-04-T03 | Added atlas family navigation, a shared native tree and keyboard list, and separate evidence disclosures for alternatives. The historical dry run against draft 55 and publication 58 produced matching report and proposal pairs. Six pilot rows remain pending owner review. [Pilot evidence](INT-04-PILOT.md). |
| 2026-12-13 | INT-04-V01 | All 85 application tests passed. Pinned lint, typecheck, v1–v4 validation, production build and strict boundary checks passed. Verified iterative traversal of 4,000 people and no differences across 97 protected paths. |
| 2026-12-13 | INT-04-V02 | Chromium passed four RTL widths, 200% text at 320 px and the dispute view with WebGL disabled. Corrected claim revision 6 reached synthetic publication 13. Restore 14 returned the public view to v1 while keeping saved draft 6 on v4. Production public reads and offline family reopening passed. |
| 2026-12-13 | INT-04-H01 | Prepared local PR notes, six Admin receipts, screenshots, performance measurements and reproducible commands. Historical apply is held for owner decisions. [INT-04 handoff](INT-04-REVIEW.md). |
| 2026-12-13 | INT-04 acceptance | Owner confirmed PR acceptance. |
| 2026-12-13 | INT-05 approval | Owner authorized the proposed four-person comparison, private previews and disposable editorial verification. |
| 2026-12-13 | INT-05-T01 | Added the snapshot comparison projection and roster link parsing. Reused Studio timeline eligibility and documented lineage traversal. Focused regression checks follow. |
| 2026-12-13 | INT-05-T02 | Wired the comparison into atlas discovery, profiles, family and contributor navigation. The same panel uses the active atlas year and supports shareable links. Browser checks follow. |
| 2026-12-13 | INT-05-T03 | Added working, saved and published comparison previews in Characters, Events and Routes, with links to the owning records and exact contributor locators. Editorial verification follows. |
| 2026-12-13 | INT-05-V01 | All 88 application tests passed. Pinned lint, typecheck, v1–v4 data validation, production build, strict dependency checks and the planning-package audit passed. |
| 2026-12-13 | INT-05-V02 | Chromium passed all four RTL widths on both surfaces, phone reflow at 200% text, keyboard focus return, WebGL-disabled comparison, active year modes and production offline reopening. Corrected role revision 5 reached publication 7. Restore 8 returned the original public content and retained corrected draft 4. |
| 2026-12-13 | INT-05-H01 | Matched 100 protected paths and SHA-256 hashes. Prepared manual PR notes, six Admin receipts and screenshots. [INT-05 handoff](INT-05-REVIEW.md). |
| 2026-12-14 | INT-05 acceptance | Owner confirmed PR acceptance. |
| 2026-12-14 | INT-06 approval | Owner chose independent link review and authorized the implementation plan, including v5 and disposable editorial verification. |
| 2026-12-14 | INT-06-T01 | Added strict v5 event links, explicit upgrade, endpoint and citation dependencies, and shared event and place queries. Three focused tests and validation of all five contracts passed against the packaged v1 seed. |
| 2026-12-14 | INT-06-T02 | Added event link editing, related record discovery, revision reviews and event and place previews. Pinned typecheck passed. The disposable editorial rehearsal is pending. |
| 2026-12-14 | INT-06-T03 | Connected shared event filters, cited event links, unlocated place search, and region-period navigation with return focus. Chronology and browser checks follow. |
| 2026-12-14 | INT-06-V01 | All 93 tests passed, including shared event membership, both timeline modes, cross-calendar labels, v5 version handling, and independently reviewed link retirement. The production build passed. The strict boundary probe found zero violations across 151 modules, and all eight fixtures and the integration package audit passed. |
| 2026-12-14 | INT-06-V02 | Chromium verified the Atlas circuit and Places previews at all four RTL widths, including 200% text and a WebGL-disabled run. Corrected link revision 6 reached publication 8. Restore 9 returned public v1 content and retained saved v5 draft 5. The disposable browser run reported zero page errors. |
| 2026-12-14 | INT-06-H01 | Final production allowed published reads and denied draft, history, and write requests. Offline comparison reopened against the cached v1 seed. Matched 98 protected SHA-256 digests. Prepared six Admin receipts, screenshots, reproduction commands, and [manual PR notes](INT-06-REVIEW.md). |
| 2026-12-14 | INT-06 acceptance | Owner confirmed PR acceptance. |
| 2026-12-14 | INT-07 approval | Owner chose independently cited documented stop associations and authorized implementation, including disposable editorial verification. |
| 2026-12-14 | INT-07-T01 | Compared both 13-position legacy rows with the Studio itineraries and implemented the v6 stop link contract. Both historical mappings await Wave 3 evidence review. [Route parity audit](INT-07-JOURNEY-PARITY.md). |
| 2026-12-14 | INT-07-T02 | Added stop cards and evidence using the existing Atlas and Admin playback controller. Cited unlocated stops use the same text steps as mapped stops and retain the source date. |
| 2026-12-14 | INT-07-T03 | Added route authoring, event-to-owner discovery, three revision previews and reviewed retirement. Added affected stop claims to shared-leg impact and retained route-wide links. |
| 2026-12-14 | INT-07-V01 | All 98 tests, lint, typecheck, six data contracts and the production build passed. The strict boundary probe reported zero violations across 153 modules, all eight fixtures passed, and the integration audit reconciled 787 intake rows. |
| 2026-12-14 | INT-07-V02 | Chromium verified the Atlas story and Admin owner links at all four RTL widths. The corrected stop relation at record revision 6 reached publication 8. Restore 9 returned the Atlas to the v1 baseline and kept the saved v6 draft at revision 5. |
| 2026-12-14 | INT-07-H01 | Recorded production access, offline and packaged playback checks, 99 matching protected digests, and the six Admin receipts. Prepared the [manual PR handoff](INT-07-REVIEW.md). |
| 2026-12-14 | INT-07 acceptance | Owner confirmed PR acceptance. |
| 2026-12-14 | INT-08 approval | Owner authorized the proposed implementation. Atlas search defaults to all published periods, with an optional current-year filter and an explicit event-year action. |
| 2026-12-14 | INT-08-T01 | Implemented the snapshot-scoped projection, bilingual ranking, term ownership and recorded date classifications. Focused regression checks follow. |
| 2026-12-14 | INT-08-T02 | Wired shared search, explicit event-year navigation, addressable records and evidence, and browser and in-app return context into the Atlas. Keyboard and production checks follow. |
| 2026-12-14 | INT-08-T03 | Added Admin search with Working, Saved Draft and Published revisions, citation previews and links to owning fields. Disposable editorial verification follows. |
| 2026-12-14 | INT-08-V01 | All 102 tests passed, including normalization, overlapping calendars, unlocated records, stable fragments and snapshot isolation. The v1 seed and v1–v6 contracts validated. The strict boundary probe found zero findings in 159 modules and passed all eight fixtures. |
| 2026-12-14 | INT-08-V02 | Chromium verified the visitor circuit and Admin owner focus at all four RTL widths, including 200% text at 320 px and a WebGL-disabled visit. The corrected alias at record revision 9 reached publication 11. Restore 12 recovered public revision 4 content and retained saved draft 8. |
| 2026-12-14 | INT-08-H01 | Production passed public access, editor bundle isolation and offline search. Measured cold Atlas and first-result timing, matched 94 protected hashes, and recorded the six Admin receipts, screenshots and [manual PR notes](INT-08-REVIEW.md). |
