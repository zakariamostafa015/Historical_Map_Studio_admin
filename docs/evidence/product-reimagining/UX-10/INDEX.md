# UX-10 · Unified Studio workspace evidence

Canonical dataset in `data/` (schema v7) for every capture. PNG captures
stay local (binary); JSON receipts and this index are the pushed record.
[Research baseline](../../../product-reimagining/ux-10/RESEARCH_BASELINE.md) ·
[Owner handoff](../../../product-reimagining/ux-10/HANDOFF.md)

The canonical library holds one media asset (`media-badr-modern`) with
three dependent uses, so replacement impact is fixture-tested and the
panel's missing-candidate state is what the captures show; no second
asset or rights were invented for the screenshots.

## Before / after pairs (same data)

| Task | Before | After |
| --- | --- | --- |
| Studio task entry | [Desktop](before-dashboard-1440x900.png) · [Phone](before-dashboard-390x844.png) | [Desktop](after-dashboard-1440x900.png) · [Phone](after-dashboard-390x844.png) |
| Filtered media rows | [Desktop](before-filtered-1440x900.png) · [Phone](before-filtered-390x844.png) | [Desktop](after-filtered-1440x900.png) · [Phone](after-filtered-390x844.png) |
| Media editor / usage list | [Desktop](before-media-editor-1440x900.png) · [Phone](before-media-editor-390x844.png) | [Desktop](after-media-usage-1440x900.png) · [Phone](after-media-usage-390x844.png) |
| Linked editor from usage | — | [Desktop](after-linked-editor-1440x900.png) |
| Illustrated fallback assignment | — | [Phone](after-fallback-390x844.png) |
| Visitor home artwork | [Desktop](before-visitor-home-1440x900.png) · [Phone](before-visitor-home-390x844.png) | [Desktop](after-visitor-home-1440x900.png) · [Phone](after-visitor-home-390x844.png) |

Extra after widths for dashboard, filtered rows and media usage:
320×640, 375×812, 430×932, 768×1024 (`after-dashboard-<size>.png`,
`after-filtered-<size>.png`, `after-media-usage-<size>.png`). Missing
attribution and denied display are covered by the fixture tests in
`tests/media-usage.test.ts` rather than canonical captures, since the
one canonical asset is fully credited and licensed.

## Receipts

- [baseline.json](baseline.json) — T01 current-task capture: no
  dashboard, no media usage list, filtered media row and editor as found.
- [implementation.json](implementation.json) — V02 demonstration: six
  viewports with reduced motion (touch on phones, keyboard on desktop),
  dashboard counts/scope/next task, media-library filter, usage list
  with rights and illustrated fallback, linked editor, Escape return to
  the same row with focus, geometry cancel, fallback assignment,
  visitor home artwork, zero save writes.
- [sandbox-release.json](sandbox-release.json) — V04 isolated rehearsal:
  withdrawn-permission embed denial, missing-evidence rejection,
  stale-target refusal, denied release, positive publish/readback,
  independent restores.

## Reproduce

```bash
export PATH=$HOME/workspace/tools/node-v26.13.1-linux-x64/bin:$PATH
npm run build && npx next start --hostname 127.0.0.1 --port 4321
npm run dev:edit -- --port 4322   # disposable editor origin; remove .studio-data after
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-10/verify-implementation.mjs \
  http://127.0.0.1:4321 http://127.0.0.1:4322 docs/evidence/product-reimagining/UX-10
node docs/product-reimagining/ux-10/verify-sandbox-release.mjs \
  docs/evidence/product-reimagining/UX-10/sandbox-release.json
```

Arabic legibility, primary action and touch targets were checked in the
captures above; no horizontal overflow was observed at 320 px. Physical
phones and assistive technology remain unverified.
