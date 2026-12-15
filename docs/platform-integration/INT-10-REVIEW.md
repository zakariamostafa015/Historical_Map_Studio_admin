# INT-10 · Admin extraction readiness

**Ready for Manual PR · 2026-12-15.**

Suggested PR title **INT-10 · Verify independent Admin and Atlas composition**.

The Regions editor loads historical drafts through `StudioEditorPort.readDraftRevision`. The ordinary Admin adapter still uses `GET /api/studio-data?snapshot=draft&revision=<revision>`. An editor-port fixture executes workspace commands directly against a fresh generation store. The separate Atlas fixture receives a published revision and dataset through `PublishedReader`. The browser blocks Studio data HTTP calls in both fixture pages, and only the Admin page receives the command bridge. [Composition audit and cutover rehearsal](ADMIN_EXTRACTION.md#int-10-ownership-audit)

## Editorial rehearsal

The normal loopback adapter and the alternate port produced matching command sequences, revision numbers and content fingerprints. Both preserved the region's evidence locator and rejected an invalid citation and unapproved publication with `422`. A stale workspace edit and stale record approval returned `409`.

| Capability | Observed result in both runs |
| --- | --- |
| Management and evidence | Edited a disposable copy of the cited Hijaz record. The evidence picker showed its existing locator. Historical preview reopened the first saved draft at revision 1 after the correction. |
| Review and validation | Submitted and rejected the first edit at workspace revision 3. Corrected record revision 5 received exact-revision approval at workspace revision 6. |
| Preview | Working search found the unsaved correction. Saved Draft, Published, and the public Atlas showed the earlier state at that point. |
| Publication and recovery | Publication 7 exposed the reviewed region. Public restore 8 matched the original canonical content digest and retained the saved draft bytes. Draft restore 9 recovered the first draft's content while publication 8 stayed active. Restored records receive new revision metadata. |

The isolated browser made zero Studio data HTTP requests and reported zero uncaught page errors. Its Atlas reader received only the revision and dataset for publications 0, 7 and 8. Both rehearsals captured Working preview, historical draft read, Atlas before and after publication, and draft restore screenshots.

## Production verification

The warm production build took 23.29 seconds with Node 26.13.1 and npm 11.20.0. Chromium 159.0.8154.58 opened the Atlas, Asmāʾ's profile, lazy directory and journey panels, and the Admin Regions editor. The Atlas client manifest and loaded scripts passed the editor module and command checks. The Admin assets supplied the positive controls for commands and the route-specific stylesheet. The production endpoint returned `200` for published reads and `403` for draft, historical draft and write requests.

| Loaded asset type | Atlas total | Admin total | Shared bytes |
| --- | ---: | ---: | ---: |
| JavaScript | 1,916,383 B | 2,045,713 B | 1,757,184 B |
| CSS | 116,550 B | 131,934 B | 116,550 B |
| Arabic fonts | 148,312 B | 148,312 B | 148,312 B |
| MapLibre worker | 519,547 B | 519,547 B | 519,547 B |

The table counts decoded, deduplicated asset bodies for the exercised navigation. The two routes also use the same Natural Earth attribution link. Both passed RTL, keyboard skip focus, reduced motion and horizontal reflow checks at 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640. The production offline worker was served with the expected scope header, and a fresh offline tab searched the cached publication.

Three throttled cold Atlas runs measured an 8.46 s median to terrain versus 8.76 s in INT-08. The terrain payload was 464,870 B across eight tiles. Median first search took 1.29 s after terrain readiness. The seven-second terrain target remains open. Physical devices, spoken Arabic assistive technology and deployment to another origin remain unverified.

All 108 application tests, lint, typecheck, v1–v6 validation and the package audit passed. The strict probe scanned 161 modules with zero findings and passed all ten fixtures. SHA-256 checks matched 100 protected paths covering the live workspace, packaged seed, Explorer inputs, basemap configuration and dependency pins.

## Reproduce

Use Node 26.13.1 and npm 11.20.0. Follow the [disposable-copy guide](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows), copy the complete packaged `data` directory, and use a fresh `studio-int10-<32 lowercase hex characters>` under the system temporary directory. Install the pinned dependencies in the copy and build there to stage both workers. From the Studio root, compile the test fixtures with `npm test` and set `STUDIO_CHROMIUM` and `STUDIO_PLAYWRIGHT` as described in the guide.

```text
npm test
npm run lint
npm run typecheck
npm run validate:data
node docs/platform-integration/verification/check-boundaries.cjs --strict
node --test docs/platform-integration/verification/check-boundaries.test.cjs
node docs/platform-integration/verification/check-package.cjs
node scripts/verify-admin-extraction.mjs editor <disposable-copy> .tools/int-10-evidence/editor 62571
node scripts/verify-admin-extraction.mjs isolated <disposable-copy> .tools/int-10-evidence/isolated 62573
```

Run `npm run build` and `npm start -- --hostname 127.0.0.1 --port 62572` in the disposable copy. Run the production command from the copy so it reads the matching manifest. Run the offline and cold commands from the Studio root.

```text
node <Studio-root>/scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62572 <evidence-path>/production
node scripts/verify-atlas-discovery.mjs offline http://127.0.0.1:62572 .tools/int-10-evidence/offline
node scripts/verify-atlas-discovery.mjs cold http://127.0.0.1:62572 .tools/int-10-evidence/performance
```

The evidence directory holds command logs, route-by-route asset sizes and screenshots. The historical pilot review retains the six pending decisions recorded in its local manifest. [Pilot review](INT-09-PILOT-RELEASE.md)
