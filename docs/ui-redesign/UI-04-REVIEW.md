# UI-04 · Admin dashboard and record navigation

The owner accepted UI-03 and approved UI-04 on 2026-12-02. Desktop opens with the map and Records. At wide desktop sizes the map, search results and editor fit together, with independent panel controls. Compact screens use one workspace at a time and keep the workspace switch available while scrolling.

Records searches all 21 typed collections. A selected collection restricts the query until the editor chooses **البحث في كل السجلات**. Relationship results name their parent and focus the matching editor section. Unattached shared legs are identified in Routes. Working forms stay in memory for the visit, and Review continues to operate on explicitly staged changes. Overlapping changes from two parked forms retain both the staged value and the unfinished form for resolution.

## Evidence

Windows loopback, Node 26.13.1, npm 11.20.0, Playwright 1.63.0 and Chromium 157.0.8103.80. Used the bundled dataset for production and a disposable Valley fixture for local write and navigation checks. The [screenshot gallery](../../.tools/ui-04-evidence/index.html) pairs before and after captures for entry, Records, and basemap editing. The fixture evidence also includes a wide workbench, a linked result on a phone, 200% text reflow, an overlapping shared-leg edit, and the Chromium accessibility tree.

| Check | Evidence |
| --- | --- |
| Application checks | `npm test` (68 tests), `npm run validate:data` (schema v1 and 21 collections), `npm run lint`, `npm run typecheck`, and `npm run build` passed. |
| Navigation | `node scripts/verify-admin-navigation.mjs <disposable-editor> <evidence-folder>` covers scoped English and Arabic alias search, all scopes, exact relationship focus, pointer and keyboard pane sizing, both breakpoint boundaries, map identity and camera, two parked editors, shared waypoint capture, overlapping shared-leg edits, mobile list scroll, keyboard focus return, touch and RTL reflow. [Log](../../.tools/ui-04-evidence/navigation-confirmed.log) |
| Route smoke and attribution | `node scripts/verify-shells.mjs <production> <evidence-folder>` covers both routes at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640, plus the WebGL fallback. [Log](../../.tools/ui-04-evidence/shells-handoff.log) |
| Local editorial | `node scripts/verify-admin.mjs <disposable-editor> <production> <evidence-folder>` passed the local label edit, failed save, stale revision and reapplication, approval, publication, discard and guarded browser navigation. Explicit Map workspace exposed 75% of the measured desktop area. [Local run](../../.tools/ui-04-evidence/admin-handoff.log) |
| Production proposals | The direct record and Review export actions produced byte-identical JSON and the expected filename at all four widths. Production draft reads returned 403 and the browser sent zero studio write requests. Headless Chromium cancelled the OS file writes, including a plain-text download outside the application. The verifier captured each real proposal Blob and checked its contents, leaving file creation on disk unverified. [Proposal run](../../.tools/ui-04-evidence/admin-proposals-verified.log) · [Download control](../../.tools/ui-04-evidence/downloads-control.log) |
| Shared map and editorial regression | The Phase 13 verifier passed story and layer controls with both motion preferences, Admin validation focus at 320 px, snapshot and terrain recovery, offline reopening, interrupted cache recovery, and draft rejection, approval, publication and rollback on the disposable editor. [UI and offline](../../.tools/ui-04-evidence/phase-13-ui.log) · [Editorial](../../.tools/ui-04-evidence/phase-13-editorial.log) |
| Protected files | SHA-256 matched for 83 files across the bundled dataset, real local workspace, and dependency manifests. All test mutations ran on disposable loopback workspaces. [Digest comparison](../../.tools/ui-04-evidence/protected-after.json) |

The backlog still includes the UI-03 public mobile terrain transfer increase from **209 KB to 465 KB**, physical-device testing, and manual screen-reader verification. Chromium touch emulation and accessibility-tree evidence cover the checked layouts. Other browser engines were outside this run. The standalone browser verifiers updated for the new navigation were syntax-checked. The browser workflow runs listed above provide the behavioral evidence.

## Owner-managed PR

Suggested title **UI-04 · Reorganize Admin navigation and preserve editing context**.

- Admin workspace and editor state. `src/admin/admin-editor-sessions.ts`, `admin-entities.ts`, `admin-shell.tsx`, `admin-workspace.css`, `atlas-display-fields.tsx`, `editor-section.tsx`, `entity-picker.tsx`, `history-fields.tsx`, `location-editor.tsx`, `record-discovery.ts`, `region-editor.tsx`, `route-editor.tsx`, `route-leg-fields.tsx`, `use-admin-draft.ts`, `use-route-builder.ts`, `workbench-draft.ts`, `workbench-editor.tsx`, `workbench-fields.tsx`, and `workspace-layout.tsx` in `src/admin/`.
- Shared map behavior. `src/map/map-workspace.tsx` and `src/map/studio-map.ts`.
- Browser verification. `scripts/editorial-qa.mjs`, `verify-admin-navigation.mjs`, `verify-admin.mjs`, `verify-appearance.mjs`, `verify-history-workbench.mjs`, `verify-journeys.mjs`, `verify-location-publication.mjs`, `verify-locations.mjs`, `verify-phase-13.mjs`, and `verify-routes.mjs` in `scripts/`.
- Documentation. `PROJECT_PROGRESS.md`, `docs/phase-guide.md`, `docs/ui-redesign/DESIGN_SYSTEM.md`, `docs/ui-redesign/PROGRESS.md`, `docs/ui-redesign/phases/phase-04.md`, and this handoff.

Attach the selected screenshots from the local evidence folder during owner review. UI-05 requires UI-04 acceptance and a separate approval. Original Phase 14 remains paused.
