# UX-14 · Research and baseline (T01)

Captured 31 December 2026, before any UX-14 change, under the owner's
direction to complete UX-08–UX-14 without asking except important
yes/no decisions. Nonvisual scope: this phase changes no screen. It
proves replaceable persistence behind the existing ports, runs the
final verification sweep and writes the handoff. Before/after captures
are therefore same-state pairs, and the adapter pair is proven by
running the same task script through both wirings.

Machine receipt: [baseline.json](../../evidence/product-reimagining/UX-14/baseline.json)
(per-file SHA-256 of every `data/*.json`, collection counts, six-period
reconciliation, audit finding counts).

## The one canonical dataset, frozen

`data/`, schema v7: 11 characters, 20 events, 19 locations, 73
citations, 16 sources, 29 event-participants, 25 event-locations,
4 routes (stops-only, undrawn), 7 route-segments, 2 shared-route-legs,
4 relationship-claims, 3 event-relations, 1 media asset, 1 home
curation, 2 regions, 2 maps. No record was added, changed or removed
in UX-14.

| Period | Window | Events | People | Places | Journeys |
| --- | --- | ---: | ---: | ---: | ---: |
| العهد المكي | 610–622 | 3 | 6 | 6 | 4 |
| العهد المدني | 622–632 | 9 | 7 | 12 | 4 |
| خلافة أبي بكر | 632–634 | 5 | 3 | 6 | 0 |
| خلافة عمر | 634–644 | 5 | 2 | 5 | 0 |
| خلافة عثمان | 644–656 | 7 | 5 | 6 | 0 |
| خلافة علي | 656–661 | 5 | 3 | 3 | 0 |

Shared transition years are inclusive, so period rows overlap by
design; distinct totals are the collection counts above.

## Holds, fictional tests, release permissions — kept separate

- **Research holds** (never filled by invention): Yarmuk has no
  documented participants; Uthman's death has no linked place; no
  caliphate-period journeys; 16 empty Hijri years (4, 8–10, 26–34,
  37–39); no undated events; 20 broad locators await edition-level
  verification (53 precise locators recorded); 7 approximate locations
  display 5–6-decimal modern-reference coordinates; only one
  rights-reviewed media asset; 4 people without kinship, 7 without a
  journey, 5 without a place; 19 events without media. The Phase-09
  QA source and its 3 citations remain inside `data/` (4 private
  labels in the audit) pending an owner yes/no on removal.
- **Fictional tests**: synthetic records live only in
  `tests/fixtures/`; the 40-person UX-06 tree was a design study and
  was never merged into owner data.
- **Release permissions**: none are granted by this phase. The V04
  rehearsal runs only in a disposable store seeded from `data/`.
  Live publication always requires separate explicit owner approval.

## Contract trace (before changing behaviour)

- Visitor port: `PublishedReader` in
  `src/services/studio/published-reader.ts` — one method,
  `readPublished(signal?)`, decoding through `decodeSnapshot`, which
  rejects a draft envelope, a bad revision and an invalid dataset
  shape with typed `invalid_snapshot` before anything renders.
- Editor port: `StudioEditorPort` in
  `src/services/studio/editor-port.ts` — `read`, `readDraftRevision`,
  `mutate`, `previewImport`, `exportProposal`. Screens depend only on
  these two ports; concrete adapters sit at the composition roots
  (`src/public/map-shell.tsx`, `src/admin/admin-entry.tsx`).
- Production wiring: `createPublishedReader(fetch)` and
  `createStudioClient(fetch)` over `/api/studio-data`
  (`createStudioHttp` + `StudioWorkspace` locally; read-only packaged
  seed in production).
- Unresolved contract proposals carried forward, none adopted:
  traveler-icon/stop-art fields (UX-09) and per-usage media display
  metadata (UX-10) would each need a versioned proposal and separate
  owner approval. Schema stays v7; the v6 public projection and
  v1–v7 round trips are covered by existing tests.
