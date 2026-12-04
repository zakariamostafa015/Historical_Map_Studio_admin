# Historical Map Studio design system

The owner selected the [attached design board](references/approved-visual-direction.png) as the primary visual reference on 2026-12-01. The [UI-01 review](UI-01-REVIEW.md) supplies the workflow evidence and sizing targets. The [UI-02 shell and design foundations](phases/phase-02.md) apply this direction to the shared navigation and existing controls on both routes. [Progress](PROGRESS.md)

## Approved visual direction

Use a modern Arabic-first historical atlas with warm ivory work surfaces, a deep forest navigation bar, teal interaction states, restrained gold accents, and the bundled IBM Plex Sans Arabic. The map is the dominant public surface. Compact, clearly named controls keep discovery and time context close to the map. Admin gives space to the map during spatial work and to fields, evidence, and decisions during editing and review. Use the existing product identity and navigation destinations.

The board guides hierarchy, density, palette, panel treatment, and the relationship between map, playback, and story. Application copy, attribution, dates, distances, places, timeline entries, routes, geometry, uncertainty cues, and citations come from the existing data and controls. The board’s example account UI, navigation destinations, illustrations, and historical examples are outside the scope of this redesign.

## Visual foundations

| Role | Current baseline | Direction for redesign |
| --- | --- | --- |
| Type | Local IBM Plex Sans Arabic, 400 and 600 weights. The root uses Arabic RTL. | Keep the bundled family and weights. Use 16 px equivalent body text with an Arabic-friendly line height of 1.65. Start with 24–32 px page titles, 18–20 px panel headings, 14–15 px field labels and controls, and 13–14 px supporting metadata. Express sizes in rem. Pair `lang` and scoped direction for English passages, and isolate IDs, dates, and coordinates with appropriate bidi markup. |
| Surface and text | Paper `#F8F5ED`, ink `#15392F`, muted text `#52645A`, rule `#D3D4C8`, gold focus `#876522`. | Use the semantic palette below. Keep the map and route paint governed by their existing appearance settings. Check actual foreground and background pairs in the rendered states, including overlays and content above terrain. |
| Spacing and shape | Global, Admin, and Map CSS each define padding, gaps, and radii. | Use a 4 px spacing grid with 8–12 px inside groups, 16–24 px between groups, and responsive outer insets. Start with 6 px control and 10 px panel radii. Keep focus and tap space when content wraps. |
| Elevation | Map, desktop asides, compact dialogs, and sticky actions have distinct stacking behavior. | Keep normal content in flow. Document the order of map overlays, sticky actions, and dialogs. Avoid placing map attribution, focused controls, or status messages behind overlays. |

