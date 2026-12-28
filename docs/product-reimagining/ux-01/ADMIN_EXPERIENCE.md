# Studio navigation and editorial experience

Studio opens with the next editorial tasks and a focused queue. Navigation is workspace, records, map, review, and publication/recovery. On a phone, the current task occupies one readable pane and the active record and working/saved state sit above the form. On desktop, a slim step rail keeps progress visible alongside the form and the wide review shows drafts side by side.

| Journey | Prototype and specification |
| --- | --- |
| Dashboard and record discovery | Start at `#studio` or `#records`. Search all types by name, alias, or ID. Filter by type and clear filters without losing the list context. Report empty states and show missing evidence beside the record. Production adds pending, favorites, recent and draft filters through the existing entry points. |
| Guided create and edit | Open **مجلس الواحة** or choose **إضافة سجل**. The guided sequence is basics, media, evidence, and preview. Names are required, aliases and summaries are optional, and evidence is required for review. Retain local edits when switching steps, canceling a place picker, or inspecting another surface. |
| Person and event media | Choose a symbol, the generated example image, or a restricted sample. Display an honest fallback when rights are missing. Review public results in working, saved and published snapshots. Production upload adds file type, safety, rights, alt text, and explicit grants as a proposal. |
| Related records and map assistance | Open the spatial workspace, pick a mock place marker and inspect its locator, return to the editor, or use the editor’s place chooser. The `#relationships` and `#studio-sources` frames show the proposed parentage and source fields. The seven-journey walkthrough checks the location handoff and cancel path. |
| Exact review | The saved comparison shows the working changes’ destination, the previous publication and the specific saved revision. Show field-level changes and the exact evidence locator. A missing locator or restricted asset blocks the review action and is linked to the editor. |
| Publication and recovery | The publication screen shows the active public revision, the reason release is blocked, and the proposed restore impact. Simulated authorization is scoped to the exact saved revision and invalidates on a fresh edit/save. A prototype approval leaves the public snapshot unchanged. |

## Ownership in the later workflow

| Content | Proposed owner screen and review impact |
| --- | --- |
| People and lineage | Person editor owns name, alias, biography and media. Relationship editor owns direction, role, precise source, qualification and alternatives. Preview the family node and its claim separately. |
| Events and timeline | Event editor owns source calendar, precision and role links. Impact preview shows an event once with linked roles and locations. Unknown dates and locations remain visible in their appropriate views. |
| Places, landmarks and journeys | Map task owns geometry and attribution. Route and stop editors own sequence and selected illustrative styling. Map use returns to the initiating field and typed alternative. Keep undrawn gaps. |
| Sources and evidence | Evidence editor owns verifiable source identity, locator and claim. A changed citation exposes affected public panels before publication review. |
| Browse and featured content | Discovery editor owns curated targets and their permitted visuals. Preview the public card from the same version and surface pending publication dependencies. |

Before committing an approved design to the app, confirm rejection reasons, concurrent writes, conflict recovery, administration without a map, successful sandbox publication and independent restore through separately authorized checks. Admin continues to own its own route, ports and state. Shared components receive neutral, typed view models and do not require imports from either other app surface.
