# Studio · one editing workflow for every feature

Design for the person who needs to correct a claim and see its effect. Keep one Admin with independent navigation. Use the existing [editor port](../../src/services/studio/editor-port.ts), [record inspector](../../src/admin/record-inspector.tsx), [preview selector](../../src/admin/admin-preview.ts) and [editorial rules](../../src/domain/editorial.ts).

## Same-phase ownership

| Phase | Editor task alongside the public work | Validation, evidence and preview |
| --- | --- | --- |
| UX-00–02 | Inventory existing editing, establish private preview and shared guided controls | Check a linked draft in each state and prove the published reader is isolated |
| UX-03 | Edit names, aliases, discovery labels, feature selection and image choices where supported | Preview order and missing records. Keep unsupported curation metadata in the proposal until approved |
| UX-04 | Edit site, landmark, region, icon, historical name and location evidence | Test coordinates, validity, label collision, provenance and absence of geometry |
| UX-05 | Edit identity, biography passages, aliases, media and roles | Reject a broken citation and compare both language views |
| UX-06 | Add or dispute a directed relationship and review affected people | Reject parent cycles, duplicates and missing endpoints. Preview tree and list from both people |
| UX-07 | Correct a contributing person, claim, date or event through a comparison | Recompute the same roster. A derived comparison has no independent historical record |
| UX-08 | Link participant roles, event relations, places, time and illustration | Preserve date precision and evidence per direction. Test related records in both modes |
| UX-09 | Draw and edit stops, vertices and shared leg usages. Link documented events | Compare all affected journeys. Verify gaps, sequence, undo and shared change confirmation |
| UX-10–11 | Unify the dashboard, media library, list recovery and whole release process | Resolve inconsistencies across the existing feature editors. Preserve working input and version boundaries |
| UX-12–14 | Recheck every affected owner in connected scenarios | Reconcile rights, references, revisions, evidence and isolated release receipts |

## Guided layout

1. **Dashboard.** Lead with a real next task and shortcuts to records, map, review, publication and import. Derive counts from the identified scope and revision. No unimplemented assignment, account or activity analytics. Compact navigation presents one pane at a time.
2. **Record explorer.** Search by name, alias, collection or ID. Keep filters, selected row, pagination, scroll and focus on return. Show no matches separately from empty and load failure. Offer reset or create only where permitted.
3. **Guided record.** Start with identity, then time and summary, relationships, places and routes, media and sources, preview and review. Adapt sections to the record. Keep the label, required cue, concrete example and error beside the field. Advanced fields expose IDs, exact values and GeoJSON. Save and Next are distinct.
4. **Linked record and map.** Park unsaved input before opening another owner. Identify the parent, target and intended operation. Support typed coordinates and non-drag selection. Apply updates the form, Cancel restores the previous geometry. Both return to the initiating control. Neither action saves a revision.
5. **Sources and media.** Attach evidence at claim level. Show the exact passage, rights and affected consumers. Preview fallbacks and restrictions according to the [media workflow](MEDIA_AND_ICONOGRAPHY.md).
6. **Review.** Show the precise version pair and affected records, then changed fields, dependency impact, citation issues and raw values on request. Place decisions beside the target. Explain blockers in Arabic and focus the field on correction.

## State and recovery

Working form → staged changes → saved draft → submitted revision → approved or rejected → eligible publication. Approval binds to the exact target, revision and operation. A correction invalidates an earlier approval. Review deletion explicitly. Show working changes separately from saved blockers. Reject with a reason, correct and resubmit. Preserve unsaved text on stale base, offer a comparison and require an informed reapply.

Label working, saved and published previews on every screen. The visitor sees the existing publication until an authorized atomic change. Test changed references and defunct media. Confirm that independently restoring a draft leaves the publication intact and vice versa in an authorized rehearsal. Never imply release from a proposal download.

For import, inspect names, geometry, schema, IDs, locators, duplicate matches and rights. Present the diff and fingerprint against the current revision. Re-preview on drift. Never silently coerce an old version or apply a bulk overwrite. Maintain separate approval and backup gates. Deployed previews remain read-only.

**Acceptance requires the [six capabilities](../platform-integration/EDITORIAL_INTEGRATION.md)** including publication integration. Use the [sandbox grant](APPROVALS.md) for a complete publication and rollback rehearsal. Keep required unapproved operations blocked. Separate live approval always applies. UX-10 and UX-11 cannot absorb missing feature work.
