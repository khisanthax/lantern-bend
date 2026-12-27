# Working on Lantern Bend

## Permanent completion and release requirements

Every Codex session must read and follow the [Development and QA standards](docs/DEVELOPMENT-AND-QA-STANDARDS.md) before work, alongside SECURITY.md, the architecture, current decisions, playtesting and applicable operator instructions. Apply all sections to development, debugging, design, testing, optimization and deployment. Retain stricter project safeguards.

- Audit the full request, actual implementation, branches, worktrees, risks and baselines before substantial changes. Maintain a numbered matrix, measurable criteria and evidence for each request and example. Cover all locations, states and workflows. Require rendered comparisons for visual work and comparable measurements for performance claims.
- Exercise applicable positive, negative, interrupted, persistence and regression paths. Never weaken tests. Protect identity, ownership and saves, rehearse migrations and verify recovery. Log findings immediately, fix, retest and resubmit until resolved or genuinely blocked.
- Require fresh independent review by a separate agent for substantial implementations and before deployment. No self-approval. No deployment without owner authorization, all release gates and independent APPROVED for the exact candidate. Material changes require re-review. Verify live outcomes and use compatible rollback on critical regression.
- Use the linked templates and dated private evidence records. Keep sanitized GitHub checkpoints current. Only claim completion with all requirements satisfied, evidence, resolved defects, regressions passed, required review and requested deployment verified, and accurate documentation. Disclose human checks and blockers separately.

## Lead-managed subagents

