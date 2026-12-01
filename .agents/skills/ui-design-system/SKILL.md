---
name: ui-design-system
description: Plan and apply the shared visual and interaction system in Historical Map Studio. Use for its Arabic RTL typography, semantic tokens, spacing, shared navigation, reusable controls, panel layouts, and responsive states on either route.
---

# Historical Map Studio design system

Read the [redesign instructions](../../../AGENTS.md), [current progress](../../../docs/ui-redesign/PROGRESS.md), and [design system](../../../docs/ui-redesign/DESIGN_SYSTEM.md). Changes need explicit approval for the applicable phase. Start from the approved reference state and name the user task the pattern should improve.

- Reuse the global semantic roles, local IBM Plex Sans Arabic, Lucide icons, and CSS already used by the route. Inspect `src/app/globals.css`, `src/admin/admin-workspace.css`, and `src/map/map-workspace.css` before adding a second variant. Keep UI theme tokens separate from atlas appearance settings and historical record data.
- Preserve Arabic RTL source and focus order. Use logical CSS properties and isolate English names, IDs, years, and signed coordinate values. Judge spacing with real Arabic labels at desktop and 320 px, including wrapped labels and enlarged text.
- Build a visible hierarchy around the map or editor task. Use existing native controls and panels where their behavior fits. Include clear focus, selected and expanded states, touch targets, pending, empty, error, and recovery states as relevant. Keep focus and attribution visible with sticky and overlay layouts.
- Before handoff, verify the shared shell on `/` and `/admin` and compare reference and rendered states at the standard widths. Update approved patterns in the design system and record evidence in Progress.
