# Phase 08 verification

Verified on 29 November 2026 with Node 26.13.1, npm 11.20.0, Playwright 1.63.0, and Chromium 157.0.8103.80.

## Automated checks

| Check | Result |
| --- | --- |
| `npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit` | Passed in a disposable copy. The lockfile SHA-256 stayed `6db72e0e5e1d552057167daa059b1eed4113630d9672ef437807458ee5e3f75c`. |
| `npm run schema:generate`, `npm run validate:data` | Passed. The generated version 1 schema matches all 20 canonical collections. |
| `npm test` | 47 passed. Coverage includes the imported Valley fixture, date and relationship validation, legacy text, unsafe links, evidence replacement, publication, rollback, and deterministic export. |
| `npm run lint`, `npm run typecheck` | Passed. |
| `npm run stage:terrain` | 78 Natural Earth II tiles matched the existing manifest in a disposable copy. |
| `npm run build` | Passed using the standard Turbopack production build. |

The initial clean install hit a Windows file lock held by the running editor. The clean install completed in a temporary directory. Missing local dependency files were restored from that install, and the locked binary’s hash matched the clean copy. The running editor was left active.

## Browser checks

The Browser plugin was unavailable. `node scripts/verify-history-workbench.mjs $scenarioCopy` drove Chromium via Playwright on a disposable loopback editor. The recorded viewports were 1440 × 900, 390 × 844, and 320 × 640. The [scenario guide](../QA_HISTORICAL_SCENARIO.md) documents how to reproduce the run.

- The desktop editor saved a temporary undated event. Missing claim citations blocked publication. After deleting that temporary event, the editor published the two Valley events.
- All three public viewports showed a single shared Foundation entry, two participants, two sites, their claim locators, and the formatted narrative. The Expansion event exposed its disputed date and an unlocated site without a map-focus action. The linked periods displayed **اسم ثاني** at 6 AH and **اسم ثالث** at 61 AH, each with its own event link.
- Keyboard navigation opened details, moved focus to the heading, and restored focus to the browse button. Narrow viewports exercised touch layout and draft editing. The public records stayed unchanged while the character edits remained in the saved draft.
- The citation workbench published a changed summary locator through an explicit replacement. The original citation kept its locator, and publication rollback kept the replacement in the saved draft.
- The run checked reduced motion, map raster readiness, no horizontal page overflow, and no framework overlay. The only console warning was the Next.js development preload for its unused global error stylesheet. Screenshots are written to the disposable copy’s `qa-output` directory.
- A separate Chromium smoke test on the `npm start` build rendered the terrain and both empty directories. The deployed snapshot API was read-only and returned HTTP 403 for a draft request.

## Data isolation

Both region period IDs and their alternate-name ranges are present in the fictional fixture. The canonical seed contains zero characters and zero events. The test source, relationships, dates, and geometry are labeled as fictional. SHA-256 manifests for all 33 files in the original local workspace matched before and after verification.
