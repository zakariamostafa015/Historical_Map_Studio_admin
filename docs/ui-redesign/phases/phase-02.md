# UI-02 · Shared design system and shell

Start after UI-01 is accepted and the owner approves UI-02. Apply the approved foundations to the existing shell and representative controls across both routes. Keep the current map and editorial workflows operable at every task handoff.

| Task | Work and dependency | Risk | Acceptance and verification |
| --- | --- | --- | --- |
| UI-02-T01 | Introduce approved semantic roles for surfaces, text, type, spacing, rules, and feedback in the existing styles. Use the reviewed UI-01 references. | A shared selector or color change can affect the map engine, geometry overlays, or a disabled control. | Both routes use the same approved roles in representative screens. Compare contrast and wrapping for normal, muted, error, selected, and focus states. Keep historical map style values governed by the existing appearance controls. |
| UI-02-T02 | Refine the shared masthead, route links, skip link, and navigation hierarchy. Depends on T01. | Client navigation can bypass the existing dirty-editor guard. Reflow can change source and focus order. | `/` and `/admin` retain their labels, current-page announcement, and skip target at all widths. Confirm direct navigation, keyboard order, and cancellation of a dirty exit using a disposable editor. |
| UI-02-T03 | Align buttons, disclosures, field/status patterns, and responsive panel chrome using existing components. Depends on T01. | Sticky actions or shorter screens can obscure focus or a dialog footer. | Compare both routes against their reference at desktop and mobile. Verify focused elements, modal Escape and return, no surrounding-page overflow at 320 px, mixed-direction text, and text enlargement. Document the pattern for subsequent phases. |

## Verification and handoff

- Run the [application checks](../MASTER_PLAN.md#verification-gate), [shell tests](../../../tests/shells.test.tsx), and [browser shell verifier](../../../scripts/verify-shells.mjs) against the production origin. Verify the dirty guard in a disposable editor. Test the desktop-to-compact boundary and a short viewport as well as the standard four sizes.
- Compare baseline and current images for both routes and record any accepted design-system deviations. Keep contrast measurements, navigation/focus results, and approval status in [Progress](../PROGRESS.md).
