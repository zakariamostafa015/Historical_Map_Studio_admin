# Decisions

1. **Event timeline, not calendar** — steps derive from events only.
2. **One path per character** — `visiblePath()` returns at most the segment
   into the current stop; future segments are never constructed for display.
3. **Local land base** — simplified Natural Earth 110m land polygons bundled
   in `src/journey/land.json`; visitor style is fully inline (no tiles).
   Admin adds OSM raster as a modern reference layer (admin-only), with the
   local base underneath as fallback.
4. **Border snapshots** — dataset regions currently have no geometry, so
   three coarse snapshots in `model.ts` are shown, labelled «حدود تقريبية».
   They are replaced automatically once admin-authored region geometry
   exists in the dataset. They are illustrative, not sourced borders.
5. **Character colors** — fixed palette colors for the four defaults, hashed
   palette color for others; dataset colors (incl. gold-brown) are not used
   on this surface per the no-gold rule.
6. **Admin output** — proposals are downloaded as JSON in production,
   matching the existing read-only production model; nothing writes to
   `data/*.json` from this surface yet. Wiring proposals into `dev:edit`
   persistence is follow-up work.
7. **Old surfaces retained** — `src/public/map-shell`, `src/map/*` and the
   full admin (`src/admin/*`) are not deleted; the old admin is reachable
   via «الأدوات المتقدمة». The old visitor shell (masthead/compare/atlas)
   is removed from the `/` surface only.
