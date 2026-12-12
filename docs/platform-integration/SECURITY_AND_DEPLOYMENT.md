# Security, persistence and deployment

| Environment | Reader | Writer and operating limits |
| --- | --- | --- |
| Deployed build and ordinary preview | Validated packaged published seed. Public revision history and draft reads are denied. | UI can preview in memory and export proposals. Writes require the local editing configuration. Keep seed packaging and rights checks in the release handoff. |
| Local editor | Working form, saved draft, published generation and local draft history have separate views. | Development-only loopback origin, host/origin checks, JSON operation validation, 4 MiB request limit, workspace plus record revision checks. Named reviewers are editorial metadata. |
| Future multi-user Admin | Authenticated, authorized reads scoped by data visibility. | Before remote writes, separately approve verified identities and roles, server-side authorization, protected transport, audit retention, concurrency and transactional activation, rate/size limits, tested backup/restore, secrets management, monitoring and an operating owner. |

Existing safeguards are implemented in the [HTTP handler](../../src/services/studio/http.ts), [local workspace](../../src/services/studio/workspace.ts) and [protocol](../../src/services/studio/protocol.ts). A local file lock and generation pointer protect local commits. Different hosts or serverless filesystems need a separately approved persistence design. Publish a reviewed export through a controlled packaged-seed release. A local publish alone does not update an already deployed build.

## Failure handling in future phases

- On a stale base revision, keep the editor's pending changes, reload the active revision, recompute impacted records and re-review. On partial activation, follow the known-good generation from the pointer. Preserve the workspace and use a verified backup for corruption recovery. [Existing recovery guide](../security-and-deployment.md)
- Treat imported text, filenames, rich-text marks, locators, URLs and coordinates as external input. Validate allowed nodes, source links, media permissions, data bounds and schema version at entry. Keep local filesystem paths, draft metadata and reviewer information out of public view models.
- Verify the release's sources, licenses, permitted uses and map attribution. Keep terrain in its established ignored locations and measure numerical and visual alignment for any separately proposed basemap change.
- Size prospective imports against the existing request limit using complete dependency groups. Split at independently valid boundaries or submit a separate proposal for a transport change. Report insufficient capacity before attempting apply.
- Future hosted acceptance must demonstrate isolated public reads, authorized editorial actions, recovery after an interrupted write and a restore rehearsal. The current program can conclude with a local-only Admin and a published read-only deployment.
