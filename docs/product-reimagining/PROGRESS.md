# Redesign progress

**28 December 2026 · UX-02 authorized.** The owner confirmed UX-01 PR acceptance and approved the UX-02 implementation brief. Green and Atlas as Home govern the proposals. UX-02 begins at T01. Substantial screen implementation requires separate visual approval.

[UI-08](../ui-redesign/PROGRESS.md) still awaits final UX acceptance. [INT-09](../platform-integration/PROGRESS.md) remains at catalog review. Original Phase 13 is accepted and original Phase 14 was superseded. None of those decisions changes here.

## Roadmap and gates

Sizing is relative planning effort. M covers an existing workflow, L spans multiple surfaces, XL includes high uncertainty or substantial research. Reassess after baseline. Each row needs its own owner authorization in addition to the prerequisite.

| Phase and scope | Requires | Size | Status | Owner authorization / PR acceptance |
| --- | --- | --- | --- | --- |
| [UX-00 · Baseline and isolation](phases/phase-00.md) | Blueprint accepted | L | [Owner accepted · findings carried forward](UX-00-REVIEW.md) | Acceptance confirmed in the UX-01 owner brief · PR URL unavailable |
| [UX-01 · Identity and navigation](phases/phase-01.md) | UX-00 accepted | L | [Owner accepted · Green with Atlas as Home](ux-01/recovery/CHECKPOINT_A.md) | Owner confirmed manual PR acceptance on 28 Dec 2026 · PR URL unavailable |
| [UX-02 · Components and service boundaries](phases/phase-02.md) | UX-01 accepted | XL | T01 visual review · T02 and T03 waiting | [Owner approved UX-02 only](https://chatgpt.com/space/page_2acfbcf287c881919b2b3384862b03c8) · UX-02 visual and PR approval pending |
| [UX-03 · Adaptive Home and search](phases/phase-03.md) | UX-02 accepted | L | Planned | Neither recorded |
| [UX-04 · Atlas and places](phases/phase-04.md) | UX-03 accepted | XL | Planned | Neither recorded |
| [UX-05 · Directory and biographies](phases/phase-05.md) | UX-04 accepted | L | Planned | Neither recorded |
| [UX-06 · Genealogy](phases/phase-06.md) | UX-05 accepted | XL | Planned | Neither recorded |
| [UX-07 · Comparison](phases/phase-07.md) | UX-06 accepted | L | Planned | Neither recorded |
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
