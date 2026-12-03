# UI-05 · Record editing and map handoffs

The owner accepted UI-04 and approved UI-05 on 2026-12-02. The redesign groups long forms into task sections. Phone editors use **القسم**, while desktop editors show a section overview with required and optional information. Advanced disclosures retain stable IDs, raw GeoJSON, and technical display settings.

Citation pickers show the source, exact locator, and supported claim. Editors can search by source, claim, locator, and linked record. Relationship rows show readable Arabic role labels and retain the original values. Opening or creating a linked record preserves the parent editor’s input, section, and scroll position. Location, Region, and Route map capture can be applied to the working form or cancelled independently. The existing editorial actions, review requirements, and preview boundaries govern persistence.

## Evidence

Windows loopback, Node 26.13.1, npm 11.20.0, Playwright 1.63.0, and Chromium 157.0.8103.80. Writes ran against disposable loopback copies. The production build used the packaged snapshot.

| Check | Evidence |
| --- | --- |
| Matched editor captures | Twenty before-and-after pairs for Character, Event, Route, Region, and Location at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640. [Gallery](../../.tools/ui-05-evidence/index.html) |
| Application gates | `npm test`, `npm run validate:data`, `npm run lint`, `npm run typecheck`, and `npm run build`. [Exit codes](../../.tools/ui-05-evidence/gate-results.json) |
| Record workflows | `node scripts/verify-record-editors.mjs <disposable-editor> <evidence-folder>`. Checks source, claim, locator, and linked-record search, exact return and create-and-link, validation recovery, map cancellation and focus, and RTL reflow. [Browser results](../../.tools/ui-05-evidence/record-editors-handoff.log) · [Capture and accessibility evidence](../../.tools/ui-05-evidence/flows/) |
| Navigation | `node scripts/verify-admin-navigation.mjs <disposable-editor> <evidence-folder> --seeded`. Passed 21 collection scopes, keyboard and pointer sizing, editor expansion and width restoration, breakpoint changes, single map instance and camera continuity, mobile focus, parked editors, and overlapping shared-leg recovery. [Log](../../.tools/ui-05-evidence/navigation-final.log) |
| Route and workbench editors | `node scripts/verify-routes.mjs <fresh-route-copy> --editor-only` and `node scripts/verify-history-workbench.mjs <fresh-workbench-copy> --editor-only`. Passed shared geometry, GeoJSON import/export, draft authoring, selective citation relinking, publication, and rollback. The current public shell has its own regression run. [Routes](../../.tools/ui-05-evidence/routes-editor.log) · [Workbench](../../.tools/ui-05-evidence/workbench-handoff.log) |
| Location previews and appearance | `node scripts/verify-location-publication.mjs <disposable-editor> <production> <evidence-folder> --editor-only` passed Working, Saved Draft, and Published map previews, cited location publication, and rollback. The appearance verifier exercised live raster and label controls, failed-save recovery, reload, and local style publication on desktop. A separate `--production-only` pass verified style preview section and focus return, keyboard controls, and repeatable downloads at 390 and 320 px. [Location previews](../../.tools/ui-05-evidence/location-previews.log) · [Appearance desktop](../../.tools/ui-05-evidence/appearance-final.log) · [Appearance phones](../../.tools/ui-05-evidence/appearance-mobile.log) |
| Production and editorial | The shell verifier passed both routes and WebGL fallback. The Admin verifier exercised failed saves, stale revision recovery, publication, browser Back, and matching production proposal contents with zero writes. The Phase 13 verifier passed story and layers with both motion preferences, terrain and snapshot retry, the 5,000-point chooser, offline reopening, and cache update recovery. The disposable editor passed draft, rejection, approval, publication, and rollback. [Shells](../../.tools/ui-05-evidence/shells-final.log) · [Admin and proposals](../../.tools/ui-05-evidence/admin-handoff.log) · [Public](../../.tools/ui-05-evidence/phase13-final.log) · [Editorial](../../.tools/ui-05-evidence/editorial-final.log) |
| Protected files | 83 SHA-256 digests across bundled data, the live editor workspace, and dependency manifests. [Before](../../.tools/ui-05-evidence/protected-before.json) · [After](../../.tools/ui-05-evidence/protected-after.json) |

Manual screen-reader and physical-device coverage remain outstanding. Chromium touch emulation and the captured accessibility tree cover the checked layouts. The Location and workbench loopback runs recorded a Next.js development warning for an unused preload of the framework error stylesheet. Carry forward the UI-03 public mobile terrain transfer measurement of 209 KB → 465 KB.

The legacy Location verifier has an intermittent coincident-point chooser check. A click can open a single location directly where the verifier expects the chooser. The same saved points reproduced the behaviour on the UI-04 source baseline. The targeted Location editor, three-snapshot preview, and publication and rollback checks passed. [Legacy run](../../.tools/ui-05-evidence/locations-complete.log) · [Baseline comparison](../../.tools/ui-05-evidence/overlap-comparison.log)

## Owner-managed PR

Status **Ready for manual PR**. The owner records acceptance after the PR checkpoint.

Suggested title **UI-05 · Redesign record editing and map handoffs**.

- Admin forms and session behavior. See the [local staging inventory](../../.tools/ui-05-evidence/staging.txt) for the exact source and verification files.
- Map editing presentation. Stage `src/map/route-features.ts` and `src/map/studio-map.ts` for the selected route vertex indicator.
- Documentation. Stage `PROJECT_PROGRESS.md`, `docs/phase-guide.md`, the redesign Design System and Progress, the UI-05 brief, and this handoff.
- Attach selected before-and-after pairs and the relevant workflow captures from the local gallery. Screenshots and verification logs are in the ignored evidence directory.
