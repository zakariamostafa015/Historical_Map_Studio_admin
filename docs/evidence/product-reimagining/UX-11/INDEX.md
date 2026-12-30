# UX-11 · Review and recovery evidence

Canonical dataset in `data/` (schema v7) for every capture. The Studio
captures use a disposable local editor seeded with a mixed-period
draft (disputed Yarmuk without summary evidence, Badr media removed,
Uthman siege retitled, cited source last checked in 2019); the visitor
captures use the read-only production origin. PNG captures stay local
(binary); JSON receipts and this index are the pushed record.
[Research baseline](../../../product-reimagining/ux-11/RESEARCH_BASELINE.md) ·
[Owner handoff](../../../product-reimagining/ux-11/HANDOFF.md)

## Before / after pairs (same data)

| Task | Before | After |
| --- | --- | --- |
| Blocked release | [Desktop](before-blocked-release-1440x900.png) · [Phone](before-blocked-release-390x844.png) | [Desktop](after-blocked-release-1440x900.png) · [Phone](after-blocked-release-390x844.png) |
| Named comparison | [Desktop](before-comparison-1440x900.png) · [Phone](before-comparison-390x844.png) | [Desktop](after-comparison-1440x900.png) · [Phone](after-comparison-390x844.png) |
| Import preview | [Desktop](before-import-preview-1440x900.png) · [Phone](before-import-preview-390x844.png) | [Desktop](after-import-preview-1440x900.png) · [Phone](after-import-preview-390x844.png) |
| Rejected field | — | [Desktop](after-rejected-field-1440x900.png) · [Phone](after-rejected-field-390x844.png) |
| Recovery | — (no section with a clean saved draft) | [Desktop](after-recovery-1440x900.png) · [Phone](after-recovery-390x844.png) · [Stale warning](after-recovery-warning-1440x900.png) |
| Visitor result | [Desktop](before-visitor-1440x900.png) · [Phone](before-visitor-390x844.png) | [Desktop](after-visitor-1440x900.png) · [Phone](after-visitor-390x844.png) · [Unavailable](after-visitor-unavailable-390x844.png) · [Failed update](after-visitor-update-failed-390x844.png) |

Extra after widths for blocked release, comparison and import preview:
320×640, 375×812, 430×932, 768×1024 (`after-blocked-release-<size>.png`,
`after-comparison-<size>.png`, `after-import-preview-<size>.png`).

## Receipts

- [baseline.json](baseline.json) — T01 current-task capture: mixed
  draft, protected imports refused with data unchanged, no dependency
  section, no blocked-release summary, no recovery section, no import
  summary, draft restore only in the export pane, visitor unchanged.
- [implementation.json](implementation.json) — V02 demonstration: six
  viewports with reduced motion (touch on phones, keyboard on
  desktop), blocked-release counts, comparison dependencies and
  decision effect, unified recovery, safe import preview with no
  public change, reject with reason, approval blocked by evidence,
  correction and resubmission, stale target and stale-edit recovery,
  visitor unchanged, unavailable retry and failed-update retention.
- [sandbox-release.json](sandbox-release.json) — V04 isolated
  rehearsal: approval without evidence refused, rejection reason,
  stale target, protected imports, wrong fingerprint, denied release,
  positive publish/readback, independent restores.

## Reproduce

```bash
export PATH=$HOME/workspace/tools/node-v26.13.1-linux-x64/bin:$PATH
npm run build && npx next start --hostname 127.0.0.1 --port 4321
npm run dev:edit -- --port 4322   # disposable editor origin; remove .studio-data after
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-11/capture-baseline.mjs \
  http://127.0.0.1:4321 http://127.0.0.1:4322 docs/evidence/product-reimagining/UX-11
# restart the disposable editor with a fresh .studio-data, then:
STUDIO_PLAYWRIGHT=<playwright> STUDIO_CHROMIUM=<chromium> \
  node docs/product-reimagining/ux-11/verify-implementation.mjs \
  http://127.0.0.1:4321 http://127.0.0.1:4322 docs/evidence/product-reimagining/UX-11
node docs/product-reimagining/ux-11/verify-sandbox-release.mjs \
  docs/evidence/product-reimagining/UX-11/sandbox-release.json
```

Arabic legibility, primary action and touch targets were checked in the
captures above; no horizontal overflow was observed at 320 px. Physical
phones and assistive technology remain unverified.
