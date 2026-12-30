# UX-14 · Frontend handoff evidence

Canonical dataset in `data/` (schema v7) for every capture. The Studio
captures use a disposable local editor; the visitor captures use the
read-only production origin. No screen changed in this phase, so
before/after pairs are same-state; the adapter pair (same tasks,
only wiring changed) is proven in `tests/adapter-handoff.test.ts`.
PNG captures stay local (binary); JSON receipts and this index are
the pushed record.
[Research baseline](../../../product-reimagining/ux-14/RESEARCH_BASELINE.md) ·
[Owner handoff](../../../product-reimagining/ux-14/HANDOFF.md)

## Before / after pairs (same data, same state)

| Task | Before | After |
| --- | --- | --- |
| Visitor home | [Desktop](before-visitor-1440x900.png) · [Phone](before-visitor-390x844.png) | [Desktop](after-visitor-1440x900.png) · [Phone](after-visitor-390x844.png) |
| Studio | [Desktop](before-admin-1440x900.png) · [Phone](before-admin-390x844.png) | [Desktop](after-admin-1440x900.png) · [Phone](after-admin-390x844.png) |
| Visitor route (phone) | — | [Profile](after-profile-390x844.png) · [Family](after-family-390x844.png) · [Comparison](after-comparison-390x844.png) · [Event](after-event-390x844.png) · [Event on map](after-event-map-390x844.png) · [Journey](after-journey-390x844.png) · [Source](after-source-390x844.png) |
| Malformed response | — | [Unavailable + retry](after-malformed-response-390x844.png) |
| Offline reopening | — | [Reloaded offline](after-offline-reload-390x844.png) |
| Studio tasks (phone) | — | [Dashboard](after-studio-dashboard-390x844.png) · [Media usage](after-media-usage-390x844.png) · [Review](after-studio-review-390x844.png) |

Extra after widths for the visitor home: 320×640, 375×812, 430×932,
768×1024 (`after-visitor-<size>.png`). Arabic legibility, primary
action and touch/keyboard paths were exercised in the V02 script; no
touch errors, overflow, sub-44px controls or page errors were
recorded at any width. Physical phones, real software keyboards and
assistive technology remain unverified.

## Receipts

- [baseline.json](baseline.json) — T01 freeze: per-file SHA-256 of
  `data/`, collection counts, six-period reconciliation, audit
  finding counts, research holds vs fictional tests vs release
  permissions.
- [implementation.json](implementation.json) — V02 demonstration:
  six viewports with reduced motion (touch on phones, keyboard on
  desktop), full visitor route Home → profile → family → comparison
  → event → map → journey → source and back, malformed-response
  recovery, offline reopen/reconnect with cache boundary, Studio
  dashboard/media-rights/review, stale edit (`stale_workspace`),
  denied release, draft restore, published fingerprint unchanged.
- [sandbox-release.json](sandbox-release.json) — V04 isolated
  rehearsal: denied release, approval without evidence refused,
  exact-evidence correction, positive publish/readback, independent
  restores.

## Reproduce

```bash
export PATH=$HOME/workspace/tools/node-v26.13.1-linux-x64/bin:$PATH
npm run build && npx next start --hostname 127.0.0.1 --port 4331
npm run dev:edit -- --port 4332   # disposable editor origin; remove .studio-data after
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-14/capture-baseline.mjs \
  http://127.0.0.1:4331 http://127.0.0.1:4332 docs/evidence/product-reimagining/UX-14
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-14/verify-implementation.mjs \
  http://127.0.0.1:4331 http://127.0.0.1:4332 docs/evidence/product-reimagining/UX-14
node docs/product-reimagining/ux-14/verify-sandbox-release.mjs \
  docs/evidence/product-reimagining/UX-14/sandbox-release.json
npm test   # includes the two-adapter task script
```
