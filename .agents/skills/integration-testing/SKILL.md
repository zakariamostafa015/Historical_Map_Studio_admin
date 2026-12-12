---
name: integration-testing
description: Verify Studio cross-feature integrations across Admin and public snapshots, dependency boundaries, migration accounting and recovery.
---

# Integration Testing

Use when acceptance spans a visitor/editor workflow, a full migration wave or extraction readiness. Select the owning phase from the [roadmap](../../../docs/platform-integration/ROADMAP.md) and match its verification IDs.

Use the [test strategy](../../../docs/platform-integration/TEST_STRATEGY.md) and [acceptance gates](../../../docs/platform-integration/ACCEPTANCE.md). Pair public assertions with the matching Admin evidence, three previews, exact revision review and restore. Use the existing Valley fixture and a disposable genealogy graph when needed.

Capture entry revision, expected/observed results, command, environment, proof of isolation and screenshots for visible changes. Verify old snapshots, public-only reads and import idempotency where applicable. Reconcile every held or released key.

Avoid reporting a simulated device as physical, treating a schema check as historical verification or accepting a phase on public UI alone. Use ux-testing for visual, RTL and assistive-technology details.
