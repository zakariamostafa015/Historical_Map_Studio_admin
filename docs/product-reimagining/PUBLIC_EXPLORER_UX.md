# Public Explorer · proposed navigation and screens

## Navigation and return contract

At bare `/` propose Home. Keep `/admin` independent. Test `/#map` for the expanded atlas so the [offline worker](../../scripts/studio-offline-worker.js) can keep its existing root scope. Preserve the [validated record, claim, citation and roster links](../../src/public/atlas-links.ts). A valid incoming link opens its target directly. An obsolete one explains the problem and offers search. Do not intercept a link with a resume prompt.

Desktop navigation gives Home, Map, Journeys, People, Genealogy and Events direct access. Include visible comparison from People and Family and a named comparison destination and sources index in navigation. On phones give Home, map and search priority, with a labelled menu for the other destinations. Do not duplicate the active search input. Keep development phase IDs out of the UI.

```text
Home → search or featured story → profile → family → compare
                                      ↘ event → place → map → journey → stop
All summaries → claim → exact source locator → same summary
Atlas detail → close → atlas · Home action → Home · Back → previous frame
```

Use the existing [in-tab history](../../src/public/use-atlas-history.ts) to preserve year, mode, roster, filters, focus, scroll and map view. Pause playback before leaving a story. On Back restore focus to the triggering item or a stable heading if it disappeared. A separate optional device preference may remember one public target and time context across visits. Show «تابع الاستكشاف» with the target name, allow clearing and validate it against the current publication. No forced redirect, account, saved search history, GPS, exact camera coordinates or editor content. Missing or blocked storage leaves Home usable. Never autoplay on return.

## Screen priorities and proposed wireframes

In each row read the phone column from top to bottom. The wide layout adds related context. Secondary information stays closed until requested.

| Surface and primary action | Phone reading order | Wide layout and disclosure | Source and editor |
| --- | --- | --- | --- |
| الرئيسية · استكشف الخريطة | Mark → short landscape welcome → search → map action and compact interactive preview → optional resume → people, genealogy, journeys and events | Search on quiet area, preview beside a featured story. Keep one featured item in focus. Offer meaningful links to the other types without auto-rotation | Published discovery projection. Editor previews featured IDs, names, image and fallback |
| Search · open a result | Query → type chips → results grouped by kind → more filters | Inline results with keyboard suggestions. All periods by default, explicit current-year filter, out-of-year label and «انتقل إلى السنة» | Alias and identity editors. Search stays available for unmapped people |
| Atlas · select a place | Time and search → canvas → compact tools → summary sheet | One detail drawer. Layer switches govern visibility only. Keep legend, scale, attribution and reset | Location and region editors. Distinguish source positions and modern references |
| Place or landmark · inspect context | Symbol and historic name → date and uncertainty → linked events → source | Aliases with validity dates, image credit, related journeys and location history | Location name, evidence, media and reference geometry |
| Journey directory · follow story | Traveler → dates → endpoints and route status → play or steps | Compare routes by person and historical context. Keep narrative adjacent to transport | Route, shared leg and stop association editors. [Motion spec](JOURNEY_MOTION.md) |
| People · open profile | Alias search → era and role filters → name medallion and short role | Directory and selected profile. No dependency on map visibility | Character, alias and biography editors |
| Profile · view family | Identity → concise life summary → family and journeys → tabs for events and sources | At a glance beside sourced biography, life milestones and related places | Structured biography with inline citation IDs. No unsanitized rich content |
| Genealogy · expand | Focus person → parents, spouses, children → expand or list → compare | Fit and center controls, branch focus and claim detail. Text list remains available | Directed claim editor, evidence and impact preview |
| Compare · explain a link | Choose two → optionally add up to four → stacked shared and different facts | Parallel columns for roles, time overlap, lineage, events, places and journeys | Derived from selected records. Open the owning editor for changes |
| Events · choose time | Period and year → event list with category icon → summary → place, participants and evidence | Era strip, event focus, optional location preview. Give undated records a searchable group | Event editor, participants, related events and dates |
| Sources · read passage | Claim → source and exact locator → rights and alternative accounts | Searchable references with anchored evidence drawer and return to the originating claim | Bibliographic and citation editors. Preserve restrictions and original wording |

## Cases to preserve

- Establish focus without jumping years or panning the camera. A cluster expands to a chooser if markers still coincide. No map button for unlocated evidence unless it leads to a clearly described non-spatial alternative.
- In genealogy distinguish direct assertions from derived paths, include tied common ancestors and label conflicting claims independently. Show why a connection appears. No common path in this publication does not establish an absence of kinship.
- Recalculate comparison from the selected snapshot. Preserve the remaining roster when one person is removed. Missing dates cannot prove simultaneous presence. Keep source calendars and precision separate from converted displays.
- Before a featured record loads, reserve image space. If unavailable, omit the card or offer browse. No invented counts, badges, accounts or recommendations. Keep content usable if WebGL, the image or terrain fails.

Every row inherits [interaction states](DESIGN_SYSTEM.md), [mobile tasks](MOBILE_FIRST_UX.md), [media rules](MEDIA_AND_ICONOGRAPHY.md) and the [matching editor tests](ADMIN_EDITOR_UX.md).
