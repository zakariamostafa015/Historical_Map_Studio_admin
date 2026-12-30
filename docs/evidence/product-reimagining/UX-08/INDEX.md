# UX-08 · Events and historical time evidence

Canonical dataset in `data/` (schema v7) for every capture. PNG captures
stay local (binary); JSON receipts and this index are the pushed record.
[Research baseline](../../../product-reimagining/ux-08/RESEARCH_BASELINE.md) ·
[Owner handoff](../../../product-reimagining/ux-08/HANDOFF.md)

## Before / after pairs (same data)

| Task | Before | After |
| --- | --- | --- |
| Era selector | [Desktop](before-era-selector-1440x900.png) · [Phone](before-era-selector-390x844.png) | [Desktop](after-era-selector-1440x900.png) · [Phone](after-era-selector-390x844.png) |
| Filtered list (Arabic-numeral year ٢, battle category after) | [Desktop](before-filtered-list-1440x900.png) · [Phone](before-filtered-list-390x844.png) | [Desktop](after-filtered-list-1440x900.png) · [Phone](after-filtered-list-390x844.png) |
| Undated group (discoverable, honest empty state) | absent at baseline | [Desktop](after-undated-group-1440x900.png) · [Phone](after-undated-group-390x844.png) |
| Outside-year event, explicit time choice | — | [Desktop](after-outside-year-choice-1440x900.png) |
| Event-to-map transition / no false pin | — | [Desktop mapped focus](after-event-to-map-1440x900.png) · [Phone unlocated](after-event-to-map-390x844.png) |
| Studio editor date/association error | — | [Desktop](after-editor-error-1440x900.png) · [Phone](after-editor-error-390x844.png) |

Extra after widths for era selector and filtered list: 320×640, 375×812,
430×932, 768×1024 (`after-era-selector-<size>.png`,
`after-filtered-list-<size>.png`).

## Receipts

- [baseline.json](baseline.json) — T01 current-task capture: plain period
  labels, undated group absent, event cards required a year, Arabic-numeral
  year already worked.
- [implementation.json](implementation.json) — V02 demonstration: period
  cards with range/count, pre-year event list with participant summary,
  year-zero rejection, Arabic-numeral year, category filter, undated
  group, outside-year stay/move choices, Back-restored selection,
  event-to-map focus, no false pin, Studio missing-target and duplicate
  link rejection with correction preview and zero save writes. Six
  viewports, reduced motion, touch on phones, keyboard on desktop.
- [sandbox-release.json](sandbox-release.json) — V04 isolated rehearsal:
  broken-link rejection, denied release, positive publish/readback,
  independent publication and draft restores.

## Reproduce

```bash
export PATH=$HOME/workspace/tools/node-v26.13.1-linux-x64/bin:$PATH
npm run build && npx next start --hostname 127.0.0.1 --port 4311
npm run dev:edit -- --port 4312   # disposable editor origin; remove .studio-data after
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-08/verify-implementation.mjs \
  http://127.0.0.1:4311 http://127.0.0.1:4312 docs/evidence/product-reimagining/UX-08
node docs/product-reimagining/ux-08/verify-sandbox-release.mjs \
  docs/evidence/product-reimagining/UX-08/sandbox-release.json
```

Arabic legibility, primary action and touch targets were checked in the
captures above; no horizontal overflow was observed at 320 px. Physical
phones and assistive technology remain unverified.
