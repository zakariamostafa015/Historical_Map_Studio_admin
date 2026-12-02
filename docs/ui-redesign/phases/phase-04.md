# UI-04 · Admin dashboard and record navigation

The owner accepted UI-03 and approved this phase on 2026-12-02. Use the [approved visual direction](../DESIGN_SYSTEM.md#approved-visual-direction) and the existing local workspace, editor, and preview contracts.

| Task | Work | Acceptance and verification |
| --- | --- | --- |
| UI-04-T01 | Add Map, Records, and Review workspaces. Keep the map next to the active task on desktop. Allow the results and editor panes together on wide desktops. Give panes keyboard and pointer resizing and explicit size and collapse controls. | All twelve destinations are reachable. At 1440 px the map, results, and editor fit together. At narrower desktop widths the map and editor have room, with a direct return to results. At compact widths the switch remains usable with touch and keyboard. |
| UI-04-T02 | Put search and scope first. Index all 21 collections by name, aliases, and stable IDs. Open related records in their parent editor with exact row focus. Retain favorites, recents, draft and date precision filters. | Verify Arabic, English, alias and ID search. Explicit widening keeps the query and filters. Verify loading, retry, no-match and empty scope states, and linked and unlinked relationships. |
| UI-04-T03 | Preserve the map, search and list context, and unfinished record editors when switching records, workspaces, and layouts. Use record-keyed memory, existing staging, and overlap checks for parked drafts. | Verify center, zoom, bearing, selected record, query, filters, and focus return. Resume two unfinished forms independently. Resume geometry capture with its previous inputs. Preserve unload confirmation, block overlapping changes, and retain read-only proposals. |

## Verification and handoff

- Run the [application checks](../MASTER_PLAN.md#verification-gate), [Admin verifier](../../../scripts/verify-admin.mjs), [navigation verifier](../../../scripts/verify-admin-navigation.mjs), and both route smoke tests. Use a disposable loopback editor for fixture imports and writes and the production build for read-only proposals.
- Verify desktop and compact panels at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640, plus the 959/960 and 1343/1344 boundaries and enlarged text. Capture paired screenshots and record keyboard, touch emulation, map continuity, and protected-file hashes.
- Carry forward the 209 KB → 465 KB mobile terrain transfer increase, physical-device testing, and manual screen-reader verification. Record evidence in [Progress](../PROGRESS.md) and stop at the owner-managed PR handoff.
