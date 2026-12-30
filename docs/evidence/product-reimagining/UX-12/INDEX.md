# UX-12 · Catalog audit evidence

Canonical dataset in `data/` (schema v7) for every capture. The Studio
captures use a disposable local editor seeded with one unsupported
claim per period (summary evidence removed); the visitor captures use
the read-only production origin. PNG captures stay local (binary);
JSON receipts and this index are the pushed record.
[Research baseline](../../../product-reimagining/ux-12/RESEARCH_BASELINE.md) ·
[Owner handoff](../../../product-reimagining/ux-12/HANDOFF.md)

## Before / after pairs (same data)

| Task | Before | After |
| --- | --- | --- |
| Completeness / audit | [Desktop](before-completeness-1440x900.png) · [Phone](before-completeness-390x844.png) | [Desktop](after-audit-umar-1440x900.png) · [Phone](after-audit-umar-390x844.png) |
| Dense findings | — (no findings surface) | [Desktop](after-audit-findings-1440x900.png) · [Phone](after-audit-findings-390x844.png) |
| Audit field → editor | — | [Desktop](after-audit-editor-1440x900.png) · [Phone](after-audit-editor-390x844.png) |
| Period walk | [Umar desktop](before-period-umar-1440x900.png) · [Umar phone](before-period-umar-390x844.png) | [Ali desktop](after-period-ali-1440x900.png) · [Ali phone](after-period-ali-390x844.png) |
| Disputed, unlocated Yarmuk | [Desktop](before-yarmuk-1440x900.png) · [Phone](before-yarmuk-390x844.png) | [Desktop](after-yarmuk-1440x900.png) · [Phone](after-yarmuk-390x844.png) |
| Person entry | — | [Phone](after-person-entry-390x844.png) |
| Visitor failure states | — | [Unavailable](after-visitor-unavailable-390x844.png) · [Failed update](after-visitor-update-failed-390x844.png) |

Extra after widths for the Umar period summary: 320×640, 375×812,
430×932, 768×1024 (`after-audit-umar-<size>.png`). Arabic legibility,
primary action and touch/keyboard paths were exercised in the V02
script; no touch errors or page errors were recorded.

## Receipts

- [baseline.json](baseline.json) — T01 current-task capture: gap lists
  only, no audit section or period summaries, Yarmuk dispute and
  unlocated state shown with the participant gap silently omitted.
- [implementation.json](implementation.json) — V02 demonstration: six
  viewports with reduced motion (touch on phones, keyboard on
  desktop), six period summaries and findings, audit-to-editor trace,
  approval blocked by evidence, one correction per period changing
  only its intended draft record, visitor era walk, person/event
  entry, explicit gaps, unavailable retry and failed-update retention.
- [sandbox-release.json](sandbox-release.json) — V04 isolated
  rehearsal: denied release, approval without evidence refused,
  rejection reason, per-period corrections, dependent media retained,
  positive publish/readback, independent restores.

## Reproduce

```bash
export PATH=$HOME/workspace/tools/node-v26.13.1-linux-x64/bin:$PATH
npm run build && npx next start --hostname 127.0.0.1 --port 4321
npm run dev:edit -- --port 4322   # disposable editor origin; remove .studio-data after
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-12/capture-baseline.mjs \
  http://127.0.0.1:4321 http://127.0.0.1:4322 docs/evidence/product-reimagining/UX-12
# restart the disposable editor with a fresh .studio-data, then:
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-12/verify-implementation.mjs \
  http://127.0.0.1:4321 http://127.0.0.1:4322 docs/evidence/product-reimagining/UX-12
node docs/product-reimagining/ux-12/verify-sandbox-release.mjs \
  docs/evidence/product-reimagining/UX-12/sandbox-release.json
```
