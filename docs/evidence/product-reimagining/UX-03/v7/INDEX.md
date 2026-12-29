# UX-03 · Main application verification

The production build ran from a disposable copy on loopback port 4415. Chromium 151.0.7922.34 ran under Playwright 1.63.0 with the pinned MapLibre 6.18.0 renderer. The desktop cases used a pointer and keyboard. The phone and tablet cases used touch emulation and reduced motion. The populated v7 cases used a synthetic fixture with the real typed HTTP adapter and an isolated JSON workspace. All external asset requests were intercepted. The shipped package and its v1 dataset supplied the discovery, offline and playback regressions.

## Capture index

| Viewport | Atlas Home at `/` | Compact ancestry in Atlas detail | Studio curation at `/admin` |
| --- | --- | --- | --- |
| 320 × 640 | [Home](UX-03-V03-atlas-home-320x640-after.png) | [Genealogy](UX-03-V03-mini-genealogy-320x640-after.png) | [Studio](UX-03-V03-studio-curation-320x640-after.png) |
| 375 × 812 | [Home](UX-03-V03-atlas-home-375x812-after.png) | [Genealogy](UX-03-V03-mini-genealogy-375x812-after.png) | [Studio](UX-03-V03-studio-curation-375x812-after.png) |
| 390 × 844 | [Home](UX-03-V03-atlas-home-390x844-after.png) | [Genealogy](UX-03-V03-mini-genealogy-390x844-after.png) | [Studio](UX-03-V03-studio-curation-390x844-after.png) |
| 430 × 932 | [Home](UX-03-V03-atlas-home-430x932-after.png) | [Genealogy](UX-03-V03-mini-genealogy-430x932-after.png) | [Studio](UX-03-V03-studio-curation-430x932-after.png) |
| 768 × 1024 | [Home](UX-03-V03-atlas-home-768x1024-after.png) | [Genealogy](UX-03-V03-mini-genealogy-768x1024-after.png) | [Studio](UX-03-V03-studio-curation-768x1024-after.png) |
| 1440 × 900 | [Home](UX-03-V03-atlas-home-1440x900-after.png) | [Genealogy](UX-03-V03-mini-genealogy-1440x900-after.png) | [Studio](UX-03-V03-studio-curation-1440x900-after.png) |

### Before and after comparisons

| Task and reference | Before | After | Review observation |
| --- | --- | --- | --- |
| Atlas Home · Green 0.1 · PDF pp. 6, 14 and 20–21 | Packaged data [phone](../current-contract/home-390x844.png) · [desktop](../current-contract/home-1440x900.png) | Packaged data [phone](UX-03-V03-packaged-home-390x844-after.png) · [desktop](UX-03-V03-packaged-home-1440x900-after.png) | The existing packaged fixture retains search and the current linked guide. The synthetic v7 capture adds reviewed-snapshot placements to the same sheet and real map. |
| Compact paternal disclosure · approved visual supplement · PDF p. 32 | Reference [phone](../current-contract/mini-genealogy-review-390x844.png) · [desktop](../current-contract/mini-genealogy-review-1440x900.png) | Main application [phone](UX-03-V03-mini-genealogy-390x844-after.png) · [desktop](UX-03-V03-mini-genealogy-1440x900-after.png) | The sheet shows oldest ancestor first and keeps an exact locator with each link. The new screenshots use synthetic, cited parentage in the main app. |
| Studio curation · Green 0.1 · PDF pp. 32–33 | Closest existing task, Studio search preview [phone](../current-contract/studio-search-390x844.png) · [desktop](../current-contract/studio-search-1440x900.png) | Studio edit and preview [phone](UX-03-V03-studio-curation-390x844-after.png) · [desktop](UX-03-V03-studio-curation-1440x900-after.png) | Desktop shows editor and scoped preview together. Phone switches between them. The saved and published previews show their recorded revision while the title change remains in Working. |

## Functional receipts

- [v7 browser results](browser.json) cover single-map Home, stable step navigation, ancestor evidence, keyboard and touch, restored focus, exact legacy reads and private draft isolation. Studio submitted saved Home curation for exact-revision review and showed it in the private review preview while the public head stayed at revision 0. The actual pre-v7 client decoded the safe v6 public projection. The pre-v7 generation reader rejected the initialized v7 private test store and its file inventory matched afterwards.
- [Discovery recovery](discovery-recovery.json) covers held terrain, read retry, denied browser storage, corrupt or expired continuation and the six viewport checks. [Offline and navigation checks](offline-and-navigation.json) cover the real Hejaz locator in two warm offline reopenings. Both returned the locator and had zero failed chunks. [Hejaz](UX-03-V01-offline-hejaz-390x844-after.png) · [Family](UX-03-V01-offline-family-390x844-after.png) · [Comparison](UX-03-V01-offline-comparison-390x844-after.png)
- Bundled journeys passed at 1440, 768, 390 and 320 px with normal and reduced motion. Stops-only geometry kept the camera until the visitor requested a fit to known locations. The production Admin playback override stayed unavailable. Chromium recorded four headless WebGL ReadPixels warnings. [Journey capture](UX-03-V01-journey-390x844-after.png)
- At 200% root text size, keyboard activation reached Atlas search and the Studio curation heading without horizontal page overflow at 1440, 390 and 320 px. This check used desktop Chromium with emulated viewports. [Text reflow receipt](text-reflow.json)
- [Release preflight](release-preflight.json) and [failure receipt](release-failure.txt) document the one approved rehearsal. Node permission mode blocked the production adapter’s durable `fsync`. The disposable working directory remained empty. Publication, v7 readback and both restores were blocked. [Sandbox run record](../../../../product-reimagining/ux-03/SANDBOX_RELEASE.md)

## Reproduction

Use pinned Node 26.13.1 and npm 11.20.0. Run build and start in a disposable source copy without the local editor flag. Run the harnesses from the repository with `STUDIO_CHROMIUM` set to the installed Chromium executable. The actual old-client verification uses the pre-v7 compilation captured before implementation in `.tools/ux-03/legacy-v6`.

```powershell
npm.cmd test
npm.cmd run validate:data
npm.cmd run typecheck
npm.cmd run build
node --test docs/product-reimagining/ux-03/contract-review.test.mjs
node node_modules/eslint/bin/eslint.js src tests scripts docs/product-reimagining/ux-03 docs/product-reimagining/ux-02/baseline.mjs --max-warnings=0
node docs/product-reimagining/ux-03/verify-v7.mjs http://127.0.0.1:4415 .tools/ux-03/v7-owner
node docs/product-reimagining/ux-03/verify-current-contract.mjs http://127.0.0.1:4415 .tools/ux-03/current-owner http://127.0.0.1:4193
node docs/product-reimagining/ux-02/baseline.mjs http://127.0.0.1:4415 .tools/ux-03/v7-regression-owner
node scripts/verify-family-explorer.mjs production http://127.0.0.1:4415 .tools/ux-03/genealogy-owner
node scripts/verify-character-comparison.mjs production http://127.0.0.1:4415 .tools/ux-03/comparison-owner
node scripts/verify-journeys.mjs http://127.0.0.1:4415 --seed
```

All 117 repository tests and 14 preliminary decision-model cases passed. Repository-wide lint reports the pre-existing unused `view` and `toggle` variables in UX-01. Scoped lint passed. Physical keyboards and manual assistive technology remain unverified. See the [manual review packet](../../../../product-reimagining/ux-03/HANDOFF.md) for acceptance posture.
