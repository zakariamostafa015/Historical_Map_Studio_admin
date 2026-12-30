# Owner decisions before implementation and release

Use the [phase tracker](PROGRESS.md) to record the actual decision, date, scope and evidence. An unchecked template, elapsed time, passing tests or acceptance in principle grants no permission. The owner handles all Git and GitHub work. No approval in this document is assumed.

| Decision | What it allows | What remains separate |
| --- | --- | --- |
| Blueprint acceptance | Approves the written approach | Starting UX-00 or any later phase |
| Phase authorization | Work explicitly in that phase, including baseline and proposals | Visual implementation gate, changed contracts, restricted operations and PR acceptance |
| Visual approval | Substantial screen implementation within an already authorized phase and approved design version | Implementation proof and final PR |
| Contract approval | The exact versioned change and compatibility work within authorized scope | Applying a migration to historical records, changing pins or introducing infrastructure |
| Sandbox grant | Listed operations on the named disposable fixture only | Any live access, deployment, transfer or live publication |
| PR acceptance | Closes the named phase when confirmed by the owner | Next phase and any live operation |

## Visual approval before substantial UI work

At T01 identify every new or materially changed screen on **both** surfaces. Include navigation changes, major layout, interaction, media or state changes, and any such work discovered mid-phase. Before building production screens, changing their behavior or rolling out reusable controls, submit the following for explicit owner approval.

1. A versioned desktop proposal at 1440×900 and phone proposal at 390×844 for each affected screen. Use realistic Arabic content, believable density, approved or clearly illustrative media, a long label and actual task controls. Include 320 px constraints and the tablet transition. A component list alone is insufficient.
2. Show the main task, selection and disclosure, loading, empty, error and recovery. Include keyboard focus, touch, restricted or missing imagery, offline, disputed evidence, validation, conflict and reduced motion where relevant. Annotate what tap, Back, Escape and cancellation do. Demonstrate the key transition with linked frames or a labelled prototype.
3. Pair each design with the current task and the applicable [reference board](DESIGN_REFERENCE_INDEX.md). Explain intentional differences, accessibility, pending data needs, performance risks and the corresponding editor preview.
4. Record phase, screen list, artifact version and links, owner decision, date and conditions. **Wait for explicit visual approval.** Revisions requested or material changes reopen the affected design. Keep unrelated approved work within its scope. A baseline-only or nonvisual phase records the reason for no design change. New UI discovered later reopens this gate.

Before PR handoff capture the implemented app again. Compare actual before/after frames to the approved designs and references on desktop and phone. Keep the six widths, functional demonstrations and corrective retests in the [test protocol](TEST_STRATEGY.md). Proposal approval never replaces final evidence.

### UX-01 review record

