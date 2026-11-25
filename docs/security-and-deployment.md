# Local JSON editing and read-only previews

## Start a local editor

`npm run dev:edit` stages the MapLibre worker and starts Next.js on `http://127.0.0.1:3000`. If that port is occupied, use `npm run dev:edit -- --port 3393` and use the corresponding origin. Stop any ordinary Studio development server in the same checkout before starting the launcher from the repository root. Open the exact `127.0.0.1` address reported by the launcher. Keep the editing server on loopback without a tunnel or reverse proxy.

Ordinary development and production read the published seed packaged in the build. The administration workspace can preview label changes in memory and download a validated JSON proposal in either environment. The local editor reads both local snapshots. It requires the exact loopback host and same origin to save or publish.

## Edit a basemap label

1. Open `/admin` and choose **السجلات**. Pick a record in **خرائط الأساس**.
2. Edit the Arabic label and optional English label in the inspector. **مراجعة التغييرات** compares the working version with the published version.
3. In the local editor, choose **حفظ المسودة**, then choose **نشر المسودة** in **التغييرات** when the saved draft is ready. The public map at `/` reads the published labels.
4. If another tab saves first, use **تحميل أحدث نسخة** to compare the latest labels with your pending edits. Review the differences before reapplying your edits and saving again.

In preview mode, **حفظ المسودة** is disabled. Choose **تنزيل JSON** directly in the inspector or review panel to keep a copy of your working labels before switching to the local editor. **التصدير** also downloads the working dataset as JSON.

## Inspect and change snapshots

```powershell
$studioOrigin = 'http://127.0.0.1:3000'
$studioEndpoint = "$studioOrigin/api/studio-data"
$draft = Invoke-RestMethod "$($studioEndpoint)?snapshot=draft"
$published = Invoke-RestMethod "$($studioEndpoint)?snapshot=published"
```

POST accepts `edit`, `preview-import`, `apply-import`, `publish` and `rollback`. Each operation carries the latest `baseRevision` from the response's `workspaceRevision`. Edits list upsert and delete operations with a collection, ID and expected record revision. Use null for the expected revision on creation. The server assigns revision and timestamp metadata to direct edits. See [the protocol](../src/services/studio/protocol.ts) for the request fields.

```powershell
$headers = @{ Origin = $studioOrigin }
$publish = @{ operation = 'publish'; baseRevision = $draft.workspaceRevision }
Invoke-RestMethod $studioEndpoint -Method Post -Headers $headers -ContentType 'application/json' -Body ($publish | ConvertTo-Json -Depth 100)
```

Preview and apply accept the dataset envelope. Use the preview's returned fingerprint and base revision when applying the same dataset. A conflict returns a 409 response. Reload the snapshot and reconcile changes, or preview the import again. A 422 response includes field-level errors for invalid data. An accepted edit changes the draft. Publish updates the separate published snapshot. The draft response includes the mutation history.

The client adapter exposes repositories, query and mutation options, and `exportProposal`, which returns a validated JSON Blob and filename. A deployed preview can export proposed changes without a write request.

## Backup and recovery

The ignored `.studio-data` directory contains immutable generation files and `active.json`. Each generation holds both complete snapshots and identifies its predecessor. Take a directory backup after shutting down the editor for a consistent copy. Preserve the directory across development restarts.

The appearance editor uses the same revision-checked local draft. Its publication request checks the saved changes before activating a new version. If the draft also contains unrelated records or basemap configuration changes, the Changes panel lists them and keeps the draft available for review.

For a normal rollback, POST `rollback` with the current `baseRevision` and an earlier `draftRevision` listed in the change log. Revision 0 restores the seed into a new draft. Publish explicitly if the recovered draft should become the new local publication.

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
