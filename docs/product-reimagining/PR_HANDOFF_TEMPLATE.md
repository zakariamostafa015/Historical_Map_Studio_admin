# Owner handoff · copy for each phase

**Suggested title** — UX-NN · observable outcome. Record the owner’s phase authorization, task IDs, dependency acceptance, scope, affected files and staging list. State what stayed unchanged and what was deferred by the owner.

## Decision and execution records

| Record | Required evidence |
| --- | --- |
| Pre-implementation design | Affected screens, desktop and phone proposals, states, reference pages, owner-approved revision and date or documented nonvisual scope |
| Contract decision | Need, old/new versions, design record, separate owner approval and compatibility, migration and recovery results or reason no change was needed |
| Adapter verification | Case ID, fixture, expected result, JSON result, double result, observed differences, dependency paths, unresolved risk |
| Skills | Task ID, exact project skill, decision or check it informed, evidence and any unavailable capability |
| Tools actually used | Task, design or testing tool and version, command or file revision, purpose, environment, result, artifact and limitation. Record none with reason if applicable |
| Coverage | Period, category, opening and closing counts in each status, source and asset holds, walkthrough links |
| Historical data walkthrough | Designated cumulative local dataset, exact launch command and visitor links, matching Studio records, stable IDs, additions or links, validation and held items |
| Sandbox | Grant reference, permitted operations, target identity, expiry, isolated run, revision history, before/after hashes, no-live-access proof and cleanup. Record unrun required checks as blocked |

## Demonstration

| Step | Starting route, dataset and revision | Action | Expected and observed result | Trace, capture or issue |
| --- | --- | --- | --- | --- |
| Visitor happy path | Record the public or private preview scope | Perform the named phase task | Include focus, time and return state | Link evidence |
| Editor and failure | Identify the saved revision | Edit, validate, reject, correct, preview and inspect release gate | Include unchanged publication proof before authorized release | Link evidence |
| Recovery | Identify authorization | Repeat the failure and restore only where permitted | Record blocked checks explicitly | Link evidence |

## Review sheet

For each phase ID record pass, fail, blocked or unverified and the reason. Include the following.

- Changes to data, rights and application boundaries. Include validation, source locators, unsupported claims, gaps, draft isolation and any separate release authorization.
- Commands, environment, browsers, build results, contract tests, storage swap, raw timings and before/after approved sandbox digests.
- **Visual evidence** for each matched phone and desktop state, plus tablet and stress widths. Link both images, approved design version, PDF page, intended behavior, observed difference, fix and recapture. Include Arabic, touch, keyboard, reduced-motion and real-device results.
- Functional demo instructions that the owner can reproduce without accessing private data. List defects, severity, owner and verification gaps.
- Recovery procedure for code, assets, private test data and any explicitly approved release. Record what backup was checked and what restoration was exercised.
- Suggested PR description, included files, known limitations and next decision. Owner fills in the PR reference, acceptance date and any separate next authorization.

Stop at verified local handoff. The owner alone performs Git and GitHub operations, including status checks, staging and PR acceptance.
