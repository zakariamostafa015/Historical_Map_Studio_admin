# Local JSON editing and read-only previews

## Start a local editor

`npm run dev:edit` stages the MapLibre worker and starts Next.js on `http://127.0.0.1:3000`. If that port is occupied, use `npm run dev:edit -- --port 3393` and use the corresponding origin. Stop any ordinary Studio development server in the same checkout before starting the launcher from the repository root. Open the exact `127.0.0.1` address reported by the launcher. Keep the editing server on loopback without a tunnel or reverse proxy.

Ordinary development and production read the published seed packaged in the build. The administration workspace can preview label changes in memory and download a validated JSON proposal in either environment. The local editor reads both local snapshots. It requires the exact loopback host and same origin to save or publish.

## Edit a basemap label

1. Open `/admin` and choose **السجلات**. Pick a record in **خرائط الأساس**.
2. Edit the Arabic label and optional English label in the inspector. **مراجعة التغييرات** compares the working version with the published version.
3. In the local editor, choose **حفظ المسودة**, send the saved change for review, and approve it in **التغييرات**. Choose **نشر المسودة** to publish the approved revision. The public map at `/` reads the published labels.
4. If another tab saves first, use **تحميل أحدث نسخة** to compare the latest labels with your pending edits. Review the differences before reapplying your edits and saving again.

In preview mode, **حفظ المسودة** is disabled. Choose **تنزيل JSON** directly in the inspector or review panel to keep a copy of your working labels before switching to the local editor. **التصدير** also downloads the working dataset as JSON.

## Inspect and change snapshots

```powershell
$studioOrigin = 'http://127.0.0.1:3000'
$studioEndpoint = "$studioOrigin/api/studio-data"
$draft = Invoke-RestMethod "$($studioEndpoint)?snapshot=draft"
$published = Invoke-RestMethod "$($studioEndpoint)?snapshot=published"
```

POST accepts `edit`, `preview-import`, `apply-import`, `review`, `publish`, `rollback` and `rollback-publication`. Each operation carries the latest `baseRevision` from the response's `workspaceRevision`. Edits list upsert and delete operations with a collection, ID and expected record revision. Use null for the expected revision on creation. The server assigns revision and timestamp metadata to direct edits. See [the protocol](../src/services/studio/protocol.ts) for the request fields.

