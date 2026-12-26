# UX-00 · Baseline and isolation

**Manual owner PR checkpoint · 26 December 2026 · open findings.** The owner accepted the revised blueprint and authorized UX-00 only. This packet records current behavior, including failures. It makes no screen, contract, dependency, data or release change. UX-01 remains unstarted.

[Visual comparisons and raw results](../evidence/product-reimagining/UX-00/INDEX.md) · [Commands and isolation](../evidence/product-reimagining/UX-00/REPLAY.md) · [Reproduction source](../evidence/product-reimagining/UX-00/HARNESS.md) · [Six-period register](UX-00-RESEARCH.md) · [Phase brief](phases/phase-00.md) · [Progress](PROGRESS.md)

## Owner decision

The arrival views stayed stable. Name search, focus return and draft isolation worked in the tested scopes. **Opening a region citation offline failed in three fresh profiles after the app reported readiness.** This affects a core task. The narrower existing offline test passes because it opens a character and journey. Keep this failure visible when reviewing the baseline. No product fix was authorized.

| Phase check | Audit disposition |
| --- | --- |
| UX-00-V01 | Pass for the measured baseline. Timing and input comparisons below. No live reads or writes |
| UX-00-V02 | Online pass. Offline alias-to-source fails. The cached character control succeeds |
| UX-00-V03 | Paired captures and PDF assessment complete. Existing mobile defects retained. Real device checks unverified |
| UX-00-V04 | Validation, correction, review, preview and gate pass on isolated adapter. Restricted server save failed at sync. No successful publication or rollback authorized or attempted |
| UX-00-A01 | Pass for scoped inventory, routes, fixture identities and stated gaps |
| UX-00-A02 | Open failure. Baseline-only scope documented and paired evidence supplied. Offline return from the alias source cannot complete |
| UX-00-A03 | Inventory complete. JSON test adapter and negative checks documented. Direct restricted-server save remains unverified beyond failure. No claim of full transport parity or authorized release proof |
| UX-00-H01 | Submitted locally for manual review with findings. No PR created or accepted. Owner decides disposition before closure |

## T01–T02 · What visitors can actually reach

**Fixtures.** P = production loopback, bundled v1, published snapshot 0, read-only. D = disposable local dev, identical initial draft and publication 0. Q = private QA editor and JSON test adapter, fixture-only changes. O = new browser profile and P’s public worker. No owner-provided local publication or real workspace was opened. No authentic six-period coverage can be inferred from these fixtures.

| Entry | Implemented and observed | Scope limits |
| --- | --- | --- |
| `/` | P opens the full regional map with atlas search, timeline, layer settings and journey controls. Same Studio brand and Admin link are visible to visitors | No distinct Home, lightweight preview, feature curation or optional resume. These remain planned. No Home-to-map timing exists |
| `/#character=…` and `&citation=…` | P shows identity, linked evidence and bilingual text. Direct citation opens on cold entry. Arabic search and return work at all six sizes | Four seed people, zero character aliases. No claim that the seed establishes full biographies. The public response is the bundled snapshot even though individual seed records can carry draft editorial labels |
| `/#region=hijaz` and `/#place=location-badr` | P shows approximate placement, unknown validity and separate geographic evidence. Region alternate spelling works. D has no extra local material | One region, six locations, no alternate location-name records. The region has a separate alternate-name field. No historical polygon inferred from the label |
| `/#event=…` and `/#journey=…` | P opens Badr and Abu Bakr’s illustrative Hijrah journey. Normal and reduced-motion checks exercised playback and layers | Three events, two routes, 19 waypoints. No later-era coverage implied. Playback timing is illustrative |
| `/#compare=…` and `/#family=…` | P opens two named people in a four-person comparison and an explicit no-relations genealogy state | No populated family tree in the v1 fixture. A screen is reachable without the content being available |
| `/#period=hijaz` and unknown person | P presents unavailable feedback with search. [Exact fragments and excerpts](../evidence/product-reimagining/UX-00/fragments.json) | Region has no named era. No six-era picker inferred from the existing timeline |
| `/admin` | P offers read-only preview and proposal tools. D starts with Map on compact screens, Records on desktop. Q demonstrates real editing logic below | Workbench dashboard and guided navigation in the boards are future scope. No authenticated backend or deployed writes |
| `/api/studio-data` | P returns publication 200, draft, history and write probes 403. D and Q have separate local editor contexts | Never used the editor-mode publishing script. Local publication beyond initial r0 and external deployments are unverified |

