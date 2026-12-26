# Frontend architecture and future backend readiness

The goal is to replace persistence at the composition boundary without rewriting screens. Start checking this in UX-00 and UX-02, repeat it for every new use case, and demonstrate it again at UX-14. This is a design and test requirement. Neither a backend nor a successful future substitution is claimed.

## Dependency direction

```text
Public UI → visitor use cases → PublishedReader                  → published transport
Studio UI → editor use cases  → StudioEditorPort                 → editor transport
                   ↓                    ↓                              ↓
         shared pure projections   typed contracts            current API + JSON store
                   ↓                                                   or
      domain rules and value types                             test adapter / future API
```

The composition root supplies the adapter. UI components receive typed view state, user actions and recovery states. No component reads JSON files, chooses a database, builds URLs for data access or decides publication eligibility. Admin and public modules never import each other's screens or session state. Use [the dependency matrix](../platform-integration/ADMIN_EXTRACTION.md) for shared GIS, design primitives and neutral projections.

| Responsibility | Existing entry point | Rule for redesign |
| --- | --- | --- |
| Public access | [PublishedReader](../../src/services/studio/published-reader.ts) | Only `readPublished(signal?)`. Validate kind, preserve revision and cancel obsolete work. Never give visitors draft selectors or mutations |
| Editor access | [StudioEditorPort](../../src/services/studio/editor-port.ts), [client](../../src/services/studio/client.ts) | Typed read, mutation, import preview and proposal export. Distinguish working edits from saved snapshots. No direct file access |
| Application services | [Repositories](../../src/services/studio/repositories.ts), [discovery](../../src/domain/discovery.ts), [private projections](../../src/admin/admin-preview.ts) | Resolve IDs in one authorized snapshot. Derive cards, roster, media eligibility and links. Keep loading, empty, unavailable and conflict distinct |
| Domain | [Records](../../src/domain/studio-data.ts), [validation](../../src/domain/data-validation.ts), [editorial rules](../../src/domain/editorial.ts) | Own date precision, lineage direction, map geometry, claims and review eligibility. Preserve supported versions 1–6 and reject unsupported input |
| Adapters | [Protocol](../../src/services/studio/protocol.ts), [workspace](../../src/services/studio/workspace.ts) | Keep the current JSON-backed operations and revision model. Map future transport responses into the same validated results |

## A contract walkthrough

A visitor selects a family claim. The application resolves the person, directed claim, evidence and permitted visual asset from a single published revision. The screen receives display names, relationship, qualification, locator and the next action. A missing claim yields an unavailable result. Changing a filter does not fetch private data.

An editor opens the same person using an editor-scoped query. The form keeps unsaved input locally. A typed edit carries the base workspace revision and expected record revision. A conflict preserves input and offers a fresh comparison. Review targets include collection, ID, revision and operation. Invalidate only matching cached scopes on success. Never combine a saved draft with a published media lookup from another revision.

Treat a resume bookmark as an optional local preference separate from both stores. Bind it to a supported version, target kind and ID, optional time context and publication identity. Validate on read. Ignore unknown shapes and recheck availability on revision changes. Do not persist personal searches or editor state.

## Adapter replacement test

1. At baseline list direct reads, persistence imports, permissions and response shapes. Check public code cannot reach edit operations. Use the same Arabic scenario, IDs and snapshot for both runs.
2. Bind the current client to isolated test data, then inject a deterministic fake transport behind the same public and editor interfaces. An HTTP-shaped mock stays in tests. Change only adapter wiring.
3. Compare visible names, counts, order, uncertainty, rights, dates, locators, geometry, selected year, errors and focus after retry. Exercise delayed, cancelled, malformed, empty and offline responses. Test version compatibility, stale revisions, double submit and import preview failure.
4. Confirm no shared state or draft bytes cross scopes. Check the same editor actions reach the same typed operation with the same revision. Reject forbidden publishing in the demo harness. Keep successful release and restore proof separate.
5. Save the contract results and UI comparisons. Any change needed in a screen to switch storage fails the exercise. Resolve gaps at the smallest service boundary. Record the proposed change for separate review if it affects contracts.

## Observable adapter contract tests

Run the same cases at the application boundary with **A**, an isolated JSON-backed adapter, and **B**, a deterministic in-memory transport double with controllable order, timeouts and failures. Supply both at the composition root. Compare normalized view states, operation payloads, validation issues, result order, visible labels and focus. Capture transport calls and adapter identity. Contract test fixtures are test-only inputs. A mocked release is not a sandbox release.

Today `PublishedReader` returns an entire published snapshot and repository lists are snapshot-based. The pagination contract below is a proposed application behavior. Slice identical ordered fixtures locally for A and simulate page replies for B. Do not introduce a remote endpoint by assumption. Use the [versioned proposal process](APPROVALS.md) if the API must change.

