# INT-08 local verification and handoff

Suggested PR title **INT-08 · Unify Atlas search and revision-scoped discovery**

The Atlas searches Arabic and English terms across all published periods. Search includes unlocated places and uncertain or unknown dates. The optional year filter uses recorded and estimated overlaps. Record details preserve the selected year, map camera and filters. A separate action moves the timeline to a dated event. Stable links open records and their evidence, and return navigation restores the originating result or control. The existing record editors own the matched fields. [Phase brief](phases/phase-08.md) · [User guide](../phase-guide.md#int-08--search-historical-records-and-return-to-your-results)

## Engineering and browser verification

| Check | Observed result |
| --- | --- |
| Application | All 102 tests passed. The pinned lint, typecheck, v1–v6 validation, and production build passed. |
| Boundaries and inputs | The strict probe found zero violations in 159 modules. All eight boundary fixtures passed. The package audit reconciled 787 inputs from 11 Explorer sources. All 94 protected file hashes matched. |
| Atlas | Chromium 159.0.8154.58 verified the keyboard circuit at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640 in RTL. The 320 px run used 200% text, and the 390 px run disabled WebGL. The circuit checked event-year opt-in and Back, preserved camera and comparison roster, and restored focus to the event, family and search controls. |
| Admin | The same four widths verified that a Published match focuses the owning alias field. Working-preview coverage used the active unsaved form and compared visibility with Saved Draft and Published. |
| Production | Published reads returned 200. Draft, history and write requests returned 403. The public bundle passed the editor-command signature check, with Admin as a positive control. In a fresh offline tab, Arabic-first discovery searched the cached published snapshot. |
| Cold Atlas | Three throttled 390 px runs measured 8.43–9.17 seconds to terrain, with an 8.76-second median and the same eight tiles and 464,870-byte terrain payload. The recorded prior medians were 7.51 and 8.26 seconds. The inherited seven-second target remains open. Cold search reached its first result in a 1.65-second median after terrain readiness. [Prior measurements](INT-04-REVIEW.md) |

The final layout and keyboard captures are in `.tools/int-08-evidence/navigation`. The disposable editorial captures `admin-working.png` and `atlas-unlocated-evidence.png` are in `.tools/int-08-evidence/browser-final`. The navigation run reported zero uncaught page errors. Physical devices and spoken Arabic assistive technology were unavailable. The historical pilot decisions and Wave 3 journey mappings retain their separate review gates. [Program risks](RISK_REGISTER.md)

## Editorial rehearsal

The disposable Valley fixture uses an unlocated place and a fictional alias. The public and Admin experiences derive results from the same search projection. The public reader supplies its published snapshot, and each Admin mode supplies the corresponding revision. [Editorial requirements](EDITORIAL_INTEGRATION.md)

| Capability | Observed result |
| --- | --- |
| Management | Created the alias in Locations. Selecting its Working search result focused the exact alias field and retained the unsaved correction. |
| Validation | The unsupported alias blocked publication. A stale approval request for the rejected record revision returned 409. |
| Evidence | Attached the exact locator `INT-08 fictional place alias, section 8`. It appeared in Admin's match evidence, in the public place and at its direct citation address. The place remained unlocated. |
| Review | Submitted and rejected alias revision 6, then approved corrected revision 9. |
| Preview | Working displayed the unsaved corrected term. Saved Draft and Published omitted it before save, and the Atlas omitted it before publication. |
| Publication and recovery | Saved draft 8 reached publication 11. Restore 12 recovered the same public dataset as revision 4 and retained saved draft 8. The restored Atlas excluded the alias and sent its former citation link to the available directory with a status message. |

## Reproduce locally

Use Node 26.13.1 and npm 11.20.0. Follow the [disposable-copy procedure](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows) with a directory named `studio-int08-<hex>` under the system temporary directory and copy the complete packaged `data` directory. The preparation command seeds fictional content and reviews a synthetic family claim in that copy. Run the editing server from the disposable copy. Use the packaged production build for the read-only and offline checks.

```text
npm ci --strict-peer-deps --prefer-offline --no-fund --no-audit
npm run lint
npm run typecheck
npm test
npm run validate:data
npm run build
node docs/platform-integration/verification/check-boundaries.cjs --strict
node --test docs/platform-integration/verification/check-boundaries.test.cjs
node docs/platform-integration/verification/check-package.cjs
node scripts/verify-atlas-discovery.mjs prepare <disposable-copy>
npm run dev:edit -- --port 62540
npm start -- --hostname 127.0.0.1 --port 62544
```

Set `STUDIO_CHROMIUM` to the browser executable. Set `STUDIO_PLAYWRIGHT` if Playwright is installed outside the local harness. Run the browser checks from the Studio root.

```text
node scripts/verify-atlas-discovery.mjs verify http://127.0.0.1:62540 .tools/int-08-evidence/browser-final
node scripts/verify-atlas-discovery.mjs navigation http://127.0.0.1:62540 .tools/int-08-evidence/navigation
node scripts/verify-atlas-discovery.mjs offline http://127.0.0.1:62544 .tools/int-08-evidence/offline
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62544 .tools/int-08-evidence/production
node scripts/verify-atlas-discovery.mjs cold http://127.0.0.1:62544 .tools/int-08-evidence/performance
```
