# Phase 03 verification

Verified 23 November 2026 using a disposable copy of the Studio. The strict install used Node 26.13.1 and npm 11.20.0. The lockfile SHA-256 was `6db72e0e5e1d552057167daa059b1eed4113630d9672ef437807458ee5e3f75c` before and after the install. The existing Studio servers held the original workspace's Windows SWC binary open. The clean install ran in the disposable copy, and the checked packages were restored to the working directory.

```powershell
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm run schema:generate
npm test
npm run validate:data
npm run stage:terrain
npm run lint
npm run typecheck
npm run build
```

All 18 tests passed. Validation verified schema version 1 and all 20 collections. Terrain staging independently verified 78 tile hashes. The fixture records matched the Phase 02 tiles, credit, camera bounds and zoom behavior. Historical test fixtures were synthetic.

| Verification | Observed result |
| --- | --- |
| Validation and export | Invalid IDs, geometry and dates, schema drift, duplicate relationships and broken references were rejected. Exports were deterministic across record reorderings. |
| Workspace persistence | Concurrent requests serialized, and a separate editor failed to acquire a held write lock. An interruption before pointer replacement preserved the active generation. Malformed workspace files returned an error. |
| Import and editing | Preview produced a diff and fingerprint. Applying a different payload or stale preview failed. An invalid batch produced no changes. Failed saves retained edits, and dirty navigation and unload were guarded. |
| Browser data flow | Same-origin save, publish and rollback returned 200 in the live development route. A stale save returned 409. An unrelated origin returned 403. Three committed generations were present on disk. |
| Read-only previews | Ordinary development and production returned 200 for the bundled published seed and 403 for draft reads and writes. Production remained read-only with the editor port variable set. |

## Chromium regression

Chromium 157.0.8103.80 and the existing Playwright 1.63.0 setup passed at 1440 × 900, 390 × 844 and 320 × 640. The Browser plugin was unavailable. The existing harness checked Arabic RTL, mobile touch and reduced-motion settings, keyboard navigation, attribution, retries, coordinate selection, and map-to-admin navigation. It verified that the map worker loaded and tested WebGL startup recovery by keyboard. The OpenStreetMap tile requests were intercepted with a local fixture.

```powershell
npm run dev:edit -- --port 3393
npm start -- --hostname 127.0.0.1 --port 3394
```

With those servers running, the [local editor instructions](security-and-deployment.md) describe how to exercise the data operations. In the same copy used for the build, run the map regression with the existing browser dependencies and Phase 01 proof tiles available.

```powershell
$env:STUDIO_PLAYWRIGHT = (Resolve-Path '.tools/phase-01-browser/node_modules/playwright').Path
$env:STUDIO_CHROMIUM = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node scripts/verify-shells.mjs http://127.0.0.1:3394 .tools/phase-03-browser
```

The screenshots and the data-flow result are under the working directory's ignored `.tools/phase-03-browser`. The data session will be connected to visible editor forms in Phase 04.
