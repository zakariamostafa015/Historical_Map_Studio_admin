# UX-13 · Mobile quality and offline access

Implemented 30 December 2026 under the owner's direction to work through
UX-08–UX-14 without asking except important yes/no decisions, in the
approved Green/manuscript direction (per-phase visual gate superseded;
design decision recorded in [APPROVALS](../APPROVALS.md#ux-13-scope-and-review-record)).
One canonical dataset in `data/`; no records were added or changed.
[Research baseline](RESEARCH_BASELINE.md)

## Review in the running app

1. Visitor on a phone: the atlas now declares `viewport-fit=cover`
   (safe-area padding actually engages on notched phones), a forest
   theme colour and an Arabic RTL web app manifest, so it can be
   installed to the home screen. Region labels on the map, the
   Natural Earth attribution and the skip link all reach the 44px
   touch target; checkbox/radio boxes are 20px inside their 44px
   labels.
2. Turn connectivity off (or reopen offline after a first visit): a
   banner now appears above the dock — «أنت غير متصل. تُعرض النسخة
   المحفوظة والتضاريس المتاحة.» — instead of the state hiding inside
   the settings panel. When the network returns while a saved
   snapshot is showing, the banner offers «تحديث السجلات». The
   detailed readiness status stays in إعدادات الخريطة.
3. Studio on a phone: focusing a long-form field and opening the
   software keyboard now reveals the focused field inside the visible
   panel instead of leaving it below the keyboard.

Caveat: offline access still needs one online visit first; a cold
offline first visit is the browser's own error page. The owner's
local `.studio-data` workspace keeps its own revision history and is
not overwritten by repository changes.

## What changed

- `src/app/layout.tsx`: viewport export (`viewport-fit=cover`, theme
  colour `#163832`). `src/app/manifest.ts`: Arabic RTL manifest,
  public start URL only, existing `/icon.svg`.
- `src/public/offline-banner.tsx` (new, tiny static module so the
  banner is immediate): pure `offlineBannerKind(online, savedSnapshot)`
  plus the banner component; wired in `public-map-workspace.tsx`
  above the dock, refresh re-reads the published snapshot. The
  settings-panel `OfflineMapStatus` is unchanged.
- `scripts/studio-offline-worker.js`: `/manifest.webmanifest` joins
  the public-shell allowlist; `offline-map-status.tsx` collects it
  during preparation. Cache boundary unchanged: public shell,
  published snapshot and viewed terrain only — never Admin or draft.
- Touch targets: region label buttons and map attribution in
  `map-workspace.css`, skip link and checkbox/radio size in
  `globals.css`, banner styling beside the existing offline status.
- `src/admin/admin-shell.tsx`: visual-viewport/focus reveal for the
  focused inspector field (instant scroll, reduced-motion safe).
- No schema, API, dependency, backend, auth or data change. Legacy
  `verify-phase-13.mjs`/`measure-phase-13.mjs` were traced for side
  effects and left untouched; this phase's harness is
  `docs/product-reimagining/ux-13/`.

## Verification

| Check | Result |
| --- | --- |
| V01 · behavior | 151 tests pass (147 prior + 4 new in `tests/mobile-offline.test.tsx`): manifest identity (Arabic RTL, public-only), banner state machine, worker cache boundary (manifest allowed, published-only snapshot, no Admin/draft, previous-cache fallback), layout viewport/theme. Throttled medians repeated in V02: DOM 824 ms, terrain ready 8,955 ms, transfer 1,444,528 bytes (JS 707,853; 9 tiles 541,522), heap 20 MB — terrain budget outcome unchanged from baseline (only viewed tiles cached). Empty cache, partial terrain, stale upgrade fallback, hidden draft caches and 200% text exercised in V02; Arabic speech has no TTS feature to test — `lang="ar" dir="rtl"` verified, screen readers unverified. |
| V02 · demonstration | [implementation.json](../../evidence/product-reimagining/UX-13/implementation.json): six viewports × visitor/Studio with reduced motion (no overflow, no sub-44px controls, no page errors), head metadata, visitor route by touch (390) and keyboard (1440), static journey stays paused under reduced motion, offline banner → offline reload → timeline from cache → reconnect refresh, cache inventory (46 entries, 8 tiles, manifest cached, zero Admin/draft), stale-upgrade fallback (`ready:false, previous:true`), partial/missing terrain with retry, 200% text both routes, approval blocked by missing evidence (`invalid_review_evidence`), keyboard-obstruction field revealed (top 228/bottom 306 in 420px), editor driven by keyboard and the saved draft correction restored exactly, published fingerprint unchanged throughout. Journey frame timing in the headless SwiftShader harness: median 83.3 ms — a harness rendering limit, not a device measurement. |
| V03 · visuals | Before/after 1440×900 and 390×844 plus 320×640, 375×812, 430×932, 768×1024, offline banner/reload, keyboard obstruction before/after, 200% text, high-density profile, static journey, partial terrain and review error in the [evidence index](../../evidence/product-reimagining/UX-13/INDEX.md). PNGs local; JSON/MD receipts pushed. Physical phones, real software keyboards and assistive technology unverified. |
| V04 · editorial boundary | [Sandbox release](SANDBOX_RELEASE.md): denied release, approval without evidence refused, rejection reason, exact-evidence correction, positive publish/readback, independent publication and draft restores in a disposable store seeded from `data/`. Never live storage. |

Gates on Linux, Node 26.13.1: `npm test` (151 pass), `npm run
validate:data`, `npm run lint`, `npm run typecheck`, `npm run build`,
and the V02 browser script all pass.

Skills applied: `ui-design-system` (tokens, 44px targets, safe areas),
`map-ux` (attribution and offline fallback preserved), `public-explorer-ux`
(visible offline state, refresh return path), `admin-ux` (keyboard
obstruction in long-form editing), `motion-design` (static journey,
instant reveal), `ux-testing` (six widths, before/after, touch/keyboard,
throttled medians), `historical-research-and-citations` and
`historical-media-iconography` (rights/labels rechecked, attribution
kept), `editorial-integrity`, `integration-architecture` and
`integration-testing` (public-only cache boundary, denied release,
isolated rehearsal). Tools: Playwright with Chromium headless shell via
the existing harness pattern; no new dependency.

## Gaps

- Physical devices (including the owner's Xiaomi), real software
  keyboards, Arabic screen-reader speech and the hosted Vercel
  environment are unverified; all mobile evidence is headless
  emulation and labelled as such.
- A cold offline first visit cannot render anything (no cache yet);
  installability prompts depend on the browser and were not observed
  headlessly. The manifest icon is the existing SVG; some Android
  launchers prefer raster icons — adding PNG icons is an owner
  yes/no, not assumed.
- Journey frame timing could not be measured meaningfully under
  SwiftShader (83 ms median is the harness ceiling); retest on a real
  phone before claiming smoothness.
- The draft-correction step in V02 used the same workspace edit
  operation the record editor saves with; editor navigation itself was
  driven by keyboard and touch.

Suggested PR title: **UX-13 · Mobile quality and offline access**.
Rollback is a plain revert; no data migration. Live publication
remains a separate owner decision. UX-14 is next under the same
authorization.
