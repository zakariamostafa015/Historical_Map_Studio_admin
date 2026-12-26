---
name: integration-testing
description: Verify Studio cross-feature integrations across Admin and public snapshots, dependency boundaries, migration accounting and recovery.
---

# Integration Testing

Run assigned cases on both adapters. Check cancellation, pagination and stale edits. Verify the sandbox allowlist, run limits, fixture and explicitly authorized operations before publication or rollback. Live storage must remain inaccessible even for hashes. Record sandbox revisions and restore evidence. Live publication always requires separate approval. See [UX approvals](../../../docs/product-reimagining/APPROVALS.md) and [adapter tests](../../../docs/product-reimagining/FRONTEND_ARCHITECTURE.md).

Use when acceptance spans a visitor/editor workflow, a full migration wave or extraction readiness. Select the owning phase and its verification IDs from the [integration roadmap](../../../docs/platform-integration/ROADMAP.md) for INT tasks or [product redesign tracker](../../../docs/product-reimagining/PROGRESS.md) for UX tasks. Apply the [UX evidence and publication gate](../../../docs/product-reimagining/TEST_STRATEGY.md) to redesign checks. A disposable environment does not authorize publishing demonstration data. Obtain separate explicit permission for that publication and its recovery rehearsal.

Use the [test strategy](../../../docs/platform-integration/TEST_STRATEGY.md) and [acceptance gates](../../../docs/platform-integration/ACCEPTANCE.md). Pair public assertions with the matching Admin evidence, three previews, exact revision review and restore. Use the existing Valley fixture and a disposable genealogy graph when needed.

Capture entry revision, expected/observed results, command, environment, proof of isolation and screenshots for visible changes. Verify old snapshots, public-only reads and import idempotency where applicable. Reconcile every held or released key.

Avoid reporting a simulated device as physical, treating a schema check as historical verification or accepting a phase on public UI alone. Use ux-testing for visual, RTL and assistive-technology details.
