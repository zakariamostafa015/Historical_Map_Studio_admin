# Redesign progress

**26 December 2026 · UX-00 only.** The owner accepted the revised blueprint and explicitly authorized baseline and isolation. No visual implementation, UX-01, contract changes, sandbox publication, public rollback or live access authorized.

[UI-08](../ui-redesign/PROGRESS.md) still awaits final UX acceptance. [INT-09](../platform-integration/PROGRESS.md) remains at catalog review. Original Phase 13 is accepted and original Phase 14 was superseded. None of those decisions changes here.

## Roadmap and gates

Sizing is relative planning effort. M covers an existing workflow, L spans multiple surfaces, XL includes high uncertainty or substantial research. Reassess after baseline. Each row needs its own owner authorization in addition to the prerequisite.

| Phase and scope | Requires | Size | Status | Owner authorization / PR acceptance |
| --- | --- | --- | --- | --- |
| [UX-00 · Baseline and isolation](phases/phase-00.md) | Blueprint accepted | L | [Manual PR review · open findings](UX-00-REVIEW.md) | UX-00 authorized 26 Dec 2026 · PR pending |
| [UX-01 · Identity and navigation](phases/phase-01.md) | UX-00 accepted | L | Planned | Neither recorded |
| [UX-02 · Components and service boundaries](phases/phase-02.md) | UX-01 accepted | XL | Planned | Neither recorded |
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
