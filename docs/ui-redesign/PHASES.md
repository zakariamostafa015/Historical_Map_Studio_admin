# Redesign phase index

Phase IDs here track repository work. For the application’s historical timeline or editorial workflows, see the [user phase guide](../phase-guide.md). For the currently authorized redesign phase, see [Progress](PROGRESS.md).

| Phase | Prerequisites | Reviewable outcome |
| --- | --- | --- |
| [UI-01 · Baseline and visual direction](phases/phase-01.md) | Setup complete and explicit approval | Reproducible evidence, shared design direction, and measurable workflow goals. |
| [UI-02 · Shared design system and shell](phases/phase-02.md) | UI-01 accepted | Shared tokens and interaction patterns applied through the existing shell. |
| [UI-03 · Public map layout and discovery](phases/phase-03.md) | UI-02 accepted | Usable map on arrival with accessible, coherent discovery. |
| [UI-04 · Admin dashboard and record navigation](phases/phase-04.md) | UI-03 accepted | Clear entry points to existing Admin tasks and better list-to-detail continuity. |
| [UI-05 · Record editing and map handoffs](phases/phase-05.md) | UI-04 accepted | Consistent forms and reliable transitions between editing, picking geometry, and previewing. |
| [UI-06 · Drafts, review, comparison, and publishing](phases/phase-06.md) | UI-05 accepted | Readable, revision-specific comparisons and a clear route through existing editorial actions. |
| [UI-07 · Historical periods, journey stages, and motion](phases/phase-07.md) | UI-06 accepted, with the UI-03 public shell | Coherent historical time and journey navigation with equivalent reduced-motion steps. |
| [UI-08 · Cross-workflow verification](phases/phase-08.md) | UI-07 accepted | Verified public and editorial workflows across responsive, accessible, and recovery states. |

Every phase needs explicit owner approval. Task IDs use `UI-NN-TNN`. Dependencies in each phase file identify the required behavior or evidence even when tasks are delivered in separate small PRs. All phase status and approval records live in [Progress](PROGRESS.md).
