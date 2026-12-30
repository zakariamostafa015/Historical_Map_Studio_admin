# UX-10 · Research and baseline

Captured 30 December 2026 on the canonical dataset in `data/` (schema
v7) before implementation. [Receipt](../../evidence/product-reimagining/UX-10/baseline.json)

## Current task, as found

- Studio opened on three workspaces (الخريطة / السجلات / المراجعة) with
  no task dashboard: no counts naming their scope or revision, no
  derived next action, and no single entry unifying records, map,
  review, media library, completeness and curation. Parked editors were
  listed, but only as an afterthought strip.
- The record explorer already searched by name, alias and ID with
  collection scope, favorites/recent/draft/precision filters and a
  result count — but the scope could not be driven from a dashboard
  shortcut, and list return relied on existing focus restoration that
  no phase had demonstrated end to end for a filtered row.
- Media: exactly one canonical asset, `media-badr-modern` (بدر اليوم ·
  ٩ يونيو ٢٠٢١, CC BY 2.0, Prof. Mortel via Wikimedia Commons), used in
  three places across features — `events:event-battle-of-badr`,
  `locations:location-badr` and the home artwork `badr-view` (fallback
  icon `flag`, Arabic alt recorded). Its editor showed rights fields
  but no usage list, no visitor-treatment summary, no replacement
  impact and no exact technical values on request.
- Aliases audited: four location names (يثرب, إيلياء, بدر الكبرى,
  Al-Kufah) already searchable through the explorer; shared artwork is
  the single Badr asset above — no other cross-era reuse exists in the
  canonical data, and none was invented.
- Rights gaps found by tracing, not by data: home embedding accepted an
  empty rights-proof citation list (`proof.every` on an empty array);
  the visitor media list used a looser link check than the location
  view and showed a blank attribution when credit was missing; the
  publication-rollback guard compared whole media records, so a
  revision bump from an edit that restored the published rights was
  treated as a revocation and blocked independent restore.
- Long Arabic records, multiple dependent uses, missing credit and
  denied display were added to the private test suite
  (`tests/media-usage.test.ts`) on the synthetic fixture; canonical
  assertions use only the real Badr asset and its three uses.

## Design decision

Per-phase visual approval is superseded by the owner's UX-08–UX-14
direction; the approved Green/manuscript direction applies. The
dashboard lives at the top of the records pane (one pane at a time on
phones), leads with the derived next action, and every count names the
working-copy scope beside the saved and published revisions. Media
usage/rights/replacement sits inside the existing media editor as a
guided section; replacement stages into review and never saves itself.
