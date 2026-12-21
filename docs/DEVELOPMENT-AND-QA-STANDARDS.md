# Development and QA standards

See section 17 for permanent development-efficiency and AI-usage requirements.

Permanent owner direction for Lantern Bend, 2026-12-19. Apply to development, debugging, design implementation, testing, optimization and deployment. The request defines the outcome. Criteria describe proof, tests supply evidence and independent review challenges it. Deployment needs authorization. Completion needs proof. Developers and reviewers must find omissions before the player does.

## 1. Definition of done

Close only when every requirement is addressed, every acceptance criterion passes with evidence, discovered defects are resolved, regressions pass, required independent review approves the exact candidate, requested authorized deployment is verified and documentation matches reality. A passing suite, technical availability, framework, partial feature, demo or open PR cannot establish usability or completion. Keep unfinished and unverified work open.

## 2. Audit before substantial work

Read the entire request and applicable [working rules](../AGENTS.md), [security policy](../SECURITY.md), [decisions](decisions/README.md), [architecture](architecture/README.md), [testing guidance](playtesting/README.md), [infrastructure instructions](../infrastructure/README.md) and current logs. Check actual source, running behavior, branches, PRs, worktrees, local edits and concurrent work against documentation. Inventory affected systems, screens, workflows, dependencies, risks, regressions and behavior to preserve. Capture measurable baselines before edits.

Apply stricter safeguards together. Later owner decisions supersede only the specific earlier limits they replace. Historical releases, checklists and operator examples grant no authority. Preserve separation of simulation, presentation, storage and transport. Use current main for new work unless the owner specifies a newer approved base. Stop a conflicting action, report the discrepancy and continue independent work.

## 3. Trace every requirement

Before implementing substantial work, copy the [requirements matrix](templates/Requirements.md). Number each explicit requirement separately with its original wording, affected systems, acceptance criteria, implementation location, verification method, evidence, current status and independent review result. Keep sensitive wording private and sanitize reports. Maintain rows throughout, including each concrete example, screenshot, complaint and reproduction. Never silently combine, drop, weaken or reinterpret scope.

Record FAILED as a test outcome and REVIEW PASSED as an independent review result. Use the objective statuses below. Implementation means integrated work exists. Verification needs observed passing evidence. Review passage needs independent approval of that evidence and version. Retain failure history and reopen invalidated rows.

## 4. Define observable outcomes first

Use [acceptance criteria](templates/Acceptance-Criteria.md). No easier proxy or arbitrary threshold may replace the requested result.

| Request | Required proof |
| --- | --- |
| Every screen | Inventory and evidence for each applicable screen and state |
| 70% less unnecessary text | Define unnecessary text, unit and identical scope in advance. Measure before and after and show 100 × (before − after) / before reaches 70% or more. Investigate a zero baseline separately. |
| Faster gameplay | Comparable representative before and after timings |
| Preserve saves | Representative disposable existing saves, integrity comparisons and recovery |
| Correct a payment problem | Reproduce where possible in isolation, verify the correct amount, recipient and ledger, then repeat and interrupt to exclude double payment |
| Intuitive interface | Inspect rendered interactions and distinguish automated observations from human comprehension |

## 5. Implement the full scope

Trace every applicable location, including alternative and legacy implementations, conditional views, secondary menus, disabled and error states and rare workflows. Integrate shared components everywhere required. Remove stale active duplicates without losing capabilities or hiding incomplete work. A prototype, sample screen or successful path alone cannot close a global change.

## 6. Replay specific examples

For each example locate the exact implementation, reproduce when possible, correct it, repeat the original scenario and capture the result. Add regression coverage where practical and require the reviewer to check that scenario individually. Explain any unavailable reproduction or evidence. A global edit cannot establish that the specific defect is fixed.

## 7. Test behavior and state

Run existing applicable tests and add coverage for changes. Exercise complete successful, unsuccessful and interrupted journeys. Assert observed behavior and persistent state, including after reload. Cover unit, integration, end-to-end, regression, invalid input, boundaries, save/reload, interruption, concurrent players, duplicate actions, permissions, ownership, offline progression, performance, browser compatibility and mobile and desktop inputs as applicable. Record scope and reasons for omissions. Never weaken, delete, bypass or selectively exclude tests for a pass. Document legitimate obsolescence and the replacement test. Keep existing milestone suites and replay checks.

## 8. Inspect rendered interfaces

Inventory every affected screen and state. Capture private before and after screenshots for each. Inspect layout, spacing, clipping, readability, artwork size and placement, button position and action clarity, responsive behavior, accessibility and permanent design compliance. Exercise all relevant inputs, representative desktop, tablet and phone sizes and applicable orientations. Record device, viewport, state, manual visual inspection, automation, independent review and evidence separately per row. Distinguish physical hardware, emulation and actual human evaluation. Automated checks cannot prove human understanding. Source inspection or sampled images cannot prove complete visual coverage.

