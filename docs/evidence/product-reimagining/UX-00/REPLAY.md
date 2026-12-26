# UX-00 · Reproduction notes and results

[Review](../../../product-reimagining/UX-00-REVIEW.md) · [gallery](INDEX.md) · [Playwright and adapter procedures](HARNESS.md)

26 December 2026. Windows, PowerShell, Node 26.13.1, npm 11.20.0, Next 16.4.6, TypeScript 6.0.3, Playwright 1.63.0, installed Chrome 158.0.8127.109 headless with SwiftShader. No owner revision identifier supplied. The output describes one local machine and emulated devices.

## Isolate before running

1. The owner authorized UX-00 checks only. Require a new disposable directory with no links, independent browser profiles, unused loopback ports and no credentials. This run used the temporary directory `hms-ux00-c630f89f` on C: with `app`, `runtime`, `browser` and `out` children. All product inputs came from the standalone repository. Copy only src, data, tests, scripts, public, manifests, pinned config files, existing node_modules, schema references under docs/studio-data*.json and docs/evidence/phase-01/tile-manifest.json. Copy the pinned Node and existing phase-01 browser tools separately. Exclude all workspace state, environment files and repository metadata. Never inspect live storage. No data imports, releases or restores.
2. Keep working directory at the disposable `app` for all commands. Put the copied runtime first on PATH, set `NEXT_TELEMETRY_DISABLED=1`, `STUDIO_PLAYWRIGHT` to the copied Playwright package and `STUDIO_CHROMIUM` to Chrome. The public process uses the packaged seed without an editor port. Use `STUDIO_LOCAL_EDITOR_PORT=35672` only for dev. Start separate processes. Stop if scope or ownership is uncertain.
3. The dev server had TEMP and TMP set to the box. Node options were `--permission --allow-fs-read=C:/ --allow-fs-write=<box>/* --allow-child-process --allow-worker --allow-addons --allow-net`. The preflight checked process.permission.has on synthetic paths. D: read and write were false, temp write true. No live path was probed. Node warns that subprocesses, native addons and workers limit permission guarantees. This was a routing and path check on trusted project code, not machine-wide confinement.
4. The unmodified dev save returned 500 at `workspace.ts:51`. This runtime disables file sync under its permission model. The draft and published reads remained 0. Kept that restriction. For successful tests Playwright intercepted only the copied dev UI's Studio endpoint and reconstructed the same-origin host header. A separate test process invoked the compiled `createStudioHttp` and `StudioWorkspace` with the unmodified seed, real JSON storage and sync, in a fresh private directory. A scoped filesystem facade checked the resolved root, flat children, symbolic links and both rename paths. Sibling escape and unrelated drive probes were rejected before IO. Browser and adapter operation filters allowed only edit and review. No live configuration or route fallback. Raw draft generations are excluded from evidence.
5. The successful run used `private-xdomFB` only. Other attempts used independent directories. Early harness issues included a missing Host header causing read-only preview and attempting Save while Records owned the compact pane. Restoring the local host and reopening the working match resolved them. A separate invalid-locator probe used a fresh initial workspace. Use fresh IDs on replay. The [comparison](matches.json) covers copied files, independently of workspace revisions. Each tree digest hashes sorted relative paths, one space, lowercase file SHA-256 and LF. The sandbox postbuild staged its own offline worker, the only differing file in those five trees. No deployed worker was changed.

## Commands and outcomes

Executed in the copy. Preserve the modes and omit the optional editor URL for production checks. The displayed commands assume the isolated environment above. Output paths are relative equivalents.

