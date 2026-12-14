# INT-05 local verification and handoff

Suggested PR title **INT-05 · Compare historical characters in the Atlas and Admin**

The Atlas compares two to four people from the published snapshot. Open comparison from atlas discovery, a profile or a family record. The shareable address carries the roster in order. Event and place rows retain each participant’s role, dates, uncertainty and evidence. Journeys remain attributable to individual travelers and shared sections come from recorded shared legs. Nearest common ancestors retain their documented paths and ties. [Phase brief](phases/phase-05.md) · [User guide](../phase-guide.md#int-05--compare-historical-characters)

Characters, Events and Routes share the same comparison presentation with Working, Saved Draft and Published inputs. Each correction uses its owning Admin form and existing revision-bound workflow. INT-05 uses the existing v1–v4 data contracts. The Asmāʾ pilot still needs the owner’s six identity and evidence decisions before any historical apply. [Pilot decisions](INT-04-PILOT.md)

## Engineering verification

| Check | Observed result |
| --- | --- |
| Pinned environment | Node 26.13.1 and npm 11.20.0. Strict install succeeded in a disposable Windows copy. |
| Application | Lint, typecheck, data validation, production build and 88 tests passed. Regression cases cover ordered roster resolution, invalid and missing IDs, independent roles and journeys, shared legs, undated and unlocated places, v1–v4 reads, tied ancestry and input-order determinism. |
| Boundaries | The strict dependency probe found zero violations across 148 modules and all eight boundary cases passed. The package audit reconciled all 11 Explorer inputs and 787 intake keys. |
| Browser | Chromium 159.0.8154.58 passed 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640 on both surfaces. Checks covered keyboard focus return, touch emulation, reduced motion, 200% text at 320 px, the text comparison with WebGL disabled and roster retention when switching timeline modes. No page errors were recorded in the full rehearsal. |
| Production | A fresh offline tab reopened a comparison against the cached packaged v1 snapshot. Published reads returned 200. Draft, history and write requests returned 403. The inspected Atlas assets contained no editorial command signatures. Admin supplied the positive control. |
| Data isolation | All 100 protected paths and SHA-256 hashes matched, including the live workspace, Studio seed, Explorer inputs, schema files and dependency pins. |

## Admin capability receipts

| Capability | Verified receipt |
| --- | --- |
| Management | Opened the narrator’s exact participant record from comparison and edited the role through Events. The Characters and Routes editors also opened their comparison previews. |
| Validation | The uncited change surfaced the claim evidence blocker and could not publish. A stale approval for rejected role revision 2 returned 409 after the correction was saved. |
| Evidence | The shared public event displayed separate locators for each role. Replacing one role’s citation displayed its new locator in the working preview and in the released comparison. |
| Review | Saved and submitted the provisional role, rejected it with a reason, then corrected, submitted and approved role revision 5. |
| Preview | Working reflected the unsaved correction. Saved Draft retained the provisional role and Published retained the original role until release. The roster survived snapshot switches in each owning editor. |
| Publication and recovery | Saved draft 4 reached publication 7. Restore 8 returned the original public role and citation while draft 4 retained corrected role revision 5. The full check ran against fictional records in a disposable loopback workspace. |

Physical phones and spoken Arabic assistive technology remain unverified. The inherited 7 s throttled terrain target remains open. [INT-04 performance record](INT-04-REVIEW.md#historical-release-and-coverage-limits)

Local evidence under `.tools/int-05-evidence` includes `editor-verified/comparison-1440.png`, `editor-verified/comparison-320-enlarged.png`, `editor-verified/admin-working.png`, `editor-verified/published-corrected.png`, `surfaces/admin-comparison-390.png` and `offline/comparison-offline.png`.

## Reproduce locally

Use the pinned runtime and prepare a disposable copy named `studio-int05-<hex>` with the [Windows copy procedure](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows). Copy the standard packaged data into its data directory. Run the prepare command from the Studio root. It adds the fictional Valley fixture only to the new copy. Start `dev:edit` from that copy and start the production build from the normal packaged seed.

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
node scripts/verify-character-comparison.mjs prepare <disposable-copy>
npm run dev:edit -- --port 62516
npm start -- --hostname 127.0.0.1 --port 62518
```

Run the browser checks from the Studio root with `STUDIO_CHROMIUM` set to Chromium and `STUDIO_PLAYWRIGHT` set if Playwright is outside the existing local harness.

```text
node scripts/verify-character-comparison.mjs verify http://127.0.0.1:62516 .tools/int-05-evidence/editor-verified
node scripts/verify-character-comparison.mjs surfaces http://127.0.0.1:62516 .tools/int-05-evidence/surfaces
node scripts/verify-character-comparison.mjs production http://127.0.0.1:62518 .tools/int-05-evidence/offline
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62518 .tools/int-05-evidence/production
```
