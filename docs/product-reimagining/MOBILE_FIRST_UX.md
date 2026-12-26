# Phone usability and responsive layouts

Start with a one-handed task at 390 px, stress it at 320 px and enlarged text, then add room at tablet and desktop widths. Use the [screen inventory](PUBLIC_EXPLORER_UX.md) and [Studio requirements](ADMIN_EDITOR_UX.md). A screenshot of a fitting layout cannot establish whether a person can complete the task.

## Layout rules

- Keep a short header, one primary action and one reading order. On Home show search and «استكشف الخريطة» before secondary content. Put filters in a named disclosure with an active count. A user can undo a filter without starting again.
- On the atlas keep the map, active time and playback state visible. Offer collapsed, summary and expanded sheet states with explicit buttons. Preserve attribution, stop access and screen space above the phone safe area. A map gesture must not scroll the sheet unexpectedly.
- On phones use a single Studio task pane. On tablets show a list and detail only if Arabic labels and touch controls fit. On desktop allow an adjacent map or comparison. Use the current 959/960 and 1343/1344 transitions as regression probes, then choose layout changes by content.
- Use `lang="ar"` and `dir="rtl"`, logical properties and isolated runs for English aliases, URLs, years, signed coordinates and IDs. Retain the direction of geography and scale. Allow line wrapping and the on-screen keyboard without hiding the active field.
- Target 44 × 44 CSS px for touch. No hover-only or drag-only tasks. Check 200% text, normal and reduced motion, portrait, landscape and switch of orientation mid-task. Keep surrounding controls free of horizontal page scroll.

## Moderated tasks for review

| Prompt | Observe | Proposed success condition |
| --- | --- | --- |
| Find a person by a second name | Time to first result, taps, keyboard overlap | Search on first screen, selectable result, Back restores query and focus |
| See where a journey stops | Accidental gestures, visible attribution and stop label | Full map in one action from Home. Open evidence and return at the same stop |
| Compare two relatives | Legibility of names and order, need for pinch zoom | Complete via text list with one selected person still visible |
| Find an event outside the selected year | Filter discoverability, unexpected time changes | Explicit year change only. Unknown date remains discoverable |
| Correct an editor record while viewing the map | Text retained on cancel, keyboard and sticky footer | No lost input. Error links return to the exact field. Draft status is apparent |
| Identify an illustrative image or path | Ask what is known and what is uncertain | Participant can name the distinction and reach the relevant source |

Log starting state, task completion, action count, time, mistaken taps, backtracking, reader announcements and intervention. Target two or three actions to the main destination for common tasks, excluding text entry. Investigate every dead end or forced precision gesture. Test cold and returning visits. Label evaluator walkthroughs, emulation, participant observations and physical devices separately. Record missing hardware and retest fixes using the [evidence protocol](TEST_STRATEGY.md).