```powershell
npm.cmd run validate:data
node --test --test-name-pattern="^(the atlas|Admin preview|discovery ranks|the active year|only the supplied|Atlas fragment|GIS evidence|completeness derives)" .tools/tests/tests/snapshot-previews.test.js .tools/tests/tests/discovery.test.js .tools/tests/tests/editorial.test.js
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 35671
# Separate restricted dev process
node node_modules/next/dist/bin/next dev -H 127.0.0.1 -p 35672
# Separate test process
node scripts/measure-phase-13.mjs http://127.0.0.1:35671
node scripts/verify-integration-boundaries.mjs production http://127.0.0.1:35671 ../out/prod
$env:STUDIO_PHASE_13_EVIDENCE = "$box/out/off"
$env:STUDIO_PHASE_13_CHECKS = 'offline,upgrade,recovery'
node scripts/verify-phase-13.mjs http://127.0.0.1:35671
$env:STUDIO_PHASE_13_CHECKS = 'ui'
node scripts/verify-phase-13.mjs http://127.0.0.1:35671
```

- Validation passed v1–v6 with 21 collections in the v1 seed. Nine selected tests passed. Lint and typecheck exited 0. First postbuild failed because the copied tile manifest was missing. Supplied it from existing documentation, reran `npm.cmd run postbuild` and then the complete build successfully. [Checks](checks.txt) · [build](build.txt)
- Production boundary passed. The public route requested publication only. Production draft, history and write probes returned 403. No editor command signatures in sampled visitor chunks. Recovery, cached public reopening, uncached terrain, interrupted cache update and recovery passed. Story, layers and Admin passed at 1440, 768, 390 and 320. Journey checks included both motion preferences. These scenarios do not cover the failing Hejaz citation.
- No `npm test`, full publishing setup, editor mode of the boundary script, Phase 13 editorial scenario or release rehearsal. These can exercise release or rollback. No authorization to run those paths. No install, migration, backend, basemap or schema operation.
- Additional probes ran as `node ../<name>.cjs` using the [harness](HARNESS.md). `public`, `initial` and final repeats captured both surfaces, waiting for fonts and taking stills with animations disabled. `alias` and `warm` captured online and offline Hejaz. `extra`, `style` and `fragments` measured cold search, mixed input, viewport changes, links and focus. `qa` ran the editor. `contract` and `graph` exercised contract negatives and traced imports. Names in the [index](INDEX.md) normalize the output by check, surface, state and size. The appendix is a formatted record of the principal probes, not an installed test suite.
- Admin arrival replay uses the same open and shot helpers as the visitor run. Go to dev `/admin` with no API interception, confirm initial draft and publication 0, wait for terrain, record arrival, open السجلات if needed, then record Records and the first search input's bounding box. Repeat in fresh contexts. The final QA invalidation step reopened only the same isolated test store, checked workspace 6 and name revision 5, submitted a single edit removing the QA name's citation IDs, and inspected Review again. Expected and observed name revision 8 with status draft and release disabled. Never invoke the enabled release control.

## Interpreting measurements

- [Performance](performance.json) is the unchanged Phase 13 script. Each row contains three cold runs. Durations are milliseconds from navigation through the first camera mark and the ready raster selector. Tile bytes are encoded bodies. JS transfer includes browser overhead. Frame intervals are requestAnimationFrame p95, not actual GPU presentation times.
- [Probes](probes.json) lists coldMetrics tuples as search enabled ms, first result ms, observed layout shift excluding recent input and summed resource transfer bytes. Sizes are width, document width, height and sampled short elements. Short height emulates lost space only. [Style sampling](styles.json) gives computed text colors over the nearest opaque solid surface, center hit and focus. [Focused Admin field](V03-admin-typing-390x489-after.png).
- [Visitor](visitor.json) uses CSS pixel x, y, width, height. Focus tuples give key, top and height. [Records](records.json) gives width, document width, direction and search top. [Preview](preview.json) gives width, frame, snapshot and matching location buttons. Snapshot hashes are SHA-256 of UTF-8 JSON.stringify(dataset). They exclude transient workspace metadata. [Graph](graph.json) includes type edges, re-exports, literal dynamic imports, alias resolution and a synthetic rejection. It cannot establish absence of runtime-computed dependencies.
