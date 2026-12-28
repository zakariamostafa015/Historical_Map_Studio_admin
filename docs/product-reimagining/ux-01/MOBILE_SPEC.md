# Mobile-first design specification

Start the review at **390 × 844** with Arabic content and one task at a time. Stress at **320 × 640**, then compare **375 × 812**, **430 × 932**, **768 × 1024**, and **1440 × 900**. The prototype uses transitions at 600 px for content columns and 850 px for desktop navigation and the wide workspace. Retest a content change around its actual breakpoints before adopting them in the app.

| Task | Phone behavior | Tablet and desktop adaptation |
| --- | --- | --- |
| Home and search | Crop the architectural illustration above the heading. Keep search and one atlas action in the first view. Place the recovery message by the query. Dock navigation has named touch targets. | Move the illustration beside the title at desktop. Increase the allowed search width and show discovery shortcuts in the next reading row. |
| Atlas | The canvas, zoom/reset controls, north and schematic credit come before the modeless summary. Tap a marker or select it through text. Expand details without changing the camera. | Keep terrain dominant. Place the one summary alongside it. Where a later production sheet floats, verify it leaves credits, corners and map controls reachable. |
| Genealogy | Choose a focal person, expand ancestors or descendants, and inspect a claim with a single tap. Nested branches wrap with visible hierarchy. A claim dialog restores the initiating control. | Show ancestor and descendant groups side by side where Arabic names and touch targets fit. Keep the same read order in the DOM and the same claim locator. |
| Comparison | Stack the selection cards before ancestry, events and connections. Give names room to wrap and retain both selections while switching detail. | Put the roster cards beside each other. Two reading paths can share a row under the common ancestor. |
| Journey | Place play, previous/next and numbered stops within reach below the map. Opening context pauses playback. Keep the third stop available through a step even with an undrawn leg. | Put transport and context beside the map. In either layout reduced motion shows a static trace and the numbered stops. |
| Editor and review | Show the active record and draft state before one form pane. Named navigation, field errors, linked validation and scope-labelled previews carry the task. At short heights keep the focused input visible. | Add a view-specific step rail and a side-by-side review at desktop. The narrow comparison stacks saved and published values with their own repeated scope labels. |

## Interaction and access

- Use `lang="ar"` with `dir="rtl"`, logical alignment and `bdi` for revision values. Keep English aliases and coordinates in their own direction. At 200% text size wrap labels without clipping focus or action names.
- Aim for 44 × 44 CSS px for interactive controls. Avoid gesture-only navigation. Preserve normal vertical scrolling around the map and offer text equivalents for geographic actions. Test actual map gesture arbitration and pinch against the future renderer.
- Keep the input in view above any dock. Prototype CSS hides the dock while editing in a short viewport. The editor centers the focused field after viewport changes and retains the text when the chooser closes. Physical IME and safe-area behavior remain separate verification.
- Escape dismisses a modal and restores the opener. Collapse and expansion update accessibility state. Normal viewing and reduced motion support the same inspection and navigation outcomes.
- Test contrast and keyboard focus over opaque backgrounds, map controls and focus near sticky edges. Record emulation, desktop keyboard walkthrough, screen reader and physical devices as separate evidence. For the underlying guidance, see [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [W3C reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow).

For user sessions, record task completion, time, mistaken taps, backtracking, intervention and what participants understood about evidence, illustrative geography, and publication readiness. The Checkpoint A run is evaluator and browser evidence. Arabic participant sessions are future validation.
