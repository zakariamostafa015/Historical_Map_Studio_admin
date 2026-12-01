Mandatory agent instructions

The repository entry point for Codex is now [AGENTS.md](AGENTS.md). Before redesign work, read the [master plan](docs/ui-redesign/MASTER_PLAN.md), [research](docs/ui-redesign/RESEARCH.md), [progress](docs/ui-redesign/PROGRESS.md), and the current phase linked from the [phase index](docs/ui-redesign/PHASES.md).

The owner accepted original Phase 13 and paused original Phase 14. Resuming original Phase 14 requires explicit authorization. For the separate UI redesign, each phase requires explicit owner approval to start. The original roadmap's phase acceptance rule below applies to the original roadmap and is subject to the Phase 14 pause.

1- Read the complete blueprint and the user's original Explorer blueprint before coding.

2- Work only on the independent Historical Map Studio repository.

3- Work on the current authorized phase only. Return a complete written implementation proposal before changing an architectural pin.

4- Divide each phase into small local tasks and update the tracker immediately after each task.

5- The user owns all Git and GitHub operations. Agents must never run Git or GitHub CLI commands, use Git or GitHub tools, or perform any Git or GitHub action, including read-only checks, creating branches, staging, committing, pushing, opening PRs, merging, and accepting PRs. Stop at each manual PR handoff. The user's confirmation that they accepted the phase's PR authorizes the next phase. Stop after Phase 14.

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

20- After Phase 14, report readiness and stop. A separate review/authorization is necessary to import into Islamic History Explorer or build production authentication/backend.
