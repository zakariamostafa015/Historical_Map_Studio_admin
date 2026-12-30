# UX-07 · Green Comparison 0.1

**Owner approved on 30 December 2026.** This prototype is the T01 decision for the visitor comparison and Studio contributor preview. It uses the current Studio catalog with the researched siege additions and existing biography aliases. [Prototype walk-through](http://127.0.0.1:4232/) · [Studio proposal](http://127.0.0.1:4232/?view=studio) · [Paired evidence](../../evidence/product-reimagining/UX-07/INDEX.md)

## Viewer and editor

| Screen | Desktop | Phone and interaction |
| --- | --- | --- |
| Two and four people in Atlas | A dedicated comparison canvas uses the established Atlas header and paper surfaces. Unique events get one card and two or four aligned person columns. The summary links to events, kinship, places and journeys. | Names stay in a sticky roster. Event cards stack by person. Manage the list to search an alias, add, remove or replace a slot at the four-person limit. Back from a linked record should restore the original roster, scope and focus. |
| Missing entries, sources and kinship | Show a missing role where a person has no record for the shared event. Unlocated events and untraced journeys retain text and source access. Distinguish direct parentage and spouse links from a shared ancestor above the selected people. | Use readable grouped cards and an evidence dialog with source, locator and claim. Escape returns to the evidence trigger. The prototype shows the documented Abyssinia spouse link and known one-edge family examples. Existing tests supply a separate tied-ancestor case. |
| Studio contributor preview | Keep the same roster when moving through Working, Saved Draft and Published. Put the exact scope and revision above the result. The affected role has an action beside its evidence. | Show the same stacked roles. The preview proposal simulates removing and restoring one existing citation in Working. The other scopes retain the reference. During implementation, open the owning editor, preserve unsaved form input and return to the originating row. |

The owner PDF p. 8 informs the name medallions and connection from the profile. Page 25 distinguishes direct relations, paths and source evidence. Page 26 calls for two to four people, aligned columns or stacked cards and explicit gaps. Page 30 grounds the Studio preview in the same directed, cited relationships. The approved file hash was verified before rendering the four pages.

## Scope for the next tasks

- Preserve the existing typed derived comparison. Propose no dataset or API change. Use existing event-location links to explain unlocated event context and retain `person-locations` as independent contributor records. Use text medallions for people and maintain the source’s precision and calendar. A missing role describes record coverage.
- In T02, preserve `#compare=`, family/profile return and the Atlas camera. Render Arabic role labels for catalog roles currently printed as raw keys. Provide direct kinship and exact tie paths from the available relationship data. The prototype’s offline and error controls are local simulations. Actual cached return, loading and recovery remain integrated checks.
- In T03, make the contributor target visible alongside its citation. Use the existing working, saved, published and review service boundaries. Include evidence absence, disputed reports and stale conflict recovery in the real editor. Simulated evidence removal has no write or publication effect.
- Keep V01–V04 under the phase brief. The real editor workflow, adapter parity, media fallback checks and a scoped release rehearsal require later phase evidence.

Gemini Helium recommended the sticky roster, in-place replacement, direct contributor actions and explicit direct-kinship view. Its source review identified the English role keys, missing spouse view and distinction between event sites and personal place associations. The baseline confirmed the role-key issue in Saqīfa and the roster’s loss of visibility during reading. [Baseline and proposal checks](../../evidence/product-reimagining/UX-07/INDEX.md)