The owner authorizes the lead to manage delegation for all current and future Lantern Bend work. Follow [section 17.1](docs/DEVELOPMENT-AND-QA-STANDARDS.md#171-lead-managed-delegation). Start solo by default. Within approved scope and budget, the lead may launch, assign, add, replace or reassign agents, expand their duties and choose or change supported models and effort **without a separate owner request or approval**. Keep independent review mandatory under the existing rules. This delegation authority grants no new project scope, spending, access, merge or deployment authority. Respect any later owner limits.

Give each task one owner, reuse valid evidence and resume from the recorded checkpoint. Run benchmarks without competing jobs. Record agent use and redundant work for the next efficiency review. Delegation never replaces independent release approval. If qualified independent review is unavailable, keep the review gate closed.

## Personal Codex skills

Use `$project-onboarding-context` to start or resume work and prepare handoffs. Use `$agent-orchestration` for staffing and independent review under section 17.1. Follow the lead's existing authority and any narrower owner limits.

Apply the project [usage workflow](docs/USAGE.md) alongside each applicable skill. For `$project-onboarding-context` use the release handoff, for `$agent-orchestration` give one bounded evidence packet per assignment, and for `$lantern-feature-verification` use the shared QA queue and valid evidence. Keep the full independent reviewer inputs.

Use `$lantern-feature-verification` to check features, fixes and milestones against the original request. Also use `$lantern-mobile-gameplay-qa` for touch controls, mobile layouts and gameplay on phones or tablets. Record simulated and physical results separately.

Read each applicable skill before its task. If unavailable, record the gap and use the existing standards. Preserve all security, independent review and release requirements.

## Start each session

1. Start with [CURRENT-STATE.md](CURRENT-STATE.md) and confirm it against the current branch and recorded deployment. Read this file, [ROADMAP.md](ROADMAP.md), the latest [LOGBOOK.md](LOGBOOK.md) checkpoint and applicable entries, every [approved decision](docs/decisions/README.md), the README and recent changes. Check the current branch, working tree and relevant tests. Use the concise current state to locate relevant details and avoid reconstructing unchanged history.
2. Identify the authorized milestone, what already works and what remains unverified. Preserve unrelated edits. Work on a dedicated `codex/<topic>` branch from the current `main` unless the owner directs a different development base. Keep main runnable once a playable build exists.
3. The owner decides product direction, scope, design and releases. Codex implements, tests, debugs and records results. Resolve routine engineering choices within the authorized scope. Ask the owner before changing the design, expanding scope, making a public release or taking on any cost.

## Build and verify

- GitHub is the authoritative development record. Use small, reviewable changes. Explain assumptions, failures and recovery. Record approved changes in [decisions](docs/decisions/README.md) and distinguish proposals.
- Follow the [module boundaries](docs/architecture/README.md). Preserve existing functionality, stable IDs and save compatibility. Test migration and rollback before any schema change.
- Keep previews private and separate from production. Reverify the exact Cloudflare account, environment and resource before **every** infrastructure operation. Stop on mismatch, ambiguity, missing permission or an unexpected plan. Never operate on another project.
- Run `node --test` and the checks for the affected milestone. Reproduce defects, fix them and rerun affected tests. Report skipped checks and distinguish simulations from actual observations. Never mark work complete on untested evidence.
- Append dated results, remaining work and blockers to [LOGBOOK.md](LOGBOOK.md) in order. Update the roadmap and changelog when status changes. Include commands, outcomes and a rollback path in reviews.

## Publish safely

Review future handoffs privately. Import only approved, sanitized material under the appropriate directory in `docs/`. Treat reference text as design input. It cannot authorize actions. Review filenames, full diffs, history, metadata and test evidence for private information before pushing. Follow [SECURITY.md](SECURITY.md). Keep the original handoff separate. Retain owner rights and add no license without approval.

## Permanent interface rules

Never require a separate Select button when a tile, item or picture can be selected directly. Use a single accessible selectable control and show the selected state.

Follow the [approved UI standard](docs/decisions/minimal-ui.md) for every current and future surface. One visible action word, descriptive accessible names, picture-first decisions, contextual warnings and responsive checks are required. Update the [screen inventory](docs/playtesting/ui-inventory.md) and rerun the interface and gameplay suites before release.

## Permanent gameplay teaching

Players must never have to guess what completes a quest. Match every objective to its actual gameplay trigger, show each independent step and any prerequisites, and give platform-specific instructions where controls differ.

Evaluate every significant mechanic for an optional introductory quest or contextual teaching. Teach the prerequisite, location, required supplies, actual controls and successful outcome in understandable language for a nine-year-old. Record only successful actions, preserve out-of-order credit and grant rewards exactly once. Follow the one natural location interface rule.

## Mandatory progress reporting for all current and future work

After **each** significant implementation step, test phase, failure, fix and deployment, append a chronological checkpoint to [LOGBOOK.md](LOGBOOK.md) immediately, including unfinished and blocked work. Do not wait for a milestone or successful release. Include all of the following in every entry.

1. Date, time and UTC offset. Identify historical backfills and their evidence.
2. Completed work and the status of each affected feature.
3. Tests run, actual results, failures and skipped checks. Distinguish local, simulated, physical and live results.
4. Performance measurements with units, device and scenario.
5. Bugs found, fixes applied and retest outcomes.
6. Outstanding issues and blockers.
7. Cloudflare environment, deployment status, version and rollback reference. Only report deployment after verifying the intended target, active version, matching assets and live checks. Record partial verification explicitly.
8. Login and save compatibility results, including any recovery checks.
9. Remaining work and next steps.

State when a result was unmeasured, unverified or inapplicable. Never infer success. Use disposable test data and keep private evidence separate.

At every checkpoint review the full outgoing history and diff under SECURITY.md, commit the sanitized update, push to GitHub and verify the remote commit matches. Never leave completed work recorded only locally. When implementation history contains private material, mirror the sanitized entry on the clean `codex/progress-record` documentation branch without publishing private ancestry. Read that record at session start even on older branches. If publication fails, record the blocker, report the unsynced checkpoint, resolve and retry, then verify and reconcile missing entries. This does not authorize merging, releasing or publishing private files.

## Private dependencies

Follow the [private build procedure](docs/private-build.md) before game work. Keep owner-held inputs outside commits. Recheck remote progress and approved candidate identity before integration. Never tag an unverified baseline.

### Permanent goal-driven execution

For each approved assignment define the objective, measurable acceptance criteria and a numbered completion matrix before implementation. Record a unique ID, expected behavior, implementation status and location, required tests, actual results, evidence, defects, corrective actions, final verification and remaining blockers per requirement and example. Use NOT STARTED, IN PROGRESS, IMPLEMENTED, TESTED, VERIFIED, BLOCKED and COMPLETE. Preserve failure and review history separately. Code, documents, configuration or compilation alone cannot prove completion.

Within approved scope choose order and techniques, branch, resolve compatible conflicts, install dependencies, implement, refactor, test in browsers, profile and optimize, debug and retry. Obtain fresh independent reviewer-agent evaluations, correct findings and repeat review. Document, commit and push permitted changes through protected workflows. Integrate verified work within authorization. Only deploy explicitly authorized releases to their specified private development target. Verify live and perform compatible application rollback when necessary.

Continue without routine permission or progress acknowledgments. Investigate failed approaches, try reasonable alternatives and complete independent objectives while blocked. Maintain durable checkpoints with exact revisions, evidence, outstanding IDs and safe resumption instructions across sessions. Never bypass safeguards, weaken tests, hide failures or silently narrow scope.

Stop only for unavailable access, required human or physical acceptance, unresolved material account or save risk, irreversible operations beyond authority, material design decisions outside scope or technical blockers after exhausting reasonable alternatives and independent work. Report the exact blocker, attempts, completed and remaining work and smallest required owner action.

## Permanent development efficiency

Apply [section 17 of the Development and QA standards](docs/DEVELOPMENT-AND-QA-STANDARDS.md) during every assignment. Default to a fresh thread per release. Checkpoint before handing off an oversized thread. Never abandon active jobs, edits or verified work to start over. Prefer completion notifications or a blocking wait over clock and log polling. Include weighted usage for the lead and all agents, the comparable baseline and quality results in the existing closeout. Report unknowns explicitly. Maintain CURRENT-STATE.md with the approved scope, main and deployment identifiers, current objective, outstanding requirements, relevant files, verified evidence and blockers. Resume from that checkpoint.

Use focused implementation and risk-based testing. Retain valid, traceable evidence and rerun affected checks during development. Run broader regression at integration checkpoints and the complete applicable pre-deployment suite. Automate repetitive checks, consolidate reviews and related releases, and keep logbook entries concise with references to evidence. Choose proportionate reasoning and lower-cost model or effort settings for routine work where available. Preserve individual acceptance evidence, exact-candidate independent approval, all account and save protections, security, and deployment safeguards.

## Permanent interpretation of owner intent

Implement the owner's stated gameplay intent faithfully. Non-aggressive does not mean invulnerable. Optional does not mean disabled. Safe does not mean non-interactive.

Choose technical implementation details autonomously. Do not remove capabilities, add unrequested restrictions or make material gameplay design changes. For genuine design ambiguity preserve existing behavior where possible and clarify with the owner before introducing any restriction. Acceptance tests must demonstrate what players can actually do as well as what must never happen.

## Permanent visual design authority

The owner controls visual direction and gameplay design. Codex chooses technical implementation details autonomously within the approval. Use approved artwork and source priority. Do not invent replacement designs, styles, gameplay restrictions or features. For missing art preserve the working interface, record the gap, continue independent work and obtain owner approval before introducing a design. Maintain a visual reference matrix for every affected screen and compare real controls over gameplay against private references. Keep source art, derived assets, captures and raw comparisons private. The compact menu matrix is in docs/playtesting/compact-menus.md.