### Owner walkthrough · one alias and one control

1. On P choose **البحث في الأطلس**, enter `Hejaz`, choose الحجاز, scroll to الأسماء الأخرى and open the last عرض نص الاستشهاد. Read the PCGN page 9 locator. Choose العودة من الاستشهاد then إغلاق تفاصيل الإقليم. Five button activations plus text entry. [Phone source](../evidence/product-reimagining/UX-00/V03-visitor-aliasSource-390x844-after.png) · [desktop return](../evidence/product-reimagining/UX-00/V03-visitor-aliasReturn-1440x900-after.png). Both touch and Enter returned to the second occurrence of the citation, then the result, retaining the spelling and camera.
2. In O enable public offline preparation through settings, wait for `data-offline-ready=true`, disconnect and reopen in another tab. Repeat step 1. Search and region details work. Opening the citation produces [تعذّر عرض الصفحة](../evidence/product-reimagining/UX-00/V03-visitor-warmOutcome0-390x844-after.png). Two instrumented repeats show a [chunk load error](../evidence/product-reimagining/UX-00/warm.json) for `3fobct43lvt24.js`, containing RegionList in this build. Retry restores the shell. Online reload after retry showed the map without the prior evidence task. A first uncached visit and offline Admin both returned ERR_INTERNET_DISCONNECTED.
3. Control on P and O — enter `أبو بكر`, open أبو بكر الصديق, expand identity citations if closed, open the succession source, read pp. 28–56, return and close the character. The [offline source](../evidence/product-reimagining/UX-00/V03-visitor-offline-390x844-after.png) worked. All six P returns retained the query and camera [43.000000, 25.820687], restoring focus first to citation, then result. A direct citation entry rotated from 768 to 1024 retained the evidence. In-app return focused the character heading. Browser Back on this fresh direct entry left the app for the preceding blank tab entry. Do not rely on browser history as the only return control.

## T03 · Editor walkthrough and evidence boundary

In Q select السجلات → المواقع → `location-badr` → الأسماء البديلة والفترة والملاحظات. The location owns the entry point. The related `location-names` row owns name, period and citation IDs. The citation owns the source and locator. Only the disposable QA name was saved. A second fresh negative probe omitted the locator on a copy of the citation and received 422 invalid_record at locator, with no revision advance.

| Workspace / saved / published | Action and actual outcome |
| --- | --- |
| 0 / 0 / 0 | Matched seed hashes. In D the first restricted direct write failed with 500. The following rows are Q, using actual workspace logic through the test adapter |
| 1 / 1 / 0 | Add موقع غزوة بدر as QA input without evidence. Stage and save using touch and Enter. One blocker, release disabled |
| 3 / 1 / 0 | Submit, record a missing-evidence reason and reject. Name revision 2 remains unapproved |
| 3 / 1 / 0 | Correct to `اختبار موقع غزوة بدر`. Pick `evidence-badr-site` → `source-saudi-badr`, section “Site of the Battle of Badr”. Working preview finds بدر and the locator. Saved and published previews return no match. The phrase is a test label only |
| 4 / 4 / 0 | Reopen the working match to return to the form, stage and save. New name revision 5. Stale target and stale workspace both return 409 without advancing state |
| 6 / 4 / 0 | Resubmit, confirm QA checklist, approve. Release enabled, never pressed. [Six saved vs published pairs](../evidence/product-reimagining/UX-00/INDEX.md) show one match vs none. Reopened sessions saw the saved draft |
| 7 / 7 / 0 | Remove the QA evidence link in the same sandbox. Name revision 8, review status draft and release disabled. Previous approval cannot authorize this revision |

