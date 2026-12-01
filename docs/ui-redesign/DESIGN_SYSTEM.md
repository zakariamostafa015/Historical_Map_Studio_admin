# Historical Map Studio design system

This document starts from the current application. UI-01 will review visual references and targets. UI-02 will apply approved shared patterns to the shell and representative controls. Use [Progress](PROGRESS.md) for approval status, and [Research](RESEARCH.md) for the reasons behind design choices.

## Visual foundations

| Role | Current baseline | Direction for redesign |
| --- | --- | --- |
| Type | Local IBM Plex Sans Arabic, 400 and 600 weights. The root uses Arabic RTL. | Keep the bundled family. Define repeatable roles for page title, panel heading, field label, body, and secondary metadata. Test Arabic wrapping and line height before changing sizes. Pair `lang` and scoped direction for English passages, and isolate IDs, dates, and coordinates with appropriate bidi markup. |
| Surface and text | Paper `#f8f5ed`, ink `#15392f`, muted text `#52645a`, rule `#d3d4c8`, gold focus `#876522`. | Keep these as the starting palette. Define distinct roles for surfaces, primary actions, text, separators, focus, and feedback before choosing new values. Check interactive boundaries and indicators against adjacent colors, including map imagery. Use text and, where helpful, icons in addition to color for status. |
| Spacing and shape | Global, Admin, and Map CSS each define padding, gaps, and radii. | Start with a 4 px spacing grid. Use 8–12 px within groups, 16–24 px between groups, and responsive outer insets as candidates. A narrower viewport may wrap groups. Keep focus and tap space even when density increases. Use a shared radius and border treatment before introducing variation. |
| Elevation | Map, desktop asides, compact dialogs, and sticky actions have distinct stacking behavior. | Keep normal content in flow. Document the order of map overlays, sticky actions, and dialogs. Avoid placing map attribution, focused controls, or status messages behind overlays. |

The Phase 13 report measured primary text at 11.62:1, muted text at 5.79:1, and the focus outline at 4.92:1 against paper. Re-measure after changes, especially in different interaction states and over terrain. Target WCAG 2.2 AA. Use 44 × 44 CSS px as the design goal for primary and touch controls. Check the AA minimum target-size and spacing criteria for dense secondary controls. [Current global styles](../../src/app/globals.css) · [Layout and local fonts](../../src/app/layout.tsx) · [Phase 13 contrast evidence](../phase-13-verification.md#feature-checks)

## Layout and control patterns

| Pattern | Behavior |
| --- | --- |
| Shared navigation | Preserve `/`, `/admin`, the skip link, and current-page indication. Keep dirty-editor navigation guarded. Mirror reading order with logical CSS while preserving the intended direction of geographic and chronological controls. |
| Public atlas | Keep terrain, active period or undated overview, and a discovery entry point readily visible. Put secondary tools in labeled groups near the canvas. Surface current filters and a clear reset when relevant. Place record detail beside the canvas on wide screens and in an accessible compact panel when space is limited. |
| Admin workspace | Give existing destinations a task hierarchy and keep mode, revision, and selected record apparent. Use a nonmodal desktop browser and inspector. On a narrow screen use the current compact sheet pattern with a reachable heading and close action, Escape, and focus restoration. During picking and drawing, return to the same form section with its input intact. |
| Actions and forms | Give the current task one visually dominant available action. Place validation next to the field and link actionable summaries to the affected fields. A blocked action should show its reason and recovery path. Destructive operations retain their existing confirmation. Values, typed coordinates and non-drag controls remain available. |
| Lists and comparison | Keep names, relevant dates, and editorial statuses scannable in each result. Distinguish no match, empty collection, loading, or failure and offer a reset or retry where appropriate. For comparison, show the exact snapshot pair and field names. Align values side by side when space allows and stack with explicit labels at narrow widths. Keep claim locators and exact or raw values available. |
| Historical information | Use visible text alongside marker, line, or fill distinctions for uncertainty, known-stop gaps, and illustrative geometry. Keep modern references, source dates, converted views, and published historical claims distinguishable. Keep attribution and links to evidence usable on touch and keyboard. |

Pick breakpoints from content and CSS behavior, using the existing Admin 959 px compact switch as a baseline. Verify at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640, plus the actual breakpoint boundary and text enlargement. Give Arabic labels room to wrap and keep identifiers and evidence readable. Preserve touch and pointer access when moving between panel layouts. [Admin panel implementation](../../src/admin/workspace-layout.tsx) · [Public map layout CSS](../../src/map/map-workspace.css)

## State and motion

- Specify default, hover, focus-visible, selected or expanded, disabled, pending, empty, error and recovery states where applicable. Use the existing editorial vocabulary for statuses. Announce consequential state changes without repeating transient information. Preserve the same useful focus position when layouts or data update.
- Use short opacity or transform transitions for a deliberate surface change if the layout remains stable. Record duration and easing roles during UI-01 and UI-02. Respect `prefers-reduced-motion` in CSS, camera code, and story controls. Under reduced motion, panel state changes and camera positioning remain available immediately, and playback information remains available through static traces and text steps.
- Use camera movement only for a user-requested context change or the existing opt-in journey follow. Manual pan still suspends follow. Closing a panel or toggling overlays should preserve camera and playhead when the current behavior calls for it. Never present playback timing as historical travel time.

## Pattern approval and maintenance

For each proposed pattern, record the workflow it improves, the reference state to compare, its responsive and keyboard behavior, its error or empty state, and any deliberate deviation supported by the phase evidence. Keep this document aligned with the shared CSS and the two route-specific styles. Record accepted decisions here and link their task and evidence in [Progress](PROGRESS.md).
