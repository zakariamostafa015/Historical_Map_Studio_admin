---
name: admin-ux
description: Improve Historical Map Studio's Admin dashboard, record discovery, data-entry forms, map-to-editor handoffs, revision comparisons, or editorial review and publishing presentation. Use for existing Admin workflows on desktop and compact screens.
---

# Historical Map Studio Admin UX

Read the [redesign instructions](../../../AGENTS.md), [current progress](../../../docs/ui-redesign/PROGRESS.md), and [Admin workflows](../../../docs/phase-guide.md#phase-12--review-changes-and-maintain-the-dataset). Work within the approved phase. Trace the surface through `admin-shell.tsx`, `entity-picker.tsx`, `workspace-layout.tsx`, `use-admin-draft.ts`, and the relevant editor or Changes panel before altering a workflow.

- Build on the existing section registry, stable record keys, aliases and ID search, favorites and recents, filters, and list-to-detail flow. Preserve discoverability of all destinations, relevant list context on return, and dirty-navigation guards. On compact screens preserve Escape, focus return, and the form-to-map handoff.
- Show the active Working, Saved Draft, or Published snapshot and its real revision when relevant. Use the current draft and review state for available actions. Surface blockers and recovery beside the action. Keep revision-specific submission, approval, rejection, conflict checks, and rollback semantics. Deployed Admin uses the existing proposal-download path.
- Lead comparisons with field names, meaningful before/after values, affected records, and claim locators. Preserve the exact values and evidence. Keep modern reference and historical geometry, uncertainty, missing positions, and source dates distinct. Link actionable validation to its field and keep typed alternatives to drawing or dragging.
- Verify record discovery and edit recovery by keyboard and touch. For writes, use a disposable loopback workspace and the applicable [verification gate](../../../docs/ui-redesign/MASTER_PLAN.md#verification-gate). Record screenshots and outcomes in Progress.