| ID | Input or operation | Pass condition for both adapters |
| --- | --- | --- |
| AC01 · Scope and decode | Supply a valid publication, then a draft response to a published read, a malformed envelope and an unsupported version | Only the first renders. Failures identify unavailable or incompatible data, never leak draft content or mutate a cached good snapshot |
| AC02 · Loading and retry | Delay a cold query, return zero matches, then fail a refresh with prior data present | First load shows pending with reserved space, then true empty. Same-scope refresh retains labelled prior data and retry. A scope change clears it. One retry creates one request and preserves focus |
| AC03 · Cancellation | Start Arabic alias query A, change to B and return B before A. Unmount during a third query | Abort obsolete work where possible and discard late results by request identity. No false error, stale count or state update after unmount |
| AC04 · Stable pages | Five test IDs with tied sort fields, page size two, explicit stable-ID tie break. Traverse forward then Back | Pages contain 2, 2 and 1 unique records in the same order. Null next cursor ends requests. Restore anchor and filter on Back. Double tap cannot append twice |
| AC05 · Continuity | Fail page two, retry, then change year, filter or revision. Inject a repeated or expired cursor | Keep page one on same-query failure. Retry the same cursor once per request. Bind cursors to scope, revision, normalized query, sort and filters. Reset on change or expiry with notice. Reject loops, duplicate IDs or mixed revisions |
| AC06 · Invalid input | Submit malformed IDs, a dangling claim, an unsafe media URL and invalid geometry. Return server-side validation after client success | Reject before persistence where detectable. Map returned issues to stable field paths and accessible summary. Preserve text. No partial change, false success or lost evidence |
| AC07 · Concurrent edit | Two editors read revision R. One saves, the other submits stale base or record revision. Repeat with stale approval and import fingerprint | Reject stale operation. Keep local input, show current comparison and require deliberate reapply against fresh revisions. No blind replay, inherited approval or duplicate review |
| AC08 · Ambiguous write | Double submit then drop the success response. Reconnect after the write may have committed | One in-flight mutation per action. Read authoritative state and reconcile before retry. Do not invent idempotency guarantees. Disable writes on read-only preview. Cache changes stay within the authorized scope |
| AC09 · Evolution | Read supported v1–v6 fixtures and each separately proposed version. Run conversion twice, interrupt mid-run, test older readers and round-trip exports | Old semantics remain readable. New optional data survives supported writes. No-op repeat, no reordered legs, original calendars, IDs and locators intact. Unsupported loss fails explicitly. Restore verified original input and compare fingerprints |
| AC10 · Dependencies | Trace static, re-exported, dynamic, alias and type-only edges from both roots. Check production chunks and mount each surface separately | No UI → JSON/filesystem/transport, domain → UI/adapter, public → editor commands or Admin → public page paths. Concrete adapters only at composition roots. A deliberately forbidden test graph fails with the full import path |
| AC11 · Release boundary | Exercise denied publish, denied rollback and stale revision with a test double. Under a separate grant repeat the successful workflow in an isolated store | Denials leave snapshots unchanged. Require an operation log, matching readback and independent restore receipts to prove the sandbox workflow. Never access live state |

Use [integration boundary scenarios](../../scripts/verify-integration-boundaries.mjs) and the [dependency matrix](../platform-integration/ADMIN_EXTRACTION.md) as starting points. Inspect scripts and their setup before use. Add missing checks in the authorized implementation phase. Record source-to-target paths for violations and proof that a published-only mount cannot issue commands. Flag existing violations and block new ones. Do not claim these proposed cases already run.

At UX-00 inventory existing checks and gaps. In UX-02 establish the shared suite. Repeat the named subset when a feature changes and the full matrix at UX-14. For a new version require AC01, AC06, AC07, AC09 and AC10 plus feature-specific cases. If no production adapter exists, record the simulated boundary explicitly. No end-to-end backend claim follows from the double.

## Later backend questions

Keep [current contracts](../data-contracts.md) and [recovery semantics](../security-and-deployment.md). Before a future service proposal, specify snapshot pinning across pages, Arabic alias filtering, stable cursors and cancellation, media variants and restricted access, permission checks, transactional review and publication, idempotency, audit history, rate limits and observable error codes. Preserve ordered segments and narrative passages, independent draft and publication recovery, and migrations by explicit version.

Candidate storage concerns include stable identities and aliases, claims with many citations and locators, spatial features and validity ranges, ordered shared geometry, media rights and references, immutable snapshots and decisions. Any future database design must reconcile these with existing IDs, validation, backups and a rollback rehearsal. A required JSON schema or API change follows the separate [owner decision](APPROVALS.md). This document changes no contract, service, dependency or database.
