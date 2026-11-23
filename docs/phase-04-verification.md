# Phase 04 verification

Verified on 23 November 2026.

The verification flow opens the Arabic admin workspace, edits an existing basemap label, checks local draft persistence, publishes the reviewed draft, and opens the public map on the published labels. The production build exercises an in-memory proposal and a validated JSON download.

## Build and data checks

The disposable QA copy used Node 26.13.1 and npm 11.20.0. The strict install preserved package-lock.json SHA-256 `6db72e0e5e1d552057167daa059b1eed4113630d9672ef437807458ee5e3f75c`.

```powershell
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm test
npm run validate:data
npm run stage:terrain
npm run lint
npm run typecheck
npm run build
```

The 18 tests passed. The data check verified schema version 1 and all 20 canonical collections. Terrain staging verified 78 hashes. The nested QA copy produced a Next.js workspace-root notice and the strict install repeated the existing ESLint maintenance warning.

## Chromium workflow

The Browser plugin was unavailable, so verification used the existing Playwright setup and Chromium. Use an isolated workspace for the local server because the admin harness saves and publishes test labels.

```powershell
# Start each server in a separate shell in the isolated copy.
npm run dev:edit -- --port 3393
npm start -- --hostname 127.0.0.1 --port 3394

# From the QA copy under .tools/phase-04-qa, point to the existing Playwright installation.
$env:STUDIO_PLAYWRIGHT = (Resolve-Path '../phase-01-browser/node_modules/playwright').Path
$env:STUDIO_CHROMIUM = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node scripts/verify-admin.mjs http://127.0.0.1:3393 http://127.0.0.1:3394 ../phase-04-browser
node scripts/verify-shells.mjs http://127.0.0.1:3394 ../phase-04-browser
```

The initial screenshots exposed clipped attribution and stacked mobile commands. The final layout compacts the toolbar at 390 px and 320 px, and the browser harness checks that attribution fits inside the first viewport. The text preview sliders use explicit labels after the keyboard check exposed an implicit-label association with the displayed value. Historical terrain uses the verified local tiles. The map regression intercepts OpenStreetMap tiles to exercise successful responses and outages without making live service requests.

| Verification | Result |
| --- | --- |
| Desktop workspace | Chromium 157.0.8103.80 rendered one map. At 1440 × 900 the default canvas occupied 79% of the viewport area below the masthead. Opening both panels preserved the camera and marker. Keyboard undo and redo restored the temporary marker. |
| Label editing | Required Arabic and optional English fields were validated. Browser Back and a canceled discard kept the input. A failed save left the stored revision intact. A competing edit was detected and reviewed, and reapplying the Arabic change preserved the other tab’s English change. |
| Local draft and publication | The saved draft survived reload. Favorites, recent edits, and the draft filter located the record. Draft and published previews showed their respective names. Publication showed both updated labels on the public map. The browser test compared attribution, tile settings, geometry, and the other collections before and after publication. |
| Production proposal | The desktop and both touch-emulated viewports opened empty collections, edited an in-memory proposal, and downloaded validated JSON. The deployed data stayed on the bundled publication and the browser issued zero write requests. Geolocation was denied in Chromium, and the workspace made zero geolocation calls. |
| RTL and map regression | 1440 × 900, 390 × 844, and 320 × 640 passed route navigation, map source switching, selection, attribution, worker loading, and WebGL failure recovery. Mobile Escape returned focus to the sheet trigger, and the reduced-motion checks passed. Both Chromium scripts exited successfully. |

Screenshots in the ignored `.tools/phase-04-browser` directory include `desktop-map.png`, `desktop-editor.png`, `desktop-conflict.png`, and `proposal-390.png`. Mobile verification used touch emulation.

## Save control and hydration follow-up

The browser harness adds `mdl-js` to the document before hydration to reproduce the reported root-class difference. The local editor hydrated, enabled **حفظ المسودة** after an edit, and persisted the draft. In production at all three viewports, the form and review panel showed the disabled save button with local editing guidance. The direct JSON download and the Exports panel produced identical files, and production made zero write requests. Chromium reported no hydration errors. Lint, all 18 tests, data validation, typecheck, and the production build passed.

The live development smoke check used Webpack after the parallel Turbopack sessions repeatedly refreshed the page. At port 3393, Chromium confirmed that editing an Arabic label enabled Save on `127.0.0.1`. Opening the same port via `localhost` showed the preview guidance and download. Screenshots are in `.tools/phase-04-save-followup`.
