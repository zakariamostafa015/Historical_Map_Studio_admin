# UX-01 recovery · Checkpoint A evidence

[Review packet and browser links](../../../../product-reimagining/ux-01/recovery/CHECKPOINT_A.md) · [Recorded assertions and image inventory](results.json) · [Legacy audit captures](../recovery-audit/INDEX.md)

Chrome 158.0.8127.109 ran the same cases in both directions at 320×640, 375×812, 390×844, 430×932, 768×1024 and 1440×900. The four phone widths used touch emulation. Recovery checks ran separately at 390 and 1440. The graph orientation assertion checks that every lower generation has a greater vertical position.

## Matched screens

| Task | السجلّ desktop | الميدان desktop | السجلّ phone | الميدان phone |
| --- | --- | --- | --- | --- |
| Stories in Green, Home in Blue | [1440](register-1440-home.png) | [1440](field-1440-home.png) | [390](register-390-home.png) | [390](field-390-home.png) |
| Atlas arrival, the Green Home | [1440](register-1440-atlas.png) | [1440](field-1440-atlas.png) | [390](register-390-atlas.png) | [390](field-390-atlas.png) |
| Family graph | [1440](register-1440-genealogy.png) | [1440](field-1440-genealogy.png) | [390](register-390-genealogy.png) | [390](field-390-genealogy.png) |
| Relationship evidence | [1440](register-1440-genealogy-source.png) | [1440](field-1440-genealogy-source.png) | [390](register-390-genealogy-source.png) | [390](field-390-genealogy-source.png) |
| Four-person comparison | [1440](register-1440-comparison.png) | [1440](field-1440-comparison.png) | [390](register-390-comparison.png) | [390](field-390-comparison.png) |
| Paused travelers | [1440](register-1440-journey-paused.png) | [1440](field-1440-journey-paused.png) | [390](register-390-journey-paused.png) | [390](field-390-journey-paused.png) |
| Undrawn leg | [1440](register-1440-journey-gap.png) | [1440](field-1440-journey-gap.png) | [390](register-390-journey-gap.png) | [390](field-390-journey-gap.png) |
| Filtered events | [1440](register-1440-directory.png) | [1440](field-1440-directory.png) | [390](register-390-directory.png) | [390](field-390-directory.png) |
| Public scope in Admin simulation | [1440](register-1440-editor-public.png) | [1440](field-1440-editor-public.png) | [390](register-390-editor-public.png) | [390](field-390-editor-public.png) |

At 320 px review the [Register tree](register-320-genealogy.png), [Field tree](field-320-genealogy.png), [Register Atlas](register-320-atlas.png) and [Field Atlas](field-320-atlas.png). The JSON inventory lists captures for all remaining widths. The paired legacy baseline includes [full graph at 1440](../recovery-audit/legacy-family-full-1440x900.png), [full graph at 390](../recovery-audit/legacy-family-full-390x844.png), [journey at 1440](../recovery-audit/legacy-atlas-journey-1440x900.png) and [journey at 390](../recovery-audit/legacy-atlas-journey-390x844.png). The benchmark and recovery captures use different datasets.

## Functional results and parity

| Browser scenario | What the check establishes | Criteria and limits |
| --- | --- | --- |
| Home | Green’s bare URL opens the real Atlas. The visible **القصص** tab opens the six-entry discovery page. The wordmark returns to the Atlas and browser Back restores Stories. English alias search resolves the fixture’s Arabic profile in both directions. | N01, P01. The Field tile card is a static preview with a working journey link. |
| Genealogy | 35 connected people, 40 edges and eight top-down generations. Zoom and fit, keyboard and touch or pointer pan, branch collapse and expansion, a different root, and exact source inspection. | G01–G03. A visible textual access path supports the same people and claims. Large-family performance and physical multi-touch remain unverified. |
| Comparison | Two tied ancestors, 2→3→4 selection, fifth-person refusal, shared edges, a case with no established shared ancestry, and roster continuity after leaving the graph. Shared events, places and journey segments use Studio’s record projections. | C01–C03, P03. The fixture has two travelers, with four as the roster limit. |
| Atlas | One MapLibre canvas and a successful existing worker request. Versioned local tiles render. At 320×640 the canvas is 529 px high (83% of viewport). At 390×844 it is 733 px (87%). Both use the full space between header and navigation on arrival. Zoom, reset, fit, events layer and overlapping marker choice are exercised. | M01–M05. Natural Earth II credit remains visible. Region label-only and scoped reference tile behavior are separate from numeric camera checks. |
| Journeys | Both traces have moving markers. Pause freezes elapsed time. A linked event round trip restores the paused cursor and the benchmark map anchor with 0 px measured drift. Resume advances from that cursor. Seeking reaches a gap with zero markers, and previous and next reach linked stops. One traveler can be toggled off. Reduced motion keeps the stop controls with static traces. | J01–J04. Measurements compare UI progress and the actual MapLibre view on the synthetic path. |
| Continuity | An event search and map round trip preserve query, category, year, record type and result focus. The prototype offers an in-product return and supports browser Back. Gregorian display and an unlocated/undated result work. | T01–T03, N02. Directory-level chronology and user-stepped journey playback are covered. The wider legacy catalogue and setting combinations remain open review subjects. |
| Editor | Missing locator focuses the invalid field. A corrected record saves privately. Restricted media falls back. Saved review and immutable public preview stay distinct. Release is disabled. | E01–E05 workflow ownership is mapped in the packet. The representative event workflow is a simulation. |
| Recovery | Unknown ID has a useful recovery route. Atlas retries after denied terrain requests. POST is denied and the production API, canonical JSON, and production offline worker paths are unavailable on the prototype origin. | N02, M05. Physical browsers, assistive technology, networked reference tiles and installed offline mode remain outside the run. |

## Commands and isolation

```powershell
$node = '.tools/node-v26.13.1-win-x64/node.exe'
$directions = 'docs/product-reimagining/ux-01/recovery/directions'
& $node "$directions/serve.mjs"
# In a second terminal
& $node "$directions/verify.mjs"
& $node node_modules/typescript/bin/tsc -p "$directions/tsconfig.json"
& $node node_modules/eslint/bin/eslint.js $directions --max-warnings=0
```

- The runner compiled 45 first-party modules at startup using the installed TypeScript compiler. The prototype type check and lint passed under the existing pins. Playwright was the existing local browser instrumentation. No dependencies were installed.
- Studio’s pinned `npm test` passed all 108 tests. `npm run validate:data` checked the packaged v1 data and all six contracts. Production `npm run typecheck` and `npm run build` passed in a disposable copy with packaged inputs and no editor port. Next reported a workspace-root inference warning for the nested copy. The loopback prototype runner has its own explicit roots.
- Repository-wide lint with warnings treated as errors reported two prior unused variables in [the rejected v1 runner](../../../../product-reimagining/ux-01/prototype/main.mjs:81) and [the audit harness](../../../../product-reimagining/ux-01/recovery/audit-browser.mjs:125). Lint on the recovery directions passed.
- A check against the earlier UX-01 protected input digest matched all 243 inventoried production source, script, seed and pin files in the compared subset. The browser harness allowed same-origin reads only. The checked prototype paths expose no product writer or worker registration. The shared terrain and worker files are loaded from Studio’s existing local assets.
- An initial browser pass exposed a MapLibre stylesheet ordering issue and a graph pan locator that missed blank canvas over the graph scene. The map now retains its full height after the stylesheet loads. The locator now tests an unobstructed point on either the scene or its background. The gap capture waits for MapLibre to become idle after the step.

