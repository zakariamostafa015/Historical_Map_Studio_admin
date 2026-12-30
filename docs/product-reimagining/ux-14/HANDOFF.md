# UX-14 · Frontend handoff

Implemented 31 December 2026 under the owner's direction to work
through UX-08–UX-14 without asking except important yes/no decisions,
in the approved Green/manuscript direction (per-phase visual gate
superseded; design decision recorded in
[APPROVALS](../APPROVALS.md#ux-14-scope-and-review-record)).
**No screen, schema, API, dependency, backend, auth or data change.**
This phase proves replaceable persistence behind the existing ports,
runs the final verification sweep and hands the programme over.
One canonical dataset in `data/`; no records were added or changed.
[Research baseline](RESEARCH_BASELINE.md)

## What was proven

The same visitor/editor task script now runs twice in
`tests/adapter-handoff.test.ts`, with only the wiring changed:

1. **Production adapter** — `createPublishedReader(fetch)` +
   `createStudioClient(fetch)` over `createStudioHttp` +
   `StudioWorkspace` (the `/api/studio-data` shape).
2. **Second adapter** — a direct in-memory implementation of the same
   `PublishedReader` + `StudioEditorPort` contracts, honouring the
   same public projection and snapshot decoding, with no HTTP.

Both run: read published (11 characters, 20 events, 19 locations,
73 citations, 16 sources) → read draft → malformed edit rejected
(dangling citation, nothing persisted) → cited correction saved →
stale replay rejected (`stale_workspace`) → release denied before
approval → submit/approve exact evidence targets → publish →
readback (diff exactly `events:event-yarmuk`, citations intact) →
import preview bound to base revision → publication restore (draft
retained) → draft restore (publication retained) → validated
proposal export. Traces match exactly: IDs, revisions, typed error
codes, fingerprints. A draft envelope, a garbage dataset and a 503
never reach the published reader (`invalid_snapshot` / typed error).
**No screen changes when the adapter changes** — screens depend only
on the two ports, concrete adapters sit at the composition roots.

## Adapter cases AC01–AC11, reconciled

| Case | Evidence |
| --- | --- |
| AC01 scope/decode | New UX-14 tests: draft-as-published, garbage and 503 rejected; malformed edit rejected on both adapters; published fingerprint unchanged. |
| AC02 loading/retry | Visitor unavailable + retry and update-failed states (UX-11), exercised again in V02 malformed-response recovery; offline banner/reconnect (UX-13, repeated in V02). |
| AC03 cancellation | Query identity/abort is React Query's contract at the port (`signal` threaded through both readers); no dedicated late-result test — recorded as a gap below. |
| AC04 stable pages | No paginated port exists; lists are whole-snapshot projections with stable-ID ordering (discovery/comparison tests). Cursor cases are not applicable to the current API. |
| AC05 continuity | Same as AC04; scope/revision binding is proven for import preview and review targets instead (UX-11, UX-14 adapter script). |
| AC06 invalid input | Validation field paths, dangling links, unsafe URLs/geometry (data, profile, UX-08 AC06 tests); malformed edit on both adapters. |
| AC07 concurrent edit | Stale workspace/record, stale approval and import fingerprint (studio-workspace, editorial, UX-11 tests; stale replay in V02 and the adapter script). |
| AC08 ambiguous write | Serialized workspace queue and write lock (studio-workspace tests); read-only production refuses writes (403). No idempotency guarantee is claimed. |
| AC09 evolution | v1–v7 round trips, v6 public projection, writer floor (integration-migration, canonical-dataset tests). No new version proposed. |
| AC10 dependencies | Ports at composition roots only; `scripts/verify-integration-boundaries.mjs` traced for side effects (it writes evidence and drives a browser — not run as a gate here; boundary shape re-verified by the adapter test imports). |
| AC11 release boundary | Denied publish/rollback and stale revision on both adapters; positive workflow only in the isolated V04 store with readback and independent restores. |

## Verification

| Check | Result |
| --- | --- |
| V01 · behavior | 153 tests pass (151 prior + 2 new adapter tests): both adapters, malformed/stale/denied outcomes, IDs, locators, rights, revision semantics identical. Error, empty, loading, offline and reduced-motion outcomes covered across the suite and V02. |
| V02 · demonstration | [implementation.json](../../evidence/product-reimagining/UX-14/implementation.json): six viewports × visitor/Studio with reduced motion (no overflow, no sub-44px controls, Arabic RTL, no page errors); full visitor route Home → profile → family (القرابة) → comparison → event (بدر) → map → journey (static under reduced motion, no auto-advance) → source (مصادر المحطة) and back, by touch at 390 and keyboard at 1440; malformed published response → unavailable → retry recovery; offline reopen with cache boundary (published snapshot only, zero Admin/draft); Studio dashboard, media usage/rights and review by touch and keyboard; stale edit `stale_workspace`, denied release, draft restore; published fingerprint unchanged throughout. |
| V03 · visuals | Same-state before/after 1440×900 and 390×844 plus 320×640, 375×812, 430×932, 768×1024 and the full phone route in the [evidence index](../../evidence/product-reimagining/UX-14/INDEX.md). PNGs local; JSON/MD receipts pushed. Physical phones and assistive technology unverified. |
| V04 · editorial boundary | [Sandbox release](SANDBOX_RELEASE.md): denied release, approval without evidence refused, exact-evidence correction, positive publish/readback, independent publication and draft restores in a disposable store seeded from `data/`. Never live storage. |

Gates on Linux, Node 26.13.1: `npm test` (153 pass),
`npm run validate:data`, `npm run lint`, `npm run typecheck`,
`npm run build`, and the V02 browser script all pass.

Skills applied: `integration-architecture` and `integration-testing`
(ports, second adapter, AC reconciliation, denied release),
`ux-testing` (six widths, touch/keyboard, malformed/stale states),
`public-explorer-ux` and `admin-ux` (full route both surfaces),
`map-ux` (event-to-map, journey, offline cache boundary),
`motion-design` (static journey), `ui-design-system` (44px/RTL
probe), `historical-research-and-citations`,
`historical-media-iconography`, `historical-domain-modeling` and
`editorial-integrity` (baseline inventory, holds, rights, evidence
targets). Tools: Playwright with Chromium headless shell via the
existing harness pattern; no new dependency.

## Run, deploy, extend — the handoff proper

### Run locally

Node **26.x**, npm **11.x** (`.nvmrc` pins the major; `engines` in
`package.json`).

```bash
npm ci
npm run dev            # visitor + read-only Studio preview on :3000
npm run dev:edit       # local editor (loopback only) — edits persist
                       # in .studio-data/ on this machine
npm run build && npm start   # production build
```

No environment variables are required. `STUDIO_LOCAL_EDITOR_PORT` is
set by `dev:edit` itself; never set it in production.

### Deploy (Vercel)

Standard Next.js app: import the repo, framework preset Next.js,
Node 26.x, no env vars, no `vercel.json` needed. The 78 Natural
Earth II terrain tiles are committed under `public/maps/tiles/`, so
a GitHub → Vercel deploy shows terrain immediately. The offline
worker (`scripts/studio-offline-worker.js`) is staged into the build
by the `prebuild` step and served at
`/maps/vendor/studio-offline-worker.js`; it caches only the public
shell, the published snapshot and viewed terrain — never Admin or
draft. Production `/admin` is a read-only proposal surface: mutations
are refused outside the local editor, edits download as validated
JSON. **`/admin` has no authentication** — anyone with the URL can
open the read-only preview. Adding auth is a separate owner decision,
not assumed here.

### One dataset, and how to grow it visibly

`data/` (schema v7, one JSON file per collection) is the owner's
only dataset and what the deployed app shows. Add genealogy
(`relationship-claims.json`), events (`events.json` +
`event-participants.json` + `event-locations.json`), characters
(`characters.json`) and everything else **onto this same dataset** —
never a demo catalog, review seed or dataset switcher. Synthetic
records belong in `tests/fixtures/` only. Every addition needs a
stable ID, citations with exact locators, preserved uncertainty and
missing geometry where the source does not fix a place; unsupported
additions stay recorded gaps, never invented fills. After editing,
run `npm run validate:data` and `npm test`; the change is then
visible in the repo and, once deployed, in the app.

### Working / saved / published

Three revisions of the one dataset, not three datasets. **Working**
is the editor's unsaved state; **saved** is the draft revision in
the local `.studio-data` workspace; **published** is what the
visitor reads. Flow: edit → save draft → submit for review →
approve exact targets with evidence → publish. Approval never
publishes by itself; release is denied until every changed record
is approved. Draft restore and publication rollback are independent.
The owner's local `.studio-data` keeps its own revision history and
is not overwritten by repository changes; the deployed app serves
`data/` read-only, so local publishes reach visitors only when the
owner commits/exports them through his own workflow. A local
workspace still on the v1 generation upgrades once to v7 on first
v7 write (writer floor); keep a backup copy of `.studio-data`
(pointer + generation files together) before upgrading — see
`docs/security-and-deployment.md`.

### Gates

```bash
npm test
npm run validate:data
npm run lint
npm run typecheck
npm run build
# browser demonstration (see evidence INDEX for exact commands)
```

### Rollback

Plain revert of this phase's commit; no data migration, no schema
change. Programme-wide, every UX-08–UX-14 phase is a plain revert.
Data rollback is the in-app draft restore / publication rollback
above; code rollback never touches `.studio-data`.

## Gaps and owner decisions

Carried forward, none silently closed:

1. **Old QA source + 3 citations in `data/`** (Phase-09 illustrative
   route QA, cited by the shared Hijrah legs): remove/replace needs
   an owner yes/no — it changes owner data.
2. **Raster PNG manifest icons**: the manifest uses the existing
   SVG; some Android launchers prefer PNG. Owner yes/no.
3. **Traveler-icon / stop-art fields** (UX-09) and **per-usage media
   metadata** (UX-10): versioned contract proposals, separate
   approval, not adopted.
4. **Local `.studio-data` v1 → v7 upgrade**: one-way writer floor;
   back up first. Owner timing.
5. **Physical-phone verification** (including the owner's Xiaomi),
   real software keyboards, Arabic screen-reader speech and the
   hosted Vercel environment remain unverified; all mobile evidence
   is headless emulation and labelled as such.
6. Research holds in the [baseline](RESEARCH_BASELINE.md): Yarmuk
   participants, Uthman's death place, caliphate journeys, 16 empty
   Hijri years, undated events, 20 broad locators, one media asset.
7. AC03 late-result cancellation has no dedicated test; AC04/AC05
   cursor cases do not apply to the whole-snapshot API. If a future
   backend paginates, those cases become real work.
8. `/admin` in production is unauthenticated read-only preview;
   backend/auth/database/public writes were never authorized and do
   not follow automatically from this handoff.

Suggested PR title: **UX-14 · Frontend handoff**. Rollback is a
plain revert; no data migration. Live publication remains a
separate owner decision. **This completes UX-00–UX-14; no later
work is authorized.**
