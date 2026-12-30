# Historical Map Studio

Standalone Arabic RTL workspace for preparing historical maps. The map at `/` opens on Natural Earth II terrain and offers an OpenStreetMap reference mode. The administration workspace at `/admin` keeps the map visible while you browse records, review changes, and preview a draft. The [blueprint](HISTORICAL_MAP_STUDIO_BLUEPRINT.md) defines phase order and acceptance.

For instructions on using the features available in each phase, see the [Historical Map Studio phase guide](docs/phase-guide.md).

The Product Reimagining programme (UX-00–UX-14) is complete. The [UX-14 frontend handoff](docs/product-reimagining/ux-14/HANDOFF.md) is the operator entry point: how to run and deploy (Vercel, Node 26.x, no env vars, terrain tiles in the repo, offline worker), the single-dataset rule for `data/` and how to add genealogy, events and characters visibly, the working/saved/published flow, gate commands, rollback, known gaps and the open owner decisions. Progress: [docs/product-reimagining/PROGRESS.md](docs/product-reimagining/PROGRESS.md).

## Local setup

Use Node **26.x** and npm **11.x**. On Windows x64, the following boots a fresh checkout from PowerShell using a verified Node 26.13.1 archive and sets PATH for the current shell.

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

Open [the Studio](http://127.0.0.1:3000). For later shells, repeat the PATH line with `$nodeFolder = 'node-v26.13.1-win-x64'`. On other platforms select the Node major in `.nvmrc` with your Node version manager, verify npm, then run `npm ci` and `npm run dev`.

The checkout includes the 78 verified Natural Earth II tiles under `public/maps/tiles`. To reproduce them, follow the [geospatial pipeline](docs/geospatial-pipeline.md) and run `npm run stage:terrain`. The command verifies all 78 checksums using the prepared Phase 01 tiles under `processing/phase-01-proof/site/tiles` or a path supplied as an argument.

## Map workspace

In `/admin`, open **المواقع** and choose **إضافة موقع** to look up an offline reference or enter a location manually. Review and confirm each reference before saving. Historical geometry has separate fields for coordinates, evidence, and uncertainty. [Location editor guide](docs/admin-user-guide.md)

The public map shows locations from the published snapshot. Use **اختيار موقع من الخريطة** to search Arabic names, English names, and aliases, including places whose historical position is unknown. Select a marker or a list result for details and citations. The map provides category, location visibility, and label controls.

- **Historical** shows label-free regional terrain. Above camera zoom 5 the same imagery is enlarged. Use **إعادة العرض الإقليمي** to return to the regional view.
- **Reference** requests the current viewport from OpenStreetMap Standard and offers local search over seven approximate reference points. If tile requests fail, search, selection, and coordinate copy still work in the open workspace. [Tile usage policy](https://operations.osmfoundation.org/policies/tiles/) · [Attribution and license](https://www.openstreetmap.org/copyright)
- Click or tap the map to select and copy a WGS 84 point. With the keyboard, move the focused map with the arrow keys, then use **تحديد المركز ونسخه**. Coordinates copy in `[longitude, latitude]` order.

## Map appearance

In `/admin`, open **السجلات** and choose **الأنماط**. Create a style from a raster preset or duplicate an existing style. Use **مظهر العمل** and **المظهر المنشور** to compare at the same camera. The tint covers land and water together. The label tab previews Arabic or English using approximate reference points visible only in the editor. On a narrow screen, use **عرض المعاينة على الخريطة** to see the map.

Choose **تعيين كنمط افتراضي** to activate a variation for its basemap or set it as the shared label style. In the local editor, save the draft, review Changes, and publish. The public map uses the published raster defaults. Preview deployments can download proposals as JSON.

Use **الأنماط → أنماط المواقع** for shared or category marker and label defaults, and **مظهر هذا الموقع** for individual overrides. Compare working, saved, and published appearances on the same map. The Changes panel can restore the publication before the latest eligible location release while retaining the saved draft.

Use **السجلات → الأقاليم** to edit cited historical names, label placement, and supported boundaries. The public map can apply a named era and a Hijri or Gregorian year together. Its undated overview includes the label-only **الحجاز** record. [Region workflow](docs/phase-guide.md#phase-07--edit-and-explore-historical-regions)

Choose **تشغيل الرحلات** on the public map to explore the bundled Hijrah sample through 3 AH. In admin, preview cited journeys against the working, saved, or published version. [Journey playback guide](docs/phase-guide.md#phase-11--play-and-preview-journeys)

The production public map can reopen offline after an online visit. Wait for **الخريطة جاهزة للفتح دون اتصال** before leaving. The cached view includes published history and viewed Natural Earth terrain on the same browser and origin. [Phase 13 guide](docs/phase-guide.md#phase-13--layers-journey-story-and-offline-reopening)

## Verification and workflow

Run `npm test`, `npm run validate:data`, `npm run lint`, `npm run typecheck`, and `npm run build`. Use `npm start` to serve the production build. The data check verifies the schema and every collection of the one canonical dataset in `data/` (schema v7). [Data contracts](docs/data-contracts.md) · [Phase 07 verification](docs/phase-07-verification.md)

The local `PROJECT_PROGRESS.md` records each task. The user owns all Git and GitHub operations, including read-only checks, branches, commits, pushes, and PRs. The agent stops at each verified local handoff. Product Reimagining UX-00–UX-14 is complete; no later phase is authorized. Live publication, backend, auth and database work each require separate explicit owner approval.

Original map assets belong outside the web root. See the [asset inventory](docs/asset-inventory.md) and [issue register](docs/issues.md) for provenance and open work.

Run `npm run dev:edit` and open `/admin` to edit a basemap label, compare it with the published version, and submit the saved revision for review. Approve the saved changes in **التغييرات** before publishing locally. Use **اكتمال البيانات** to see research gaps. Local changes are stored in `.studio-data`. In production, use Exports to download proposed changes for review. [Editing and recovery instructions](docs/security-and-deployment.md)
