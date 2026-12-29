# UX-03 · Current-contract browser evidence

This run used the production build on a read-only loopback origin and the same packaged dataset as the baseline. The [implementation review](../../../../product-reimagining/ux-03/CURRENT_CONTRACT_HANDOFF.md) identifies the independent v7 and mini genealogy gates. The mini genealogy screenshots show an isolated review variant.

| Viewport | Before | Home | Guided step | Search | Studio preview |
| --- | --- | --- | --- | --- | --- |
| 320 × 640 | [Atlas](../baseline-atlas-320x640.png) | [Home](home-320x640.png) | [Guide](guide-320x640.png) | [Search](search-320x640.png) | [Studio](studio-search-320x640.png) |
| 375 × 812 | [Atlas](../baseline-atlas-375x812.png) | [Home](home-375x812.png) | [Guide](guide-375x812.png) | [Search](search-375x812.png) | [Studio](studio-search-375x812.png) |
| 390 × 844 | [Atlas](../baseline-atlas-390x844.png) | [Home](home-390x844.png) | [Guide](guide-390x844.png) | [Search](search-390x844.png) | [Studio](studio-search-390x844.png) |
| 430 × 932 | [Atlas](../baseline-atlas-430x932.png) | [Home](home-430x932.png) | [Guide](guide-430x932.png) | [Search](search-430x932.png) | [Studio](studio-search-430x932.png) |
| 768 × 1024 | [Atlas](../baseline-atlas-768x1024.png) | [Home](home-768x1024.png) | [Guide](guide-768x1024.png) | [Search](search-768x1024.png) | [Studio](studio-search-768x1024.png) |
| 1440 × 900 | [Atlas](../baseline-atlas-1440x900.png) | [Home](home-1440x900.png) | [Guide](guide-1440x900.png) | [Search](search-1440x900.png) | [Studio](studio-search-1440x900.png) |

[Snapshot recovery](snapshot-retry-390x844.png) · [Unavailable continuation](continuation-unavailable-390x844.png) · [Mini genealogy phone](mini-genealogy-review-390x844.png) · [Mini genealogy desktop](mini-genealogy-review-1440x900.png)

## Observed

- The six browser walks confirmed one canvas, RTL and no horizontal overflow. They exercised guided map focus, the same step, camera and record-button focus on Back, action-gated journey playback, search alias and facet return, clearable guide continuation, a direct citation and the shared search in Studio’s published preview. The smallest Home canvas was 506 CSS px tall. The 390 × 844 viewport showed a 730 CSS px canvas. Sheet and controls occupy a portion of the canvas. The 320 px recapture shows the map action in the initial sheet and keeps the toolbar on one row.
- Phone and desktop recovery covered failed snapshot retrieval and retry, invalid and retired continuations, denied device storage, and searching with terrain responses temporarily held. The isolated mini genealogy opened 4 nodes and 3 locators and restored focus from the mock full-tree destination at both widths. [Browser receipt](results.json)
- The existing baseline harness still opens and returns from the Abu Bakr citation at desktop and phone widths. The offline Hejaz citation still hits the same missing JavaScript chunk in two warm attempts. This regression run preceded the last 320 px layout retest. [Regression receipt](regression.json)
- Production build and TypeScript passed. All 111 repository unit/integration tests passed on their normal fixtures. Data validation passed for v1–v6 and the packaged v1 dataset. The v7 decision model passed 14 cases. Scoped lint on `src`, the modified discovery test and `ux-03` passed. Repository-wide lint still fails on two pre-existing UX-01 unused-variable warnings. Physical phones, assistive technology, enlarged text, formal performance budgets, persisted curation, end-to-end v7 behavior and positive publication remain unverified.

## Reproduction

Node 26.13.1, Playwright 1.63.0, Chromium 151.0.7922.34 on Windows. Desktop used keyboard and pointer and normal motion. Smaller viewports used touch emulation with reduced motion. Baseline and after comparisons use the same packaged data. The browser test uses read-only GET requests limited to each loopback origin.

```powershell
$env:Path = (Resolve-Path '.tools/node-v26.13.1-win-x64').Path + ';' + $env:Path
$env:STUDIO_CHROMIUM = 'C:/Users/TUF/AppData/Local/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe'
npm.cmd run build
npm.cmd test
npm.cmd run validate:data
node --test 'docs/product-reimagining/ux-03/contract-review.test.mjs'
node node_modules/eslint/bin/eslint.js src tests/discovery.test.ts docs/product-reimagining/ux-03 --max-warnings=0
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4194
node 'docs/product-reimagining/ux-03/preview/serve.mjs' 4193
node 'docs/product-reimagining/ux-03/verify-current-contract.mjs' 'http://127.0.0.1:4194' '.tools/ux-03/implementation' 'http://127.0.0.1:4193'
node 'docs/product-reimagining/ux-02/baseline.mjs' 'http://127.0.0.1:4194' '.tools/ux-03/implementation-regression'
```

Run the two server commands in separate loopback processes. The approved T01 design artifacts and historical evidence remain available in the [T01 index](../INDEX.md).
