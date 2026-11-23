# Changelog

## Phase 02 — MapLibre foundation and dual basemap

- Open verified Natural Earth II terrain in the Arabic map workspace and switch to OpenStreetMap without moving the camera or selection.
- Copy WGS 84 coordinates, search approximate reference points locally, and recover from unavailable tile backgrounds.
- Stage the verified Phase 01 XYZ tiles with `npm run stage:terrain`.

## Phase 01 — Geospatial asset forensics and basemap proof

- Documented the approved Natural Earth II source, geographic bounds, and native resolution.
- Added a reproducible regional tile pipeline and local XYZ and PMTiles comparisons.
- Recorded the user-owned Git and GitHub workflow and the next-phase acceptance gate.

## Phase 00 — Repository initialization

- Established independent Node, npm, Next.js, React, TypeScript and Tailwind pins, with a reproducible lockfile.
- Added Arabic RTL map and administration shells, local font assets, errors-only feedback, and baseline checks.
- Documented the original asset, source discrepancy, architecture, and manual verification workflow.
