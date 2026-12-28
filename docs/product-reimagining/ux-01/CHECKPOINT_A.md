# UX-01 · Checkpoint A review

**Design version v1 · rejected by the owner · 27 December 2026**

The owner confirmed UX-00 acceptance and authorized the original seven browser journeys through Checkpoint A. The owner rejected v1 because the prototype did not establish legacy functional parity. This package records the original proposal. [Original plan](https://chatgpt.com/space/page_a9a70d5192348191acb64b79585054ae) · [Current functional recovery audit](recovery/AUDIT_REVIEW.md)

[Current UX-01 recovery proposals](recovery/CHECKPOINT_A.md) are open for visual approval.

## Open the proposal

From the repository root, run the standalone server with Node. The Studio’s existing pinned Windows runtime was used for the recorded run.

```powershell
& '.tools/node-v26.13.1-win-x64/node.exe' 'docs/product-reimagining/ux-01/serve.mjs'
```

Open the [local Explorer](http://127.0.0.1:4179/), [Studio](http://127.0.0.1:4179/#studio), [identity gallery](http://127.0.0.1:4179/#identity), or [interface state examples](http://127.0.0.1:4179/#states). The prototype uses a local static allowlist, bundled assets and a fictional catalogue. Studio changes live in the tab’s memory. The optional public bookmark is the only browser-persisted prototype preference. Close or refresh the tab to reset the Studio simulation. Remove a bookmark using the Home control. Stop the server with Ctrl+C.

## Guided review

| Journey | Try it | Look for |
| --- | --- | --- |
| Arabic Home | Type «ابن الوادي». Open سالم بن راشد, choose **تذكّر الشخصية للزيارة القادمة**, and go Back. Clear the bookmark using its close button. | The query and result focus return. The visitor can continue explicitly or enter the map. |
| Atlas | Open the map, tap **باب الوادي**, zoom once and open **المصدر والموضع**. Collapse and reopen the summary. | Map attribution remains reachable, the locator appears beside the context, and camera and disclosure state survive the toggle. |
| Genealogy | Choose سالم. Expand the branches for راشد and هناء. Open the book icon on راشد’s card. | Ancestors and descendants expand independently. The dialog names the claim and locator. Escape or Close returns to the opener. |
| Character comparison | Keep سالم in the first slot and choose مريم for the second. Open **الأجداد**، **الأحداث** and **الصلات**. | Both selections persist. The nearest shared ancestor, one shared event and the linked location appear in their own sections. |
| Journey playback | Play and pause **من الوادي إلى الواحة**. Use next to reach the gate and open **السياق والمصدر**. Step to the oasis. | The marker moves on the drawn illustrative leg. The gap to the third stop remains undrawn. Reduced motion offers the same stops and context through steps. |
| Guided Admin editing | Open **السجلات**, search «مجلس السدر», and select the result. Clear the name and try to advance. Fix it, open and cancel the place picker, then pick an image or icon. Open all three preview scopes. | Error focus reaches the field and unsaved text survives cancellation. Restricted media falls back. The draft and public previews show different revisions. |
| Evidence correction and blocked release | Save the changed example, open review, follow the missing-locator prompt, enter «بطاقة المجلس، الفقرة ٢», then save. Submit and approve that exact draft in the simulation. Open **حالة النشر والاستعادة**. | The review blocker clears. The simulated approval applies to the saved revision. Release remains disabled and the prior public revision stays visible. |

The [evidence index](../../evidence/product-reimagining/UX-01/INDEX.md) pairs UX-00 baseline screens with versioned proposals and links the full browser run. Other views include profiles, event and timeline browsing, source lists, the Studio dashboard, parentage fields, spatial review, and illustrative pending, failure, and conflict states.

## Review deliverables

| Deliverable | File |
| --- | --- |
| Design Decision Report | [Alternatives, recommendation and PDF page mapping](DESIGN_DECISIONS.md) |
| Brand Identity Specification | [Marks, type, semantic roles, components and media](BRAND_IDENTITY.md) |
| Public Navigation and Experience Proposal | [Public screen hierarchy, interactions and state](PUBLIC_EXPERIENCE.md) |
| Admin Navigation and Editorial Experience Proposal | [Editorial screens, record ownership and review](ADMIN_EXPERIENCE.md) |
| Mobile-first Design Specification | [Phone, tablet, desktop and access patterns](MOBILE_SPEC.md) |
| High-fidelity Visual Proposals | [Versioned browser screens and capture index](../../evidence/product-reimagining/UX-01/INDEX.md) |
| Schema & Media Evolution Proposal | [Version, examples, ownership, gates and compatibility](SCHEMA_MEDIA.md) |
| Design System Implementation Roadmap | [Shared patterns and feature phases](IMPLEMENTATION_ROADMAP.md) |
| Validation Evidence | [Results, findings and unresolved checks](../../evidence/product-reimagining/UX-01/INDEX.md) |
| UX-01 Review Package | This document and the [historical research register](RESEARCH.md) |

## Acceptance record

| Check | Checkpoint A evidence |
| --- | --- |
| UX-01-V01 behavior and access | Six widths, Arabic RTL, 200% text, focus return, target dimensions, sampled contrast, short-viewport input and reduced motion checked. Physical phones, OS keyboards, safe-area hardware and Arabic screen readers remain unverified. |
| UX-01-V02 functional demonstrations | Seven interaction journeys completed at each size. Touch emulation below desktop and keyboard actions at desktop. Scope uses isolated examples and an evaluator walkthrough. |
| UX-01-V03 visuals and reference comparison | Desktop and mobile proposals indexed by state, with published baseline captures where available and the associated reference board in the decision report. Datasets differ between UX-00 and the fictional prototype. |
| UX-01-V04 editorial boundary | Simulated evidence validation, working/saved/public preview, exact review, positive eligibility and blocked release observed. Full adapter replacement, production approval and recovery rehearsal belong to later authorized work. |
| UX-01-A01 | Ready for owner choice of mark, type, architectural treatment and navigation. |
| UX-01-A02 and A03 | Final phase acceptance pending. Physical device coverage and production map, offline and adapter checks are outside this prototype run. |

## Owner decisions

- Approve the primary mark with the arch-and-dot small version, or request a revised lockup.
- Approve the public Home entry, phone dock and named discovery paths, or identify a navigation change for another design pass.
- Approve the atlas summary and stepwise tree/transport patterns for continuation, or request an alternate design to compare.
- Approve the guided Studio and review layout or request a revision. Schema and media recommendations may be reviewed here, with adoption tracked through a separate contract decision.

## Local handoff and suggested PR notes

**Suggested owner PR title** — UX-01 · Identity and navigation design proposals.

The local review package adds the Arabic-first prototype, the six-period research leads, the design and contract proposals, and versioned evidence. It updates [Progress](../PROGRESS.md) and the [decision record](../APPROVALS.md). Review files in `docs/product-reimagining/ux-01/` and `docs/evidence/product-reimagining/UX-01/`. Application pins, production routes and packaged records match the protected input comparison. The owner controls staging, PR creation and acceptance.

If revisions are requested, update the affected proposal, keep v1 review evidence, and recapture the changed states. Checkpoint B remains pending any further scope and owner review. UX-02 has no entry authorization.
