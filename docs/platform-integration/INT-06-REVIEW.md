# INT-06 local verification and handoff

Suggested PR title **INT-06 · Connect shared events, places, and historical periods**

Atlas visitors can filter for events shared by all selected people and open separately cited roles. They can read related event links, visit a place with unknown coordinates, follow its event's dated region link, and return with the active calendar, year, mode, and keyboard focus. Admin editors manage a link in its originating Event form and review its own saved revision. Events and Places use the same history projections in Working, Saved Draft, and Published previews. [Phase brief](phases/phase-06.md) · [User guide](../phase-guide.md#int-06--explore-shared-events-and-review-links)

## Engineering verification

| Check | Observed result |
| --- | --- |
| Runtime | Node 26.13.1 and npm 11.20.0. A fresh strict lockfile install succeeded in the disposable Windows copy. |
| Application | 93 tests passed. Covered strict v1–v5 reads and exports, explicit upgrade, links and exact evidence, independent retirement, inclusive partial ranges, BH/AH, approximate calendar overlap, empty years, undated records, and deduplicated shared events. Pinned lint, typecheck, data validation, and production build passed. |
| Boundaries | The strict dependency check scanned 151 modules and reported zero violations. All eight boundary fixtures passed. The package audit reconciled all 11 Explorer inputs and 787 original intake keys. |
| Browser | Chromium 159.0.8154.58 passed the Atlas circuit and the three Places preview versions at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640. Checks included both calendars and timeline modes, keyboard return, reduced motion, touch emulation, WebGL-disabled text navigation, and 200% text at 320 px. |
| Production | Published requests returned 200. Draft, history, and write requests returned 403. Public assets passed the editorial command signature check, with Admin as the positive control. A fresh offline tab reopened comparison with the cached v1 seed. |
| Data isolation | 98 protected file digests matched, covering the packaged seed, the live workspace, Explorer inputs, dependency manifests, and the existing v1–v4 JSON schemas. |

## Admin capability receipts

| Capability | Verified result |
| --- | --- |
| Management | Created a link from the fictional Foundation record to the Expansion record. Opened both endpoints in preview and verified the public link in both directions, with the original direction identified. An automated check verified independent link retirement while retaining both events. |
| Validation | Self-links, missing endpoints, and duplicate directed pairs failed validation. The uncited link blocked publication. Approval of superseded revision 3 returned HTTP 409. |
| Evidence | Attached the synthetic section locator to the corrected link. Both event views showed it separately from the participant and place evidence. The Atlas circuit independently exposed `Participant 1` and `Participant 2`. |
| Review | Submitted and rejected uncited revision 3 with a reason. Corrected the wording and evidence and approved revision 6. |
| Preview | Working showed the unsaved correction on both endpoints. Saved Draft showed the prior wording. Published omitted the link until release. The Places editor opened the event and period associations in all three preview versions at all baseline widths. |
| Publication and recovery | Saved draft 5 reached publication 8 with link revision 6. Restore 9 returned the Atlas to the original v1 content while the v5 saved draft retained the corrected link. The complete browser run reported zero page errors. |

Screenshots under `.tools/int-06-evidence/browser-final` include `snapshot-390.png`, `progress-320-enlarged.png`, `admin-place-320.png`, `admin-working-incoming.png`, and `published-incoming.png`. The same directory includes the standard-width snapshots in both timeline modes. Exact revision and browser results are in `.tools/int-06-evidence/browser-final.log`.

The link review uses fictional Valley records in a disposable loopback workspace. The six historical pilot decisions still require owner review. Physical devices and spoken Arabic assistive technology were unavailable. The inherited seven-second throttled terrain target remains open. [Pilot decisions](INT-04-PILOT.md) · [Terrain measurements](INT-04-REVIEW.md#historical-release-and-coverage-limits)

## Reproduce locally

Use the pinned runtime. Prepare a disposable Windows copy named `studio-int06-<hex>` under the system temporary directory using the [copy procedure](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows). Copy the full packaged `data` directory into the new copy. The prepare command adds fictional records to the copy before any workspace exists. Start the editor from that copy and the production server from the normal packaged build. Set `STUDIO_CHROMIUM` to the executable and `STUDIO_PLAYWRIGHT` if the Playwright installation is outside the existing local harness.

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
node scripts/verify-event-place-history.mjs prepare <disposable-copy>
npm run dev:edit -- --port 62520
npm start -- --hostname 127.0.0.1 --port 62524
```

Run the browser checks from the Studio root.

```text
node scripts/verify-event-place-history.mjs verify http://127.0.0.1:62520 .tools/int-06-evidence/browser-final
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62524 .tools/int-06-evidence/production-final
node scripts/verify-character-comparison.mjs production http://127.0.0.1:62524 .tools/int-06-evidence/offline-final
```
