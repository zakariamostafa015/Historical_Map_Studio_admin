# Journey redesign 2027 — plan

Owner-approved prototype («حلو خالص», 2027-01-01). UI only; `data/*.json`
is owned by a parallel task and was not edited here.

## Visitor (`/`)
- Character **event timeline**, not a calendar: one step per event involving
  a selected character; empty months/years do not exist.
- Up to 4 characters share time (default: النبي ﷺ، أبو بكر، عمر، علي);
  picker from dataset characters.
- Each character shows **one path only**: many small fast footprints, same
  journey duration (2.6s) however far, path stays after arrival, erased when
  the next journey starts, future paths never visible, same-place events
  start no journey.
- Dynamic event card: date, place, type-colored patterned strip, story,
  image when the event has one (pattern otherwise), participant chips
  (tap → bio + genealogy), source, prev/next/autoplay + step dots.
- Palette: luminous sand land, turquoise sea, emerald/coral. No gold, not
  pale, not dark, no cartoon. Name medallions, no faces, no camel.
- No modern borders or country names for visitors. Zoom-aware place
  labels (cities first, minor places only when zoomed in) — uncrowded at
  390px. Place tap → chronological events card over the map.
- Approximate historical border snapshots change with event time.
- Arabic RTL, keyboard (arrows/space/Escape), reduced-motion support.

## Admin (`/admin`) — half the system
Simplified surface where every new element is authorable with choices, no
raw JSON/IDs: place (search/tap a REAL modern map, admin-only names,
coordinates auto-filled), event (title/story/date+approximate/type/place/
participants/source/image-or-pattern), character (name/color/bio),
genealogy relation, border polygon (tap points, undo, name/theme/period).
Journey stops derive from events+participants. Preview-as-visitor merges
proposals in-memory. Production output = proposal JSON download (existing
model: mutations 403 in production, `dev:edit` locally). Old admin remains
reachable under «الأدوات المتقدمة».

## Implementation
- `src/journey/model.ts` — pure DTO + stops/timeline/one-path state machine/
  footprints/genealogy/zoom tiers (unit-tested).
- `src/journey/server-data.ts` — server component loads via existing
  `src/services/studio/seed.ts`; React never imports `data/*.json`.
- `src/journey/land.json` — bundled simplified Natural Earth 110m coastline
  (public domain), clipped to the region; inline MapLibre style; external
  tiles are enhancement only (admin OSM), visitor map never blank, markers
  not gated on tile load.
- `src/journey/visitor.tsx` + `visitor.css`, `admin-easy.tsx` + css,
  `map-style.ts`. `src/app/page.tsx` renders the new visitor;
  `src/app/admin/page.tsx` renders the simplified admin.

## Easy-admin completion (owner-approved 2027-01-02, phased commits)
Non-technical data-entry admin, wizard categories step-by-step with
progress, map + visitor preview beside fields on desktop (use white space).
- EA-0: this plan/progress/changelog.
- EA-1: model DTO — sources, citations, media library, record status,
  citation links, place alternative names + icon, journey waypoints.
- EA-2: easy admin wizard + citation picker (existing sources, new
  citation = source/locator/claim) + edit existing in every tab +
  status badges + pre-save warnings.
- EA-3: proposals send-for-review + import into advanced admin as draft.
- EA-4: editable journey waypoints (drag/add/remove on admin map, live
  preview; visitor footprints follow waypoints, avoid sea).
- EA-5: media library picker/add (source+license), place alternative
  names, unified search, place icon picker (zoom-aware visitor icon).
Advanced admin stays for technical work and final publish (separate
permission). Visitor design = approved prototype, unchanged except
place icons and waypoint paths.
