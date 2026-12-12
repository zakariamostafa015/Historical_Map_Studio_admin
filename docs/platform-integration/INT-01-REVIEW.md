# INT-01 verification and local handoff

**Ready for Manual PR · 2026-12-12.** Suggested title **INT-01 · Isolate public atlas reads and Admin previews**.

## Changes for review

- The atlas uses a published-only reader. The client checks the snapshot kind and exposes the dataset and published revision. The existing GET and offline worker cache key serve the packaged snapshot in production and the workspace publication on the configured loopback editor. Local journey demonstration is enabled from the loopback origin configuration.
- Admin receives the existing editor through an injected port. Working can show edits in progress. Saved displays the server-confirmed draft, including while a save is pending. Published uses the publication independently. Shared map views take data and callbacks, and each surface owns its navigation and panel loading.
- This is an architecture phase. The existing region editor and journey preview provide the management, validation, evidence, review, preview and publication regression evidence. Historical eligibility, pilot identities and claim decisions remain open in their assigned phases. [Phase specification](phases/phase-01.md) · [Risk register](RISK_REGISTER.md)

## Verification results

| Check | Observed result |
| --- | --- |
| Dependency rules | Strict probe scanned 134 modules and reported zero direct findings, zero forbidden route chains and zero forbidden domain chains. All eight probe fixtures passed. The earlier baseline recorded eight findings across 124 modules. |
| Production assets and API | The atlas client-reference manifest and 20 loaded atlas JavaScript assets were clear of the inspected editorial dependencies and command signatures. The Admin positive control found all three signatures in its loaded assets. Both browser flows used the published GET. The deployed handler returned 200 for the published snapshot and 403 for draft reads, revision history and writes. |
| Editorial workflow | In a fresh loopback copy, park a synthetic note on the existing Hijaz region, recover the form and save draft 1. A stale workspace save and a stale review target both returned 409. Admin approved region revision 2 at workspace revision 3. The atlas showed the original note until publication 4, then showed the revised note after refresh. The production atlas keyboard check returned focus to the originating region choice. |
| Map and journey | Chromium 159.0.8154.58 passed at 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640. Evidence includes RTL, keyboard and touch emulation, camera and selection across basemap switches, journey playback with and without reduced motion, the 5,000-point coincident chooser and offline reopening. The local editor played the fixture journey in Working, Saved and Published and reset the temporary playback switch on reload. The configured loopback atlas kept its demo switch and used only the published GET. |
| Application gates | Node 26.13.1 and npm 11.20.0. Fresh pinned install in the loopback copy passed. Lint, typecheck, all 71 application tests, validation of schema v1 and 21 collections, and the Next.js production build passed. The application tests include isolated shell mounts with fake ports and published reader contract tests. |
| Protected files | SHA-256 digests matched for 226 protected files, covering the bundled data, live workspace, schema, dependency pins, basemap configuration and renderer, and Explorer source and pinned manifests. All browser writes targeted the disposable copy. |

## Reproduce and review evidence

From Studio with the pinned runtime, run:

```text
npm run lint
npm test
npm run validate:data
npm run typecheck
npm run build
node docs/platform-integration/verification/check-boundaries.cjs --strict
node --test docs/platform-integration/verification/check-boundaries.test.cjs
node docs/platform-integration/verification/check-package.cjs
```

Serve the production build on loopback with `npm start` and start `npm run dev:edit` in a fresh disposable copy with the packaged seed. Set `STUDIO_PLAYWRIGHT` and `STUDIO_CHROMIUM` as described in the [disposable workspace guide](../../QA_HISTORICAL_SCENARIO.md#prepare-a-disposable-copy-on-windows). The local playback check uses a disposable seed with animation disabled on the two Hijrah routes, so it can verify the preview switch. Use the existing terrain tiles for both origins.

```text
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:62402 .tools/int-01-evidence/production
node scripts/verify-integration-boundaries.mjs editor http://127.0.0.1:62401 .tools/int-01-evidence/editor
node scripts/verify-shells.mjs http://127.0.0.1:62402 .tools/int-01-evidence/shells
node scripts/verify-journeys.mjs http://127.0.0.1:62402 --seed
node scripts/verify-journeys.mjs http://127.0.0.1:62401 --admin-only
node scripts/verify-phase-13.mjs http://127.0.0.1:62402
```

Set `STUDIO_PHASE_13_CHECKS` to `scale,offline` for the final command. Set `STUDIO_JOURNEY_EVIDENCE` and `STUDIO_PHASE_13_EVIDENCE` to `.tools/int-01-evidence` to collect their captures in the same location. The local evidence directory contains `imports.json`, `import-fixtures.log`, `bundle.log`, screenshots of the matching atlas and Admin region, the region publication before and after, and the three Admin preview screenshots.

Physical Android and iPhone, live Arabic screen-reader output, and the throttled terrain target remain open under the separate UI-08 checkpoint. The owner handles the manual PR and phase acceptance. INT-02 requires separate authorization. [Progress and approvals](PROGRESS.md)
