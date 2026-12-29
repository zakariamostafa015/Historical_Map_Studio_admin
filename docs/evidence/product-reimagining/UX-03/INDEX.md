# UX-03 T01 · Browser and contract evidence

**Proposal 0.1 · 28 December 2026.** Baseline images show the existing read-only build. Proposed images are an interactive review assembled outside application routes. T01 ends at separate visual and v7 review gates. [Visual packet](../../../product-reimagining/ux-03/VISUAL_REVIEW.md) · [Contract proposal](../../../product-reimagining/ux-03/CONTRACT_V7.md) · [Historical register](../../../product-reimagining/ux-03/HISTORICAL_EVIDENCE.md)

[Post-approval current-contract implementation and regression evidence](current-contract/INDEX.md)

## Paired screens

| Viewport | Baseline Atlas | Proposed Home | Proposed path | Baseline Studio | Proposed curation |
| --- | --- | --- | --- | --- | --- |
| 1440 × 900 | [Atlas](baseline-atlas-1440x900.png) | [Home](proposed-home-1440x900.png) | [Path](proposed-path-1440x900.png) | [Studio](baseline-studio-1440x900.png) | [Curation](proposed-studio-1440x900.png) |
| 768 × 1024 | [Atlas](baseline-atlas-768x1024.png) | [Home](proposed-home-768x1024.png) | [Path](proposed-path-768x1024.png) | [Studio](baseline-studio-768x1024.png) | [Curation](proposed-studio-768x1024.png) |
| 430 × 932 | [Atlas](baseline-atlas-430x932.png) | [Home](proposed-home-430x932.png) | [Path](proposed-path-430x932.png) | [Studio](baseline-studio-430x932.png) | [Curation](proposed-studio-430x932.png) |
| 390 × 844 | [Atlas](baseline-atlas-390x844.png) | [Home](proposed-home-390x844.png) | [Path](proposed-path-390x844.png) | [Studio](baseline-studio-390x844.png) | [Curation](proposed-studio-390x844.png) |
| 375 × 812 | [Atlas](baseline-atlas-375x812.png) | [Home](proposed-home-375x812.png) | [Path](proposed-path-375x812.png) | [Studio](baseline-studio-375x812.png) | [Curation](proposed-studio-375x812.png) |
| 320 × 640 | [Atlas](baseline-atlas-320x640.png) | [Home](proposed-home-320x640.png) | [Path](proposed-path-320x640.png) | [Studio](baseline-studio-320x640.png) | [Curation](proposed-studio-320x640.png) |

| Review state | 390 × 844 | 1440 × 900 |
| --- | --- | --- |
| Arabic search and restored filter | [Phone](proposed-search-390x844.png) | [Desktop](proposed-search-1440x900.png) |
| Options to resume or forget | [Phone](proposed-resume-390x844.png) | [Desktop](proposed-resume-1440x900.png) |
| Expired resume target | [Phone](proposed-expired-390x844.png) | [Desktop](proposed-expired-1440x900.png) |
| Step source and exact locator | [Phone](proposed-evidence-390x844.png) | [Desktop](proposed-evidence-1440x900.png) |
| Journey stops with undrawn gaps | [Phone](proposed-journey-390x844.png) | [Desktop](proposed-journey-1440x900.png) |
| Stale editor revision | [Phone](proposed-studio-blocker-390x844.png) | [Desktop](proposed-studio-blocker-1440x900.png) |
| Studio revision preview | [Phone](proposed-studio-preview-390x844.png) | [Desktop](proposed-studio-preview-1440x900.png) |

[Desktop Studio with wide preview](proposed-studio-wide-preview-1440x900.png) · [Period filter](proposed-era-filter-390x844.png) · [Loading state](proposed-search-waiting-390x844.png) · [Offline search state](proposed-search-offline-390x844.png) · [Search retry state](proposed-search-error-390x844.png)

## Observed results

- The packaged baseline rendered both routes in RTL at all six sizes with zero horizontal overflow. At phone and desktop the Abu Bakr query, camera, exact citation and result focus returned as expected. Two warm offline reopen attempts failed at a JavaScript chunk when opening the Hejaz citation, matching the earlier finding. [Baseline receipt](baseline.json) · [Offline failure](baseline-offline-1.png)
- Chromium ran six complete proposal walkthroughs with zero page errors or unexpected requests. The desktop used keyboard and pointer with normal motion preference. The smaller viewports used touch emulation with reduced motion. The proposal held the story step, selected camera and focus through two returns. All six period filters found the expected anchor. A test-only published comparison omitted the curated working content. [Proposal receipt](prototype.json)
- The Home canvas filled 582 of 640 CSS px at the smallest size and 832 of 900 CSS px on desktop. These are canvas dimensions. The floating panels cover part of it. Named map references were checked against the packaged coordinates and the MapLibre projection. Initial DOM pin center deltas were at most 0.538 CSS px across the six sizes. Those checks verify placement, not historic survey precision or a new basemap.
- The prototype root only serves allowlisted read-only assets. The test checked draft GET returned 404 and a synthetic publication POST was rejected with 403 before any dispatch. No Studio workspace or publication was used. The review labels distinguish simulated editorial outcomes from persistence.
- The v7 proposal model passed 14 cases. It verifies the proposed old-writer guard, prior-version reads, versioned projection, read-only access and the monotonic writer floor after restore from v7. A code-level integration check against a real future v7 adapter requires the separate contract decision. [Decision model](../../../product-reimagining/ux-03/contract-review.test.mjs)

## Commands and environments

Windows loopback. Node 26.13.1, Playwright 1.63.0, installed Chromium headless shell 151.0.7922.34. The default Playwright executable was absent. The run pointed to the installed browser explicitly. The baseline used the existing production build. No fresh app build, deploy or package installation was required for this design package.

```powershell
$env:STUDIO_CHROMIUM = 'C:/Users/TUF/AppData/Local/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe'
& '.tools/node-v26.13.1-win-x64/node.exe' 'node_modules/next/dist/bin/next' start --hostname 127.0.0.1 --port 4192
& '.tools/node-v26.13.1-win-x64/node.exe' 'docs/product-reimagining/ux-02/baseline.mjs' 'http://127.0.0.1:4192' '.tools/ux-03/current-baseline'
& '.tools/node-v26.13.1-win-x64/node.exe' 'docs/product-reimagining/ux-03/preview/serve.mjs' 4193
& '.tools/node-v26.13.1-win-x64/node.exe' 'docs/product-reimagining/ux-03/preview/verify.mjs' 'http://127.0.0.1:4193' '.tools/ux-03/proposed'
& '.tools/node-v26.13.1-win-x64/node.exe' --test 'docs/product-reimagining/ux-03/contract-review.test.mjs'
```

Run each server command in its own loopback process. The prototype screenshots were inspected at phone and desktop, with an additional narrow viewport review. Captures use owned local copies of Green assets and derived map views. Pixel comparisons do not imply identical data or camera across the baseline and proposal.

Physical-device software keyboard, screen readers, enlarged-text conformance, performance budgets, production offline recovery, full Atlas regression, both Studio adapters with a v7 editor, real save and review, and all positive release and recovery tests are open. The phase’s implementation and PR verification has not started.
