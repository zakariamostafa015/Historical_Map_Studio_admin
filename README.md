# Historical Map Studio

Standalone Arabic RTL workspace for preparing historical maps. Phase 00 provides the map shell at `/` and the administration shell at `/admin`. Both run without external map services or a database. The [blueprint](HISTORICAL_MAP_STUDIO_BLUEPRINT.md) defines phase order and acceptance.

## Local setup

Use Node **26.13.1** and npm **11.20.0**. On Windows x64, the following boots a fresh checkout from PowerShell, verifies the official archive, and sets PATH for the current shell.

```powershell
$nodeFolder = 'node-v26.13.1-win-x64'
$release = 'https://nodejs.org/dist/v26.13.1'
New-Item -ItemType Directory -Force .tools | Out-Null
Invoke-WebRequest "$release/$nodeFolder.zip" -OutFile ".tools/$nodeFolder.zip"
$expected = 'e2edda75bfb089654705cf65a13b58933bfd5f57148e8ebda916f58a2474f1f7'
if ((Get-FileHash ".tools/$nodeFolder.zip" -Algorithm SHA256).Hash -ne $expected) {
  throw 'Node archive checksum mismatch'
}
Expand-Archive ".tools/$nodeFolder.zip" -DestinationPath .tools -Force
$env:Path = "$(Resolve-Path ".tools/$nodeFolder");$env:Path"
node --version
npm.cmd --version
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1
```

Open [the Studio](http://127.0.0.1:3000). For later shells, repeat the PATH line with `$nodeFolder = 'node-v26.13.1-win-x64'`. On other platforms select the exact version in `.nvmrc` with your Node version manager, verify npm, then run `npm ci` and `npm run dev`.

## Verification and workflow

Run `npm test`, `npm run validate:data`, `npm run lint`, `npm run typecheck`, and `npm run build`. Use `npm start` to serve the production build. The data check expects an empty Phase 00 baseline. The local Arabic typeface and both routes are included in the build.

The local `PROJECT_PROGRESS.md` records each task. The user owns all Git and GitHub operations, including read-only checks, branches, commits, pushes, and PRs. The agent stops at each verified local handoff. The user's confirmation of PR acceptance authorizes the next phase through Phase 14.

Original map assets belong outside the web root. The current shells run without them. See the [geospatial pipeline](docs/geospatial-pipeline.md) for the local Phase 01 basemap proof, and the [asset inventory](docs/asset-inventory.md) and [issue register](docs/issues.md) for provenance and open work. Future JSON writes belong to a validated local development adapter, while deployed previews remain read-only.