## 9. Independent review

Use a separate fresh-context Codex subagent or independent review agent wherever supported for every substantial implementation and before any deployment containing implementation changes. The author cannot review their own work independently. Supply the original request, applicable governance and design rules, matrix, baseline, exact candidate, full diff, test results, screenshots and rendered interfaces where relevant.

The reviewer must inspect the actual implementation against the original request, independently verify important workflows and each reported example, and repeat critical tests where practical. Look for missing, partial or superficial work, assumptions, unsupported claims, untested behavior, regressions, visual and performance defects, integrity risks, security and permission gaps and unrelated changes. Challenge the evidence rather than endorsing a summary. Use the [review record](templates/Independent-Review.md). Issue APPROVED, CHANGES REQUIRED or BLOCKED. Link every finding to its requirement, evidence and recommended correction. If independent review is unavailable, finish other work, prepare a review-ready checkpoint and report the limitation. Do not deploy.

## 10. Correct and resubmit

On any test or review failure, record it immediately, find the root cause, fix within scope, repeat affected tests and relevant regression suites, update evidence and submit the corrected candidate for independent re-review. Repeat until all criteria pass or genuinely blocked. Do not defer authorized fixes. Approval covers only the exact reviewed release candidate. Material changes invalidate approval and require renewed testing and review.

## 11. Performance and regression protection

Before performance-sensitive edits measure representative workloads. Repeat on comparable hardware, builds, browsers, settings and durations. Compare loading, menu latency, FPS, frame pacing, memory, network, save and synchronization latency, database operations and simulation cost as applicable. Record units, variability and unavailable measurements. Investigate meaningful regressions. Preserve balance, progression, accessibility and functionality unless explicitly authorized. Claim gains only with supporting measurements.

## 12. Identity and data safety

Preserve authentication configuration, sessions, account identifiers, usernames, permissions, ownership, save identifiers, progress, records, inventory, currency and personal and shared state. Maintain player namespaces, origin, practice slots, backups and recovery. Prefer backward compatibility. For identity, schema, world or format changes verify representative upgrade, reload, recovery, rollback and re-upgrade with integrity checks in isolation. Rehearse risky migrations on disposable copies. Verify recovery points before deployment. Never destructively test real player data, reset production data for proof or overwrite newer progress or permissions during rollback.

## 13. Deployment gate

Complete [release readiness](templates/Release-Readiness.md) before deploying. Require explicit owner authority for this scope and target, full traceability, all mandatory pre-release criteria and tests passing, rendered evidence where required, independent APPROVED for the exact candidate, no unresolved blockers, protected accounts and saves, verified recovery and rollback and no overwritten concurrent work. Reject incomplete or stale builds even if tests pass.

Before every infrastructure operation independently verify Cloudflare account, project, environment, permissions, resources, Worker, hostname, bindings, routing, current version, receipts and expected candidate identity. Apply project operator restrictions. Stop on discrepancy. Keep production separate. Never restore retired access methods.

After activation verify actual hosted version, matching assets and live resources. Run non-destructive smoke tests on representative new features, authentication, session continuity and save compatibility. Inspect unexpected errors and regressions. Record unavailable checks without claiming a verified release. For a critical regression follow existing containment procedures and safely restore the verified compatible version with matching assets, protecting newer data. Recheck target and live outcomes.

## 14. Continuous evidence and publication

Follow the immediate LOGBOOK and verified GitHub push rules in AGENTS.md for each implementation, test phase, failure, fix and deployment. Keep scoped commits, relevant issues and project documents current. Maintain a dated assignment folder in the existing private Lantern Bend Dropbox when available. Include Progress.md, Requirements.md, Acceptance-Criteria.md, Test-Results.md, Independent-Review.md, Known-Issues.md, Deployment.md and relevant screenshots and measurements. Keep credentials, personal information, raw saves and private infrastructure details out of reports. If unavailable, retain private evidence locally and disclose the synchronization gap.

Report total requirements, implemented, verified, independently passed, failed and blocked counts at meaningful checkpoints. Explain overlapping cumulative counts and outstanding IDs. Implementation percentage is never overall completion.

## 15. Delivery

Use the [completion report](templates/Completion.md) for every substantial assignment. State objective, requested, implemented and verified requirements, review outcome, passed, failed and skipped tests, before and after measurements, limitations, unresolved defects, save and login results, deployment status, commit, serving version, evidence locations and applicable playable URL and verified QR destination. Distinguish IMPLEMENTED, VERIFIED, INDEPENDENTLY APPROVED, DEPLOYED, AWAITING HUMAN EVALUATION and BLOCKED. Local builds cannot establish deployment. Samples cannot establish universal coverage.

## 16. Autonomy and scope

Proceed through authorized implementation, testing, debugging and correction without repeated routine permission requests. Avoid unrelated features and unnecessary complexity or infrastructure. On a genuine blocker complete independent work and report the precise obstacle, attempts and remaining work. Minor documentation and narrow corrections may use proportionate checklists but still require verification. All deployments containing implementation changes require independent review.

