# Changelog — journey redesign 2027

## Added
- `src/journey/model.ts`, `server-data.ts`, `map-style.ts`, `land.json`,
  `visitor.tsx`, `visitor.css`, `admin-easy.tsx`, `admin-easy.css`.
- `tests/journey-model.test.ts` (stops merged, empty months absent,
  one-path state machine, future hidden, same-place no journey, footprints).
- `docs/journey-2027/` (this folder).

## Changed
- `src/app/page.tsx` — renders the new journey visitor instead of
  `StudioShell + MapShell`.
- `src/app/admin/page.tsx` — renders the simplified admin with the old
  admin inside «الأدوات المتقدمة».

## Removed from surface (code retained, not deleted)
- Visitor: masthead/atlas/comparison/studio shell, calendar timeline,
  route layers, search/filter panels of the old map-shell.
- Admin landing: the old workbench is no longer the first screen.

## Not touched
- `data/*.json` (parallel task), API routes, old map/admin components.
- 2027-01-01: name-plate medallions (zoom-proportional), branching family
  tree, prototype dots + Next/play/Previous controls; admin plate editing
  and father/mother relation role.
- 2027-01-02 EA-0: easy-admin completion plan (phases EA-1..EA-5).
- 2027-01-02 EA-1: DTO sources/citations/media/status/alt-names/icon/waypoints; 161 tests.
- 2027-01-02 EA-2: wizard categories, citation picker, edit existing, status badges, warnings, unified search, journey/media tabs.
- 2027-01-02 EA-3: proposals send-for-review + advanced import as in-review draft patch; 162 tests.
- 2027-01-02 EA-4: editable journey waypoints; visitor footprints/medallion follow them.
- 2027-01-02 EA-5: media library, alternative names, unified search, zoom-aware place icons (Makkah/Madinah).

## EA-7 existing-path editor (2027-01-02)
- Journey tab lists only real journeys (from → to); same-place events have
  no path to edit. Existing path drawn as visitor footprints walk it.
- Handles on the path, live drag, tap-delete, undo, reset; waypoints still
  saved as proposal, visitor footprint follows them.
- 2027-01-02 EA-10: admin map bounded side column fix + real/drawn map toggle.
- 2027-01-02 EA-11: midpoint bend drag moves one point only; explicit
  double-click/button split; straight-line path editor.
- 2027-01-02 EA-12: per-tab map overlay isolation with state restore.
- 2027-01-02 EA-13: functional per-step wizard fields in all admin tabs.
- 2027-01-02 EA-14: place marker with icon/name and top-events card.
- 2027-01-02 EA-15: searchable journey cards by event/traveler/route/date.
