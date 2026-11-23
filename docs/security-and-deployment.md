# Local JSON editing and read-only previews

## Start a local editor

`npm run dev:edit` stages the MapLibre worker and starts Next.js on `http://127.0.0.1:3000`. If that port is occupied, use `npm run dev:edit -- --port 3393` and use the corresponding origin. Run the launcher from the repository root. Keep the editing server on loopback without a tunnel or reverse proxy.

Ordinary development and production read the published seed packaged in the build. A local editor can read both local snapshots. It requires the exact loopback host and same origin to write. The Phase 03 interface is a JSON API and client adapter. The administration screens arrive in Phase 04.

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

For a normal rollback, POST `rollback` with the current `baseRevision` and an earlier `draftRevision` listed in the change log. Revision 0 restores the seed into a new draft. Publish explicitly if the recovered draft should become the new local publication.

```powershell
$draft = Invoke-RestMethod "$($studioEndpoint)?snapshot=draft"
$rollback = @{ operation = 'rollback'; baseRevision = $draft.workspaceRevision; draftRevision = 0 }
Invoke-RestMethod $studioEndpoint -Method Post -Headers $headers -ContentType 'application/json' -Body ($rollback | ConvertTo-Json -Depth 100)
```

If a process stops during a save, the previous active pointer remains authoritative until the replacement has completed. An interrupted process can leave `write.lock`, a temporary pointer, or an unreferenced generation. After shutting down every local Studio editor, preserve any leftover `write.lock` under a different name before restarting. Leave unreferenced files out of the active chain.

If the active pointer or active generation is corrupt, the API reports `corrupt_workspace`. With the editor stopped, preserve the affected workspace under a different name and restore a consistent copy of a known-good workspace. Keep the pointer and the generation files together. When only an exported dataset is available, start a fresh workspace from the checked-in seed and use import preview to identify additions and collisions before restoring records. Published deployments always read the packaged seed.
