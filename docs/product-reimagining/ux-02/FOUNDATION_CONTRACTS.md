# UX-02 frontend contract and adapter inventory

**T01 · Proposed implementation boundary.** The production routes already inject the reader and editor separately. Use the current [public shell](../../../src/public/map-shell.tsx), [Admin entry](../../../src/admin/admin-entry.tsx), [published reader](../../../src/services/studio/published-reader.ts), [editor port](../../../src/services/studio/editor-port.ts) and neutral [discovery projection](../../../src/domain/discovery.ts). Keep the UI on typed view data, callbacks and outcome states. The application layer resolves links and rights in one snapshot. The concrete adapter selects persistence at the composition root. Public code only reads publication.

| Requirement | Current representation | UX-02 use and longer term need |
| --- | --- | --- |
| People and rich biography | `characters`, optional structured profile and separate citation references | Project readable identity, biography and media usage. Preserve stable IDs and field locators across schemas v1–v6. |
| Genealogy and sourced claims | Directed `relationship-claims`, citation IDs and confidence | Preserve directed claims, spouse and dispute evidence, collapsed state, tied common ancestors and the two-through-four comparison roster. Keep render state outside records. |
| Events and dates | Independent events, participants, places and relations, typed year/month/day, ranges and unknown | Display source precision and certainty explicitly. Do not synthesize exact days from year-only data. |
| Regions, places and markers | Nullable geometry, place/region uncertainty and provenance, appearance overrides | Reuse validated appearance for the proper place or marker type. A missing geometry result remains available by text. |
| Routes and playback | Route, ordered segments, shared legs, stop/event links, interpretation | Keep geometry and animation separate. Preserve known stops, gaps, source evidence and reduced motion. |
| Media and attribution | Existing `media`, source, attribution, rights, restrictions, public-link flag, linked person/event/place | Derive explicit character, event, landmark and marker view roles. A public link remains a link. Use designed fallbacks for absent, restricted or failed sources. |
| Citations and review | Separate source and claim locator, exact review target revision, draft and public snapshots | Render the exact locator and scope. Keep unsaved text on error. On conflict reconcile against a fresh comparison before reapplying. |
| Period, featured content and responsive assets | Dates and region eras can support view labels. No durable generic placement or per-use variants | Use read models and vetted local fixture choices. Durable period membership, ordered placements, per-use alt text, explicit embedding rights and real variants each need an approved versioned proposal if adopted. |

The current full-snapshot API remains the input. No new persistence field, endpoint, schema version or migration is proposed for adoption in T01. For a permitted local image use reserved dimensions, responsive sizes, an accessible label and deferred loading below the fold. Only permitted, real derivatives may populate candidate sources. Missing width, permission or derivatives falls back to the installed symbol or plain text within the same layout. Restriction or unknown rights causes no image request. Keep licensing details and source attribution inspectable; graphic provenance does not verify the historical claim.

## Equivalent behavior on both adapters

Run both adapters through the same screen and use cases. Adapter A uses the existing JSON-backed contracts against an isolated workspace. Adapter B supplies the same fixtures and failures from memory. Require the public snapshot, visible labels, status, exact locator, restored focus, and operation payloads to match. The test harness varies adapter wiring, response timing, aborts and revision outcomes without switching presentation branches.

- AC01–AC05 compare invalid kind/shape, delayed and empty first load, refresh error with cached results, superseded Arabic queries, local stable paging and retry. Cancellation or expiry cannot commit obsolete view state. Local paging over an ordered fixture covers the application contract without an endpoint change.
- AC06–AC08 compare field-specific invalid input, stale workspace and record revisions, duplicate submits and ambiguous save recovery. Preserve text and require deliberate reapply after reading authoritative state.
- AC09–AC11 check v1–v6 decoding and fixture compatibility, import graph and production chunks from both roots, and denied publication or recovery operations. Positive release eligibility is distinct from executing a release. The production verifier’s `editor` mode contains a publish and remains outside ungated runs.

T01 verified the packaged public reader and production read-only boundary, and built a private working fixture under a restricted process. Automated equivalence, collection-specific presentation and saved/reviewed outcomes remain implementation acceptance work. [Complete adapter cases](../FRONTEND_ARCHITECTURE.md)
