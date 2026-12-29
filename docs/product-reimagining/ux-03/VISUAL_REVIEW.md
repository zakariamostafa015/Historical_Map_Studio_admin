# UX-03 · Green visual review 0.1

**Visual direction approved.** The owner approved Green 0.1 for Atlas Home, search, guided path and Studio curation. This is the isolated T01 reference. See the [independent v7 decision](CONTRACT_V7.md) for data ownership, compatibility and release behavior.

## Open the designs

Run the GET-only loopback prototype from the repository root. It serves the review files, installed runtime assets, approved Green mark and staged Natural Earth II tiles from an allowlist. It exposes no workspace API or storage path. Browser storage is used only for optional visitor continuation in the prototype. Studio edits stay in memory.

```powershell
& '.tools/node-v26.13.1-win-x64/node.exe' 'docs/product-reimagining/ux-03/preview/serve.mjs' 4193
```

- [Visitor Home and Atlas](http://127.0.0.1:4193/) · [Guided path entry](http://127.0.0.1:4193/#path=hira-to-hijra&step=hira) · [Direct citation](http://127.0.0.1:4193/#event=mushaf&citation=0)
- [Studio curation](http://127.0.0.1:4193/studio) · [Stale continuation](http://127.0.0.1:4193/?case=stale) · [Search loading](http://127.0.0.1:4193/?case=waiting) · [Offline search](http://127.0.0.1:4193/?case=offline) · [Search error](http://127.0.0.1:4193/?case=error)
- [Screen captures and browser receipts](../../evidence/product-reimagining/UX-03/INDEX.md)

## Affected screens and baseline

| Screen | Current package at T01 | Green 0.1 proposal |
| --- | --- | --- |
| Atlas Home and entry | The packaged `/` opens a usable map and general discovery. The current approved Green landing direction puts the Atlas first. | Retain one expansive map, place search within reach and add a concise purpose and the Hira-to-Hijrah experience. Offer period navigation and direct entrances for people, events, journeys and genealogy. Home has a dismissible discovery panel and map reset, pan and zoom. |
| Search and contextual details | Arabic search, record and exact citation links, return focus and in-tab navigation work in the baseline. Search types, period facets and cross-visit resume are absent from this observed surface. | Place search results under the field, keep the map visible and allow type and period selection. Arrow Down and Up cycle visible candidates from the field, Enter opens and Escape closes. Show loading, offline, error and empty cases, with retry or filter clearing. Browser Back restores the searched text and filters. Proposed deep links skip Home. |
| Guided path, evidence and journey entry | Existing map, record and evidence viewers are the reusable equivalents. The packaged UI has no curated path for this demonstration. | One contextual step at a time, linked to a record and its source. An eligible geographic anchor focuses the map; unlocated steps stay readable. Thawr and Medina are separate reference stops. The measured source supports neither a route line nor an animated traveler here. Review the static stops and the explicit entry to journey context. Production playback integration uses an existing eligible route only. |
| Returning Home | Browser history restores earlier query, focus and camera inside the tab. | Visitors decide whether to save progress and whether to resume. The stale case offers a return to Home or search. No redirect or autoplay. Production continuation needs version and eligibility validation; inspect the prototype’s stable step handling and forget action. |
| Studio curation and public comparison | Packaged `/admin` is read-only and offers Records and discovery preview. The current contract has no persistent Home lineup. | Edit short title and description, select an additional source-linked record, assign a symbol and move path steps by accessible controls. Preview working, saved, review and published comparison separately. See an exact simulated revision, with a 390 × 844 or 1440 × 900 viewport and a link to open it directly. |
| Studio blockers | The existing editor can report validation and revision errors in its scope. It does not calculate curation dependencies. | Show unpublished target, missing locator, restricted asset, stale revision and invalid dependency beside the review action. Preserve input during stale recovery. The isolated prototype simulates the comparison and recovery. It does not authenticate, save, review or release records through Studio’s persistence. |

The current implementation audit traced `src/public/map-shell.tsx` → the published reader → `public-map-workspace.tsx`, `use-atlas-history.ts` and `atlas-links.ts`. Admin activity traces through `admin-entry.tsx`, `discovery-preview.tsx`, `editorial-panel.tsx` and the editor port. The production boundary reads typed published data. The review’s in-memory comparison does not redefine the application entry points.

## Review walkthrough

1. On a phone, start on Home. Collapse the panel to inspect the map, then reopen it. Choose **الحقب**, use the six examples, and return to Home to open **من حراء إلى المدينة**.
2. On the first step, distinguish approximate chronology from the Mecca reference. Open **الشواهد** or **افتح السجل** and use the return action or browser Back. Inspect the Khadīja relationship, then the cave-of-Thawr step. Enter the Hijrah’s named stops, move to Medina and return to the same story step. The story order has a separate label **ترتيب الاستكشاف**.
3. Use the search field for **ابو بَكر**, select the person result and return to the same query and filter. Try a caliphate period and a named example without mapped geometry. Clear an empty search. Inspect the stale state separately and compare with a visitor who actively saved progress.
4. In Studio replace the restricted image with a symbol. Add **نسخ المصاحف في عهد عثمان** as a featured example and reorder steps using the arrow buttons. Change the title to include a long Arabic description. Load the stale-revision case, attempt to save, confirm that the text is retained, and examine the available recovery. Preview the saved and review states and compare with the simulated published view. Use the other three blocker cases individually.

## Reference comparison

| Owner PDF | Matched task and design decision |
| --- | --- |
| pp. 6, 20–21 | The board gives search and a featured entry strong hierarchy. Reapply that hierarchy to a docked overlay on the full Atlas, following Green and the owner’s later Atlas-as-Home choice. The older phrase “compact map” in T02 applies to the discovery UI in this proposal. The Atlas remains the largest surface. An actual sourced path and six-period navigation replace the board’s example cards. |
| p. 14 | Keep a shared green, warm ivory and restrained gold palette, the approved mark, and local IBM Plex Sans Arabic. Separate calm visitor language from Studio’s explicit version and eligibility messages. |
| p. 32 | A desktop side overlay and compact phone sheet preserve map interaction and attribution. A dedicated period button replaces the rail on smaller widths. At 320 px the story controls remain available by scroll within the sheet; content never requires sideways page scroll. |
| p. 33 | Loading, offline and expired states offer specific recovery. Motion is user initiated, camera transitions honor reduced motion, and source precision is independent of interaction progress. Unlocated and restricted content has separate treatments. |

The local PDF matched the recorded SHA-256. Compare the 390×844 and 1440×900 pairs with the corresponding current route baseline. The curated content and camera framing intentionally differ because the current package lacks this Home path. Terrain, fonts and general entry tasks are comparable. See [current screenshots](../../evidence/product-reimagining/UX-03/INDEX.md).

## Scope and remaining evidence

- All six anchors are source-checked with accessible locators in the design. The places shown on the map use existing packaged reference coordinates. No data file or existing geometry was changed. Symbolic assets and the terrain crop have separate roles from evidence. [Claim register](HISTORICAL_EVIDENCE.md)
- The prototype uses pinned MapLibre 6.18.0 and Lucide 1.74.0, no new dependencies. Deployment, performance budgets, complete keyboard or assistive technology verification, physical phones, broader public record parity, real Studio save and positive publication, and end-to-end v7 compatibility belong to later verification. T01 figures and state captures are design evidence.
- The product tracker records UX-02 acceptance from the owner’s request. The earlier package did not contain an intervening UX-02 final implementation report or PR URL. The T01 baseline uses the available local production build.
- Existing-contract implementation may proceed under the visual decision. The final v7 specification, positive sandbox publication and live release have separate approval gates. UX-04 remains unauthorized.
