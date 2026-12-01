# UI-04 · Admin dashboard and record navigation

Start after UI-03 is accepted and the owner approves UI-04. Use the existing Admin summaries and destinations to clarify work in progress and the next action. The dashboard continues to operate on the existing workspace and record state.

| Task | Work and dependency | Risk | Acceptance and verification |
| --- | --- | --- | --- |
| UI-04-T01 | Organize the Admin entry surface around existing record work, editorial work, map/appearance, and utility actions. Use the existing section registry and approved references. | Section grouping can hide specialized tools or duplicate editorial state. | Each of the twelve existing destinations remains reachable. Records, Changes, and Preview are easy to distinguish. Existing local edit and read-only proposal modes remain explicit. Compare desktop and compact entry screens. |
| UI-04-T02 | Put search and current scope within the initial Records sheet view. Present selection, status, favorites, recents, draft and precision filters with the current behavior. Depends on T01. | Scope can become ambiguous because text search currently spans sections, while filters and preferences have different rules. | The first sheet viewport shows search and active scope. Test Arabic, English, alias, and stable ID search. Confirm cross-section matches and intentional resets, favorites/recents, date precision, draft-only, loading, empty results, and the existing clear paths. |
| UI-04-T03 | Maintain list-to-detail context through desktop and compact navigation. Depends on T01 and T02. | Panel remounts can reset query and scroll, steal focus, or bypass the dirty guard. | Opening and returning from a record keeps its relevant list context unless the user explicitly changes scope. Verify Escape, focus return, breakpoint transitions, confirmation on dirty exit, and the ability to resume the same record after preview. |

## Verification and handoff

- Run the [application checks](../MASTER_PLAN.md#verification-gate) and [Admin verifier](../../../scripts/verify-admin.mjs) with the disposable editor origin first and the production preview origin second. Capture Records at desktop and phone sizes, an active search, empty or filtered results, and return from a selected record. Test the twelve destinations against the [registry](../../../src/admin/admin-entities.ts).
- Verify focus, tap and keyboard operation, filter correctness, and list context on all four widths. Note any deliberately changed scope-reset behavior and the approved rationale in [Progress](../PROGRESS.md).