### Permanent goal-driven execution

For each approved assignment define the objective, measurable acceptance criteria and a numbered completion matrix before implementation. Record a unique ID, expected behavior, implementation status and location, required tests, actual results, evidence, defects, corrective actions, final verification and remaining blockers per requirement and example. Use NOT STARTED, IN PROGRESS, IMPLEMENTED, TESTED, VERIFIED, BLOCKED and COMPLETE. Preserve failure and review history separately. Code, documents, configuration or compilation alone cannot prove completion.

Within approved scope choose order and techniques, branch, resolve compatible conflicts, install dependencies, implement, refactor, test in browsers, profile and optimize, debug and retry. Obtain fresh independent reviewer-agent evaluations, correct findings and repeat review. Document, commit and push permitted changes through protected workflows. Integrate verified work within authorization. Only deploy explicitly authorized releases to their specified private development target. Verify live and perform compatible application rollback when necessary.

Continue without routine permission or progress acknowledgments. Investigate failed approaches, try reasonable alternatives and complete independent objectives while blocked. Maintain durable checkpoints with exact revisions, evidence, outstanding IDs and safe resumption instructions across sessions. Never bypass safeguards, weaken tests, hide failures or silently narrow scope.

Stop only for unavailable access, required human or physical acceptance, unresolved material account or save risk, irreversible operations beyond authority, material design decisions outside scope or technical blockers after exhausting reasonable alternatives and independent work. Report the exact blocker, attempts, completed and remaining work and smallest required owner action.

## 17. Development efficiency and AI usage conservation

Optimize for verified completion per unit of AI usage. These practices apply alongside every existing safety, quality and release obligation.

1. Keep CURRENT-STATE.md concise and current. Record approved scope, main commit, active deployment, current assignment, remaining requirements, relevant files, latest verification and blockers. Confirm repository and deployment identity before relying on it. Resume from the checkpoint after interruptions.
2. Inspect relevant source and dependencies first. Prefer focused implementation and the simplest reliable approach. Avoid speculative refactors or unrelated investigation.
3. Run focused tests while changing a component, broader regression at meaningful integration checkpoints, and the complete applicable suite before authorized deployment. Identify what each change invalidates. Preserve valid prior evidence where runtime, dependencies, configuration, test assertions and scenario remain equivalent. Record that basis rather than rerunning expensive unrelated checks for minor corrections.
4. Prefer reusable scripts, parameterized cases and automated assertions over repetitive manual or AI-driven checks. Every approved requirement still needs individual evidence. Sampled or untested behavior remains explicitly outstanding.
5. Consolidate independent reviews into coherent implementation batches and correct findings together where practical. Preserve fresh independent approval of the exact final candidate, and renew review and affected tests after material changes.
6. Keep LOGBOOK.md entries concise, chronological and evidence-based. Link matrices, reports and artifacts instead of reproducing them. Automate routine sanitized checkpoint and report generation where practical, keeping the required remote publication and verification.
7. Use compact summaries, targeted file reads and bounded command output. Consult detailed history, large artifacts, screenshots and logs only when relevant to the current decision.
8. Bundle related authorized work into coherent releases. Avoid unnecessary intermediate deployments. Preserve rollback, release authorization and infrastructure identity checks.
9. Use proportionate reasoning and the simplest reliable implementation. Prefer lower-cost models or lower reasoning effort for routine work where available. Escalate for complexity, repeated failures or material risk.
10. Continue autonomously. Never restart completed work, invalidate valid evidence, weaken authentication or save integrity, omit required acceptance tests, or bypass independent approval and deployment safeguards to reduce usage.

## Permanent quest clarity

Every quest must clearly identify its successful gameplay action, location, requirements and independent completion steps. Give platform-specific control guidance and preserve existing out-of-order and previous-save credit.

## Permanent interpretation of owner intent

Implement the owner's stated gameplay intent faithfully. Non-aggressive does not mean invulnerable. Optional does not mean disabled. Safe does not mean non-interactive.

Choose technical implementation details autonomously. Do not remove capabilities, add unrequested restrictions or make material gameplay design changes. For genuine design ambiguity preserve existing behavior where possible and clarify with the owner before introducing any restriction. Acceptance tests must demonstrate what players can actually do as well as what must never happen.

## Permanent visual design authority

The owner controls visual direction and gameplay design. Codex chooses technical implementation details autonomously within the approval. Use approved artwork and source priority. Do not invent replacement designs, styles, gameplay restrictions or features. For missing art preserve the working interface, record the gap, continue independent work and obtain owner approval before introducing a design. Maintain a visual reference matrix for every affected screen and compare real controls over gameplay against private references. Keep source art, derived assets, captures and raw comparisons private. The compact menu matrix is in docs/playtesting/compact-menus.md.