Send `review` with `decision` set to `submit`, `approve`, or `reject`, a `reviewer`, and the saved `targets`. Each target names `collection`, `id`, `revision` and `kind`. For `upsert`, use the saved draft record revision. For `delete`, use the published record revision for the pending deletion. Approval requires `checklistConfirmed: true`. Rejection requires a reason in `notes`. Each successful review returns a new workspace revision while preserving the saved draft revision. Read the latest draft after each decision. The loopback workspace stores the decisions and reasons in its generation history. [Editorial steps](phase-guide.md#phase-12--review-changes-and-maintain-the-dataset)

Publish after the required saved targets are approved. An unapproved batch returns `422 unapproved_publication` with the affected records.

```powershell
$headers = @{ Origin = $studioOrigin }
$publish = @{ operation = 'publish'; baseRevision = $draft.workspaceRevision }
Invoke-RestMethod $studioEndpoint -Method Post -Headers $headers -ContentType 'application/json' -Body ($publish | ConvertTo-Json -Depth 100)
```

Preview and apply accept the dataset envelope. Use the preview's returned fingerprint and base revision when applying the same dataset. A conflict returns a 409 response. Reload the snapshot and reconcile changes, or preview the import again. A 422 response includes field-level errors for invalid data. An accepted edit changes the draft. Publish updates the separate published snapshot. The draft response includes the mutation history.

The client adapter exposes repositories, query and mutation options, and `exportProposal`, which returns a validated JSON Blob and filename. A deployed preview can export proposed changes without a write request.

## Backup and recovery

The ignored `.studio-data` directory contains immutable generation files and `active.json`. Each generation holds both complete snapshots, the current local review decisions, and its predecessor. Shut down the editor and copy the entire directory to a separate backup location. Keep the pointer and generation files together. The saved-draft and published JSON downloads in **التصدير** provide validated dataset copies. Keep the workspace directory backup for restoring revision history and local review decisions.

### V7 generation format and writer compatibility

From the first v7 generation, the top-level generation envelope stores `writerDatasetFloor: 7`. The same pointer switch activates the floor and the first v7 draft. Each subsequent generation preserves the floor, including after independent restores of earlier datasets. An export contains only its dataset and omits the floor and private decisions. The loopback API checks writer capability before parsing the body and again inside the serialized mutation. An older strict workspace adapter rejects the new generation envelope. Keep a compatible writer with the workspace and retain a complete backup for recovery.

Use `acceptDataset=7` to negotiate reads and `X-Studio-Writer-Dataset: 7` for local authoring. Legacy public reads of a v7 publication receive the same publication revision with a safe v6 projection or an explicit incompatibility response. The same-origin local editor sends both declarations for its private comparison read of the published head. The Atlas reader requests the public representation and the offline worker caches only the negotiated production response. [Approved v7 contract](product-reimagining/ux-03/CONTRACT_V7.md)

The appearance editor uses the same revision-checked local draft. Its publication request checks the saved changes before activating a new version. If the draft also contains unrelated records or basemap configuration changes, the Changes panel lists them and keeps the draft available for review.

For a normal rollback, use **استعادة المسودة** in Exports or POST `rollback` with the current `baseRevision` and an earlier `draftRevision` listed in the change log. Revision 0 restores the seed into a new draft. Review the restored changes before a new publication.

```powershell
$draft = Invoke-RestMethod "$($studioEndpoint)?snapshot=draft"
$rollback = @{ operation = 'rollback'; baseRevision = $draft.workspaceRevision; draftRevision = 0 }
Invoke-RestMethod $studioEndpoint -Method Post -Headers $headers -ContentType 'application/json' -Body ($rollback | ConvertTo-Json -Depth 100)
```

If a process stops during a save, the previous active pointer remains authoritative until the replacement has completed. An interrupted process can leave `write.lock`, a temporary pointer, or an unreferenced generation. After shutting down every local Studio editor, preserve any leftover `write.lock` under a different name before restarting. Leave unreferenced files out of the active chain.

If the active pointer or active generation is corrupt, the API reports `corrupt_workspace`. With the editor stopped, preserve the affected workspace under a different name and restore a consistent copy of a known-good workspace. Keep the pointer and the generation files together. When only an exported dataset is available, start a fresh workspace from the checked-in seed and use import preview to identify additions and collisions before restoring records. Published deployments always read the packaged seed.

## Location publication and recovery

Location publication permits location and alias changes, map and label styles with their appearance defaults, and new source and citation records linked to the changed locations or aliases. The revision-checked editor rejects mixed changes outside that scope. Production serves the bundled published JSON and permits proposal downloads through the read-only editor.

After publishing a location release, **استعادة النشر السابق للمواقع** in Changes restores the preceding public snapshot through the loopback editor. The save history records the restore as a new revision and retains the saved draft. Refresh the public map to see the restored revision. The separate draft rollback still restores a saved draft revision for review.

## Region publication and recovery

Region publication accepts changed regions alongside location changes and supported map and label style changes. New evidence must be linked to records in that release. The publish guard checks evidence for new or materially changed claims and boundaries and reports unrelated changes in Changes. **استعادة النشر السابق للخريطة** restores the preceding publication and keeps the saved draft.

The local editor can read an earlier saved draft with `?snapshot=draft&revision=<revision>`. The region inspector uses that history to stage restoration of one selected record in the ordinary draft review. When available, the original revision-zero dataset comes from the committed workspace chain, including when an updated app has a different packaged seed.

### Add the Hijaz seed to an existing workspace

Existing local snapshots keep their content when the app updates. Use the following commands from the Studio folder to preview the additive import. Set the origin to the loopback address printed by your editor.

```powershell
$studioOrigin = 'http://127.0.0.1:3000'
$studioEndpoint = "$studioOrigin/api/studio-data"
$headers = @{ Origin = $studioOrigin }
$collections = @{}
Get-ChildItem -LiteralPath data -Filter '*.json' -File | Where-Object BaseName -ne 'schema-version' | ForEach-Object {
    $collections[$_.BaseName] = @()
}
$collections.regions = @(Get-Content -LiteralPath data/regions.json -Raw -Encoding utf8 | ConvertFrom-Json | Where-Object id -eq 'hijaz')
$collections.citations = @(Get-Content -LiteralPath data/citations.json -Raw -Encoding utf8 | ConvertFrom-Json |
    Where-Object { $_.id -in $collections.regions[0].citationIds })
$collections.sources = @(Get-Content -LiteralPath data/sources.json -Raw -Encoding utf8 | ConvertFrom-Json |
    Where-Object { $_.id -in $collections.citations.sourceId })
$payload = @{ schemaVersion = 1; collections = $collections }
$draft = Invoke-RestMethod "$($studioEndpoint)?snapshot=draft"
$command = @{ operation = 'preview-import'; baseRevision = $draft.workspaceRevision; dataset = $payload }
$requestBody = [Text.Encoding]::UTF8.GetBytes(($command | ConvertTo-Json -Depth 100))
$preview = Invoke-RestMethod $studioEndpoint -Method Post -Headers $headers -ContentType 'application/json' -Body $requestBody
$preview.diff | Select-Object collection, id
```

The preview should list one region, two citations and two sources. An empty list means the package is already present. After reviewing the list, apply that preview and open Changes in the editor to review and publish the resulting draft.

```powershell
$command.operation = 'apply-import'
$command.fingerprint = $preview.fingerprint
$requestBody = [Text.Encoding]::UTF8.GetBytes(($command | ConvertTo-Json -Depth 100))
Invoke-RestMethod $studioEndpoint -Method Post -Headers $headers -ContentType 'application/json' -Body $requestBody
```
