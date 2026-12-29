# UX-04 · Running Atlas and Studio verification

29 December 2026. These captures use the main application on loopback. The matched images use the same bundled v1 Badr record before and after. The v7 column uses the isolated historical fixture. [Visual checkpoint evidence](../INDEX.md)

## Atlas and Studio screenshots

| Viewport | Packaged v1 before | Packaged v1 after | Historical v7 demo |
| --- | --- | --- | --- |
| 320 × 640 | [Atlas](../before-atlas-320x640.png) | [Atlas](after-packaged-atlas-320x640.png) | [Atlas](atlas-320x640.png) |
| 375 × 812 | [Atlas](../before-atlas-375x812.png) | [Atlas](after-packaged-atlas-375x812.png) | [Atlas](atlas-375x812.png) |
| 390 × 844 | [Atlas](../before-atlas-390x844.png) · [Studio](../before-admin-390x844.png) | [Atlas](after-packaged-atlas-390x844.png) · [Studio](after-packaged-admin-390x844.png) | [Atlas](atlas-390x844.png) · [Studio](admin-place-390x844.png) |
| 430 × 932 | [Atlas](../before-atlas-430x932.png) | [Atlas](after-packaged-atlas-430x932.png) | [Atlas](atlas-430x932.png) |
| 768 × 1024 | [Atlas](../before-atlas-768x1024.png) | [Atlas](after-packaged-atlas-768x1024.png) | [Atlas](atlas-768x1024.png) |
| 1440 × 900 | [Atlas](../before-atlas-1440x900.png) · [Studio](../before-admin-1440x900.png) | [Atlas](after-packaged-atlas-1440x900.png) · [Studio](after-packaged-admin-1440x900.png) | [Atlas](atlas-1440x900.png) · [Studio](admin-place-1440x900.png) |

| Interaction | Phone | Desktop |
| --- | --- | --- |
| Collapsible Badr detail and separate evidence | [Collapsed](atlas-peek-390x844.png) · [Evidence](atlas-evidence-390x844.png) | [Collapsed](atlas-peek-1440x900.png) · [Evidence](atlas-evidence-1440x900.png) |
| Filter and style | [Periods](atlas-period-390x844.png) · [Layers](atlas-layers-390x844.png) | [Periods](atlas-period-1440x900.png) · [Layers](atlas-layers-1440x900.png) |
| Unknown location, searchable without a point | [Hira](atlas-unlocated-390x844.png) | [Hira](atlas-unlocated-1440x900.png) · [Terrain failure](atlas-terrain-fallback-1440x900.png) |
| Disambiguation of coincident points and keyboard operation |  | [Real MapLibre with a browser-only test point](atlas-overlap-technical-fixture-1440x900.png) |
| Studio map correction with Apply and Cancel | [Point correction](admin-capture-390x844.png) | [Point correction](admin-capture-1440x900.png) · [Private save](admin-review-1440x900.png) |
| Studio snapshot comparison | [Saved](admin-preview-saved-390x844.png) · [Published](admin-preview-public-390x844.png) | [Saved](admin-preview-saved-1440x900.png) · [Published](admin-preview-public-1440x900.png) |

The Arabic reference pp. 7, 11, 22, 30 and 32 informed the in-map hierarchy, a low phone sheet, the chronological control, the editor’s form-to-map transition, and the wide display. The final phone layout puts zoom and fit beside one another and moves scale and credit out of their path. The Admin handoff shows draft correction controls over the canvas while focus returns to the record on Apply or Cancel. Selection and citation navigation use a text label and a symbol. Human figures use symbolic art. Badr’s photograph is labeled as contemporary, with author, date and license visible. [Reference index](../../../../product-reimagining/DESIGN_REFERENCE_INDEX.md) · [Asset register](../../../../product-reimagining/ux-04/CATALOG.md#media-and-icons)

## Run record

| Check | Observed result |
| --- | --- |
| Validation and compatibility | 120 repository tests, the v1–v7 data and migration checks, and 14 UX-03 contract tests passed. The historical fixture has a targeted v7 serialization and v6 reader projection check. The v1 reference package fingerprint matched the backed-up source records. [Fingerprint](../seed-fingerprint.json) |
| Build and lint | TypeScript and production build passed on pinned Next 16.4.6. Scoped UX-04 ESLint passed without warnings. `npm run lint` exits 1 at the zero-warning threshold due to the two existing unused-variable warnings in `ux-01/prototype/main.mjs` and `ux-01/recovery/audit-browser.mjs`. |
| Real Atlas and Admin | Six RTL viewport checks with no horizontal overflow. The selected-place Atlas canvas occupies 74–86% of the viewport height before the sheet overlays it. Runs checked touch emulation, keyboard, reduced motion, attribution, zoom, pan and fit, blank-map taps without clipboard writes, period changes, map and focus return, licensed image load, a terrain failure, and private save isolation. [Browser assertions and screenshot list](browser.json) · [Same-data and preview receipt](comparison.json) |
| Packaged regression | Genealogy, offline family, character comparison and offline comparison passed. Journey playback passed at 320, 390, 768 and 1440 pixels, with reduced and regular motion, and with the stops-only camera fit. UX-03 Home, guide return, resume, aliases, legacy Studio search and recovery passed. [UX-03 receipt](ux03-regression.json) |
| Evidence limits | Chromium touch emulation on Windows with SwiftShader is the recorded mobile environment. Physical browser review and assistive technology are pending. Basemap switching used controlled reference tile bytes, retained actual provider labels and asserted equal camera values. Independent live OpenStreetMap imagery availability and georegistration were outside that run. Positive sandbox publication and independent restore remain blocked pending a scoped grant. |

## Reproduce locally

Use the installed Playwright 1.63.0 harness at `.tools/phase-01-browser/` and set `STUDIO_CHROMIUM` to its Chromium 151.0.7922.34 executable. Use distinct processes for the production build, historical demo, and the read-only UX-03 review server. Run the comparison harness after the private save walkthrough against the same demo process. Start the demo afresh to rerun the private save with its original baseline. The launcher reports the dedicated temporary workspace.

```powershell
npm.cmd test
npm.cmd run validate:data
node --test docs/product-reimagining/ux-03/contract-review.test.mjs
npm.cmd run typecheck
npm.cmd run build
npm.cmd run start -- --hostname 127.0.0.1 --port 4197
node scripts/dev-atlas-demo.mjs --port 4196
node docs/product-reimagining/ux-03/preview/serve.mjs 4198

node docs/product-reimagining/ux-04/verify-atlas.mjs http://127.0.0.1:4196
node docs/product-reimagining/ux-04/verify-atlas-comparison.mjs http://127.0.0.1:4197 http://127.0.0.1:4196
node docs/product-reimagining/ux-03/verify-current-contract.mjs http://127.0.0.1:4197 .tools/ux-04/ux03-regression http://127.0.0.1:4198
node scripts/verify-family-explorer.mjs production http://127.0.0.1:4197 .tools/ux-04/genealogy
node scripts/verify-character-comparison.mjs production http://127.0.0.1:4197 .tools/ux-04/comparison
node scripts/verify-journeys.mjs http://127.0.0.1:4197 --seed
```

The launchers use the repo’s pinned Node toolchain for the app. The browser scripts report their runtime separately in the receipts. The PR review and full verification limits are recorded in the [owner handoff](../../../../product-reimagining/ux-04/HANDOFF.md).
