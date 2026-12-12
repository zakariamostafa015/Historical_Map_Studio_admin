---
name: historical-data-migration
description: Plan or verify Studio legacy identity crosswalks, source fingerprints, migration waves, idempotency and complete per-record disposition reports.
---

# Historical Data Migration

Use for a proposed import, mapping audit, migration rehearsal or coverage decision. First freeze the input manifest and target revision. Confirm the owner-authorized phase and wave before any historical write.

Use the [coverage report](../../../docs/platform-integration/MIGRATION_COVERAGE.md), [migration sequence](../../../docs/platform-integration/MIGRATION_STRATEGY.md) and [ID mapping](../../../docs/platform-integration/ID_MAPPING.md). Account once per source key; record candidate and confirmed targets separately. Preserve all split/merge targets, locators, reasons and decision history.

Verify both directions of the input/ledger join, all five dispositions, determinism, a zero-change repeat and exact public revision after restoration. Run any write or import on a disposable copy; require explicit approval and a backup for bulk overwrite.

Avoid deduplicating by name, treating a dry run as an actual migrated row or omitting a rejected record from totals. Explorer is read-only. Planning artifacts are inventory, not an import payload.
