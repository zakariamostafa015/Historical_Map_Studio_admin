# Redesign progress

**30 December 2026 · UX-07 authorized.** The owner accepted UX-06 and opened UX-07 Comparison with the [cumulative historical development catalog](DEMO_DATA_CATALOG.md#data-delivery-in-every-phase) and new source research. [Owner decision](APPROVALS.md#ux-07-scope-and-review-record)

**30 December 2026 · UX-06 approved family visualization verified locally.** The full tree fits the available width and height on entry and after fit reset. All 40 fixture people fit at six viewport sizes. [Owner decision](APPROVALS.md#ux-06-scope-and-review-record) · [Implementation evidence](../evidence/product-reimagining/UX-06/visual-fit/INDEX.md)

**Sole active plan (28 December 2026).** The owner deactivated the earlier tracks — [UI redesign (`UI-01`–`UI-08`)](../ui-redesign/PROGRESS.md), [Platform Integration (`INT-00`–`INT-11`)](../platform-integration/PROGRESS.md), and the [original roadmap](../../PROJECT_PROGRESS.md) — for reference only. Historical acceptance records remain intact; none of those plans is active.

## Roadmap and gates

Sizing is relative planning effort. M covers an existing workflow, L spans multiple surfaces, XL includes high uncertainty or substantial research. Reassess after baseline. Each row needs its own owner authorization in addition to the prerequisite.

| Phase and scope | Requires | Size | Status | Owner authorization / PR acceptance |
| --- | --- | --- | --- | --- |
| [UX-00 · Baseline and isolation](phases/phase-00.md) | Blueprint accepted | L | [Owner accepted · findings carried forward](UX-00-REVIEW.md) | Acceptance confirmed in the UX-01 owner brief · PR URL unavailable |
| [UX-01 · Identity and navigation](phases/phase-01.md) | UX-00 accepted | L | [Owner accepted · Green with Atlas as Home](ux-01/recovery/CHECKPOINT_A.md) | Owner confirmed manual PR acceptance on 28 Dec 2026 · PR URL unavailable |
| [UX-02 · Components and service boundaries](phases/phase-02.md) | UX-01 accepted | XL | Owner confirmed manual PR acceptance | UX-03 entry request · PR URL and intervening UX-02 evidence not supplied |
| [UX-03 · Adaptive Home and search](phases/phase-03.md) | UX-02 accepted | L | Owner accepted manually · historical [V04 result](ux-03/SANDBOX_RELEASE.md) retained | Owner confirmed acceptance in the UX-04 brief · PR URL unavailable |
| [UX-04 · Atlas and places](phases/phase-04.md) | UX-03 accepted | XL | [Owner accepted](ux-04/HANDOFF.md) · V04 positive rehearsal remains unrun | Owner confirmed phase acceptance on 29 Dec 2026. PR URL unavailable. |
| [UX-05 · Directory and biographies](phases/phase-05.md) | UX-04 accepted | L | [Owner accepted](ux-05/HANDOFF.md) · [V04 passed](ux-05/SANDBOX_RELEASE.md) | Owner confirmed acceptance on 30 Dec 2026. PR URL unavailable. |
| [UX-06 · Genealogy](phases/phase-06.md) | UX-05 accepted | XL | Owner accepted · [local visualization evidence](../evidence/product-reimagining/UX-06/visual-fit/INDEX.md) | Owner accepted on 30 Dec 2026. PR URL unavailable. |
| [UX-07 · Comparison](phases/phase-07.md) | UX-06 accepted | L | [Implementation verified locally](ux-07/HANDOFF.md) · positive V04 remains gated | Owner authorized entry and approved [Green Comparison 0.1](ux-07/VISUAL_REVIEW.md) on 30 Dec 2026. |
| [UX-08 · Events and historical time](phases/phase-08.md) | UX-07 accepted | L | Planned | Neither recorded |
| [UX-09 · Journeys and playback](phases/phase-09.md) | UX-08 accepted | XL | Planned | Neither recorded |
| [UX-10 · Unified Studio workspace](phases/phase-10.md) | UX-09 accepted | L | Planned | Neither recorded |
| [UX-11 · Review and recovery](phases/phase-11.md) | UX-10 accepted | XL | Planned | Neither recorded |
| [UX-12 · Catalog audit](phases/phase-12.md) | UX-11 accepted | XL | Planned | Neither recorded |
| [UX-13 · Mobile quality and offline access](phases/phase-13.md) | UX-12 accepted | XL | Planned | Neither recorded |
| [UX-14 · Frontend handoff](phases/phase-14.md) | UX-13 accepted | L | Planned | Neither recorded |

## How to maintain this record

Approved → Implementing → Testing → Ready for owner PR → PR accepted. Only the owner can approve a phase or confirm acceptance. Use Blocked for a missing requirement, with its owner and recovery condition. Mark Deferred only with the owner's reason and revisit point. Never advance on passing tests alone.

After each task add the date, ID, scope authorization, observed result, verification IDs, proof links, residual risk and next task. For each phase record the release authorization separately from the phase decision. Capture the PR reference only when the owner supplies it. Use the [handoff record](PR_HANDOFF_TEMPLATE.md).

### Decision record for each phase

Before substantial UI work record affected screens, design version, desktop and mobile links, interaction states, owner decision and date. If no screen changes, give the reason. Record each contract proposal and approval separately. Distinguish draft-only checks from an explicitly scoped sandbox grant, and record the rehearsal receipt. Live operations stay outside the phase.

At each task log the project skills actually applied, resulting decisions, frontend design and testing tools actually used, version or identifier, inputs, evidence path and limitations. Say “none used” with reason when applicable. See the [approval rules](APPROVALS.md) and [test matrix](FRONTEND_ARCHITECTURE.md).

## Documentation preparation log · 26 December 2026

| Task | Scope | Evidence or outcome | Next step |
| --- | --- | --- | --- |
| PKG-01 | Read references and trace decisions | Approved scope recorded. Reviewed 37 PDF pages, nine concept boards, project guidance, contracts and checkpoints. Recorded protected file baseline. | Write screen and identity guidance. |
| PKG-02 | Design and workflows | Mapped all nine boards, calculated contrast and specified phone, visitor, editor and playback behavior. | Document contracts, media and research. |
| PKG-03 | Contracts, media and catalog | Checked public and editor ports, v1–v6 schema limits, seed initialization and separate media rights. Defined coverage and evidence ledgers for six periods. | Specify phase tests and handoffs. |
| PKG-04 | Phase specifications and checkpoints | Wrote 15 phase briefs, targeted scenarios, before/after and demo requirements, common tests and owner PR template. | Build and validate specialized skills. |
| PKG-05 | Agent skills | Added discovery, historical research and media guidance. Extended the five design skills with scoped UX instructions. Cross-linked 14 skills. | Verify files, scope and links. |
| PKG-06 | Cross-skill review | Tested a plausible family and stop link with link-only artwork as a reasoning exercise. Clarified the demo release gate in editorial-integrity and the UX phase route in integration-testing. | Recheck all ten affected skills and final links. |
| PKG-07 | Local handoff ready | [Verification and PR notes](VERIFICATION.md) cover 33 documents, 180 phase IDs, ten validated skills and the matched 344-file protected digest. No application runs or implementation. | Owner review of the complete blueprint. UX-00 remains unauthorized. |

## Pre-acceptance revision · 26 December 2026

| Task | Scope | Outcome and evidence | Next step |
| --- | --- | --- | --- |
| REV-01 | Recheck requirements | Confirmed all 15 phase briefs share an overbroad contract restriction. Read the sibling Explorer inventory as candidate metadata only. No UX implementation or operation grants. | Define approval and adapter checks. |
| REV-02 | Owner gates and service tests | Defined independent design, contract and rehearsal authority, version compatibility and eleven observable adapter cases. No approval exercised. | Quantify coverage. |
| REV-03 | Measurable research inventory | Checked 98 candidate assignments against 74 distinct read-only Explorer keys. Proposed 264 review slots with 166 gaps and no verified claims credited. | Apply phase-specific controls and skill routing. |
| REV-04 | Phase execution | Added per-phase skills, design approval, adapter cases, contract escalation and tool reporting. Updated eight related skills and the manual PR template. | Verify links, coverage arithmetic, task identity and history. |
| REV-05 | Verified revision | [Documentation checks](VERIFICATION.md) passed for links, all 180 phase IDs, prior history, skills, 42 coverage cells and eleven adapter case references. No frontend tools or application tests used. | Updated master blueprint awaits explicit owner approval. UX-00 has not started. |

## UX-00 · 26 December 2026

| Task | Scope | Evidence and outcome | Next step |
| --- | --- | --- | --- |
| Entry | Owner accepted revised master blueprint and authorized UX-00 only | Existing UI baseline, no new screens. Visual proposal gate does not apply until a material design change. Read-only production and disposable draft checks only. | UX-00-T01 |
| UX-00-T01 | Existing screens, isolation and [research register](UX-00-RESEARCH.md) | Six widths, six period leads and media gaps recorded. Zero catalog changes. No UI proposed for implementation. | UX-00-T02 |
| UX-00-T02 | Production visitor and offline baseline | Six-width return and Hejaz alias worked online. Warm region citation failed with a missing chunk in the first run and two repeats. Retry and cold-start limits recorded. | UX-00-T03 |
| UX-00-T03 | Studio validation and preview | Restricted dev save failed at fsync. Path-checked JSON test adapter ran the real editor and review logic. Approval invalidated on edit. Publication remained r0. No release or restore. | UX-00-T04 |
| UX-00-T04 | V01–V04 and H01 · [owner packet](UX-00-REVIEW.md) | Build, targeted checks and evidence indexing passed. 106 images, 23 measurement files. A02 open on offline citation failure. Direct sync, physical device and cleanup limits documented. | Owner manual PR decision. No UX-01 authorization. |

## UX-01 · 26 December 2026

| Task | Scope and outcome | Evidence | Next step |
| --- | --- | --- | --- |
| Entry | Owner confirmed UX-00 acceptance, selected seven browser journeys, and approved the plan through Checkpoint A. The fixtures and prototype are isolated design material. | [Approved plan](https://chatgpt.com/space/page_a9a70d5192348191acb64b79585054ae) | UX-01-T01 |
| UX-01-T01 | Reviewed the owner PDF and nine boards, both product blueprints, phase requirements, source evidence, CSS, app entry points and typed contracts. Paired prototype tasks with UX-00 baselines and started a protected-input digest. | [Design decisions](ux-01/DESIGN_DECISIONS.md) · [Research register](ux-01/RESEARCH.md) | UX-01-T02 and T03 |
| UX-01-T02 | Prepared public Home, atlas, profile, genealogy, comparison, events and timeline, playback and sources proposals. Compared identity marks and placed the gallery in the prototype. | [Public experience](ux-01/PUBLIC_EXPERIENCE.md) · [Public prototype](ux-01/prototype/public.mjs) | UX-01-T04 |
| UX-01-T03 | Prepared Studio workspace, records, guided edit, media, evidence and preview, spatial handoff, exact saved review and blocked release proposals. Studio writes are in-memory simulations. | [Admin experience](ux-01/ADMIN_EXPERIENCE.md) · [Studio prototype](ux-01/prototype/studio.mjs) | UX-01-T04 |
| UX-01-T04 | Ran all seven journeys at six widths. Corrected short-viewport focus, playback marker overlap and Arabic search placeholder direction. Captured v1 proposals, inventoried limitations and checked protected inputs. | [Evidence index](../evidence/product-reimagining/UX-01/INDEX.md) · [Checkpoint A](ux-01/CHECKPOINT_A.md) | Stop for explicit owner visual approval. Phase acceptance remains pending. |

## UX-01 functional recovery · 27 December 2026

| Task | Scope and outcome | Evidence | Next step |
| --- | --- | --- | --- |
| Recovery entry | Owner rejected v1 because it lost important legacy functionality. Approved planning and read-only audit with an owner checkpoint before building two interactive directions. | [Recovery plan](https://chatgpt.com/space/page_f7abe880fa5081919c0b717852eb64a0) | Recover live workflow and source baseline. |
| UX-01-T01 · Recovery audit | Compared legacy Chrome workflows, Studio’s packaged read-only build and v1. Captured graph, two-through-four roster, connected navigation, real map and playback evidence. Documented the legacy event-directory Back defect and the repository/data boundary. | [Functional Parity Matrix](ux-01/recovery/FUNCTIONAL_PARITY_MATRIX.md) · [Audit evidence](../evidence/product-reimagining/UX-01/recovery-audit/INDEX.md) | Present reuse and dependency feasibility. |
| UX-01-T01 · Recovery feasibility | Recommended shared Studio MapLibre and data/playback projections with one connected graph core. Compared graph options and measured the already installed legacy layout candidate using synthetic DAGs. No new dependencies were installed. | [Feasibility and dependency proposal](ux-01/recovery/FEASIBILITY.md) · [Owner review](ux-01/recovery/AUDIT_REVIEW.md) | Stop for owner review and an explicit graph dependency decision before both directions. |
| UX-01-R02 · Entry | Owner accepted the audit direction and legacy baseline in principle and authorized two isolated interactive directions through Checkpoint A. The native graph option uses the existing dependency pins and Studio renderer. React Flow and ELK remain proposals. | [Feasibility](ux-01/recovery/FEASIBILITY.md) | Build and verify one shared fixture and functional core. |
| UX-01-R03 · Shared core | Validated frozen v6 demo records, used the existing Studio renderer and playback, and projected one native interactive ancestry graph with 35 connected people, 40 claims and eight generations. Both directions use the top-to-bottom orientation requested by the owner. | [Prototype](ux-01/recovery/directions/) · [Review](ux-01/recovery/CHECKPOINT_A.md) | Verify both browser compositions. |
| UX-01-R04 · Matched verification | Completed 88 Chromium scenario runs across both directions and six widths. Verified the graph, 2–4-person comparison, Atlas, route and gap continuity, filters and editor simulation. Captured 68 screenshots. Prototype types and lint, Studio typecheck, build, validations and 108 tests passed. Two earlier unused variables remain in the repository-wide lint run. | [Evidence](../evidence/product-reimagining/UX-01/recovery-checkpoint-a/INDEX.md) | Stop for explicit visual approval at Checkpoint A. |
| UX-01-R05 · Green landing decision | Owner approved Green and requested the Atlas as Home. The bare Green URL and wordmark open the Atlas. The story-led page is available in **القصص** on desktop and mobile. Prototype typecheck and lint passed. All 88 browser scenarios passed again, including the Green landing, Stories tab, wordmark return and browser Back across six viewport sizes. | [Checkpoint A](ux-01/recovery/CHECKPOINT_A.md) · [Verification](../evidence/product-reimagining/UX-01/recovery-checkpoint-a/INDEX.md) | Owner PR acceptance remains pending. |

## UX-02 · 28 December 2026

| Task | Scope and outcome | Evidence | Next step |
| --- | --- | --- | --- |
| Entry | Owner confirmed UX-01 PR acceptance and approved T01–T04 for UX-02 only. Atlas-first onboarding, distinct media roles and automated adapter equivalence are explicit. One sourced historical example is authorized only as a disposable private draft. Publication and restore rehearsal have no grant. | [Approved brief](https://chatgpt.com/space/page_2acfbcf287c881919b2b3384862b03c8) · [Approval record](APPROVALS.md) | T01 baseline and visual proposal. |
| UX-02-T01 | Read the Studio and original Explorer blueprints, local agent instructions, approved product roadmap and recovery evidence. Captured both current routes at six widths, reproduced the offline Hejaz citation defect and checked the packaged boundary. Prepared Green v0.1 and updated coverage planning and contract inventory. Verified one isolated historical working preview. A restricted-runtime file sync prevented a saved draft. | [Visual proposal](ux-02/VISUAL_REVIEW.md) · [V01–V04 baseline evidence](../evidence/product-reimagining/UX-02/INDEX.md) · [Coverage plan](ux-02/CONTENT_DELIVERY.md) · [Contract inventory](ux-02/FOUNDATION_CONTRACTS.md) | Obtain explicit approval of v0.1 before substantial UI work. Rehearse saved/reviewed states in T03 with a verified confined adapter. T04 and H01 remain pending. |

### T01 skill and tool record

| Skill or tool | Decision and evidence |
| --- | --- |
| `ui-design-system`, `map-ux`, `public-explorer-ux`, `motion-design` | Kept the Green palette and separate runtime map, one compact discovery strip, user-triggered help, a modeless sheet and visible attribution. Existing map and travel behavior remain in scope for regression checks. [Visual review](ux-02/VISUAL_REVIEW.md) |
| `admin-ux`, `editorial-integrity`, `historical-media-iconography` | Used a search-first Records proposal, field-local recovery and snapshot-specific previews. Rights and meaning determine the media slot and fallback. The isolated historical case has no image and no release capability. [Visual review](ux-02/VISUAL_REVIEW.md) · [Receipt](../evidence/product-reimagining/UX-02/private-isolation.json) |
| `historical-research-and-citations`, `historical-domain-modeling` | Checked a precise narration locator independently from the approximate year. Preserved Gregorian year precision, missing imagery and unsupported geometry. Added no coverage credit for the private example. [Source checks](ux-02/CONTENT_DELIVERY.md) |
| `integration-architecture`, `integration-testing`, `ux-testing` | Used existing composition boundaries and checked actual published-only access, two read-only entry points and fixture isolation. Kept final adapter equivalence and positive review scenarios open. [Contract checks](ux-02/FOUNDATION_CONTRACTS.md) · [Evidence](../evidence/product-reimagining/UX-02/INDEX.md) |
| UI UX Pro Max, shadcn guidance, Lucide, Playwright | Searched the installed UX guidance for touch spacing and single status announcements. Used the shadcn field and titled-dialog patterns as guidance for native semantics because the project has no shadcn installation. Reused the Green assets and Lucide-style icon vocabulary. Playwright 1.63.0 with Chromium 158.0.8127.109 captured and checked the app baseline and the HTML proposal. No new package was installed. [Run record](../evidence/product-reimagining/UX-02/INDEX.md) |

## UX-03 · 28 December 2026

| Task | Scope and outcome | Evidence | Next step |
| --- | --- | --- | --- |
| Entry | Owner confirmed manual UX-02 PR acceptance and explicitly authorized T01. The Atlas stays Home, the source-supported Hira-to-Hijrah path leads, and the private demonstration covers all six periods. Substantial screens and the v7 contract each have their own decision. | [Approved plan](https://chatgpt.com/space/page_383bafe93600819192c47b6c3e820f54) · [Approval record](APPROVALS.md#ux-03-scope-and-review-record) | T01 baseline, historical research and proposals. |
| UX-03-T01 | Audited the current root, search and Studio routes and ran the read-only baseline. Carried forward the offline Hejaz citation failure. Verified six historical anchors and documented the associated missing data and rights. Prepared and exercised the Green 0.1 mobile and desktop proposal, including stepwise Atlas focus, source/record returns, alias and six-period filters, resume, and simulated Studio curation and blockers. Evaluated a bounded v7 curation aggregate and ran 14 decision-model compatibility checks. | [Visual review](ux-03/VISUAL_REVIEW.md) · [Contract](ux-03/CONTRACT_V7.md) · [Research evidence](ux-03/HISTORICAL_EVIDENCE.md) · [Coverage](DEMO_DATA_CATALOG.md#ux-03-t01-isolated-demonstration) · [Browser evidence](../evidence/product-reimagining/UX-03/INDEX.md) | Stop for separate owner decisions on visual 0.1 and v7. T02–T04, positive sandbox and live publication, and UX-04 remain outside this checkpoint. |
| UX-03-T02/T03 · Current-contract slice | Added the Atlas Home overlay, cited linked-record guide and exact camera return. Shared alias, kind and period filters with the existing Studio preview. Added explicit validated device continuation. The application uses the same published reader and existing player. | [Implementation review](ux-03/CURRENT_CONTRACT_HANDOFF.md) | Durable Home and story selection depend on v7. |
| UX-03-T01 supplement | Recorded the Green 0.1 approval, submitted the final v7 specification, and prepared the requested sourced, collapsible mini genealogy disclosure as a visual supplement. | [Contract 1.0](ux-03/CONTRACT_V7.md) · [Mini genealogy](ux-03/MINI_GENEALOGY_REVIEW.md) | Separate owner decisions on the contract and new disclosure. |
| UX-03-T04 · Current-contract verification | Production build, data validation and 111 tests passed. Six Chromium runs covered the live current-contract screens and two recovery runs proved search while terrain was held. Tested the mini disclosure separately. Repository-wide lint has two existing UX-01 warnings. The offline Hejaz citation failure reproduced on the current build. | [Commands, screenshots and receipts](../evidence/product-reimagining/UX-03/current-contract/INDEX.md) | Current slice verified. H01 remains open pending the remaining contract, visual and editorial checkpoints. |
| UX-03-T02/T03 · Approval and baseline | On 29 December the owner approved v7 and Mini Genealogy. Compiled the pre-v7 client and writer into an ignored directory for compatibility checks. Gemini Helium reviewed the approved desktop and phone designs. | [Approval record](APPROVALS.md#ux-03-scope-and-review-record) | Implement the approved contract and surfaces. |
| UX-03-T02/T03 · Integrated features | Implemented v7 curation, file-generation compatibility, shared Home projection, Atlas navigation and compact ancestry, and Studio editing and review. The owner separately authorized one named sandbox rehearsal. | [Contract](ux-03/CONTRACT_V7.md) · [Sandbox scope](ux-03/SANDBOX_RELEASE.md) | Run the implementation and isolation checks. |
| UX-03-T04 · Verification and local review | 117 automated tests, v1–v7 validation, TypeScript, production build and scoped lint passed. Chromium exercised the real Atlas and Studio with isolated fixtures at six widths. The approved rehearsal stopped before the first v7 generation could activate. Its store was empty after the failure. | [Handoff and evidence](ux-03/HANDOFF.md) · [Rehearsal result](ux-03/SANDBOX_RELEASE.md) | Hold at UX-03. Positive release and both restores need an isolated runner with durable writes and a new scoped grant. |

### T01 skill and tool record

| Skill or tool | Decision and observed evidence |
| --- | --- |
| `ui-design-system`, `public-explorer-ux`, `map-ux` | Kept the accepted Atlas-on-arrival, Green type and mark, and one source-linked story surface with accessible returns. Preserved reference pin coordinates and the undrawn Hijrah gap. [Visual review](ux-03/VISUAL_REVIEW.md) |
| `admin-ux`, `editorial-integrity`, `historical-media-iconography` | Presented same-UI phone and desktop previews, scoped revision labels, five explicit blocker and recovery states, and an icon when embed rights are absent. [Decisions](ux-03/CONTRACT_V7.md) |
| `historical-research-and-citations` | Verified six representative anchors and distinguished original calendar or precision, location references and editorial path order. Accounted for the lead status transitions without claiming migrated or published records. [Evidence register](ux-03/HISTORICAL_EVIDENCE.md) |
| `integration-architecture`, `integration-testing`, `ux-testing` | Traced production snapshot ownership and compared current browser behavior with the isolated review. Tested the candidate writer guard without using a Studio writer. Recorded blocked production, device, adapter and publication evidence. [Browser and contract evidence](../evidence/product-reimagining/UX-03/INDEX.md) |
| UI UX Pro Max, shadcn guidance, PDF, Playwright, Lucide | Used the installed UX search for search suggestions, contextual announcements and field recovery. Used native controls informed by shadcn patterns. Rendered the owner PDF locally and inspected the required six pages. Used installed Lucide 1.74.0 and MapLibre 6.18.0, and Playwright 1.63.0 with Chromium 151.0.7922.34. [Tool and command record](../evidence/product-reimagining/UX-03/INDEX.md) |

## UX-04 · 29 December 2026

| Task | Scope and observed result | Evidence | Next checkpoint |
| --- | --- | --- | --- |
| Entry | Owner confirmed manual UX-03 PR acceptance, authorized this phase and permitted ordinary additions and corrections within the isolated historical demo. Existing v1–v7 compatibility and independent visual, contract and publication decisions apply. | [Approval record](APPROVALS.md#ux-04-scope-and-review-record) | Record current application and isolate the data baseline. |
| UX-04-T01 · Baseline | Read both product blueprints, accepted Green, UX-02 ports and UX-03 v7. Traced the published seed, MapLibre, search, claims and private Admin workflows. Backed up and matched all 22 packaged JSON files. The six-width baseline loaded one live MapLibre canvas. 117 repository tests and 14 UX-03 contract tests passed. Data validation accepted v1–v7. | [Baseline and exact source register](ux-04/RESEARCH_BASELINE.md) · [Browser and validation evidence](../evidence/product-reimagining/UX-04/INDEX.md) | Review the isolated content queue and Green Atlas 0.1. |
| UX-04-T01 · Visual review | Created and exercised phone and desktop Atlas and Studio proposals. Demonstrated compact selection, overlap, exact evidence, period and layer controls, text fallback, and independent form apply and cancel. Updated six-period work assignments. The demo JSON dataset is reserved for post-approval implementation. | [Green Atlas 0.1](ux-04/VISUAL_REVIEW.md) · [Coverage](DEMO_DATA_CATALOG.md#ux-04-t01-coverage-and-delivery) | Explicit owner visual approval. T02, T03 and T04 follow that decision. |
| UX-04-T02 · Atlas and data | Owner approved Green Atlas 0.1. Integrated the compact place sheet, real MapLibre marker categories, clusters, period filters, search focus, attribution and scale, source views and safe media. Prepared and validated a v7 historical demonstration spanning 19 places and all six periods, with 20 events and four journeys. | [Historical catalog and reconciliation](ux-04/CATALOG.md) · [Coverage](DEMO_DATA_CATALOG.md#ux-04-t01-coverage-and-delivery) | Exercise the same routes with the packaged seed and the isolated demo. |
| UX-04-T03 · Studio | Integrated typed coordinate correction with a visual and numeric prior/candidate comparison, keyboard cancellation, connected record editing, media-rights context and scoped preview. Verified private save without changing the read-only demo baseline. | [Integrated browser results](../evidence/product-reimagining/UX-04/integrated/browser.json) | Complete T04 regression and evidence review. |
| UX-04-T04 / H01 · Integrated verification | Verified 120 repository tests, 14 UX-03 contract checks, v1–v7 validation, TypeScript and production build. Captured six real Atlas widths, matched the packaged v1 before and after, and exercised private map capture, revisioned save and preview scopes. Packaged genealogy, comparison, journey playback and UX-03 discovery passed. Repository lint reports the two existing UX-01 warnings. | [Commands, screenshots and receipts](../evidence/product-reimagining/UX-04/integrated/INDEX.md) · [Manual PR notes](ux-04/HANDOFF.md) | Stop for owner review. A03 remains open pending the separately authorized positive V04 rehearsal. |

### T01 skills and tools

| Skills or tool | Decision or evidence |
| --- | --- |
| `ui-design-system`, `map-ux`, `admin-ux` | Applied the accepted Green palette and IBM Plex Sans Arabic. Designed the reachable map rail, low selection sheet, and single active phone editor with separate positioning and save domains. [Visual review](ux-04/VISUAL_REVIEW.md) |
| `motion-design`, `ux-testing` | Preserved the planned reduced-motion path and visible text alternatives. Ran six viewport checks and keyboard and touch-emulated proposal interactions with unobstructed Atlas attribution. [Receipt](../evidence/product-reimagining/UX-04/baseline-and-proposal.json) |
| `historical-research-and-citations`, `historical-domain-modeling`, `historical-media-iconography` | Recorded claims narrowly in the three-work library, separated unknown and approximate geography, and checked the license for the modern Badr image. [Evidence register](ux-04/RESEARCH_BASELINE.md) |
| `editorial-integrity`, `integration-testing` | Preserved the seed and scoped store distinction, verified the starting version contracts and kept the proof of preview selection distinct from storage and release. [Fingerprint](../evidence/product-reimagining/UX-04/seed-fingerprint.json) |
| Antigravity, T3 preview, PDF, web, Playwright | The owner-requested Antigravity `gemini-helium` (reported execution `gemini-helium-high`) reviewed the reachable controls, three place disclosure states, overlap density, media fallback and Apply versus Save distinction. T3 and Playwright inspected the main app. PDFium 5.16.1 rendered reference pages from the fingerprinted PDF. Browser capture used Playwright 1.63.0 and Chromium 151.0.7922.34. Web research checked identified primary passages and media licensing. [Tools and limits](../evidence/product-reimagining/UX-04/INDEX.md) |

### T02–T04 skills and tools

| Skills or tools | Decision or evidence |
| --- | --- |
| `map-ux`, `ui-design-system`, `public-explorer-ux`, `motion-design`, `ux-testing` | Reused MapLibre 6.18.0 and the Green tokens. Browser captures led to a horizontal phone control row and a separate scale and attribution placement. Chromium verified reduced motion, keyboard and touch emulation, and no viewport overflow. [Atlas walkthrough](../evidence/product-reimagining/UX-04/integrated/INDEX.md) |
| `admin-ux`, `integration-architecture`, `integration-testing`, `editorial-integrity` | Used the existing typed services and revisioned snapshots, applied a separate temporary demo directory, tested coordinate correction and snapshot boundaries, and preserved the manual release gate. [Owner handoff](ux-04/HANDOFF.md) |
| `historical-domain-modeling`, `historical-data-migration`, `genealogy-modeling`, `historical-research-and-citations`, `historical-media-iconography` | Preserved stable IDs and backed up each data checkpoint. Kept source calendar and locators, named relationship claims, approximate geography and undrawn journey segments distinct. Verified the Badr photo’s rights and used symbols for sensitive figures. [Catalog](ux-04/CATALOG.md) |
| Next.js, Playwright, Chromium, Node | Next 16.4.6 built both main entry points. Playwright 1.63.0 with Chromium 151.0.7922.34 compared production and demo instances, saved one private test revision and checked the packaged regressions. Node and ESLint recorded validation, compatibility and lint results. [Integrated tool record](../evidence/product-reimagining/UX-04/integrated/INDEX.md) |

## UX-05 · 29 December 2026

| Task | Scope and observed result | Evidence | Next checkpoint |
| --- | --- | --- | --- |
| Entry | Owner accepted UX-04 and explicitly authorized UX-05 with Antigravity Gemini Helium design input. The UX-04 positive V04 evidence remains unrun. | [Owner decisions](APPROVALS.md#ux-05-scope-and-review-record) | Read current biography and Studio flows and capture the public baseline. |
| UX-05-T01 · Baseline and research | Checked the running packaged v1 directory and profile at six widths. Captured the directory, profile and editor at desktop and phone widths, reopened the existing profile offline at 390 px, and matched all 22 packaged input hashes. Reviewed six historical candidate assignments and documented withheld chronology and geometry. Twelve focused discovery/workbench tests passed. | [Baseline and passage register](ux-05/RESEARCH_BASELINE.md) · [Verification](../evidence/product-reimagining/UX-05/INDEX.md) | Review the proposal with the same stable person ID. The baseline and the proposal use different biography content. |
| UX-05-T01 · Visual review | Created Green Biographies 0.1 with alias matching, an unmapped profile, passage evidence, Studio validation and an exact passage across three preview scopes. Six-width checks passed after correction of a focus-related click shift and a 320 px form overflow. UX-05-V01–V04 acceptance testing applies to the implemented feature. | [Visual decision packet](ux-05/VISUAL_REVIEW.md) · [Screenshots and receipt](../evidence/product-reimagining/UX-05/INDEX.md) | Explicit visual approval before T02/T03. Positive V04 separately gated. |
| UX-05-T02 · Visitor | Integrated the directory and reading view with published Atlas navigation, linked historical records and exact passage evidence. Added reviewed-locator specimens in the isolated development fixture for Abu Bakr, Asmāʾ and Saʿd with v7 validation. | [Isolated additions](ux-05/data/biography-additions.json) · [Source register](ux-05/RESEARCH_BASELINE.md) | Match integrated screenshots and confirm historic link/focus behavior. |
| UX-05-T03 · Studio | Reused the existing record forms, citation owner, draft state and three snapshot scopes. Added passage-level evidence and stable-block preview. TypeScript, the production build, data validation and 120 unit/integration tests passed. | [Visual scope](ux-05/VISUAL_REVIEW.md) | Verify both running entry points, including private review and publish-disabled behavior. |
| 30 Dec · UX-05-T04 / H01 | Recorded both visitor adapters at six widths and Studio at phone and desktop widths. Saved and approved one private biography formatting revision. The demo visitor fingerprint matched its initial revision 0. Retested focus, sticky preview controls and map attribution. Scoped lint, 14 existing v7 contract checks, packaged offline profile and family/comparison regressions passed. | [Owner handoff](ux-05/HANDOFF.md) · [Screenshots and receipts](../evidence/product-reimagining/UX-05/integrated/INDEX.md) | Owner review. Positive V04 rehearsal needs a separate scoped grant. |
| 30 Dec · UX-05-V04 / H01 completion | Owner granted the isolated release and restores. Windows AppContainer run approved exact character revision 51, published and read revision 7, restored publication at 8 and restored draft at 9. Each restore preserved the other head’s serialized hash. The rehearsal profile and temporary copies were removed. | [Scope and results](ux-05/SANDBOX_RELEASE.md) · [Receipt](../evidence/product-reimagining/UX-05/integrated/sandbox-release.json) | Manual PR and owner acceptance. |

### UX-05 T01 skills and tools

| Skills or tools | Decision or evidence |
| --- | --- |
| `ui-design-system`, `public-explorer-ux`, `admin-ux` | Kept Green Atlas colors and local Plex Arabic type. Used one alias query, a reading column and protected return context. Paired passage edits with explicit snapshot scope and a route to the owning citation. [Design packet](ux-05/VISUAL_REVIEW.md) |
| `historical-research-and-citations`, `historical-domain-modeling`, `historical-media-iconography` | Reopened claim locators in the three-work library, preserved source calendars and missing dates, treated multiple reported roles separately, and paired a name medallion with a rights restriction in preview. [Research register](ux-05/RESEARCH_BASELINE.md) |
| `editorial-integrity`, `integration-testing`, `ux-testing` | Checked the read-only starting snapshot and packaged hashes, and exercised the prototype’s missing locator, correction, saved scope, review and conflict. Recorded remaining adapter, recovery, assistive technology and physical device checks. [Browser evidence](../evidence/product-reimagining/UX-05/INDEX.md) |
| Antigravity `gemini-helium`, PDFium, web, Playwright | Gemini Helium reported execution as `gemini-helium-high`. Its design review informed citation return, name medallions and exact-block preview. PDFium 5.16.1 rendered pp. 8, 18, 24 and 29 from the fingerprinted owner PDF. Source pages were checked through web research. Playwright 1.63.0 and Chromium 151.0.7922.34 ran on Windows with touch emulation. [Design input](ux-05/VISUAL_REVIEW.md#design-input) · [Evidence](../evidence/product-reimagining/UX-05/INDEX.md) |

### UX-05 T02–T04 skills and tools

| Skills or tools | Decision or evidence |
| --- | --- |
| `public-explorer-ux`, `ui-design-system`, `ux-testing` | Reused Atlas search and history, expanded reading panels on narrow widths, and tested keyboard citation return, event Back, typography and visible attribution in the real Atlas. [Screenshots and receipts](../evidence/product-reimagining/UX-05/integrated/INDEX.md) |
| `admin-ux`, `editorial-integrity`, `integration-testing` | Used the existing immutable citation owner, review targets and preview scopes. The v7 demo allowed one private save and two review operations, with the release button disabled for the approved revision. [Boundary evidence](ux-05/HANDOFF.md#verification) |
| `historical-domain-modeling`, `historical-research-and-citations`, `historical-media-iconography` | Extended three known people with separately located reports. Kept the partial source date and used Saʿd for the unmapped walkthrough after finding Asmāʾ’s recorded geographic association. Profiles use name medallions and permitted media links. [Research and fixture](ux-05/RESEARCH_BASELINE.md#implementation-specimen) |
| Node, Next.js, Playwright, Chromium | Node 26.13.1 and Next.js 16.4.6 built and served the release bundle. Playwright 1.63.0 and Chromium 151.0.7922.34 ran the private demo separately with a fresh JSON store, plus the production and offline reads. No physical device or assistive-technology run. [Commands and results](ux-05/HANDOFF.md#commands-and-adapters) |
| `editorial-integrity`, `integration-testing`, Windows AppContainer | Verified the scope and immutable demo inputs before permitting exact revision approval, publication and recovery. The normal filesystem adapter committed and reread nine generations through the Studio HTTP modules. Denied outside access and verified both restore hashes. [Rehearsal](ux-05/SANDBOX_RELEASE.md) |

## UX-06 · 30 December 2026

| Task | Result | Evidence | Checkpoint |
| --- | --- | --- | --- |
| Entry | Owner accepted UX-05, authorized UX-06 and requested Antigravity Gemini Helium for design help. | [Decision record](APPROVALS.md#ux-06-scope-and-review-record) | T01 baseline and proposal. |
| UX-06-T01 · Starting behavior and research | Inspected packaged v1 and static v7 genealogy through the existing app. Recorded evidence locators for Umar’s multigeneration branch, the competing reports about Ḥantama’s father and one fixture gap. Five existing regressions passed. Verified the package hashes. | [Research and baseline](ux-06/RESEARCH_BASELINE.md) · [Evidence](../evidence/product-reimagining/UX-06/INDEX.md) | Final V01–V04 apply to the implemented app. |
| UX-06-T01 · Visual proposal | Green Genealogy 0.1 pairs a tree and phone list with exact claim evidence and a Studio editor for direction, cycle, removal, conflict and two endpoint previews. Captured paired screenshots and passed six-width checks after corrections. | [Visual review](ux-06/VISUAL_REVIEW.md) · [Evidence](../evidence/product-reimagining/UX-06/INDEX.md) | Explicit visual approval before T02/T03. V04 rehearsal needs its own grant. |

| Skills or tools | T01 decision or evidence |
| --- | --- |
| `ui-design-system`, `public-explorer-ux`, `admin-ux` | Applied Green colors and local IBM Plex Sans Arabic, retained the profile and Atlas return context, chose list-first phone entry, and paired the existing claim owner with two endpoint previews. [Proposal](ux-06/VISUAL_REVIEW.md) |
| `genealogy-modeling`, `historical-domain-modeling`, `historical-research-and-citations`, `historical-media-iconography` | Separated directed claims, dispute and derived path. Verified volume/page locators and recorded the evidence eligibility discrepancy and approval holds. Chose inherited name medallions and link-only fallback. [Research register](ux-06/RESEARCH_BASELINE.md) |
| `editorial-integrity`, `integration-testing`, `ux-testing` | Restricted baseline requests to GET on a read-only build. Checked fictional cycle, revision retention, in-memory scopes and six widths, with known integration and device gaps. [Verification](../evidence/product-reimagining/UX-06/INDEX.md) |
| Antigravity `gemini-helium`, local HTML/CSS/JS, PDF skill and PDFium, web, Playwright | Executed `gemini-helium-high` and incorporated its dual-endpoint and dispute guidance. Rendered the fingerprinted owner PDF pp. 8, 25, 29 and 30. Verified source pages and captured Chrome evidence with Playwright 1.63.0 on Windows. [Design input](ux-06/VISUAL_REVIEW.md#design-input) · [Tool and browser evidence](../evidence/product-reimagining/UX-06/INDEX.md) |

| Follow-up task | Result | Evidence | Checkpoint |
| --- | --- | --- | --- |
| UX-06-T02 · Functionality first | The existing Studio family renderer opens the complete available forest, highlights selected people, compares through uncapped documented ancestry and shows separate bounded lists if no common ancestor is established. Six focused tests, build, scoped lint and keyboard/touch browser runs passed. | [Behavior evidence](../evidence/product-reimagining/UX-06/behavior/INDEX.md) | Functional subset verified locally. No phase acceptance. |
| UX-06-T01 · Revised visual proposal | Compared portrait, landscape, fan and connection views. Proposed the full forest with a result rail and a phone result above the canvas. | [Revised design review](ux-06/OVERVIEW_REVIEW.md) | Explicit approval before the revised visual implementation. |
| UX-06-T02 · Approved public visualization | Implemented an RTL graph for the full forest, fit-to-width-and-height on entry and reset, exact-path comparison, search and a keyboard list. The 40-person fixture and six-width browser run passed, including the smallest phone after comparison. The production build and v1–v7 data verification passed. | [Visual fit, screenshots and commands](../evidence/product-reimagining/UX-06/visual-fit/INDEX.md) | Verified local handoff for this visual scope. T03 and release verification remain separate. |

`genealogy-modeling` and `historical-domain-modeling` kept comparison within the documented lineage and preserved tied ancestors and exact directed claims. `public-explorer-ux` retained the canonical family link and profile return. `ui-design-system` and `ux-testing` informed the subdued selection treatment, result focus and keyboard/touch checks. Checked isolation through the read-only browser harness under `editorial-integrity` and `integration-testing`. [Tool and input details](../evidence/product-reimagining/UX-06/behavior/INDEX.md)

## UX-03 fidelity follow-up and phase data delivery · 30 December 2026

| Task | Scope and result | Evidence and checkpoint |
| --- | --- | --- |
| UX-03 follow-up · Review | Reopened approved Green 0.1 screenshots and the Mini Genealogy supplement and checked which Atlas decisions UX-04 superseded. The historical demo stacked six eligible placements before the four Home shortcuts, flattened the lead card, reduced the guide to three steps and lacked direct step navigation. | [Approved Green](ux-03/VISUAL_REVIEW.md) · [Later Atlas approval](ux-04/VISUAL_REVIEW.md) |
| UX-03 follow-up · Data and presentation | Restored the Home hierarchy and numbered guide using the existing v7 contract. The historical development catalog reuses the first-revelation event and links the existing Khadīja record as the second step, with the existing source locator. The isolated review target carries forward the UX-05 biographies. | [Catalog update](ux-04/CATALOG.md#ux-03-fidelity-follow-up) · [Verification and open items](../evidence/product-reimagining/UX-03/fidelity/INDEX.md) |
| UX-03 follow-up · Local verification | The historical v7 and packaged v1 browser runs passed six widths. Direct guide links, secondary placement return focus, an existing historical Mini Genealogy, record search recovery and the Studio preview were exercised. All 122 tests, dataset validation, production build, TypeScript and scoped lint passed. Repository-wide lint retains two UX-01 warnings. | [Matched captures, checks and manual PR notes](../evidence/product-reimagining/UX-03/fidelity/INDEX.md) |
| Phase plan · Data delivery | Added the owner’s requirement to the blueprint, catalog and handoff template. Each phase designates the cumulative local data, includes any needed sourced additions or links, and demonstrates the same stable records through the real visitor and Studio entry points. | [Delivery rule](DEMO_DATA_CATALOG.md#data-delivery-in-every-phase) · [Handoff evidence](PR_HANDOFF_TEMPLATE.md#decision-and-execution-records) |
| UX-07 · Preparation | Recorded Gemini Helium’s advice and identified existing Hijrah, Saqīfa and Abyssinia comparisons for T01. Formal entry still depends on UX-06 acceptance. | [Prepared scenarios](phases/phase-07.md#historical-data-walkthrough) · [Owner scope](APPROVALS.md#30-december-follow-up) |

## UX-07 · 30 December 2026

| Task | Result | Evidence and checkpoint |
| --- | --- | --- |
| Entry | Owner accepted UX-06, started UX-07, named Antigravity Gemini Helium and requested more sourced records in the project’s historical catalog. | [Authorization](APPROVALS.md#ux-07-scope-and-review-record) · T01 |
| UX-07-T01 · Baseline | Captured two and four people in the existing Atlas. Six widths passed the roster-limit and reflow checks. Saqīfa reproduced the English role key after alias search. Studio preview showed the same historical roster across three scopes. | [Browser receipt and captures](../evidence/product-reimagining/UX-07/INDEX.md) |
| UX-07-T01 · Historical data | Checked vol. 4 pp. 353 and 423 of al-Ṭabarī. Added two independently located draft citations and two participant links to the existing siege record. The previous catalog matches after excluding the four additions. Validated the 35 AH projection with one siege event and three contributing roles. | [Research and reconciliation](ux-07/RESEARCH_BASELINE.md) |
| UX-07-T01 · Green Comparison 0.1 | Prepared desktop and phone proposals for the roster, four-person gaps, cited kinship and scoped contributor preview. Six widths passed, including touch-emulated replacement and an evidence correction simulation. Contract versions are unchanged. | [Visual decision](ux-07/VISUAL_REVIEW.md) · Explicit owner approval before T02/T03 |
| UX-07-T02 · Visitor | Implemented the Atlas reading view, sticky roster and in-place replacement, role gaps and Arabic labels, direct kinship and exact ancestry evidence. Kept the map and history available from the view. | [Implemented views](../evidence/product-reimagining/UX-07/INDEX.md#implemented-review) |
| UX-07-T03 · Studio | Implemented scope controls and preserved roster and scope for contributor navigation. Verified the real contributor form’s missing evidence in Working, retained evidence in Saved and Published, and return from the citation editor on desktop and phone. | [Historical browser receipt](../evidence/product-reimagining/UX-07/implementation.json) |
| UX-07-T04 · V01–V04 | Six widths, 200% text on 320 px, packaged offline and retry, 123 tests, validation, TypeScript, production build and scoped lint passed. An isolated v7 JSON draft passed rejection, correction, stale revision refusal and exact revision approval. Published history kept its prior fingerprint. | [Owner handoff](ux-07/HANDOFF.md) · Positive V04 remains pending a scoped release authorization. |

Antigravity ran the requested model as Gemini Helium High. Its advice informed the roster, replacement, sourced roles and contributor actions. The `ui-design-system`, `public-explorer-ux` and `ux-testing` skills informed responsive reading, stable rosters and evidence return. `admin-ux`, `editorial-integrity` and `integration-testing` informed the exact scope labels, simulated recovery and GET-only app walkthrough. `historical-research-and-citations`, `historical-domain-modeling`, `genealogy-modeling` and `historical-media-iconography` informed the two checked locators, preserved date, direct claims and text medallions. PDFium, Playwright, Chrome and the source search are recorded with their inputs and limits. [Evidence](../evidence/product-reimagining/UX-07/INDEX.md)