[Publication fingerprint](../evidence/product-reimagining/UX-00/isolation.json) stayed `a7551808fad7f73175d6654e1c674d11beb9eadfbc2f73178ff066db3e8a62e2` throughout. The direct server’s [final seed](../evidence/product-reimagining/UX-00/isolationFinal.json) and [last QA state](../evidence/product-reimagining/UX-00/revised.json) agree. No changes to historical sources, no real editor identity, no external transfers. Workflow eligibility measures software behavior only. See the [historical qualifications](UX-00-RESEARCH.md).

## T04 · Visual review and proposals for owner disposition

No new or materially changed screen in UX-00. No mockup, design version or pre-implementation visual approval was needed. These are priorities for later authorized proposals. Preserve the [visual gate](APPROVALS.md) for both products. Treat the [PDF](DESIGN_REFERENCE_INDEX.md) as direction and test practical departures with Arabic readers.

| CSS viewport | Visible canvas height / viewport | Search top / height | Terrain bytes | Admin Records search top |
| --- | --- | --- | ---: | ---: |
| 320 × 640 | 438 / 640 | 86 / 44 | 209074 | 384 |
| 375 × 812 | 634 / 812 | 62 / 44 | 464870 | 360 |
| 390 × 844 | 633 / 844 | 62 / 44 | 464870 | 360 |
| 430 × 932 | 721 / 932 | 62 / 44 | 464870 | 360 |
| 768 × 1024 | 838 / 1024 | 62 / 44 | 779470 | 305 |
| 1440 × 900 | 714 / 900 | 62 / 44 | 2349532 | 305 |

Canvas height is its intersection with the viewport at arrival, before any drawer. First Tab reaches the skip link. Global Map and Admin navigation precede the first discovery action. Local IBM Plex Sans Arabic 400/600, dark green header, warm panels, teal selection and gold focus already create continuity. Sampled contrast was 13.97:1 for search text and 7.54:1 for selected Records. The 16 px input has a 3 px outline. [Computed samples](../evidence/product-reimagining/UX-00/styles.json) cover solid surfaces only.

[Paired evidence](../evidence/product-reimagining/UX-00/INDEX.md) shows 11 of 12 arrival pairs byte-identical. At 375 only two visitor pixels differed within x 12–13, y 800–801 near the bottom corner. No meaningful visual change. Both passes had identical measured controls, heights, query, camera, focus and Records offsets. No page-level horizontal overflow at six widths, at 959/960/961 and 1343/1344/1345, or in the 320 px 200% root-size probe. The open query and Records visibility survived resizing. The 390 × 489 shortened viewport retained the focused input. This does not simulate IME behavior, a notch or one-handed reach. No automated touch mis-hit was observed on the measured task. The compact editor required returning to the working result before Save was available.