The Phase 13 report measured primary text at 11.62:1, muted text at 5.79:1, and the focus outline at 4.92:1 against paper. Re-measure after changes. Target WCAG 2.2 AA and use 44 × 44 CSS px as the project goal for primary and touch controls. Check the AA target-size and spacing criteria for secondary controls. [Current global styles](../../src/app/globals.css) · [Layout and local fonts](../../src/app/layout.tsx) · [Phase 13 contrast evidence](../phase-13-verification.md#feature-checks) · [WCAG target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

### Semantic palette

| Role | Starting value | Use |
| --- | --- | --- |
| Canvas and panel | `#F7F5EF` ivory, `#FFFCF5` raised surface | Main work area, floating tools, forms, panels, and dialogs. Use opaque surfaces over terrain. |
| Navigation and primary text | `#163832` forest, `#1F2D2A` ink | Forest masthead with ivory text. Ink headings, body and actionable copy on the light surfaces. |
| Interactive states | `#1F7566` teal, `#165D51` stronger hover, `#E3F0EA` selected tint | Primary and selected controls, links, pressed states, and scoped native accents. Use visible state labels or existing selected/pressed semantics alongside color. |
| Lines and supporting text | `#DCD8CC` decorative rule, `#738176` required control boundary, `#52645A` muted text | Use decorative rules between sections and a stronger outline for controls that require one to be identified. |
| Gold and focus | `#C59B59` accent, `#876522` focus on light, `#F7F5EF` focus on teal | Use gold sparingly for the existing masthead mark or an accent on forest. Use gold on forest and the deeper focus tone on ivory. For terrain and mixed surfaces, use a two-tone focus indicator with a light keyline and dark outer ring. |
| Validation | `#8A3328` error on light | Preserve visible error copy, the affected field association, and explicit disabled or blocked reasons. Keep status terms and their source in the existing workflow. |

Calculated starting pairs include ink on ivory at 13.13:1, ivory on forest at 11.70:1, ivory on teal at 5.08:1, and teal on its selected tint at 4.72:1. Decorative gold on ivory measures 2.35:1 and the decorative rule on ivory 1.31:1. Use gold only as an accent on ivory and use the stronger boundary role where that boundary conveys meaning. Verify at least 4.5:1 for regular text and 3:1 for applicable control boundaries and visible state indicators. Validate translucent and over-map combinations in context. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

## Reusing the UI-02 patterns

Use the application roles in [global CSS](../../src/app/globals.css) on shell and tool surfaces. Keep layout in the route styles. The original theme roles remain available to legacy consumers. Character swatches, confidence lines, region fills and labels, and map symbols continue to use their historical appearance data and renderer rules.

| Pattern | Use in the current app and in later phases |
| --- | --- |
| Navigation | Use `.studio-nav` on the masthead navigation and `aria-current="page"` on the current anchor. The forest masthead uses a gold compass and current-page indicator. Anchors retain document navigation, including the editor's dirty-exit guard. The bar wraps with enlarged text and retains 44 px link targets. |
| Actions | Use `.studio-button` on a native button. Add `.studio-button-primary` for the main available action or `.studio-button-icon` with an accessible name for icon actions. The existing Admin and map button classes share this treatment. Active basemap and primary actions use solid teal. Toggle actions use a light selected surface and retain `aria-pressed` or `aria-expanded`. Native disabled buttons use a subdued surface. |
| Fields and validation | Use `.studio-field` on a field group or individual input, select or textarea. Preserve native pickers and scoped checkbox, radio and range accents. Give invalid fields `aria-invalid` and associate supporting error text with `aria-describedby`. Use `.studio-field-error` for that text. Keep signed and English values in their existing direction. |
| Panels and disclosures | Use `.studio-panel`, `.studio-panel-header` and `.studio-panel-title` for a raised tool surface. Pair `.studio-disclosure` with a native `summary` in `details`. The native marker stays visible and the expanded summary gets a selected tint. The Admin dialog retains native modality and focus return. Its scrim and shadow sit above the map and its overlays. Sticky actions sit above their scrolling panel content. |
| Feedback and focus | Use `.studio-status` with `data-kind="pending"` or `data-kind="error"` when appropriate. Use the existing visible state message and its live semantics. Ivory controls get a dark gold focus outline. Add `.studio-focus-over-map` for a two-tone ring when the surrounding background varies. Transitions apply to interaction colors and turn off for reduced motion. |

## Layout and control patterns

| Pattern | Behavior |
| --- | --- |
| Shared navigation | Preserve `/`, `/admin`, the skip link, and current-page indication. Keep dirty-editor navigation guarded. Mirror reading order with logical CSS while preserving the intended direction of geographic and chronological controls. |
| Public atlas | One toolbar groups discovery, active period, and map settings. The map fills the stage above the playback dock. A single drawer opens on the right from 960 px, and a bounded nonmodal sheet opens above the dock at narrower widths. Keep zoom, provider attribution, and playback clear of the panels. Use the UI-03 height and coverage targets in browser review. |
| Admin workspace | Use **الخريطة / السجلات / المراجعة**. Desktop opens with Records beside the map. At 1344 px and above, the results and editor can both stay open when their minimum widths fit. The results and editor start at 20 rem and 34 rem, with minimums of 18 rem and 26 rem. Maintain 24 rem for the map. At 960–1343 px use one pane beside the map with a direct return to results. On compact screens show one workspace at a time and reserve native modality for existing modal actions. Use visible controls to resize and collapse panes, and preserve the active record, scope, filters, scroll position, focus, camera, and unfinished form values when views change. |
| Actions and forms | Give the current task one visually dominant available action. Place validation next to the field and link actionable summaries to the affected fields. A blocked action should show its reason and recovery path. Destructive operations retain their existing confirmation. Values, typed coordinates and non-drag controls remain available. |
| Lists and comparison | Keep names, relevant dates, and editorial statuses scannable in each result. Distinguish no match, empty collection, loading, or failure and offer a reset or retry where appropriate. For comparison, show the exact snapshot pair and field names. Align values side by side when space allows and stack with explicit labels at narrow widths. Keep claim locators and exact or raw values available. |
| Historical information | Use visible text alongside marker, line, or fill distinctions for uncertainty, known-stop gaps, and illustrative geometry. Keep modern references, source dates, converted views, and published historical claims distinguishable. Keep attribution and links to evidence usable on touch and keyboard. |

Pick breakpoints from content and CSS behavior, using the existing Admin 959 px compact switch as a baseline. Verify at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640, plus the actual breakpoint boundary and text enlargement. Give Arabic labels room to wrap and keep identifiers and evidence readable. Preserve touch and pointer access when moving between panel layouts. [Admin panel implementation](../../src/admin/workspace-layout.tsx) · [Public map layout CSS](../../src/map/map-workspace.css)

## Editorial review

- Lead Changes with the revision and counts. When the working copy has staged edits, label the change counts as working and the approval and blocker counts as saved. Keep unfinished record forms distinct from staged changes.
- Put each saved record comparison and its decision controls together. Repeat snapshot labels on paired values and stack the pair in the same reading order in narrow panes. Show named dependencies, readable claims, and exact locators. Keep full records in a disclosure.
- Explain the target revision, effect, and draft preservation beside publish, restore, or recovery. Field links return to the affected editor, with a path back to the review context.

## State and motion

### Admin record editors

- Put the record name, edit state, and available action in the editor header and action rail. Use the section list at desktop sizes and **القسم** on a narrow screen. A section summary can name missing requirements, optional fields, or the available links and evidence. Expand one task section at a time and place stable IDs and raw GeoJSON in Advanced disclosures.
- Show a citation’s source title, exact locator, and supported claim. Keep selected evidence visible first and let editors search the eligible list. Open the existing related editor from its own relationship row. Returning restores the parent field, section, and scroll position.
- A map handoff identifies the feature being edited and exposes typed entry and keyboard map-centre picking. Apply returns to the initiating control. Cancel restores the geometry from before capture. Keep the camera and record selection through panel changes.

- Specify default, hover, focus-visible, selected or expanded, disabled, pending, empty, error and recovery states where applicable. Use the existing editorial vocabulary for statuses. Announce consequential state changes without repeating transient information. Preserve the same useful focus position when layouts or data update.
- Use brief transitions for color or opacity feedback, with UI-02 starting at 120 ms ease-out on opt-in control states. Skip nonessential transitions in reduced motion. Reserve panel and camera motion for cases covered by later phases, and preserve immediate operability and visible focus.
- Use camera movement only for a user-requested context change or the existing opt-in journey follow. Manual pan still suspends follow. Closing a panel or toggling overlays should preserve camera and playhead when the current behavior calls for it. Never present playback timing as historical travel time.
- In UI-07, keep a compact playback bar beside the canvas and a keyboard-accessible story and source panel. Retain progressive drawing through the existing player and renderable route geometry, with source-backed stops, undrawn gaps, and existing illustrative warnings. Retain play and pause, seek, previous and next where supported, speed, replay, traveler selection, and eligible follow. Reduced motion offers static traces and text steps through the same stages and sources.

### Historical periods and journey preview

- Group the era, calendar, year, and undated reset at the top of the public Period drawer. Follow with view mode, optional filters, and results. Use the shared dock for transport and year progress and the bounded sheet for the story at compact widths.
- Put the current traveler and journey first, then show the stop and stage information with its evidence. Use text to identify undrawn stages and to distinguish shared-route evidence from a traveler’s use of that route.
- Keep traveler changes a deliberate, one-shot camera action in the story. Fit the visible trace, or let visitors explicitly fit the linked historical locations when the trace is unavailable. Manual navigation takes control, and reduced motion fits immediately.

## Pattern approval and maintenance

For each proposed pattern, record the workflow it improves, the reference state to compare, its responsive and keyboard behavior, its error or empty state, and any deliberate deviation supported by the phase evidence. Keep this document aligned with the shared CSS and the two route-specific styles. Record accepted decisions here and link their task and evidence in [Progress](PROGRESS.md).

Keep the attached reference and the [UI-01 baseline and workflow evidence](UI-01-REVIEW.md) alongside first-use screenshots for each phase. Record any adjustments required by Arabic readability, historical integrity, accessibility, or the current component architecture.
