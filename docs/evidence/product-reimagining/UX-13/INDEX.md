# UX-13 · Mobile quality and offline access evidence

Canonical dataset in `data/` (schema v7) for every capture. The Studio
captures use a disposable local editor; the visitor captures use the
read-only production origin. PNG captures stay local (binary); JSON
receipts and this index are the pushed record.
[Research baseline](../../../product-reimagining/ux-13/RESEARCH_BASELINE.md) ·
[Owner handoff](../../../product-reimagining/ux-13/HANDOFF.md)

## Before / after pairs (same data)

| Task | Before | After |
| --- | --- | --- |
| Visitor home | [Desktop](before-visitor-1440x900.png) · [Phone](before-visitor-390x844.png) | [Desktop](after-visitor-1440x900.png) · [Phone](after-visitor-390x844.png) |
| Studio | [Desktop](before-admin-1440x900.png) · [Phone](before-admin-390x844.png) | [Editor desktop](after-admin-editor-1440x900.png) · [Review error phone](after-review-error-390x844.png) |
| Offline reopening | [Phone, no banner](before-offline-reload-390x844.png) | [Banner](after-offline-banner-390x844.png) · [Reloaded offline](after-offline-reload-390x844.png) |
| Keyboard obstruction | [Field below keyboard](before-admin-keyboard-390x420.png) | [Field revealed](after-admin-keyboard-390x420.png) |
| 200% text | — (measured in baseline receipt) | [Visitor phone](after-text200-visitor-390x844.png) |
| High-density profile | — | [Abu Bakr phone](after-profile-390x844.png) |
| Static journey (reduced motion) | — | [Phone](after-static-journey-390x844.png) |
| Partial terrain | — (measured in baseline receipt) | [Phone](after-partial-terrain-390x844.png) |
| Review error | — | [Desktop](after-review-error-1440x900.png) · [Phone](after-review-error-390x844.png) |

Extra after widths for the visitor home: 320×640, 375×812, 430×932,
768×1024 (`after-visitor-<size>.png`). Arabic legibility, primary
action and touch/keyboard paths were exercised in the V02 script; no
touch errors, overflow, sub-44px controls or page errors were
recorded at any width. Physical phones, real software keyboards and
assistive technology remain unverified.

## Receipts

- [baseline.json](baseline.json) — T01 real mobile/offline audit: no
  overflow or clipping anywhere; defects were missing
  viewport-fit/theme/manifest, invisible offline state, 40px region
  labels, 24px attribution, 40px skip link, 13px checkbox boxes and
  a keyboard-obscured editor field; throttled medians and terrain
  budget recorded.
- [implementation.json](implementation.json) — V02 demonstration: six
  viewports with reduced motion (touch on phones, keyboard on
  desktop), head metadata, visitor route, static journey, offline
  banner/reload/reconnect with the network off, cache boundary,
  stale-upgrade fallback, terrain failure states, 200% text, review
  error, keyboard-obstruction reveal, saved draft correction,
  throttled medians and journey frame timing.
- [sandbox-release.json](sandbox-release.json) — V04 isolated
  rehearsal: denied release, approval without evidence refused,
  exact-evidence correction, positive publish/readback, independent
  restores.

## Reproduce

```bash
export PATH=$HOME/workspace/tools/node-v26.13.1-linux-x64/bin:$PATH
npm run build && npx next start --hostname 127.0.0.1 --port 4321
npm run dev:edit -- --port 4322   # disposable editor origin; remove .studio-data after
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-13/capture-baseline.mjs \
  http://127.0.0.1:4321 http://127.0.0.1:4322 docs/evidence/product-reimagining/UX-13
# restart the disposable editor with a fresh .studio-data, then:
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-13/verify-implementation.mjs \
  http://127.0.0.1:4321 http://127.0.0.1:4322 docs/evidence/product-reimagining/UX-13
node docs/product-reimagining/ux-13/verify-sandbox-release.mjs \
  docs/evidence/product-reimagining/UX-13/sandbox-release.json
```
