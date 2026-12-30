# UX-05 · Directory and biographies

> **Superseded data location (30 December 2026).** The separate demonstration catalog and biography-additions files named below were merged into the single canonical dataset in `data/` and removed. See the [consolidation record](../DEMO_DATA_CATALOG.md). Historical counts and receipts below describe the runs as they happened.


30 December 2026 · Owner accepted UX-05. You approved Green Biographies 0.1 and separately authorized the completed sandbox release rehearsal. [Approval record](../APPROVALS.md#ux-05-scope-and-review-record) · [Evidence and before/after screenshots](../../evidence/product-reimagining/UX-05/integrated/INDEX.md)

## What to review

From the Atlas search, open **الشخصيات** and look up **عتيق** in the isolated demo. Open Abu Bakr’s profile, inspect the numbered source at the Saqifa passage, then return to it. Follow the related event and go Back to the profile. The directory keeps its query and row. The unmapped filter finds Saʿd ibn ʿUbāda, whose profile and related event remain readable.

In Studio, open the same person and the structured biography. Choose **معاينة هذا المقطع** beside the Saqifa paragraph. The fixed scope controls compare Working, Saved Draft and Published at the same block. On mobile **العودة إلى المقطع في المحرر** focuses the originating control. Exact citation editing goes through the owning citation record and its replacement/impact workflow. Event roles and media rights continue to use their owning editors.

## Verification

| Item | Result |
| --- | --- |
| UX-05-V01 | Build, unit tests, v1–v7 validation and scoped lint passed. Running browsers exercised legacy fallback, bilingual structured text, exact citation, local Back, loading, read failure and retry, and empty search results. The existing suites cover alias collisions, unsafe links, scope and version checks. Physical device and assistive technology checks are outstanding. |
| UX-05-V02 | The isolated browser walkthrough found an unmapped person, opened the supplied exact locator, returned to the passage and exercised the related event. Studio demonstrated evidence removal and correction, stable-block preview and private save. |
| UX-05-V03 | Two matched packaged v1 display widths and all six integrated visitor widths recorded. The new v7 biography uses the approved populated specimen and has a distinct evidence set. [Screens and visual comparison](../../evidence/product-reimagining/UX-05/integrated/INDEX.md) |
| UX-05-V04 | Working, saved and published preview, private save and ordinary demo release denial verified in Studio. The authorized sandbox rejected incomplete evidence, saved and approved record revision 51, published it at revision 7, read it through the published reader and independently restored both heads. [Sandbox run](SANDBOX_RELEASE.md) |
| UX-05-A01/A02/A03 | Implementation, approved design evidence and V04 recovery evidence are available for the owner’s manual decision. The physical-device and assistive-technology gaps are recorded above. |

### Commands and adapters

- `npm.cmd test` passed all 120 tests and `npm.cmd run validate:data` validated the packaged seed and v1–v7 contracts. `npm.cmd run typecheck` and `npm.cmd run build` passed. Scoped ESLint passed. Repository-wide lint still exits at the zero-warning threshold for the two pre-existing unused variables in UX-01’s prototype and recovery scripts.
- `node --test docs/product-reimagining/ux-03/contract-review.test.mjs` passed 14 checks for existing v7 writer compatibility and synthetic restore cases. Existing reader/editor doubles and the packaged and file-backed browser runs supplied the boundary checks. AC01 and AC09 include exact v7 and legacy reads. AC02–AC05 exercise a delayed request, one retry, local query, Back and scope switching in the app, together with the shared search tests. AC06 covers unsafe input in the repository tests and detached evidence in Studio. AC10 uses the existing dependency assertions. The directory filters and page limit operate on the current in-memory published dataset. An independently deployed backend adapter was outside this run.
- Running demo `node scripts/dev-atlas-demo.mjs --biographies --port 4225`. Running production `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4227`. The test used a dedicated application copy so it could use a separate development output directory. The launcher selects a fresh temporary data root and limits that demo to private edits and review.
- On pinned Node with `STUDIO_CHROMIUM` pointing at the installed Chromium executable, run `node docs/product-reimagining/ux-05/verify-implementation.mjs http://127.0.0.1:4225 draft` on a fresh demo, and `node docs/product-reimagining/ux-05/verify-implementation.mjs http://127.0.0.1:4227 read` on the production server. `node scripts/verify-character-profiles.mjs offline http://127.0.0.1:4227 docs/evidence/product-reimagining/UX-05/integrated` verifies the cached packaged profile.

### Data and recovery

The app builds and validates the isolated demo from UX-04’s v7 fixture and three structured profiles with five new claim locators. The published reader and local editor use the existing v7 contract and review service. The 22 packaged input hashes matched the accepted baseline, and the UX-04 fixture matched its previous SHA-256. The profile uses a name medallion and exposes only permitted media links. See exact locators and open historical questions in the [research register](RESEARCH_BASELINE.md).

The earlier Studio walkthrough used a private demonstration store with the visitor snapshot at revision 0 throughout. The separate authorized AppContainer run restored publication as revision 8 and draft as revision 9. Both contents match the initial fixture. Each restore preserved the other head’s serialized hash. The temporary rehearsal copies were removed after retaining the sanitized evidence. [Run scope and recovery](SANDBOX_RELEASE.md)

## Suggested PR title

**UX-05 · Directory and biographies**

Include the character directory and shared profile/evidence UI, Studio biography and preview changes, the optional demo extension and fixture, the browser and sandbox verification scripts, and the UX-05 evidence and decision records. The owner confirmed UX-05 acceptance and authorized UX-06 entry on 30 December 2026. PR reference unavailable.
