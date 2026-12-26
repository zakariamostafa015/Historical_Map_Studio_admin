# Skills and working tools

Read [Progress](PROGRESS.md), then the authorized phase. Match the task to the narrowest skills below. A skill does not override the owner's checkpoint. Earlier UI guidance remains relevant to existing behavior. The UX briefs define the proposed new experience.

| Trigger | Repository skill | Expected result |
| --- | --- | --- |
| Shared visual language, shell and control states | [ui-design-system](../../.agents/skills/ui-design-system/SKILL.md) | Arabic type, contrast, touch states and component review |
| Home, search, deep links, device continuation | [public-explorer-ux](../../.agents/skills/public-explorer-ux/SKILL.md) · new | Entry and return cases with matching private preview |
| Atlas, preview expansion and geographic controls | [map-ux](../../.agents/skills/map-ux/SKILL.md) | Preserved view, list access, attribution and offline fallback |
| Route tracing, camera and interruption | [motion-design](../../.agents/skills/motion-design/SKILL.md) | Motion trace, static steps and stop evidence |
| Guided editing, dashboard and review UI | [admin-ux](../../.agents/skills/admin-ux/SKILL.md) | Same-phase editor and retained input |
| Art, icons, rights, alternatives and media usage | [historical-media-iconography](../../.agents/skills/historical-media-iconography/SKILL.md) · new | Display rules and restricted asset tests |
| Six-period research and exact locators | [historical-research-and-citations](../../.agents/skills/historical-research-and-citations/SKILL.md) · new | Claim ledger and explicit holds |
| Identity, dates, GIS and uncertainty | [historical-domain-modeling](../../.agents/skills/historical-domain-modeling/SKILL.md) | Stable typed meaning across snapshots |
| Family graph, disputes and inferred paths | [genealogy-modeling](../../.agents/skills/genealogy-modeling/SKILL.md) | Checked direction, claim and list/tree agreement |
| Review and release safeguards | [editorial-integrity](../../.agents/skills/editorial-integrity/SKILL.md) | Evidence, revision and public isolation checks |
| Service ownership, dependency rules and persistence | [integration-architecture](../../.agents/skills/integration-architecture/SKILL.md) | Replaceable ports and one independent Admin |
| Separately approved migration only | [historical-data-migration](../../.agents/skills/historical-data-migration/SKILL.md) | Reconciled input dispositions. Demo creation gives no transfer authority |
| Browser and manual visual acceptance | [ux-testing](../../.agents/skills/ux-testing/SKILL.md) | Six widths, before/after pairs, touch observations and functional demonstrations |
| Cross-surface contract checks | [integration-testing](../../.agents/skills/integration-testing/SKILL.md) | Scoped previews, negative cases and recovery evidence |

## Execution record

Read and use the named skills in each [phase](PROGRESS.md) for the tasks they govern. During planning apply their design and safety rules only. For each task record the skill’s name, decision or validation it changed and corresponding evidence in the [handoff](PR_HANDOFF_TEMPLATE.md). A list of installed skills does not demonstrate use. Report any unavailable skill and affected verification.

Record actual tools separately from suggested tools. Include the design file and version, browser and device, runner, command, artifact link, result and limitation as applicable. If no tool was used, explain why. Do not infer Figma use from availability, browser validation from a design export or physical testing from Playwright.

## Tool selection

The repository has an existing Playwright harness and scripts. Review each setup path before using it. Use the project test commands in [verification](TEST_STRATEGY.md). For PDF evidence use the owner’s guide and local rendering. Figma tools are available for optional design review, but no design file, destination or sharing permission is assumed. Use local documentation and approved assets by default. Any external transfer needs its own permission. Do not introduce Storybook, a new component registry, a plugin requirement or an animation dependency solely for this plan.

Keep trigger text limited to the task. Link to the shared rules instead of duplicating authority. Validate each new or edited frontmatter block, link and example. Recheck the owner status before any implementation or data operation.
