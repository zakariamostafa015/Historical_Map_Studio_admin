# Phase 00 verification and manual PR handoff

**Ready for manual PR · 22 November 2026.** Implementation tasks P00-T01 through P00-T07 are complete. P00-V01 passed. P00-A01 technical criteria are met. P00-H01 awaits the owner's PR and acceptance. Phase 01 requires separate authorization.

## What the branch contains

| Tasks | Deliverable |
| --- | --- |
| P00-T01, P00-T02 | Independent repository boundary, exact toolchain and [dependency audit](dependency-audit.md). |
| P00-T03, P00-T04 | Standalone Next.js/TypeScript app, npm lockfile, ESLint, compiled Node tests, local Arabic fonts, semantic tokens, source alias and blueprint directories. |
| P00-T05, P00-T06 | Original asset protections and [inventory](asset-inventory.md), setup instructions, architecture decisions, changelog, issue register and local task tracker. |
| P00-T07 | Arabic map and administration shells, current-page navigation, keyboard skip target and error recovery. |

## Automated checks

| Verification | Result |
| --- | --- |
| Runtime | Node 26.13.1 Lithium LTS and npm 11.20.0. |
| Fresh clone and install | `git clone --no-hardlinks --branch codex/phase-00` into a fresh directory, then `npm ci --strict-peer-deps --no-fund --no-audit`. Exit 0. The lockfile had the same SHA-256 before and after installation. The comparison used the clone's native line endings. |
| Tests | `npm test` passed all three tests. They cover valid empty and invalid data roots, unexpected files and directories, both shell renderings, selected links, skip target, error announcements and retry control. |
| Data | `npm run validate:data` verified zero canonical collections. |
| Code | `npm run lint` passed with zero warnings. `npm run typecheck` generated route types and passed. |
| Production | `npm run build` compiled and prerendered both application routes and the local icon. `npm start -- --hostname 127.0.0.1 --port 3382` served the production smoke run. |
| Git | `git diff --check` and `git diff --check main...HEAD` passed. The original bundle and detailed progress log are Git-ignored. |

Development ran at `http://127.0.0.1:3381` with Next's dev server bound to loopback. The in-app browser displayed the map and navigated to administration. Instrumented Chrome **157.0.8103.80** with Playwright **1.63.0** exercised both development and production.

## Browser evidence

| Viewport | Input and result | Production captures |
| --- | --- | --- |
| 1440 × 900 | Keyboard skip link focused main. Shift+Tab focused administration, Enter navigated, and the map link returned to the initial route. | [Map](evidence/phase-00/1440-map.png) · [Administration](evidence/phase-00/1440-admin.png) |
| 390 × 844 | Touch navigation passed in Arabic RTL with reduced motion. | [Map](evidence/phase-00/390-map.png) · [Administration](evidence/phase-00/390-admin.png) |
| 320 × 640 | Touch navigation passed at the narrowest width. The empty-state message wraps within the page. | [Map](evidence/phase-00/320-map.png) · [Administration](evidence/phase-00/320-admin.png) |

The six production captures were visually reviewed. Each route had its expected title, heading, current link and locally loaded font. Navigation targets measured at least 44 × 44 CSS pixels. Checks found zero horizontal overflow, active animations, console warnings or errors, external requests, worker starts, or raster and tile requests in the final normal-flow runs.

An additional production build in a disposable clone injected separate server exceptions into the administration page and root layout using a test cookie. Both showed the Arabic error boundary. Clearing the cookie and pressing Enter on the retry button recovered the administration page in each case. The probes were removed from the checkout. [Error feedback](evidence/phase-00/390-error.png)

To repeat the browser checks, install the optional browser harness under ignored local tooling. Run the following in a separate PowerShell session with the pinned Node on PATH and the production server listening on port 3382.

```powershell
npm.cmd install --prefix .tools/browser --no-save --package-lock=false playwright@1.63.0
$env:STUDIO_CHROMIUM = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node scripts/verify-shells.mjs http://127.0.0.1:3382 .tools/screenshots
```

The recorded run used the same Playwright release from the workstation cache via `STUDIO_PLAYWRIGHT`. Point `STUDIO_CHROMIUM` at your Chromium executable when its location differs.

## Decisions and checkpoint

- Initial verification found an anonymous PostCSS export, a missing browser icon, and framework-generated configuration changes. The fixes are included. The browser check waits for the route title to finish streaming.
- Basemap selection is open. The supplied Natural Earth I bundle differs from the required Natural Earth II terrain. The original raster stayed local. Map alignment, rendering performance, attribution display, data reference integrity and deterministic exports become applicable when their features arrive. Historical records, database schemas and public APIs had zero changes.
- The pinned ESLint release carries an upstream maintenance warning. Package versions match the audit. [Issue register](issues.md)
- For the first manual PR, publish local `main` at `f82c90b`, publish `codex/phase-00`, then select `main` as the base and `codex/phase-00` as the compare branch. The owner supplies the PR link and acceptance. Work stops at this checkpoint.
