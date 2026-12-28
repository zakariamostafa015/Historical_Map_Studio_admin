Mandatory agent instructions

The repository entry point for Codex is now [AGENTS.md](AGENTS.md). Before redesign work, read the [master plan](docs/ui-redesign/MASTER_PLAN.md), [research](docs/ui-redesign/RESEARCH.md), [progress](docs/ui-redesign/PROGRESS.md), and the current phase linked from the [phase index](docs/ui-redesign/PHASES.md).

The owner accepted original Phase 13. The reverse-integration program supersedes original Phase 14; legacy integration work has no authorization. For the separate UI redesign, each phase requires explicit owner approval to start. The original roadmap's phase acceptance rule applies only to that historical roadmap.

1- Read the complete blueprint and the user's original Explorer blueprint before coding.

2- Work only on the independent Historical Map Studio repository.

3- Work on the current authorized phase only. Return a complete written implementation proposal before changing an architectural pin.

4- Divide each phase into small local tasks and update the tracker immediately after each task.

5- The user owns all Git and GitHub operations. Agents must never run Git or GitHub CLI commands, use Git or GitHub tools, or perform any Git or GitHub action, including read-only checks, creating branches, staging, committing, pushing, opening PRs, merging, and accepting PRs. Stop at each manual PR handoff. For the original roadmap, PR acceptance closed the current phase. For UI and INT work, obtain separate explicit authorization before starting the next phase.

6- Respect versions in Section 3. No canary releases, dependency upgrades or unapproved substitutions.

7- Store large source imagery and generated tiles in the ignored processing directory. Document reproduction and hosting requirements.

8- Treat filenames, geospatial data and source citations as untrusted external inputs. Validate all imports and writes.

9- No automatic road-following historical routes and no fabricated geometry, exact dates, events, biographies or regional boundaries.

10- Do not promise unlimited zoom on Natural Earth II; use genuine higher-resolution terrain where needed, after explicit approval.

11- Do not add credentials to JSON or commit secrets; record reference map service license/limits and attribution.

12- No production backend, database or public writable admin until a separate future scope explicitly authorizes it.

13- Keep all data access behind typed interfaces. Avoid direct JSON imports from React UI.

14- Never run database schema-changing commands, including add-migration and update-database. Obtain explicit approval and a backup before destructive actions or bulk historical record overwrites.

15- Verify map-source alignment numerically and visually before approving a background change.

16- If data are uncertain, represent uncertainty transparently, preserve missing geometry and document research gaps.

17- Do not equate animation playback speed with historical speed or marker position with exact location at a historical date.

18- Require accessible keyboard and reduced-motion alternative and clear RTL styling.

19- Record tests, commands, browser outcomes, build result, missing environments and remaining research gaps at every phase.

20- Report readiness and stop at each owner checkpoint. The superseded Phase 14 provides no authorization to import into Explorer or build production authentication/backend.

## Reverse-integration planning and phase gates

For the Historical Platform Integration Program, start with the [master blueprint](docs/platform-integration/MASTER_BLUEPRINT.md), [progress and current phase](docs/platform-integration/PROGRESS.md) and [phase specifications](docs/platform-integration/ROADMAP.md). Read the current owner-approved phase before changing code. Consult the [decision log](docs/platform-integration/ARCHITECTURE_DECISIONS.md), [current data contracts](docs/data-contracts.md), [proposed contracts](docs/platform-integration/DATA_MODEL.md), [migration plan](docs/platform-integration/MIGRATION_STRATEGY.md), [Admin dependency matrix](docs/platform-integration/ADMIN_EXTRACTION.md) and [UI and integration skills](docs/platform-integration/SKILLS.md).

Studio is canonical. The sibling Islamic History Explorer repository is read-only. Preparation ends at master blueprint review. Every INT phase, including INT-01, needs separate explicit owner authorization. Every new domain feature completes Admin management, validation, evidence, review, preview and publication before phase acceptance. Account for every legacy input and retain the reason, evidence and identity mapping for its disposition.


You have access to the following frontend tools:

1. UI UX Pro Max:
   Use it for design systems, UI/UX decisions,
   typography, colors and layout.

2. shadcn/ui:
   Use it for reusable, accessible UI components.

3. Lucide React:
   Use it for consistent professional icons.

4. Playwright:
   Use it to run the application, inspect pages,
   test interactions and validate responsive layouts.

Workflow:
- Analyze the existing project first.
- Follow UI UX Pro Max design guidelines.
- Implement using shadcn/ui where appropriate.
- Use Lucide React for icons.
- Run the application.
- Use Playwright to test the actual UI.
- Test desktop and mobile viewports.
- Capture screenshots and inspect visual issues.
- Fix issues and repeat until the UI is polished.

Do not break existing functionality or API integrations.
Do not claim visual tests passed unless you actually ran them.
