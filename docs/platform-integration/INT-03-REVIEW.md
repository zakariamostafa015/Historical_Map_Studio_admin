# INT-03 local verification and handoff

Suggested PR title **INT-03 · Add rich biographies and published character profiles**

The atlas opens a character by Arabic or English name, alias, linked record or a stable `/#character=<id>` address. The profile reads the published snapshot and shares its renderer with the editor preview. Character records can carry structured Arabic and English biographies and separately cited birth and death dates in v3. Studio reads the existing v1 and v2 contracts and upgrades a saved draft only after an explicit preview and apply. [Phase specification](phases/phase-03.md) · [User workflow](../phase-guide.md#int-03--edit-and-read-character-profiles)

## Automated and production verification

| Check | Observed result |
| --- | --- |
| Pinned application gates | Node 26.13.1 and npm 11.20.0. Strict clean install in a disposable copy, lint, typecheck, 80 application tests, v1/v2/v3 contract validation and production build passed. |
| Contracts and editorial rules | Tests exercised strict older formats, v3 round trip, cited dates, exact glyph and marker placement, safe rendering, unsafe links, dangling citations, evidence replacement, stale import and review targets, and mixed-version publication and restore. |
| Explorer compatibility | Two read-only reports were byte-identical. All 95 biographies and all 201 node paths, source IDs and locators matched INT-02. The catalog entries remain pending until claim-specific citations and identities are reviewed. |
| Production boundary | The strict import probe found zero violations across 142 modules. Eight probe fixtures passed. The production check found zero inspected editorial command signatures across 21 public JS assets and found them in Admin as a positive control. Published access returned 200 and draft, history and write checks returned 403. |
| Production offline | Chromium 159.0.8154.58 reopened a packaged v1 character with its deep link in a new offline tab after the normal atlas preparation. |
| Isolation | All 98 protected file digests and paths matched, covering the bundled Studio data, live workspace, sibling Explorer inputs, dependency manifests and the original v1/v2 JSON schemas. Synthetic writes ran only in the disposable editor. |

## Browser verification and acceptance

Chromium 159.0.8154.58 passed at 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640 in Arabic RTL. The public tests used keyboard and touch emulation, reduced motion, a text enlargement check at 320 px, and a disabled-WebGL context. The fixture opened by Arabic alias and by direct link. Closing evidence returned focus to its marker. Closing the profile kept the search and focused the initiating result. An unknown character link returned to the directory with a status message. The browser run recorded zero page errors.

| Admin capability | Verified receipt |
| --- | --- |
| Management | Opened an unlocated synthetic character by alias, created and corrected a structured paragraph, and reopened the stored record across the four widths. |
| Validation | The v3 preview reported zero record changes before apply. The test suite rejected unsafe links, missing references and approval of an uncited assertion. A browser attempt to approve the stale record revision returned 409. |
| Evidence | The editor inserted a citation at the cursor and the public disclosure displayed the exact claim and locator. Accessibility snapshots preserve their reading order. Domain tests verified selective relinking to a replacement citation. |
| Review | Submitted the first saved record and rejected it with a reason. The corrected record was approved at record revision 6. |
| Preview | Compared Working, Saved Draft and Published before and after saving. The published preview and atlas continued to show the original plain biography until release. |
| Publication and recovery | Publication 8 exposed the v3 rich biography. Restore 9 returned the atlas to the original v1 profile while saved draft 5 retained the v3 edit. |

Physical phones and manual spoken Arabic screen-reader output remain unverified. The browser receipts use synthetic evidence and leave historical eligibility pending. Example evidence includes `browser/profile-evidence-390.png`, `browser/editor-320.png`, `browser/profile-320-enlarged.png`, `browser/evidence-aria-390.txt`, and `offline/offline-profile.png`.

## Reproduce locally

Use the pinned runtime from the Studio root. Run the installation and writable browser workflow in a fresh temporary copy named `studio-int03-<hex>`. The fixture command checks the directory and requires a fresh workspace. [Disposable workspace setup](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows)

```text
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm run lint
npm test
npm run validate:data
npm run typecheck
npm run build
node docs/platform-integration/verification/check-boundaries.cjs --strict
node --test docs/platform-integration/verification/check-boundaries.test.cjs
node docs/platform-integration/verification/check-package.cjs
node .tools/tests/scripts/rehearse-integration.js "../Islamic History" --biographies
```

Run `node scripts/verify-character-profiles.mjs prepare <disposable-copy>` from the Studio root. Start `npm run dev:edit -- --port 62503` in the copy and use `npm start -- --hostname 127.0.0.1 --port 62504` for the production build with the packaged seed. Set `STUDIO_PLAYWRIGHT` and `STUDIO_CHROMIUM` to the installed Playwright package and Chromium binary.

```text
node scripts/verify-character-profiles.mjs verify http://127.0.0.1:62503 .tools/int-03-evidence/browser
node scripts/verify-character-profiles.mjs offline http://127.0.0.1:62504 .tools/int-03-evidence/offline
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62504 .tools/int-03-evidence/production
```

Stage the INT-03 source changes, the v3 JSON contract, the browser and domain verification files, and the updated phase documentation. Local screenshots, browser receipts, rehearsals and logs are under `.tools/int-03-evidence`. Historical genealogy and catalog eligibility retain their separate phase gates.
