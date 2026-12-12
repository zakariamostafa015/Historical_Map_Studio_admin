# Public Explorer architecture and visitor flows

Keep the atlas as the public entry. Provide addressable profile, event, family and comparison views backed by published queries. Resolve stable IDs in the selected revision. Preserve a compact exploration context containing selected people, record, year and calendar, mode, active filters and the initiating control. Store camera/view state at its owning surface and suspend animation when navigation interrupts playback. Shareable links omit private preview data and incompatible camera state.

| Visitor action | Desktop and compact behavior | Return and evidence |
| --- | --- | --- |
| 1. Find a character | Search Arabic names, English names and aliases. Offer a named directory without a map prerequisite. Compact results are a scrollable list. | Preserve the query and focus on the originating result. Show same-name identities with sourced disambiguation. |
| 2. Read the biography | Open a record with aliases, dates, original text, linked stays, events and journeys. Let headings and citation links work without WebGL. | Keep filter and roster context. Distinguish an unknown date from missing research. |
| 3. Explore family | Start at the person, expand a branch, inspect a directed claim and choose ancestors or descendants. Expose a list with equivalent actions. | Show alternative evidence and incomplete branches. Return to the same person, branch and focus. |
| 4. Compare people | Add or remove stable IDs, default cap four subject to product approval. Show shared evidence, dated and undated places and closest recorded ancestor paths. | Open the contributor record to inspect a difference. Empty intersections explain what the records establish. |
| 5. Open a shared event | Display one event with separate participant roles and citations. Changes to year selection require an explicit navigational action. | Return to the same comparison roster and selected event. |
| 6. Locate a place | Show its historical or modern reference designation and certainty. Display a text record and evidence for unlocated places. | Map focus is optional. A missing point leaves the preceding camera meaningful. |
| 7. Explore a period | Reuse Historical Progress, Year Snapshot and the calendar switch. Keep unknown dates in their dedicated group. | Preserve the date anchor and distinguish an empty year from a loading state. |
| 8. Play a journey | Reuse the stage controls, follow toggle, shared legs, story cards and independent travelers. A gap pauses positional interpretation. | Manual interaction interrupts follow. Offer stepwise text and reduced motion. |
| 9. Inspect a citation | Display the exact claim, work and locator, with allowed external link and attribution where applicable. | Closing a disclosure restores focus; a source in another language retains its original wording and direction. |
| 10. Resume exploration | Restore initiating record, query, scroll/focus, selected year, roster and map context when still valid. | If the target vanished in a newer published revision, offer its parent directory and keep surviving filters. |

```mermaid
flowchart LR
  Y[One selected year and calendar anchor] --> F[Studio timeline filtering]
  F --> E[Events places and region versions]
  F --> J[Studio journey plan]
  J --> T[Single playback transport per active surface]
  T --> G[Rendered known geometry]
  T --> S[Stage card and step controls]
  G --> C[Optional camera follow]
  X[Visitor selects year or interrupts] --> T
```

Tree layout is a replaceable view adapter. First prove the keyboard-friendly list and inspect graph density, hit areas and bundle impact. Where a graph engine materially improves legibility, document the dependency, accessibility fallback, licensing and cost for owner approval. [Design requirements](DESIGN_INTEGRATION.md) · [current date engine](../../src/domain/historical-year.ts) · [existing playback](../../src/map/journey-playback.ts)
