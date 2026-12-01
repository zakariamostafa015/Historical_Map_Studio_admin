# UI-05 · Record editing and map handoffs

Start after UI-04 is accepted and the owner approves UI-05. Standardize the way editors complete forms, recover from errors, select geometry, and return to their changes. Keep existing validation and record semantics authoritative.

| Task | Work and dependency | Risk | Acceptance and verification |
| --- | --- | --- | --- |
| UI-05-T01 | Apply a common form rhythm to the Location editor and reusable field, disclosure, and action patterns. Use the UI-02 system and UI-04 workspace. | Collapsed fields or sticky actions can hide validation, and a modern reference can be mistaken for historical geometry. | At 320 px, trigger an invalid date and coordinate, use the linked error to reveal and focus the field, and recover without losing input. Distinguish modern reference, historical geometry, uncertainty, and unknown position in the current controls. |
| UI-05-T02 | Apply the same patterns to region and route editors, starting with the map-to-form transition. Depends on T01. | A panel move can lose draft vertices or convert a known-stop gap into geometry. | Draw or enter geometry, return to the initiating section, and retain unfinished fields. Verify keyboard and non-drag alternatives, ring closure, route leg ordering, undrawn legs, undo/redo, and the existing shared-leg impact confirmation. |
| UI-05-T03 | Apply the verified patterns to character, event, source, media, and style editing and preview. Depends on T01. | Density changes can obscure claim-level citations, source date precision, or inherited visual values. | Walk representative forms with keyboard and touch. Claim locators and related record selectors remain visible or discoverable. Working, saved and published previews keep their labels and behavior. Linked and inherited values survive the transitions. |

## Verification and handoff

- Run the [location verifier](../../../scripts/verify-locations.mjs) with the disposable editor and production origins. Run the [route verifier](../../../scripts/verify-routes.mjs) and [workbench verifier](../../../scripts/verify-history-workbench.mjs) with their fresh disposable app directories. Use the [fictional scenario guide](../../../QA_HISTORICAL_SCENARIO.md) and the [route reproduction instructions](../../phase-09-verification.md#browser-reproduction).
- Recheck the shared application gate and capture one validation recovery, one map-and-form round trip, and one three-snapshot preview. Include compact RTL, focus when returning from the map, and data/hash integrity. [Verification gate](../MASTER_PLAN.md#verification-gate)
