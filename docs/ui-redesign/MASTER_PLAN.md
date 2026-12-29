# Historical Map Studio UI redesign

> **Status: Deactivated / Reference Only (2026-12-28).** Superseded as the active plan by [Product Reimagining (`UX-00`–`UX-14`)](../product-reimagining/MASTER_BLUEPRINT.md). Retained for historical reference only.

## Goal and scope

Make the existing atlas easier to explore and the existing editorial workspace easier to operate. The public map should show the terrain and its historical context on arrival. Editors should be able to find a record, understand their current revision, and identify the next available action. Validate both with meaningful workflows at desktop, tablet, and phone widths.

The setup creates repository documentation and reusable skills. [Progress](PROGRESS.md) records approvals and the current phase. The eight [redesign phases](PHASES.md) use the `UI-` prefix. The owner accepted original Phase 13 and paused original Phase 14. Development phases, tasks, and PR status live in repository documentation. Historical periods and journey stages belong to the public atlas. Draft, review, comparison, and publication stages belong to Admin.

## Surfaces and success measures

| Surface | Current entry points | What the redesign should improve |
| --- | --- | --- |
| Public atlas | `/`, `PublicMapWorkspace`, shared `MapWorkspace`, timeline and record browsers | The first viewport includes usable map canvas and the active period or overview. A visitor can find a cited record, understand whether it can be located, and navigate related events, people, regions, and routes. |
| Public journey | Timeline, journey controls, story, and route detail | A visitor can identify the selected traveler and current stage, inspect stops and evidence, and pause or step through the same story using either motion preference. |
| Admin | `/admin`, `AdminWorkspace`, Records, Inspector, and Preview | An editor can find a record by collection, name, alias, or ID, then edit or preview it and return to the prior list context. The active mode and revision are apparent. |
| Editorial review | Changes, review queue, completeness, exports, and recovery | An editor can identify additions, modifications, deletions, blockers, and the exact revision being reviewed. Evidence and decision controls are reachable from the comparison. |

UI-01 establishes repeatable baseline tasks, first-viewport map measurements, interaction steps, recovery states, and benchmark conditions. Use the evidence in [Research](RESEARCH.md) and the starting patterns in the [design system](DESIGN_SYSTEM.md). Judge changes against task completion, visibility, focus and state continuity, and existing behavior. Use owner review for visual direction and record its decision.

## Codex skills

Work from the repository so Codex can discover the project skills in `.agents/skills/`. Use `ui-design-system` for shared patterns, `admin-ux` for editor workflows, `map-ux` for atlas exploration, `motion-design` for camera and transition behavior, and `ux-testing` for evidence and regression checks. Each skill points back to the same phase and documentation so a new session starts from the current plan. [Codex skill discovery](https://learn.chatgpt.com/docs/build-skills) · [Agent Skills specification](https://agentskills.io/specification)

## Application contracts

- Preserve the `/` and `/admin` entry points, typed repositories, `/api/studio-data` operations, working/saved/published separation, local-only revision-checked writes, and proposal downloads in deployed previews. Existing validation, draft conflict recovery, editorial decisions, publication gates, rollbacks, import, and export retain their meaning.
- Preserve IDs, relationships, citations and locators, source calendar and precision, historical names, WGS 84 coordinate order, geometry, uncertainty, gaps, and record metadata. Keep modern references distinct from historical evidence. Keep unknown, approximate, disputed, and illustrative records meaningfully distinct. A readable summary must retain access to the underlying exact values.
- Preserve map camera behavior, layer state, search routes, local terrain and attribution, and the production public offline contract. Keep changes in the existing UI stack and CSS. Database schemas, canonical data and migrations, original Phase 14 deliverables, new business features, and Explorer integration are outside the redesign scope. [Architecture decisions](../../ARCHITECTURE_DECISIONS.md) · [Data contracts](../data-contracts.md) · [Local editing and recovery](../security-and-deployment.md)

## Phase and PR workflow

1. Begin by reading [Research](RESEARCH.md), [Progress](PROGRESS.md), the current [phase file](PHASES.md), and the design system. Confirm explicit owner approval for that phase and confirm its prerequisites. A new request, a green check, or acceptance of a previous PR does not change the active phase by itself.
2. Work in small independently reviewable tasks. Reuse existing components and state boundaries. Update `PROGRESS.md` after each task with its ID, outcome, verification and evidence, residual risk, and next task. Add research when it changes a decision, with the source and date. Record approved patterns in `DESIGN_SYSTEM.md` and update affected workflows in the existing phase guide when the interface changes. [Existing phase guide](../phase-guide.md)
3. Before handoff, verify the phase acceptance conditions and applicable regression checks. Record pass, fail, or blocked for each check, with the command, environment, and screenshot or result. Use comparable before and after images for visible changes. Keep fictional or public data in shareable evidence. Keep local draft contents and reviewer names out of screenshots shared for PR review.
4. Provide a suggested PR title, phase and task IDs, short behavior summary, tests, paired screenshots for visible changes, any limitations, and a clear staging list. One approved phase may use multiple small owner-run PRs if it is easier to review. Stop at the verified local handoff. The owner performs every Git and GitHub action, including branch/worktree creation, staging, commits, pushes, opening or merging PRs, and accepting the phase.
5. Record the owner's acceptance in `PROGRESS.md` when given. Keep redesign phase progression subject to explicit approval. Keep original Phase 14 paused until explicitly resumed.

### Manual staging for the setup

The repository [ignore rules](../../.gitignore) exclude both root instruction filenames. The owner must force-stage the new shared `AGENTS.md` when preparing the setup PR. The updated `AGENT.md` is the local legacy copy. Keep it local, or force-stage it only if the owner explicitly chooses to share that copy too. The five `.agents/skills/*/SKILL.md` files and `docs/ui-redesign/` use normal staging. These are owner-only actions.

```powershell
# Owner only, from the repository root
git add -f -- AGENTS.md
git add -- .agents/skills docs/ui-redesign
```

## Verification gate

- **Setup verification.** Validate skill frontmatter, repository paths and Markdown links, phase and task IDs, status and approval consistency, and the ignore rules. Check filesystem hashes for the application, data, tests, scripts, local workspace, and dependency manifests. UI-01 evidence collection begins under its separate approval.
- **Application phase checks.** Use the pinned Node and npm versions. Run `npm test`, `npm run validate:data`, `npm run lint`, `npm run typecheck`, and `npm run build` for application changes before handoff. Run the targeted browser scripts listed in the [phase files](PHASES.md), plus both route smoke tests. Compare at 1440 × 900, 768 × 1024, 390 × 844, and 320 × 640 where the phase touches responsive UI. Use Chromium with keyboard and touch emulation and both motion preferences where relevant. Use a screen-reader smoke test for changed critical paths and record unavailable device or browser coverage.
- **Editorial and map integrity.** Any save, review, publish, rollback, import, or bulk mutation check runs on a disposable loopback workspace. The public and deployed-preview smoke checks use read-only data. Compare file digests for the packaged data and real local workspace before and after. Use the existing scenario IDs and fixtures when checking before and after behavior. [QA scenario](../../QA_HISTORICAL_SCENARIO.md) · [Production and disposable editor verification](../phase-13-verification.md#environment-and-reproducibility)
