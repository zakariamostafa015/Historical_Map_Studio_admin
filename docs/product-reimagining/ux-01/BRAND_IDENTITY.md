# Brand identity specification

**Version v1 for Checkpoint A.** Primary names are **مستكشف التاريخ الإسلامي** / **Islamic History Explorer** and **استوديو الخرائط التاريخية** / **Historical Map Studio**. Use the Arabic name first in RTL. Keep English in its own direction and language context. The prototype’s bilingual identity gallery is at `#identity`.

## Marks

- **Primary public mark.** The [editable arch, book, and pin](prototype/assets/mark-primary.svg) uses a simplified outline. Pair the symbol with the live Arabic wordmark. Set the full mark at 40–64 px with at least one quarter mark of clear space when used as a stand-alone brand lockup. The compact desktop header uses the outlined symbol in a bounded square.
- **Secondary mark.** The [arch and dot](prototype/assets/mark-compact.svg) is the fallback at 16–32 px and the favicon. The dark prototype sample lets the reviewer compare the ivory-on-green mark. For a wordmark on a dark surface use ivory with decorative gold. Avoid placing the lockup directly on a busy photograph or map.
- **Studio lockup.** The layers sign indicates editing without needing a distinct palette. Pair it with the full Arabic Studio name. Reserve the dark invert for compact Studio navigation and the identity sample. The normal interface review uses the light theme.

| Role | v1 token | Application |
| --- | --- | --- |
| Canvas, surface, ink | `#FAF8F3`, `#FFFFFF`, `#24333A` | Calm reading surface, tools and text |
| Brand and stronger brand | `#1F5B52`, `#153E37` | Actions, headings, selected map marker |
| Supporting text | `#52645A` | Form hints, credit, locators |
| Sand and mist | `#EDE6D8`, `#D7E5E8` | Supporting areas and illustrated discovery |
| Decorative gold and focus | `#C9A86A`, `#76551D` | Use the strong tone for informative emphasis. The lighter tone is ornament. |
| Rule and control boundary | `#DBD6C9`, `#738176` | Fine separators and identifiable fields |
| Status | Green on `#E3EFE7`, amber on `#F6EDD8`, danger `#8A3328` on `#F8E9E4` | Print «محفوظ»، «قيد المراجعة»، and «الدليل مفقود». Confidence and editorial state have separate copy. |

Set Arabic in **IBM Plex Sans Arabic** 400 and 600, local OFL WOFF2. Use **Segoe UI** with system sans fallback for Latin where Plex has no glyph. Use rem units for content. Body starts at 16 px equivalent with 1.65 leading, headings at 21 px and page titles at 30–48 px equivalent. The desktop marketing headline can reach 59 px equivalent. Give wrapped Arabic headings at least 1.35 leading and preserve diacritics. Isolate locators, revision IDs and Latin aliases with `bdi`. Inter is a later typography option after license and payload review.

## Components and layout

| Component | Recipe and important states |
| --- | --- |
| Buttons and inputs | 44 × 44 CSS px interaction goal. Primary green, secondary bordered, quiet for reversals. Show focus, hover, pressed, disabled and named blocker. Native controls keep the expected keyboard behavior. |
| Cards and layout | 4/8/12/16/24/32 px spacing, 12–16 px dense phone gutters, 24 px wide gutters. The prototype uses 9 px control and 16 px panel radii. Flat surfaces for reading, subtle dividers for related content. |
| Navigation and filters | Current location receives text plus selected background and ARIA state. Phone menu links keep labels. Search distinguishes initial, matches and empty. Plan pending and retry whenever asynchronous reads enter the app. |
| Dialogs and drawers | Use an opaque modal for a purposeful choice, with Escape, close, and opener focus. Map evidence is modeless. Put the scrim and modal above the dock. The prototype shadow for floating surfaces is `0 8px 26px #24333a16`. |
| Tabs and disclosures | Native buttons or summaries indicate selection or expansion. Keep selected person, stop, scope or revision visible while changing details. |
| Feedback and empty states | Use adjacent error text, linked summary and a next action. Draft saved, unsaved, review, approved and publication are distinct. Missing evidence and media are displayed at the affected record. |
| Markers | Pin for place, calendar for event, route stroke and stop number for itinerary, neutral initials for people. Selected markers use a dark surface and exposed state. A drawn illustrative leg is dashed. Unknown geometry has a text entry and no map marker. |

Use one consistent line icon family. Navigation and chronology arrows receive direction appropriate to their action. Preserve map geometry and orientation in RTL. Use archival photographs and documents only with verified rights, credit and context. When unavailable, choose a neutral name medallion, type icon, map or artistic architectural symbol. The generated hero has no historical identification. Its figure caption and alternate text identify the illustration. [Media grants and fallbacks](SCHEMA_MEDIA.md)

Use interaction color changes around 130 ms and keep motion subordinate to the current task. No control waits for an animation to become operable. Journey playback starts deliberately, can pause, and offers manual steps with reduced motion. Dark theme is feasible as a second semantic token set. Review map contrast, media treatment, warning palettes and two-tone focus in actual browser states before adopting it. No complete dark theme is proposed for implementation at this gate.
