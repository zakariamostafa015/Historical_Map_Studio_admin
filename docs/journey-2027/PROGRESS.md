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
