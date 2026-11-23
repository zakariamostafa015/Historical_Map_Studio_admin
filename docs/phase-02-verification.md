# Phase 02 verification

## Setup and reproducibility

The strict install used Node 26.13.1 and npm 11.20.0. The lockfile SHA-256 was `45f1ff568c4a528d5f253312a31aefd6314a4b9c87d79da30cf6c84ead4133b9` before and after installation. Staging validated all 78 Natural Earth II XYZ tiles against the Phase 01 manifest. The staged worker matched the file shipped with MapLibre 6.18.0 byte for byte.

```powershell
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm run stage:terrain
npm test
npm run validate:data
npm run lint
npm run typecheck
npm run build
npm start -- --hostname 127.0.0.1 --port 3392
```

With the production server running, reuse the Playwright 1.63.0 installation from the [Phase 01 pipeline](geospatial-pipeline.md).

```powershell
$env:STUDIO_PLAYWRIGHT = (Resolve-Path '.tools/phase-01-browser/node_modules/playwright').Path
$env:STUDIO_CHROMIUM = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node scripts/verify-shells.mjs http://127.0.0.1:3392 .tools/phase-02-browser
```

## Browser checks

| Chromium 157.0.8103.80 | Coverage |
| --- | --- |
| 1440 × 900 | Keyboard navigation and rotation, click-to-copy and clipboard contents, three switch cycles at camera zoom 12 or higher, historical overzoom notice, HTTP 404, superseded requests, simulated reference outage, search during outage, retry, and admin navigation. |
| 390 × 844 and 320 × 640 | Touch zoom and selection, reduced motion, Arabic RTL layout, both modes, visible reference attribution, search, regional reset, and navigation. |
| WebGL failure probe | Blocked context creation rendered the Arabic fallback. Restoring context creation and pressing Enter on retry loaded the terrain. |

The automated runs intercept OpenStreetMap with a local tile fixture. The test checks the versioned worker URL, app console health, and camera center, zoom, bearing, map frame geometry, and selected marker transform across switches. A separate fresh `/admin` tab made no map requests. No automated browser check requested the master TIFF or PMTiles archive. [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)

In the interactive production check, Natural Earth II and live OpenStreetMap rendered at center `[43.000000, 25.820687]`, zoom `3.5957255684330756`, and bearing `0`. The frame stayed fixed during the switch. The Alexandria and Jeddah coastline areas showed consistent regional placement at the available resolution. The rebuilt app logged no warnings or errors during that check. Phase 01 separately measured registration of the historical tiles against their source image. [Phase 01 alignment evidence](evidence/phase-01/tile-manifest.json)

The browser command saves desktop and mobile map screenshots and `1440-background-unavailable.png` under `.tools/phase-02-browser/`. That directory is local QA output.

## Limits

Natural Earth II reaches its useful regional detail at camera zoom 5. Higher zooms reuse the z6 tiles. The seven fallback search points are approximate raster alignment controls. The open workspace can use search and coordinate tools during a tile outage. Opening the workspace itself still requires the application assets to be available.