| Severity and owner area | Observed difference and proposed evaluation | Retest |
| --- | --- | --- |
| Major · Public offline | Readiness overstates reachable evidence. The [offline loader](../../src/public/offline-map-status.tsx) includes region details while [the workspace](../../src/public/public-map-workspace.tsx) lazy loads RegionList separately. Inspect that dependency and preserve selection through recovery. PDF 7, 33, 35 | Repeat fresh preparation, alias, source, Back after disconnect and after interrupted upgrade. Verify attribution and exclude private responses |
| Major · Admin Records | [320 Records](../evidence/product-reimagining/UX-00/V03-admin-records-320x640-after.png) shows no record row in the first viewport. The expanded type list and actions compete with search. Enlarged text pushes even search below the fold. PDF 10–11, 32 | Compare search-first entry and collapsed collections. Find بدر, edit and return without losing text, filters or scroll with the on-screen keyboard on a real phone |
| Moderate · Public navigation | The public header uses Studio naming. No Home, optional resume or featured entry. A taller 320 header consumes map space. PDF 5–6, 12–16 | Evaluate a short, distinct public title with prominent search and one map action. Keep the full atlas directly linkable. Measure fresh and optional resume separately |
| Moderate · Map and evidence | The Hijaz label collides with a point. On phones the citation pane covers almost all terrain, including on-map credit. Desktop has an adjacent map. The 40 px region target and 24 px credit fall below the project’s 44 px preference. PDF 7–9, 32 | Compare collision handling and summary-height disclosure with an explicit full reader, persistent credit and visible Back. Recheck focus and return camera |
| Moderate · Editorial evidence | The QA gate accepts a linked source without deciding its semantic fit. A succession chapter is reachable under identity. No media assets supply thumbnails. PDF 8, 11, 14–15 | Compare claim-specific locator review, meaningful no-image labels and rights-aware fallbacks. Preserve unknowns, place precision and illustrative journey labels |
| Open verification · Both | No physical devices, screen reader, human study, visual keyboard, safe-area hardware, WebKit or Firefox results. PDF 32–36 | Test actual Arabic tasks with users and assistive technology. No WCAG conformance claim |

Apply [W3C reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) and [focus visibility](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) to the surrounding controls. The project’s 44 px goal is stricter than the [24 px AA target-size minimum with exceptions](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). A smaller sampled rectangle alone does not establish a violation.

## Performance and boundaries

The [18 cold runs](../evidence/product-reimagining/UX-00/performance.json) use the same hardware, seeded data, browser and navigation clock. Three runs per profile. Timings below are in milliseconds. No previous revision was rebuilt.

| Surface | Ready runs | Median | Camera median | JS transfer bytes |
| --- | --- | ---: | ---: | ---: |
| P 390 throttled | 2450, 2465, 2459 | 2459 | 1548 | 686910 |
| P 390 | 728, 337, 327 | 337 | 248 | 686910 |
| P 320 | 659, 308, 312 | 312 | 238 | 686910 |
| P 1440 | 620, 447, 488 | 488 | 309 | 686910 |
| P Admin 390 | 697, 400, 406 | 406 | 290 | 732285 |
| P Admin 1440 | 1403, 401, 401 | 401 | 291 | 732285 |

At 80 ms latency, 10/2 Mbps and 4× CPU slowdown, 2.459 s was below the 7 s target here. The prior [INT-09](../platform-integration/PROGRESS.md) 8.76 s miss remains unresolved across environments. No speedup or regression claim. In separate unthrottled [390 search probes](../evidence/product-reimagining/UX-00/probes.json), search enabled at 242/262/189 ms and the selected result became available at 658/1166/637 ms after navigation. Resource transfer was 1,340,236 bytes per run with observed layout shifts 0/0.092/0. The sample stops shortly after interaction. Public 390 median heap was 22 MiB, retained 13.2 MiB, pan, journey and follow p95 frame intervals 7.1 ms each. These software-rendered measurements cannot predict phone GPU performance.

| Inventory case | Result and decision |
| --- | --- |
| AC01 · publication decode | [Actual reader with injected responses](../evidence/product-reimagining/UX-00/contracts.json) accepted valid v1. Draft in place of publication, null envelope, negative revision and unsupported v77 each returned 502 invalid_snapshot. Prior good data retained its digest. Missing locator returned 422. No schema change |
| AC10 · dependencies | [783 resolved internal edges](../evidence/product-reimagining/UX-00/graph.json) scanned with the TypeScript resolver. No unresolvable local specifiers, UI JSON imports, public editor command paths or Admin imports of public pages found by this scan. Synthetic UI → JSON rejected with its path. [Separate mounts and production chunks](../evidence/product-reimagining/UX-00/boundary.json) passed. Direct fetch exceptions are [tile IO](../../src/map/studio-map.ts) and [route ocean reference](../../src/admin/route-editor.tsx). The editor fetches a static asset inside the component. Evaluate a replaceable asset loader before claiming strict separation. This is a gap against the target boundary, not a historical write path |
| AC11 · release boundary | Production access denied. Test-double allowlist denied publish and rollback-publication with 403 before dispatch. JSON workspace rejected stale review and edit with 409. No successful release operations. Successful release, readback and independent rollback rehearsal blocked by absent grant and outside UX-00’s gate-only scope |

