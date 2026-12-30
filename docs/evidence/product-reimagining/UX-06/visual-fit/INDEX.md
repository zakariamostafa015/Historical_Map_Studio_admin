# UX-06 · Approved family overview and automatic fit

30 December 2026 · [Owner approval](../../../../product-reimagining/APPROVALS.md#ux-06-scope-and-review-record) · [Approved design](../../../../product-reimagining/ux-06/OVERVIEW_REVIEW.md) · [Browser receipt](receipt.json)

| Scenario | Desktop · 1440 × 900 | Phone · 390 × 844 |
| --- | --- | --- |
| Same fixture, previous row renderer | [Before](../behavior/default-1440x900.png) | [Before](../behavior/default-390x844.png) |
| Default overview with all 40 people fitted | [After](default-1440x900.png) | [After](default-390x844.png) |
| Single selection and subdued surroundings | [Selection](one-selected-1440x900.png) | [Selection](one-selected-390x844.png) |
| Two paths to the closest recorded ancestor | [Comparison](shared-ancestor-1440x900.png) | [Comparison](shared-ancestor-390x844.png) |
| Separate ancestries with an adjustable depth | [Separate branches](separate-ancestries-1440x900.png) | [Separate branches](separate-ancestries-390x844.png) |

Additional default fits: [320 × 640](default-320x640.png) · [375 × 812](default-375x812.png) · [430 × 932](default-430x932.png) · [768 × 1024](default-768x1024.png). The [packaged v1 phone view](packaged-v1-390x844.png) fits four isolated people. Its snapshot contains no relationship claims.

## What was checked

- The browser measures each person card against both the tree viewport and the screen. All 40 cards must be fully inside both, with no canvas overflow, on entry, after comparison and after **ملاءمة العرض** resets zoom. The browser allows resize observation to settle on interaction, then measures actual boxes. The test separately checks tree/list selection parity, the filtered ancestor list, an exact evidence locator and zoomed search.
- The 7th/9th generation comparison marks all 16 supporting links. Two people from separate families leave the full graph visible. In the result rail the display limit starts at eight generations and can show the ninth when raised to ten. Phone runs use touch emulation and desktop/tablet runs exercise keyboard selection. Search makes a person card readable at normal scale, and the full list supports normal-sized touch and keyboard access.
- The approved canvas and results rail are in the public Atlas workspace. Isolated families are packed separately, confirmed parentage is drawn vertically and confirmed spouse claims are drawn with a distinct dashed connector. Disputed claims remain inspectable as evidence. The working, saved and published Studio previews keep the existing scoped editor view and typed snapshot boundaries.
- The fixture combines the prior static v7 input and fictional browser-only branches. Requests are GET-only and loopback-only, and the actual production server denies draft reads. Playwright 1.63.0 used Chrome 159.0.8154.113. No real historical records were added or edited for this task.

## Reproduction and limits

Under Node 26.13.1 and npm 11.20.0 run `npm.cmd run build`, then `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4239`. Run `node docs/product-reimagining/ux-06/verify-tree-behavior.mjs http://127.0.0.1:4239` with `STUDIO_CHROMIUM` set to the installed Chrome executable. Scoped ESLint, `npm.cmd run validate:data` and six focused genealogy regressions passed. The latter compile under the existing test configuration and exercise ties, invalid claims, legacy schemas, deep ancestry and a 4,000-person traversal. That scale check is for the domain traversal. The browser fit assertions use the fixture described above.

At the narrowest width, fitting a deep family necessarily reduces label size. Zoom, search and list mode provide reading and selection at larger sizes. Physical-device, screen-reader, cross-adapter editorial workflow and the separately authorized V04 rehearsal are outside this verification. The local PR scope is the overview visualization, fit behavior, renderer and browser QA. The owner controls PR creation and review.
