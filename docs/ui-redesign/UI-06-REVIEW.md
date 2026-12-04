# UI-06 · Drafts, review, comparison, and publishing

The owner accepted UI-05 and approved all four UI-06 tasks on 2026-12-03. UI-06 reached the manual PR checkpoint. The Changes overview shows the snapshot and revisions, additions, modifications, deletions, pending approvals, and publication blockers. Reviewers can compare fields and exact values, read a claim with its locator and source, and see the characters, events, and journeys linked to deletions and shared routes.

Approval and rejection still use the existing exact review target. Publication and recovery explain which revision will be used, what will change, and what happens to the saved draft. Import, duplicate merge, bulk route visibility, and completeness continue through their existing data and revision checks.

## Verification

Windows loopback used Node 26.13.1, npm 11.20.0, and Chromium 157.0.8103.80. Editorial writes used disposable copies and the fictional Valley and route fixture. The production server served the packaged snapshot.

| Check | Result and evidence |
| --- | --- |
| Pinned application gate | `npm test` passed 68 tests, including editorial and workspace safeguards. `npm run validate:data`, `npm run lint`, `npm run typecheck`, and `npm run build` passed. [Exit codes](../../.tools/ui-06-evidence/gates.json) |
| Matched comparisons | `node scripts/verify-editorial-review.mjs <disposable-editor> <evidence-folder> before` on the copied UI-05 source, and `after` on UI-06. Twelve before-and-after pairs show the overview, comparison, and evidence at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640. The browser checks verified named impact, exact revisions, narrow and wide layout, 200% text, and compact touch emulation. [Gallery](../../.tools/ui-06-evidence/index.html) · [Matrix log](../../.tools/ui-06-evidence/matrix-mobile-final.log) |
| Editorial workflow | `node scripts/verify-editorial-review.mjs <disposable-editor> <evidence-folder> workflow` passed rejection, resubmission, approval invalidation after a later edit, missing evidence and exact field focus, return focus, publication, both kinds of restore, completeness, malformed and valid import, duplicate merge, bulk visibility, and blocked stale recovery. Compared draft and public snapshots after publication and restoration. [Workflow log](../../.tools/ui-06-evidence/editorial-workflow-final.log) · [Screenshots](../../.tools/ui-06-evidence/index.html#workflows) |
| Admin and deployed previews | `node scripts/verify-admin.mjs <disposable-editor> <production> <evidence-folder>` passed failed-save retry, overlapping stale edits and reapply, publication, and browser Back. Production passed proposal payload and saved-file checks at four widths with zero writes. [Admin log](../../.tools/ui-06-evidence/admin-final.log) |
| Route and shell regression | `node scripts/verify-shells.mjs <production> <evidence-folder>` passed both routes and WebGL keyboard retry. `STUDIO_PHASE_13_CHECKS=ui,editorial` with `node scripts/verify-phase-13.mjs <production> <disposable-editor>` passed public story and layer checks with both motion preferences, Admin interaction at four widths, and a separate rejection, approval, publish, and rollback flow. [Shell log](../../.tools/ui-06-evidence/shells-polished.log) · [Phase 13 log](../../.tools/ui-06-evidence/phase13-final.log) |
| Record editor regression | `node scripts/verify-record-editors.mjs <disposable-editor> <evidence-folder>` passed evidence search, exact field return, date recovery, and map capture at all four widths with the original Valley fixture. [Editor log](../../.tools/ui-06-evidence/record-editors-retry.log) |
| Screen reader | Windows Narrator’s Speech Recap contained the Arabic record name, change and draft labels, and expanded disclosure state after activating the next-review action. Chromium keyboard and accessibility-tree checks cover linked validation, focus return, and comparison labels. Physical devices and Arabic voice quality remain unverified. [Narrator notes](../../.tools/ui-06-evidence/narrator.md) |
| Data integrity | 84 SHA-256 digests match for the packaged data, the live local workspace, the dataset schema, and dependency manifests. [Before](../../.tools/ui-06-evidence/protected-before.json) · [After](../../.tools/ui-06-evidence/protected-after.json) |

## Owner-managed PR

Suggested title **UI-06 · Clarify draft review, comparison, and publishing**.

- Stage the review presentation, Admin integration, and revision-aware confirmation files listed in the [local staging inventory](../../.tools/ui-06-evidence/staging.txt).
- Stage the editorial verification script, the Phase 13 verifier's review navigation adjustment, the phase guide, both progress trackers, the Phase 06 brief, the redesign design system, and this report.
- Attach selected before-and-after pairs and the publish, blocker, or conflict evidence from the local gallery. The screenshots use fictional data.
- Keep the [UI-05 backlog](PROGRESS.md#ui-05-backlog) open. UI-07 and original Phase 14 await their own authorization.
