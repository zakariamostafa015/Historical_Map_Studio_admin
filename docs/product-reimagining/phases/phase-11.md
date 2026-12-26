# UX-11 · Review and recovery

Make review, import and recovery understandable across already integrated feature workflows.

**Entry.** Owner acceptance of [UX-10](phase-10.md) and separate explicit UX-11 authorization in [Progress](../PROGRESS.md). This brief grants no permission to implement or publish.

**Reference.** [Arabic blueprint](../DESIGN_REFERENCE_INDEX.md) pp. 10–11, 28–31, 33. Trace [published-reader.ts](../../../src/services/studio/published-reader.ts) and [editorial-panel.tsx](../../../src/admin/editorial-panel.tsx) before changing behavior. Apply [task skills](../SKILLS.md), [component states](../DESIGN_SYSTEM.md) and [phone usability](../MOBILE_FIRST_UX.md).

## Controls for this phase

**Skills.** Read and apply `ui-design-system`, `admin-ux`, `ux-testing`, `historical-research-and-citations`, `historical-domain-modeling`, `editorial-integrity`, `integration-architecture`, `integration-testing` using the [project skill index](../SKILLS.md). Log the task, decision or evidence each informed. Record frontend design and testing tools actually used, versions, commands or artifact links and limitations. If none, state why. No tools have run for this phase.

**Visual approval.** Revision comparison, stale edit, blocked release, failed import and restore confirmation. At T01 flag every new or materially changed visitor and Admin screen. Submit realistic desktop and mobile proposals with key interaction states and obtain explicit owner approval of the version [before substantial implementation](../APPROVALS.md). Keep the design decision separate from final V03 comparisons. Record the reason for any nonvisual scope.

**Contract review.** Check revision tokens, error shapes, import compatibility and lossless export. Exercise [adapter cases](../FRONTEND_ARCHITECTURE.md) AC01, AC06, AC07, AC08, AC09, AC10, AC11. Repeat affected cases on both adapters when implemented.

## Reviewable tasks

| ID | Scope and dependency |
| --- | --- |
| UX-11-T01 | **Research and baseline.** Capture the current task first. Use mixed record drafts spanning all periods with disputed claims, removed media and out-of-date source references. Check protected imports and unchanged data on failed validation. |
| UX-11-T02 | **Visitor.** Use T01 evidence. Confirm a visitor sees the last publication through every private state. Provide clear unavailable and retry states during a failed update. |
| UX-11-T03 | **Studio.** Starting with T01, design and verify alongside T02. Unify field comparisons, dependencies, approval reasons, conflict recovery, import preview and independent restore controls. Identify revision and effect before any action. |
| UX-11-T04 | **Integrated review.** After T02 and T03, run the checks below. Fix authorized defects, repeat the demonstration and record gaps. |

Update the [task log](../PROGRESS.md) after each task. Apply the [research protocol](../HISTORICAL_RESEARCH_PLAN.md) and [private catalog controls](../DEMO_DATA_CATALOG.md). Preserve [visual rights and fallbacks](../MEDIA_AND_ICONOGRAPHY.md) and [replaceable services](../FRONTEND_ARCHITECTURE.md). If a capability needs JSON schema or API evolution, submit a [versioned proposal](../APPROVALS.md) with backward compatibility, migration tests and recovery. Obtain separate owner approval before making that change. Backend, dependency and basemap approvals remain separate.

## Tests and visual proof

- **UX-11-V01 · Behavior.** Test unsafe filenames, malformed geometry, invalid locators, wrong fingerprint, stale targets, independent restores and read-only export. Test the complete sandbox sequence under a scoped grant only. Start with [editorial tests](../../../tests/editorial.test.ts) and inspect [verify-editorial-review scenarios](../../../scripts/verify-editorial-review.mjs) for side effects. Use the [phase test protocol](../TEST_STRATEGY.md) for applicable commands, browser and build checks. Include error, empty, loading, offline and reduced-motion outcomes.
- **UX-11-V02 · Functional demonstration.** Reject an unsupported change, correct and resubmit, create a stale edit and inspect blockers. Compare a safe import preview and confirm that it changes no public record. Record actions and actual outcomes with touch and keyboard. Show the corresponding editor and visitor states together.
- **UX-11-V03 · Screenshots.** Named comparison, rejected field, blocked release, import preview, recovery warning and unchanged visitor result. Pair before/after desktop 1440×900 and mobile 390×844 captures with the same data. Include 320×640, 375×812, 430×932 and 768×1024. Compare to the specified PDF pages. Record Arabic legibility, primary action, touch errors, navigation, evidence visibility and retest links under `docs/evidence/product-reimagining/UX-11/`.
- **UX-11-V04 · Editorial boundary.** Show owner fields, data editing, validation, exact source and locator, review, working/saved/published preview and publication integration. Check denied release and positive eligibility. Only with a [scoped sandbox grant](../APPROVALS.md), rehearse publication, readback and independent restores in the isolated store. Never access live storage during tests. Live publication always requires separate explicit approval. Mark required unrun checks blocked.

## Acceptance and manual stop

- [ ] **UX-11-A01** Each action identifies its scope, consequences and next recovery path. Decisions cannot follow a changed revision. Required release evidence must be supplied before acceptance.
- [ ] **UX-11-A02** Prior visual approval or documented nonvisual scope, final desktop and mobile before/after comparisons, reference findings, usable Arabic tasks, media fallbacks and functional demonstrations are recorded and pass. Automated tests alone cannot qualify.
- [ ] **UX-11-A03** Matching Admin, adapter results, applicable contract decisions, skill and tool log, isolation and recovery evidence are recorded. No required check is missing or blocked.

**UX-11-H01 · Manual PR checkpoint.** Prepare [the owner packet](../PR_HANDOFF_TEMPLATE.md) titled “UX-11 · Review and recovery” with files, evidence, commands, failures and rollback. Stop locally. Only the owner performs Git and GitHub operations and accepts this PR. The next phase needs separate authorization.
