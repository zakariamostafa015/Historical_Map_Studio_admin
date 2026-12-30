# UX-09 · Journeys and playback evidence

Canonical dataset in `data/` (schema v7) for every capture. PNG captures
stay local (binary); JSON receipts and this index are the pushed record.
[Research baseline](../../../product-reimagining/ux-09/RESEARCH_BASELINE.md) ·
[Owner handoff](../../../product-reimagining/ux-09/HANDOFF.md)

Canonical routes are stops-only with no drawn geometry, so there is no
canonical mid-leg leading edge or follow target to photograph; drawn
trace/marker agreement, reversed shared usage and zero-length legs are
verified on the fictional valley fixture in `tests/journey.test.ts`.

## Before / after pairs (same data)

| Task | Before | After |
| --- | --- | --- |
| Undrawn gap in story | [Desktop](before-gap-1440x900.png) · [Phone](before-gap-390x844.png) | [Desktop](after-gap-1440x900.png) · [Phone](after-gap-390x844.png) |
| Documented stop | [Desktop](before-stop-1440x900.png) · [Phone](before-stop-390x844.png) | [Desktop](after-stop-1440x900.png) · [Phone](after-stop-390x844.png) |
| Static / reduced-motion mode | [Phone](before-static-390x844.png) (still auto-playing) | [Desktop](after-static-1440x900.png) · [Phone](after-static-390x844.png) |
| Active player (auto-paused at stop) | — | [Desktop](after-player-1440x900.png) |
| Abyssinia uncertain endpoint | — | [Desktop](after-abyssinia-1440x900.png) |
| Studio shared-leg impact | [Desktop](before-editor-1440x900.png) | [Desktop](after-editor-impact-1440x900.png) · [Phone](after-editor-impact-390x844.png) |

Extra after widths for static, gap and stop states: 320×640, 375×812,
430×932, 768×1024 (`after-static-<size>.png`, `after-gap-<size>.png`,
`after-stop-<size>.png`).

## Receipts

- [baseline.json](baseline.json) — T01 current-task capture: Thawr stop
  skipped, Abyssinia journeys absent from playback, no gap explanation,
  reduced motion still auto-advancing, no route confidence/endpoints.
- [implementation.json](implementation.json) — V02 demonstration: six
  viewports with reduced-motion text steps (touch on phones, keyboard on
  desktop), gap explanation with next-stop action, documented stop,
  two Hijrah travelers announced together, auto-pause at a documented
  stop, pause for evidence, keyboard seek, illustrative speed, no false
  follow control, replay, frame timing (median 16.7 ms headless),
  Abyssinia approximate endpoint, Studio readiness, shared-leg impact
  with both-direction preview and impact warning, zero save writes.
- [sandbox-release.json](sandbox-release.json) — V04 isolated rehearsal:
  undocumented stop-link rejection, missing-evidence rejection, denied
  release, positive publish/readback of a shared-leg correction,
  independent publication and draft restores.

## Reproduce

```bash
export PATH=$HOME/workspace/tools/node-v26.13.1-linux-x64/bin:$PATH
npm run build && npx next start --hostname 127.0.0.1 --port 4311
npm run dev:edit -- --port 4312   # disposable editor origin; remove .studio-data after
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-09/verify-implementation.mjs \
  http://127.0.0.1:4311 http://127.0.0.1:4312 docs/evidence/product-reimagining/UX-09
node docs/product-reimagining/ux-09/verify-sandbox-release.mjs \
  docs/evidence/product-reimagining/UX-09/sandbox-release.json
```

Arabic legibility, primary action and touch targets were checked in the
captures above; no horizontal overflow was observed at 320 px. Physical
phones and assistive technology remain unverified.
