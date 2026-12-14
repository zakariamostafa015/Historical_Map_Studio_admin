# INT-07 local verification and handoff

Suggested PR title **INT-07 · Review and play cited events at documented journey stops**

The v6 snapshot adds `route-stop-event-links`. Routes owns the association, and Events links back to its editor. Atlas and Admin expose the event, source date and exact association locator at the same stop step. A documented stop at the far end of an undrawn gap can show its event as text. The fixture uses an existing event and retains independent journeys for both travelers. [Phase brief](phases/phase-07.md) · [User guide](../phase-guide.md#int-07--read-and-review-events-at-journey-stops) · [Data contract](../data-contracts.md#version-6-journey-stop-event-associations)

## Engineering verification

| Check | Observed result |
| --- | --- |
| Runtime and application | Pinned Node 26.13.1 and npm 11.20.0. Strict lockfile install in the disposable Windows copy, 98 application tests, lint, typecheck, v1–v6 data validation and the production build passed. |
| Boundaries and inputs | The strict dependency probe scanned 153 modules with zero violations and eight passing fixtures. The package audit reconciled 787 intake rows against 11 Explorer sources. Matched 99 protected paths and SHA-256 digests across the seed, live workspace, Explorer inputs, dependency manifests and v1–v5 schemas. |
| Browser | Chromium 159.0.8154.58 covered the Atlas story and Admin Event-to-owner navigation at 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640. The Atlas checks included a WebGL-disabled pass, reflow at 200% text, two simultaneous progressive markers, static reduced-motion steps, and keyboard focus return. The packaged journey regression covered both motion preferences at all four widths, including pause, calendar/year changes, follow suspension and stops-only fitting. |
| Production | Published HTTP reads returned 200. Draft, history and write requests returned 403. Public assets passed the editorial signature check with Admin as the positive control. A fresh offline tab reopened character comparison against the cached v1 seed. |

Screenshots in `.tools/int-07-evidence/browser-final` include `atlas-320.png`, `atlas-390.png`, `atlas-progressive.png` and `admin-working.png`. The Event-to-owner screenshots are in `.tools/int-07-evidence/browser-owners`. The browser logs record the revision IDs and zero uncaught page errors.

## Evidence and recovery

| Capability | Disposable Valley result |
| --- | --- |
| Management | Created the link to the fictional narrator’s named stop and selected the existing Foundation record. Automated coverage verifies the reviewed retirement while retaining the original event and journey-level links. |
| Validation | Tests cover a duplicate route/event pair, missing event, wrong route occurrence, incompatible source years, and replacement of a forked waypoint. The release held the uncited claim, and stale approval of revision 3 returned HTTP 409. |
| Evidence | The independent locator `INT-07 fictional journey stop, section 7` appears in the same story step in Working and in the released Atlas. The event retained its recorded approximate year range. |
| Review | Submitted and rejected the uncited association at revision 3. Added the locator and approved the corrected revision 6. |
| Preview | Working displayed the unsaved correction. Saved Draft and Published omitted the stop card before save and publication. |
| Publication and recovery | Saved draft 5 reached publication 8. Restore 9 returned the same public v1 content and retained saved v6 draft 5. The public story was checked again after restore. |

The [two Hijrah candidate mappings](INT-07-JOURNEY-PARITY.md) remain pending for Wave 3. The genealogy pilot and the inherited seven-second terrain target are separate open items. Physical devices and spoken Arabic assistive technology were unavailable. [Program risks](RISK_REGISTER.md)

## Reproduce locally

Use Node 26.13.1 and npm 11.20.0. Follow the [disposable-copy procedure](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows) with a directory named `studio-int07-<hex>` under the system temporary directory and copy the full packaged `data` directory. The prepare command validates and seeds fictional records in that copy before any workspace exists. Set `STUDIO_CHROMIUM` to the browser executable and `STUDIO_PLAYWRIGHT` if using a Playwright install outside the local harness. Run the editing server from the disposable copy and the production server from the packaged build.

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
node scripts/verify-journey-stop-events.mjs prepare <disposable-copy>
npm run dev:edit -- --port 62530
npm start -- --hostname 127.0.0.1 --port 62534
```

Run the browser checks from the Studio root.

```text
node scripts/verify-journey-stop-events.mjs verify http://127.0.0.1:62530 .tools/int-07-evidence/browser-final
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62534 .tools/int-07-evidence/production
node scripts/verify-character-comparison.mjs production http://127.0.0.1:62534 .tools/int-07-evidence/offline
node scripts/verify-journeys.mjs http://127.0.0.1:62534 --seed
```
