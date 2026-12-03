# UI-05 · Record editing and map handoffs

The owner accepted UI-04 and approved this implementation on 2026-12-02. Standardize the way editors complete forms, recover from errors, select geometry, and return to their changes. Keep existing validation and record semantics authoritative.

| Task | Work and dependency | Acceptance and verification |
| --- | --- | --- |
| UI-05-T01 | Shared section, action, validation, date and picker patterns. Pilot in Location. | Recover from invalid date and coordinates at 320 px. Preserve independent historical and modern evidence. |
| UI-05-T02 | Region editor and map capture and return. Depends on T01. | Keep rings, inputs, camera and focus through transitions. Verify cancellation, typed entry, and label-only regions. |
| UI-05-T03 | Character and Event task sections and related-record editor return. Depends on T01. | Verify readable roles, relationship focus, independent evidence, and preserved parent section and scroll. |
| UI-05-T04 | Route legs, shared origins and alternatives, geometry, and evidence. Depends on T01 and T02. | Verify leg operations, undo/redo, shared impact, overlaps, and undrawn gaps. |
| UI-05-T05 | Source, citation, and media forms and citation replacement. Depends on T01 and T03. | Search by title, claim, locator, and linked record. Verify details and selective relinking. |
| UI-05-T06 | Basemap, style, settings, and snapshot preview. Depends on T01. | Verify direct save and proposal paths, inheritance, and actual preview snapshots. |
| UI-05-T07 | Responsive, application, editorial, public regressions and manual PR evidence. Depends on T02–T06. | Matched four-width images, workflow results and limitations, and protected-file digests. |

## Verification and handoff

- Run the [record-editor verifier](../../../scripts/verify-record-editors.mjs) against a disposable editor containing the Valley route fixture. Check citation queries, exact related-record return, related-record creation, linked validation, keyboard map capture, and cancellation at 1440, 768, 390, and 320 px.
- Run the [location verifier](../../../scripts/verify-locations.mjs) with the disposable editor and production origins. Run the [route verifier](../../../scripts/verify-routes.mjs) and [workbench verifier](../../../scripts/verify-history-workbench.mjs) with their fresh disposable app directories. Use the [fictional scenario guide](../../../QA_HISTORICAL_SCENARIO.md) and the [route reproduction instructions](../../phase-09-verification.md#browser-reproduction).
- Recheck the shared application gate and capture one validation recovery, one map-and-form round trip, and one three-snapshot preview. Include compact RTL, focus when returning from the map, and data/hash integrity. [Verification gate](../MASTER_PLAN.md#verification-gate)
