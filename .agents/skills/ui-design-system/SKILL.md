---
name: ui-design-system
description: Plan and apply the shared visual and interaction system in Historical Map Studio. Use for its Arabic RTL typography, semantic tokens, spacing, shared navigation, reusable controls, panel layouts, and responsive states on either route.
---

# Historical Map Studio design system

For every new or materially changed screen submit realistic desktop and mobile proposals with populated, interaction, failure and recovery states. Record explicit visual approval and the design version before substantial implementation. Reopen material departures. Log the design tools used and retain the earlier versions for final comparison. See [UX approvals](../../../docs/product-reimagining/APPROVALS.md).

## Product redesign · UX-00 through UX-14

Check [owner authorization and the phase brief](../../../docs/product-reimagining/PROGRESS.md) first. Use the [new identity and component rules](../../../docs/product-reimagining/DESIGN_SYSTEM.md) and [reference index](../../../docs/product-reimagining/DESIGN_REFERENCE_INDEX.md) for proposed UX screens. Check Arabic hierarchy, approved imagery, media fallbacks and 320 px text reflow. Evaluate shadcn/ui against native controls and the pinned stack. Keep package changes behind a written proposal.

## Earlier UI program and shared safeguards

Read the [redesign instructions](../../../AGENTS.md), [current progress](../../../docs/ui-redesign/PROGRESS.md), and [design system](../../../docs/ui-redesign/DESIGN_SYSTEM.md). Changes need explicit approval for the applicable phase. Start from the approved reference state and name the user task the pattern should improve.

- Reuse the global semantic roles, local IBM Plex Sans Arabic, Lucide icons, and CSS already used by the route. Inspect `src/app/globals.css`, `src/admin/admin-workspace.css`, and `src/map/map-workspace.css` before adding a second variant. Keep UI theme tokens separate from atlas appearance settings and historical record data.
- Preserve Arabic RTL source and focus order. Use logical CSS properties and isolate English names, IDs, years, and signed coordinate values. Judge spacing with real Arabic labels at desktop and 320 px, including wrapped labels and enlarged text.
- Build a visible hierarchy around the map or editor task. Use existing native controls and panels where their behavior fits. Include clear focus, selected and expanded states, touch targets, pending, empty, error, and recovery states as relevant. Keep focus and attribution visible with sticky and overlay layouts.
- Before handoff, verify the shared shell on `/` and `/admin` and compare reference and rendered states at the standard widths. Update approved patterns in the design system and record evidence in Progress.
