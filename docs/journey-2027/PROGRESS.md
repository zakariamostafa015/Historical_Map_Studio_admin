# Progress

- [x] Model + tests (stops/timeline/one-path/footprints/genealogy/zoom tiers)
- [x] Local Natural Earth land base bundled; inline visitor style
- [x] Visitor: 4 characters, event card, place sheet, profile+genealogy,
      picker, autoplay, keyboard, reduced motion
- [x] Admin-easy: place/event/character/relation/border authoring,
      preview-as-visitor, proposal JSON download, advanced tools link
- [x] Verification: lint, typecheck, tests, build, 390px screenshots
- [ ] Owner review on phone; then push + live test per standing rule
      (not done in this task — no push authorized here)

## Verification (2027-01-01, local)
- `npm run lint` — pass (whole repo, --max-warnings=0)
- `npm run typecheck` — pass
- `npm test` — 158/158 pass (includes 5 new journey-model tests)
- `npm run build` — pass; `/` and `/admin` static
- Screenshots 390x844 (headless Chromium, local prod server):
  `screenshots/visitor-390.png`, `screenshots/admin-390.png`.
  Visitor: land/sea render from bundled base, Mecca/Medina labels only at
  opening zoom, Prophet ﷺ medallion at Mecca, Hijaz border snapshot label,
  event card (ولادة النبي ﷺ, نحو 570 م, 1/54) uncrowded.
  Admin: modern-reference map area with local land fallback visible
  (OSM tiles blocked in this sandbox; on a real network they load
  admin-only), tabs + place form usable at phone width.
- Fixed during verification: canvas height collapse (explicit 100dvh),
  footprint symbol layer moved to post-load (missing-image stall left the
  land unrendered), opening center/zoom + label tiers for 390px.
- Not verified: live site (no push in this task), OSM tile rendering and
  Nominatim search on a real network, animation judged in motion on a
  real phone, event image loading (Wikimedia blocked in sandbox).

## Live verification 2027-01-01
- Pushed 78cbfb5 (data) + 749394c (visitor+admin). Vercel deploy confirmed: live / contains رحلة عبر التاريخ/ولادة النبي/تشغيل الرحلة; live /admin contains إدارة الخريطة التاريخية/معاينة كزائر/إضافة مكان (HTTP 200 both). Sandbox Chromium cannot tunnel to live (ERR_TUNNEL_CONNECTION_FAILED, known); phone-width screenshots taken on identical local prod build. Owner phone check still needed for motion feel.

## Name plates + family tree + dots/controls (2027-01-01, owner-approved prototype)
- Character name-image medallions (calligraphic octagon plates, no faces) on
  map markers, selected chips, picker, participant chips, profile header.
  Plate name/title derived (عمر / بن الخطاب) or admin-authored; admin can
  edit existing character plate text/title/color with visitor preview.
- Medallion size proportional to zoom: 41px far (name only), 45 default,
  59 mid, max 80 close with title fading in; 2x2 de-collision at same place.
- Real branching family tree (SVG lines): grandparents -> parents ->
  person + spouses -> children, siblings listed; tap node opens their tree.
  Dedicated genealogy page deferred per owner.
- Event dots wrap in rows inside card (prototype behavior), RTL start =
  first stop, done dots emerald, current coral; counter «المحطة X من Y».
  Controls like prototype: big emerald التالي, round coral play/pause,
  outlined السابق (disabled at ends).
- Verified local prod 390px: tree 9 nodes (عبد المطلب -> عبد الله/آمنة -> ...),
  medallion 73px after zoom-in / 41px zoomed out, dots counter 27/54 and
  54/54 with current dot matching. Lint/typecheck/159 tests/validate/build pass.

## Easy-admin completion 2027-01-02
- [x] EA-0 plan/progress/changelog
- [x] EA-1 model DTO (sources/citations/media/status/alt-names/icon/waypoints)
- [x] EA-2 wizard + citation picker + edit existing + status + warnings
- [x] EA-3 proposals review/import into advanced admin
- [x] EA-4 editable journey waypoints
- [x] EA-5 media library, alt names, unified search, place icons
- [x] Live test /admin + visitor after final push
- [x] Live test 2027-01-02: /admin 200 with بحث موحد/مسار رحلة/صور ووسائط,
      visitor 200; local prod screenshots ea-admin-desktop/ea-admin-390/
      ea-visitor-390 (headless tiles/WebGL blocked in sandbox, layout verified).

## Path editor + admin layout 2027-01-02
- [x] EA-7 path editor edits the EXISTING auto-generated journey: selecting
  an arrival event fits the map to the journey, draws the current path with
  start/end markers, draggable "+" handles ON the path create waypoints,
  numbered waypoints drag live / tap deletes, undo + reset to saved, map
  click inserts into nearest leg, visitor preview opens at that event with
  unsaved waypoints applied live.
- [x] EA-8 easy-admin layout organization
  fields/map columns equal height).
- [x] EA-8 layout: header+unified search together, one sticky tab bar,
  single work area (fields column + map column equal height desktop,
  stacked mobile), one shared content width, no floating elements.
- [x] EA-9 family tree layout rebuilt collision-free for every family shape
  (many spouses/children grouped by mother, siblings, grandparents both
  sides, great-grandparents, single/missing parents, no family, long
  names, narrow mobile): dynamic width/height, fit-to-sheet on open,
  scroll + zoom, prototype plates exact. Unit tests assert no overlap/clip
  across synthetic cases; screenshots Prophet/Fatima/Ali at 390px.

## EA-10 admin map layout + real/drawn toggle 2027-01-02
- [x] Map back in bounded side column (desktop), stacked bounded mobile;
      never full-width/covering fields (stray 1-column override removed).
- [x] Toggle «خريطة حقيقية بالمعالم» (OSM modern, admin-only) vs
      «خريطة مرسومة» (visitor sand/turquoise, no modern names), session-
      persisted, applies to place/event/path/borders maps; draft layers in
      both modes. All EA features kept.

## EA-11..15 admin usability (2027-01-02, owner-approved phases)
- [x] EA-11 path drag: one midpoint bend handle moves that point only
      (no per-leg "+" handles, no split/curves, straight editor line);
      split only on double-click or «إضافة نقطة تقسيم» button; numbered
      waypoints drag freely, tap deletes.
- [x] EA-12 tab isolation: path/border/place overlays paint only on their
      own tab and markers are removed on leaving; state preserved, so
      returning restores the overlay exactly as left.
- [x] EA-13 wizard steps functional in every tab: each step renders only
      its fields, next gated on required fields with a plain message,
      back/step-jump preserves values, submit only on the last step.
- [x] EA-14 selected place on admin map: icon + name label marker, map
      zooms to it on selection, tap opens a small card with its top
      events (chronological), kind and icon.
- [x] EA-15 journey picker: searchable cards titled by event name with
      traveler + participants, from → to and date (e.g. عام الحزن:
      المسافر النبي ﷺ، من الطائف إلى مكة) — no dropdown lines.