| Date | Scope and visual version | Owner decision | Evidence |
| --- | --- | --- | --- |
| 26 December 2026 | UX-00 acceptance and UX-01 design work through Checkpoint A, including seven isolated prototype journeys | Owner confirmed UX-00 acceptance and approved the UX-01 plan through Checkpoint A | [Approved plan](https://chatgpt.com/space/page_a9a70d5192348191acb64b79585054ae) |
| 27 December 2026 | UX-01 v1 · Public and Studio identity, navigation, seven journeys and supporting screens | Owner rejected v1 at Checkpoint A for lost functional depth. | [Rejected v1 package](ux-01/CHECKPOINT_A.md) |
| 27 December 2026 | UX-01 functional recovery · audit and technical feasibility first | Owner authorized audit-only work at this step. Review parity and feasibility before proceeding with both directions. Prototype-only graph dependencies are proposed and await a separate decision. | [Recovery plan](https://chatgpt.com/space/page_f7abe880fa5081919c0b717852eb64a0) · [Audit review](ux-01/recovery/AUDIT_REVIEW.md) |
| 27 December 2026 | UX-01 v2 · Register and Field interactive recovery proposals | Owner authorized both prototypes and requested top-to-bottom genealogy in both. Explicit visual approval is pending. | [Checkpoint A](ux-01/recovery/CHECKPOINT_A.md) |
| 28 December 2026 | UX-01 v2.1 · Green with Atlas as Home | Owner approved Green’s story-led experience and requested the Atlas as the initial screen. The story page is available under **القصص**. | [Checkpoint A](ux-01/recovery/CHECKPOINT_A.md) |

### UX-02 scope record

| Date | Scope | Owner decision | Evidence |
| --- | --- | --- | --- |
| 28 December 2026 | UX-01 PR and UX-02 phase entry | Owner confirmed UX-01 PR acceptance and authorized UX-02 only. The Atlas stays first, with clear contextual discovery. Media includes distinct person, event, landmark and marker roles. Automated checks compare behavior on both adapters. | [Approved brief](https://chatgpt.com/space/page_2acfbcf287c881919b2b3384862b03c8) |
| 28 December 2026 | One sourced UX-02 historical example | Authorized only in a disposable private draft, alongside synthetic test cases. Working, saved, reviewed and unchanged published views must be distinguishable. A publication or restore rehearsal requires its own grant. | [Private example and controls](https://chatgpt.com/space/page_2acfbcf287c881919b2b3384862b03c8) |
| 28 December 2026 | UX-02 v0.1 · Atlas and contextual discovery, search/evidence, Admin Records/editor/preview, media roles | Visual decision pending. The phase authorization covers T01 preparation. | [Desktop, phone and interaction proposals](ux-02/VISUAL_REVIEW.md) |

### UX-03 scope and review record

| Date | Decision and version | Owner status | Evidence |
| --- | --- | --- | --- |
| 28 December 2026 | Manual UX-02 PR acceptance and UX-03 T01 entry | Owner confirmed acceptance and explicitly authorized baseline, research and proposals. The PR URL was not supplied. | [Approved planning direction](https://chatgpt.com/space/page_383bafe93600819192c47b6c3e820f54) |
| 28 December 2026 | UX-03 Green 0.1 visual proposal | Owner approved the Atlas Home, search, guided path and Studio curation visual direction. Existing-contract work may proceed. | [Visual decision packet](ux-03/VISUAL_REVIEW.md) |
| 28 December 2026 | Home curation dataset v7 and transport · final specification 1.0 | Pending explicit contract approval. Visual approval did not grant adoption, migration, sandbox release or live release. | [Contract decision packet](ux-03/CONTRACT_V7.md) |
| 28 December 2026 | Mini genealogy in Atlas detail · visual supplement | Pending approval for the added detail disclosure. The existing tree and claim schema supply the planned destination and projection. | [Mini genealogy visual review](ux-03/MINI_GENEALOGY_REVIEW.md) |
| 28 December 2026 | Sandbox release and live release | Separate decisions. Neither is authorized by T01. | [Release procedure](#disposable-editorial-rehearsal) |
| 29 December 2026 | Dataset v7 contract 1.0 and compact Mini Genealogy | Owner approved implementation and isolated integration testing. A separately scoped positive release and restore rehearsal remains pending. | [Contract](ux-03/CONTRACT_V7.md) · [Visual supplement](ux-03/MINI_GENEALOGY_REVIEW.md) |
| 29 December 2026 | One disposable rehearsal `ux03-v7-01` | Owner authorized the named synthetic fixture, empty activation, editorial review, one sandbox release and readback, and both sandbox restores. The single execution aborted before activation. | [Run scope, isolation and result](ux-03/SANDBOX_RELEASE.md) |

### UX-04 scope and review record

| Date | Decision and version | Owner status | Evidence |
| --- | --- | --- | --- |
| 29 December 2026 | UX-03 manual PR acceptance and UX-04 entry | Owner confirmed acceptance and authorized UX-04 only. PR URL unavailable. Ordinary additions and corrections to the isolated development demo are in scope, with backup, initial fingerprint and the specified three-work historical library. | [Phase brief](phases/phase-04.md) · [Recorded data boundary](ux-04/RESEARCH_BASELINE.md) |
| 29 December 2026 | Green Atlas 0.1 · public Atlas, search and period controls, overlap and place sheets, Studio location editor, map capture and snapshot preview | Owner explicitly approved Green Atlas 0.1 and authorized implementation through the manual UX-04 PR checkpoint. | [Visual review](ux-04/VISUAL_REVIEW.md) · [Screenshots](../evidence/product-reimagining/UX-04/INDEX.md) |
| 29 December 2026 | UX-04 contracts and release | The implementation reuses the approved v7 contract. The isolated demo supports private drafts and review. The positive V04 sandbox rehearsal requires a scoped owner grant. | [Integration and manual handoff](ux-04/HANDOFF.md#review-status) |

### UX-05 scope and review record

| Date | Decision and version | Owner status | Evidence |
| --- | --- | --- | --- |
| 29 December 2026 | UX-04 acceptance and UX-05 entry | Owner confirmed UX-04 acceptance, authorized UX-05 and requested design input from `antigravity/gemini-helium`. PR URL unavailable. | [UX-04 handoff and remaining rehearsal evidence](ux-04/HANDOFF.md) · [UX-05 brief](phases/phase-05.md) |
| 29 December 2026 | UX-05 Green Biographies 0.1 · Directory, sourced profile, evidence, Studio editing and scoped preview | Owner approved Green Biographies 0.1 and authorized implementation. | [Design and interaction packet](ux-05/VISUAL_REVIEW.md) · [Paired desktop and phone evidence](../evidence/product-reimagining/UX-05/INDEX.md) |
| 29 December 2026 | UX-05 contract | The proposal uses the existing v1–v7 reader and v3+ structured biography fields. There is no contract approval request. | [Contract review](ux-05/VISUAL_REVIEW.md#contract-and-verification-decisions) |
| 30 December 2026 | UX-05 sandbox release | Owner authorized disposable publication, readback, both restores and fresh reruns needed to complete V04. | [Scoped grant and run record](ux-05/SANDBOX_RELEASE.md) |
| 29 December 2026 | UX-05 live release | No owner decision recorded. | [Live release rule](#disposable-editorial-rehearsal) |

### UX-06 scope and review record

| Date | Decision and version | Owner status | Evidence |
| --- | --- | --- | --- |
| 30 December 2026 | UX-05 acceptance and UX-06 entry | Owner confirmed Phase 5 acceptance, authorized the next phase and requested design input from `antigravity/gemini-helium`. PR URL unavailable. | [UX-05 handoff](ux-05/HANDOFF.md) · [UX-06 brief](phases/phase-06.md) |
| 30 December 2026 | UX-06 Green Genealogy 0.1 · Visitor tree/list, claim evidence and Studio relationship editing/impact preview | Visual decision pending. | [Design decision packet](ux-06/VISUAL_REVIEW.md) · [Paired evidence](../evidence/product-reimagining/UX-06/INDEX.md) |
| 30 December 2026 | UX-06 contract, sandbox release and live release | Proposal uses existing typed v4–v7 claim and evidence fields. Sandbox and live release decisions remain separate and pending. | [Contract and verification](ux-06/VISUAL_REVIEW.md#implementation-and-test-decisions) |
| 30 December 2026 | UX-06 follow-up · full family tree, selection and deep ancestry comparison | Owner explicitly prioritized implementing the behavior on the current renderer, followed by a redesigned experience. Approval of the revised visuals is pending. | [Behavior and revised design](ux-06/OVERVIEW_REVIEW.md) |
| 30 December 2026 | UX-06 revised full-tree visualization · full forest, comparison results rail, phone layout and automatic fit | Owner explicitly approved implementation and requested the whole tree fit on screen by default. | [Approved overview concept](ux-06/overview-design.html) · [Visual scope](ux-06/OVERVIEW_REVIEW.md) |

### 30 December follow-up

| Owner direction | Recorded scope |
| --- | --- |
| Review the agreed UX-03 designs and correct the implementation | Restore the relevant approved Green 0.1 Home, search and guided-path details and Mini Genealogy styling. Use the later Green Atlas 0.1 decision for shared Atlas controls. [Original UX-03 review](ux-03/VISUAL_REVIEW.md) · [Later Atlas decision](ux-04/VISUAL_REVIEW.md) |
| Show each phase with real project data | Update the active plan and demonstrate the correction with linked existing historical records in the cumulative local review catalog. Review and release decisions retain their separate scopes. [Data delivery](DEMO_DATA_CATALOG.md#data-delivery-in-every-phase) |
| Start the next phase with Antigravity Gemini Helium | The owner requested UX-07 entry and named the model. Advisory preparation and source inventory are recorded. UX-06 still needs explicit acceptance before tracked UX-07 work opens. [Progress](PROGRESS.md) |

### UX-07 scope and review record

| Date | Decision | Owner status |
| --- | --- | --- |
| 30 December 2026 | UX-06 acceptance and UX-07 entry | Owner explicitly accepted UX-06 and authorized UX-07. PR URL unavailable. The owner requested Antigravity Gemini Helium and sourced additions to the cumulative local historical catalog. |
| 30 December 2026 | UX-07 visual, contract and release decisions | The current authorization covers the baseline, research, local historical additions and visual proposal. The UX-07 visual implementation decision and both release decisions are pending. |
| 30 December 2026 | Green Comparison 0.1 · visitor roster, events and kinship, Studio contributor preview | Owner explicitly approved this visual scope. The existing dataset and API contracts apply. Sandbox and live release require separate decisions. [Proposal and scope](ux-07/VISUAL_REVIEW.md) |
| 30 December 2026 | Shared Tree 0.1 inside UX-07 | Owner requested the design first, with a simpler client experience. Approval of the visitor and Studio tree proposal is pending. [Design review](ux-07/SHARED_TREE_REVIEW.md) |
| 30 December 2026 | Complete UX-07–UX-14 and push each phase | Owner directed Muse to work through every remaining phase to the last without asking except important yes/no decisions, committing and pushing each finished phase and reporting updates; he explicitly approved running, building and testing the cloned code («آه، شغّله وكمل»). This covers the UX-07 V04 isolated sandbox rehearsal. Live publication, production backend/auth and dependency changes remain separate decisions. |
| 30 December 2026 | Owner’s port 3000 data | Owner requested that the historical data be added to the local workspace. The same-version siege additions were saved to Draft. Dataset activation, tree claims in the upgraded workspace and publication retain separate decisions. [Local data handoff](ux-07/LOCAL_DATA_HANDOFF.md) |

### Single canonical dataset · 30 December 2026

The owner directed that his data be pinned as the one dataset and every
other dataset removed because the variants confused him: future additions
(genealogy, events, characters and more) go onto that same visible dataset,
edits must be visible to him in the repository and deployed app rather than
hidden in a local-only seed, and the data is experimental anyway. The v1
seed, the cumulative v7 catalog and the UX-05 biography additions were
merged into `data/` (schema v7) and the demo launcher and switcher were
removed before UX-08 feature work. [Consolidation record](DEMO_DATA_CATALOG.md)

### UX-08 scope and review record

| Date | Decision | Owner status |
| --- | --- | --- |
| 30 December 2026 | UX-08 entry and design direction | Covered by the owner's direction to complete UX-08–UX-14 without asking except important yes/no decisions, committing and pushing each phase, with running/building/testing approved («آه، شغّله وكمل»). Per-phase visual approval gates are superseded; implementation follows the approved Green/manuscript direction and the design decision is recorded here and in the [handoff](ux-08/HANDOFF.md). |
| 30 December 2026 | UX-08 contract | No schema, API, dependency, backend or auth change. Derived projections only (`src/domain/event-time.ts`); source precision, calendar, roles, citations and missing geometry preserved. |
| 30 December 2026 | UX-08 sandbox release | Isolated disposable rehearsal seeded from `data/` under the same completion authorization: denied release, positive publish/readback and independent restores. [Record](ux-08/SANDBOX_RELEASE.md) Live publication remains a separate owner decision. |

### UX-09 scope and review record

| Date | Decision | Owner status |
| --- | --- | --- |
| 30 December 2026 | UX-09 entry and design direction | Covered by the owner's direction to complete UX-08–UX-14 without asking except important yes/no decisions, committing and pushing each phase, with running/building/testing approved («آه، شغّله وكمل»). Per-phase visual approval gates are superseded; implementation follows the approved Green/manuscript direction and the design decision is recorded here and in the [handoff](ux-09/HANDOFF.md). |
| 30 December 2026 | UX-09 contract | No schema, API, dependency, backend or data change. Derived playback projections only; stops carry existing confidence, undrawn gaps stay undrawn, no geometry invented. Traveler-icon/stop-art fields would need a versioned proposal and were recorded as a gap. |
| 30 December 2026 | UX-09 sandbox release | Isolated disposable rehearsal seeded from `data/` under the same completion authorization: denied release, positive publish/readback and independent restores. [Record](ux-09/SANDBOX_RELEASE.md) Live publication remains a separate owner decision. |

### UX-10 scope and review record

| Date | Decision | Owner status |
| --- | --- | --- |
| 30 December 2026 | UX-10 entry and design direction | Covered by the owner's direction to complete UX-08–UX-14 without asking except important yes/no decisions, committing and pushing each phase, with running/building/testing approved («آه، شغّله وكمل»). Per-phase visual approval gates are superseded; implementation follows the approved Green/manuscript direction and the design decision is recorded here and in the [handoff](ux-10/HANDOFF.md). |
| 30 December 2026 | UX-10 contract | No schema, API, dependency, backend or data change. Derived usage/task projections only; rights, attribution, citations and dependent uses preserved. Per-usage display metadata would need a versioned proposal and was recorded as a gap. |
| 30 December 2026 | UX-10 sandbox release | Isolated disposable rehearsal seeded from `data/` under the same completion authorization: denied release, positive publish/readback and independent restores. [Record](ux-10/SANDBOX_RELEASE.md) Live publication remains a separate owner decision. |

### UX-11 scope and review record

| Date | Decision | Owner status |
| --- | --- | --- |
| 30 December 2026 | UX-11 entry and design direction | Covered by the owner's direction to complete UX-08–UX-14 without asking except important yes/no decisions, committing and pushing each phase, with running/building/testing approved («آه، شغّله وكمل»). Per-phase visual approval gates are superseded; implementation follows the approved Green/manuscript direction and the design decision is recorded here and in the [handoff](ux-11/HANDOFF.md). |
| 30 December 2026 | UX-11 contract | No schema, API, dependency, backend or data change. Derived review/recovery projections only; revision tokens, error shapes, import compatibility and lossless export checked as found and preserved. Draft restore moved from the export pane into the unified recovery section. |
| 30 December 2026 | UX-11 sandbox release | Isolated disposable rehearsal seeded from `data/` under the same completion authorization: approval without evidence refused, denied release, positive publish/readback and independent restores. [Record](ux-11/SANDBOX_RELEASE.md) Live publication remains a separate owner decision. |

### UX-12 scope and review record

| Date | Decision | Owner status |
| --- | --- | --- |
| 30 December 2026 | UX-12 entry and design direction | Covered by the owner's direction to complete UX-08–UX-14 without asking except important yes/no decisions, committing and pushing each phase, with running/building/testing approved («آه، شغّله وكمل»). Per-phase visual approval gates are superseded; implementation follows the approved Green/manuscript direction and the design decision is recorded here and in the [handoff](ux-12/HANDOFF.md). Audit surface sits inside the existing Studio completeness panel; visitor change is explicit gap sections only. |
| 30 December 2026 | UX-12 contract | No schema, API, dependency, backend or data change. Derived audit projections only; unsourceable gaps (Yarmuk participants, Uthman death place, caliphate journeys) stay explicit, never invented. The Phase-09 QA source/citations inside canonical `data/` are surfaced as private labels; removing them needs a separate owner yes/no. Legacy INT catalog-coverage untouched. |
| 30 December 2026 | UX-12 sandbox release | Isolated disposable rehearsal seeded from `data/` under the same completion authorization: denied release, approval without evidence refused, per-period corrections, positive publish/readback and independent restores. [Record](ux-12/SANDBOX_RELEASE.md) Live publication remains a separate owner decision. |

### UX-13 scope and review record

| Date | Decision | Owner status |
| --- | --- | --- |
| 30 December 2026 | UX-13 entry and design direction | Covered by the owner's direction to complete UX-08–UX-14 without asking except important yes/no decisions, committing and pushing each phase, with running/building/testing approved («آه، شغّله وكمل»). Per-phase visual approval gates are superseded; implementation follows the approved Green/manuscript direction and the design decision is recorded here and in the [handoff](ux-13/HANDOFF.md). Fixes are the observed mobile/offline defects only: safe-area viewport, theme/manifest, visible offline banner, 44px targets, keyboard-obstruction reveal. |
| 30 December 2026 | UX-13 contract | No schema, API, dependency, backend or data change. The manifest joins the offline worker's public-shell allowlist; cache boundary stays public shell + published snapshot + viewed terrain, never Admin/draft. Raster manifest icons remain an owner yes/no. |
| 30 December 2026 | UX-13 sandbox release | Isolated disposable rehearsal seeded from `data/` under the same completion authorization: denied release, approval without evidence refused, exact-evidence correction, positive publish/readback and independent restores. [Record](ux-13/SANDBOX_RELEASE.md) Live publication remains a separate owner decision. |

### UX-14 scope and review record

| Date | Decision | Owner status |
| --- | --- | --- |
| 31 December 2026 | UX-14 entry and design direction | Covered by the owner's direction to complete UX-08–UX-14 without asking except important yes/no decisions, committing and pushing each phase, with running/building/testing approved («آه، شغّله وكمل»). Per-phase visual approval gates are superseded; this phase is nonvisual handoff scope — no screen changed — recorded here and in the [handoff](ux-14/HANDOFF.md). |
| 31 December 2026 | UX-14 contract | No schema, API, dependency, backend, auth or data change. Replaceable persistence proven behind the existing `PublishedReader`/`StudioEditorPort` ports: the same task script passes identically through the production HTTP adapter and a second direct adapter. Traveler-icon/stop-art and per-usage media metadata proposals remain unadopted and need separate approval. |
| 31 December 2026 | UX-14 sandbox release | Isolated disposable rehearsal seeded from `data/` under the same completion authorization: denied release, approval without evidence refused, exact-evidence correction, positive publish/readback and independent restores. [Record](ux-14/SANDBOX_RELEASE.md) Live publication remains a separate owner decision. |
| 31 December 2026 | Programme close | UX-00–UX-14 complete. No backend, auth, database or public-write work follows automatically; each needs its own owner authorization. Open owner yes/no items (QA source/citations removal, raster manifest icons, contract proposals, local `.studio-data` v1 upgrade timing, physical-phone verification) are listed in the [handoff](ux-14/HANDOFF.md#gaps-and-owner-decisions). |

## Versioned JSON and API decisions

First try an existing field or a derived projection. If information must persist, be shared between clients or survive a round trip and existing types lose meaning, submit an owner decision record before changing a schema, serializer, client, writer or public API. Keep dataset and API versions independent. Record “no change” with a reason when the current boundary suffices.

| Required proposal field | Decision evidence |
| --- | --- |
| Need and scope | Phase, example task, data owner, exact loss in the current model, alternatives, affected readers, writers, previews, exports, caches and endpoints |
| Versions and shape | Current and proposed version per affected surface, field path, type, allowed values, optionality, absent versus null, constraints, permissions, error mapping and example old/new payloads |
| Compatibility | Supported readers and writers, deterministic defaults, version negotiation, safe unsupported-version failure, downgrade limits and impact on historical IDs, locators and precision |
| Migration and recovery | Dry-run diff, immutable input fingerprint, reversible mapping or verified backup, idempotent repeat, preservation checks, interruption and restore plan |
| Acceptance | [Contract cases](FRONTEND_ARCHITECTURE.md), skills, scenario evidence, documented known losses, rollout sequence, owner decision, approved version and date |

**Illustrative proposal only.** A media crop may need localized alt text per usage. If a derived fallback cannot express it, a candidate dataset v7 could add an optional localized `alt` on an approved usage record keyed by asset and owner. Define that usage record explicitly before proposing its adoption. An absent value uses the approved text fallback. Reject blank required Arabic alt for informative images. Preserve existing v1–v6 reads. Strict older readers must receive a supported representation or a clear refusal. Do not silently remove the new fields on edit. No API version bump is assumed unless the wire contract changes.

Apply the same analysis to editorial display order, curated discovery lists, date qualification and historical evidence. For a changed API define operation version, request and response examples, capability discovery, error cases, old-client routing and retirement criteria. Test migration and adapter behavior before adoption. Record approval separately from phase or design approval. Actual data conversion, bulk writes, backend work and database commands are outside this proposal. Owner approval and backup remain mandatory for bulk or destructive work.

## Disposable editorial rehearsal

**Default.** Within authorized test scope use private edits, three preview scopes, validation and eligibility checks. Keep publish and publication rollback denied. An eligible draft is not a completed publication test. No live workspace access is needed, including for comparison, checksums or fixture setup.

**Explicit grant template, currently unapproved.** The owner can authorize one bounded workflow covering publication and both restores together. Record the following in the phase evidence before running it.

| Scope | Required value |
| --- | --- |
| Identity | Owner approval reference and date, phase and verification ID, named operator, run ID, expiry or maximum runs |
| Destination | Fresh disposable root and isolated build path, exact loopback origin and port, browser profile, cache namespace and test-only store identity |
| Inputs | Approved seed or synthetic fixture and digest, intended draft changes, review targets, permitted revisions or deterministic revision sequence, prior snapshot and backup identifiers |
| Operations | Explicit allowlist for edit, review, sandbox publish, sandbox reader check, draft restore, publication restore and cleanup. Name scripts including any fixture preparation that writes |
| Recovery | Recovery points, expected fingerprints, retention and redaction rules, allowed cleanup, stop conditions and who reviews failures |

**Isolation preflight.** Provision a fresh test-only environment with the live root unmounted or inaccessible. Start from an approved packaged or synthetic baseline, never from live data. Use a dedicated working directory or a verified test adapter with an explicit root. Reject implicit defaults, junctions, symlinks, shared writable paths, shared caches, inherited credentials, external traffic or ambiguous target identity. Verify resolved destinations against the approved sandbox allowlist and test an attempted out-of-scope operation with a fake target. Abort before launching any writer if isolation cannot be proved. Never probe the live workspace to establish separation.

**Run inside the grant.** Record initial sandbox draft and publication revisions and content fingerprints. Edit, submit, reject, correct and approve the exact sandbox revision. Verify the sandbox reader still shows the previous publication until publish. Publish only the reviewed fixture inside the sandbox and read it back via that sandbox’s published reader. Roll back publication to the recorded baseline and verify draft content stayed intact. Independently restore the draft and verify the publication stayed intact. Compare content hashes and log revision history separately, since a restore may create a new revision. No review bypass for illustrative records.

**Close or stop.** Retain sanitized operation log, destinations, before/after hashes, expected and observed revision transitions, restored state, no-live-access evidence and authorized cleanup result. Disable write authority on completion, expiry, mismatch or failure. Stop on unexpected writes or uncertain recovery. Seek a new grant for a different destination, scope or rerun outside the approved count. Without a grant, mark required rehearsal evidence blocked. A successful rehearsal counts only as sandbox integration evidence.

**Live publication always requires separate explicit owner approval** naming the live target, exact reviewed revision, backup and recovery scope. Never promote the demo fixture, reuse sandbox authority or infer live permission from a phase, visual decision, contract or PR. The current redesign planning work grants none of these operations.