[MapShell](../../src/public/map-shell.tsx) composes the published reader. [AdminEntry](../../src/admin/admin-entry.tsx) composes the Studio client. The public workspace and Admin shell consume distinct ports. Continue to share domain logic and evidence rendering. Inventory is limited to these cases. No backend, adapter replacement, paging redesign, compatibility migration or alternate database was exercised. Missing aliases, content, media and relation rows are coverage gaps. Durable display rights or discovery preferences beyond existing contracts would need their own versioned decision, backward compatibility, migration and recovery tests and separate approval.

## Skills and execution log

| Task | Applied project skills | Decision or evidence |
| --- | --- | --- |
| T01 | `historical-research-and-citations`, `historical-domain-modeling`, `historical-media-iconography` | Six linked research assignments, independent calendar and claim scope, no newly verified assertions, 36 visual gaps. No inferred family, image or route claims |
| T02 | `public-explorer-ux`, `map-ux` | Distinguished packaged availability from navigation. Recorded terrain, collision, real alias, deep links, focus and offline behavior |
| T03 | `admin-ux`, `editorial-integrity` | Followed the related name to its evidence owner, used rejection and correction, checked each preview independently and stopped at eligibility |
| T04 | `ux-testing`, `integration-testing`, `integration-architecture` | Six paired widths, input and focus measurements, permission diagnostics, negative adapter checks, separate entry roots and chunk trace |

Tools and limits are detailed in the [replay record](../evidence/product-reimagining/UX-00/REPLAY.md). T01 used the supplied identity boards, PDF index, read-only source inspection and linked web research. T02–04 used Playwright, Chrome DevTools Protocol, Next and the existing Node test tools. PowerShell, System.Drawing pixel comparison and Python standard library checked the artifacts. No design authoring tool, UI library or animation package was used because this phase inventories existing screens.

## Suggested owner PR notes

**Title** — UX-00 · Baseline and isolation

Record the accepted master blueprint, document Public and Studio baselines at six sizes, preserve a six-period research queue and supply the reproducible QA record. Highlight the offline alias failure, compact Records density, asset fetch boundary and restricted-server limitation. No product behavior changed. Owner review of these open findings remains necessary.

**Files in scope** — [MASTER_BLUEPRINT.md](MASTER_BLUEPRINT.md), [PROGRESS.md](PROGRESS.md), [phase-00.md](phases/phase-00.md), [UX-00-RESEARCH.md](UX-00-RESEARCH.md), this report and the [UX-00 evidence directory](../evidence/product-reimagining/UX-00/INDEX.md) only. Evidence contains 106 PNGs, 23 JSON measurement files, two text logs and three Markdown guides. No staging or repository status checks performed.

**Recovery and cleanup.** Reversing this documentation would remove the two new reports and evidence directory and revert only the current status and log edits, preserving prior owner history. No live backup was accessed, needed or restored. The scoped test ended. Temporary servers stopped and both ports closed. Automatic approval review blocked recursive removal of the disposable `hms-ux00-c630f89f` folder under Windows TEMP, citing policy without a more specific reason. About 944 MB of isolated copies, generated output and synthetic QA files remain there, outside the repository. Do not stage or reuse that directory. No continued operation grant.

**Owner checkpoint.** PR reference and acceptance date remain unset. Decide whether to accept the measured baseline with tracked defects or request separate remediation. Acceptance alone does not authorize UX-01, publication or any live access.
