# UX-13 · Research and baseline

Captured 30 December 2026 on the canonical dataset in `data/` (schema
v7) before implementation, with a real mobile/offline audit in
headless Chromium (Playwright) against the production build and a
disposable local editor. [Receipt](../../evidence/product-reimagining/UX-13/baseline.json)

## Current task, as found

The product was already close to phone-ready: no horizontal overflow
at any of the six widths on either route, no text under 12px in view,
200% text (32px root) reflowed without overflow on visitor or Studio,
search and editor fields are 16px (no iOS focus zoom) and 44px tall,
checkbox/radio labels already provide 44px targets, partial terrain
reported `partial` with a retry action, missing terrain reported
`unavailable` with retry, and offline reopening worked: after warming,
the worker held 45 cache entries (8 terrain tiles, the published
snapshot only, zero Admin/draft URLs), an offline reload rendered the
atlas and the timeline opened from cache. Sparse and crowded records
were exercised (disputed, unlocated Yarmuk at 320px; Abu Bakr's
profile; long mixed-direction citations) with no clipping.

## Defects observed

| # | Defect | Evidence |
| --- | --- | --- |
| 1 | No `viewport-fit=cover`, no theme colour, no web app manifest — `env(safe-area-inset-*)` padding in the dock/Studio footer therefore reports 0 on notched phones, and the atlas is not installable | Head probe: viewport `width=device-width, initial-scale=1`, theme `null`, manifest `null` |
| 2 | Offline state invisible where the visitor is: readiness/offline text lives inside the hidden settings panel, so an offline reload showed no banner on Home | `offlineStatusVisibleOnHome: false`, `banner: 0` after offline reload |
| 3 | Region label buttons on the map (الحجاز، بلاد الشام) are 40px tall, under the 44px touch target | Small-target probe at every width |
| 4 | Map attribution link («Made with Natural Earth») is 24px tall | Small-target probe at every width |
| 5 | Skip link is 40px tall when focused | Small-target probe at every width |
| 6 | Checkbox/radio boxes render 13×13px (labels give the target, but the box itself is hard to see and tap precisely) | Admin probe; label height already 44px |
| 7 | Studio keyboard obstruction: focusing a long-form textarea, then shrinking the viewport to 420px as a software keyboard does, left the focused field at top 629–707px — entirely below the visible area, save action off-screen | `keyboardObstruction.fieldVisible: false` |
| 8 | Cold offline first visit (empty cache) is the browser error page (`ERR_INTERNET_DISCONNECTED`) — inherent to a first visit with no cache; recorded as a limit, not fixable in-page | Cold-context probe |

## Measurements (throttled: 1.6 Mbps, 150 ms latency, 4× CPU, 390×844)

Three runs, service worker blocked: DOMContentLoaded 824–841 ms,
terrain ready 8,768–9,040 ms, transfer 1,444,193 bytes total
(JavaScript 707,617; 9 terrain tiles 541,522; fonts 148,912), JS heap
20–25 MB. Terrain budget: 9 tiles / ~0.52 MB for the opening view —
the full staged set is 78 tiles (~3.7 MB) but only viewed tiles are
cached for offline use, which is the right cost trade-off on phones;
no payload change is proposed. Rights and labels were rechecked
after these observations: Natural Earth attribution stays visible
(and gets a full touch target), no media or license behaviour
changes.

## Contract review

Offline compatibility: the worker caches only the public shell,
`snapshot=published&acceptDataset=7` and manifest-listed terrain; the
manifest addition joins that same allowlist. No payload, schema or
API change. Adapter cases AC01 (unavailable/failed update), AC02
(offline reopening), AC03 (partial terrain), AC04/AC05 (typed
boundaries, denied release), AC08 (stale-cache fallback), AC10 (no UI
JSON imports) are exercised in V01/V02/V04.

Physical phones, real software keyboards, Arabic speech/screen
readers and the hosted Vercel environment remain unverified; headless
emulation is labelled as such everywhere it is used.
