# Editorial integration and feature acceptance

**Every implementation phase that introduces a domain feature must finish its Admin vertical slice in the same phase.** The phase owner records management, validation, evidence, review, preview and publication results individually. Missing one blocks acceptance. Derived screens link back to their canonical editors.

```mermaid
flowchart TB
  W[Working form] --> S[Saved draft revision]
  S --> R[In review]
  R --> J[Rejected with reason]
  J --> W
  R --> A[Approved exact revision]
  A --> B{All blockers cleared}
  B --> P[Published snapshot]
  P --> V[Public reads]
  P --> H[Restore prior publication]
  H --> V
```

| Capability | Evidence that must accompany each new domain feature |
| --- | --- |
| Management | An editor can create, find, correct and retire the record, from either direction where appropriate. Show affected references and keep a parked unsaved edit during handoffs. |
| Validation | Surface field-level errors before save and enforce graph, identity, date and reference checks at the write boundary. Test an invalid reference and a conflicting revision. |
| Evidence | Attach a claim, citation, source and exact locator. Retain uncertainty and original wording. Show impact when evidence is replaced. |
| Review | Submit a saved revision, reject with reason, correct and approve the new revision. A material edit invalidates prior approval. Deletion has its own target. |
| Preview | Label working, saved draft and published versions. Preview both endpoints/related screens with the same projection as public. Verify public state while a draft exists. |
| Publication and recovery | Block unsupported/unapproved changes. Publish only the reviewed scope. Verify the public result and restore the previous publication while retaining the saved draft. |

Use a disposable copy of the Valley fixture for editor walkthroughs, plus a small synthetic family for disputed or malformed cases. The genealogy pilot uses owner-reviewed source material only after separate migration authorization. Reviewers record acceptance against the specific phase, dataset fingerprint, workspace revision and visible outcomes. A legacy confidence label, successful import preview or passing test suite cannot substitute for historical review. [Review model](../../src/domain/editorial.ts) · [existing scenario](../../QA_HISTORICAL_SCENARIO.md) · [phase gates](ACCEPTANCE.md)
