# Historical Platform Integration Program

> **Status: Deactivated / Reference Only (2026-12-28).** Superseded as the active plan by [Product Reimagining (`UX-00`–`UX-14`)](../product-reimagining/MASTER_BLUEPRINT.md). Retained for historical reference only.

**INT-00 · master blueprint · prepared 2026-12-07 · accepted 2026-12-12**

Historical Map Studio is the canonical authoring and publication platform. Islamic History Explorer supplies read-only evidence of existing product behavior, domain rules and historical content for review. The program extends Studio’s public atlas into a connected Arabic-first Explorer and extends its existing Admin alongside every new domain feature.

The owner accepted preparation and separately authorized INT-01 on 2026-12-12. The [program tracker](PROGRESS.md) records current approvals.

## What the audit changes

| Verified finding | Design consequence |
| --- | --- |
| Studio already has separate working, saved and published views, revision-bound decisions, geometry editing, historical time and journey playback. | Reuse the existing engines and editorial workflow. Apply each new model at the existing validation and publication boundaries. |
| Explorer implements family traversal, tied common ancestors, profile tabs and a multi-person roster. Its 92 parentage edges are all labelled verified and cite source IDs. | Adapt its tested graph behavior. Verify identity and each claim/locator before its outcome is eligible for Studio publication. |
| Of 19 direct Admin imports from Studio’s map area, six reach mixed or public UI. Two further edges affect shared viewport loading and published-read authority. | Keep a modular monolith. Introduce a published-only reader and caller-owned preview/navigation, then remove the measured boundary violations. |
| The registry covers 780 historical candidates plus seven configuration inputs. Four Studio seed characters have no populated legacy identity binding. | Review the entire eligible catalog in waves. The first proposed family pilot checks both same-ID and different-ID candidate matches, claim evidence and rollback. |
| UI-08 is awaiting final UX acceptance after automated checks and a local handoff. | Carry open assistive-technology, device and terrain measurements into the risk register. Its status remains under the original redesign tracker. |

## Product and architecture decisions

A visitor can move from character to family, comparison, shared event, period, place and journey while retaining selected people and time context. A record without geometry remains discoverable. A published source claim exposes its locator, original wording and uncertainty. Editors reach the same projections from the existing Studio Admin, supplied with a clearly labelled preview revision.

The Admin remains in the Studio application. A module ownership matrix, revision-aware ports, neutral GIS/rendering contracts and independent entry-point tests establish the conditions for later extraction. The public reader cannot select a draft or issue a command under the proposed contract. The existing read-only deployment and local generation-backed editing foundation continue to define the operating model.

The program-wide acceptance rule requires **Admin management, validation, evidence, review, preview and publication in the same phase as each new domain feature**. The eligibility ledger assigns decisions to original legacy keys, retains all evidence and mappings, and reconciles migrated, merged, deferred, rejected and excluded rows. The current ledger is intake evidence; every historical decision is still pending.

## Reading guide

| Question | Documents and evidence |
| --- | --- |
| What actually exists, and which pieces should we reuse? | [Repository inventories and research](RESEARCH.md) · [22-feature comparison matrix](FEATURE_MATRIX.md) |
| Which modules may depend on each other? How could we extract Admin? | [Current and target architectures](ARCHITECTURE.md) · [Admin ownership and workflow](ADMIN_ARCHITECTURE.md) · [dependency matrix, violations and extraction strategy](ADMIN_EXTRACTION.md) · [measured import evidence](evidence/admin-imports.json) |
| What is canonical and how does a fact reach publication? | [Historical data and genealogy proposal](DATA_MODEL.md) · [current Studio contracts](../data-contracts.md) · [editorial integration](EDITORIAL_INTEGRATION.md) · [security and deployment](SECURITY_AND_DEPLOYMENT.md) |
| How do we account for every legacy record? | [Identity mapping and pilot](ID_MAPPING.md) · [migration sequence and rollback](MIGRATION_STRATEGY.md) · [coverage report](MIGRATION_COVERAGE.md) · [787-row ledger](evidence/legacy-records.jsonl) · [source fingerprints](evidence/source-manifest.json) |
| How will people use the result? | [Public Explorer journeys](PUBLIC_EXPLORER.md) · [responsive design requirements](DESIGN_INTEGRATION.md) · [unified Admin](ADMIN_ARCHITECTURE.md) |
| In what order can implementation proceed? | [Roadmap and twelve phase specifications](ROADMAP.md) · [progress, approvals and current phase](PROGRESS.md) · [owner decisions and acceptance](ACCEPTANCE.md) |
| What risks and trade-offs remain? | [Architecture decisions](ARCHITECTURE_DECISIONS.md) · [risk register](RISK_REGISTER.md) · [test strategy](TEST_STRATEGY.md) |
| How do future agents find and check the work? | [Skill routing](SKILLS.md) · [Studio AGENTS.md](../../AGENTS.md) · [Studio AGENT.md](../../AGENT.md) · [verification report and commands](VERIFICATION.md) |

## First proposed engineering handoff

Start with [INT-01](phases/phase-01.md) only after blueprint acceptance and explicit INT-01 approval. Its measurable result is an independently testable Admin composition, a published-only public reader, and preserved behavior across the existing map and editorial routes. A historical import is unnecessary for this first proof. The first proposed historical pilot is in [INT-04](phases/phase-04.md); the rest of the eligible catalog proceeds through [INT-09](phases/phase-09.md).

The owner still needs to approve proposed model semantics, how disputed claims appear publicly, biography anchor compatibility, any new dependency, pilot evidence and each authorized release. The exact decision points and manual PR notes are in [Acceptance](ACCEPTANCE.md).
