# Development and QA standards

See section 17 for permanent development-efficiency and AI-usage requirements.

Permanent owner direction for Lantern Bend, 2026-12-19. Apply to development, debugging, design implementation, testing, optimization and deployment. The request defines the outcome. Criteria describe proof, tests supply evidence and independent review challenges it. Deployment needs authorization. Completion needs proof. Developers and reviewers must find omissions before the player does.

Apply the [personal Codex skills](../AGENTS.md#personal-codex-skills) for onboarding, staffing and applicable verification. Record the skill used and its evidence in the existing checkpoint. Loading a skill alone does not establish a test result.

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

### 17.1 Lead-managed delegation

The owner authorizes the lead to manage subagents for every current and future Lantern Bend assignment. The lead may launch, assign, add, replace, reassign or expand responsibilities and switch supported models or reasoning effort without asking for routine staffing approval. This authority stays within approved scope, existing spend limits, permissions and security rules. It does not authorize new costs, broader access, new features, integration or deployment. Apply any narrower owner instruction immediately. Only the lead coordinates assignments. Helpers may not delegate onward.

Start solo by default. Before substantial work, check available models and the shared matrix, then record a brief staffing decision in the existing checkpoint. Use these rules:

1. **Launch or add** a helper only for required independent review, a distinct specialist task or a clearly separable bottleneck when the expected benefit justifies setup, context and verification. Prefer one focused helper over a standing team. Give each a requirement ID, one responsibility, authorized files or test cases, evidence to return and a stopping point. Keep related work together and avoid duplicate investigations.
2. **Expand or reassign** only within the approved objective. Reuse a capable worker with relevant context. Transfer responsibility in the matrix before changing hands. Never let a contributor approve their own changes. Preserve independence if duties change.
3. **Replace** a worker who is unavailable, blocked after a focused attempt, no longer independent or lacking a necessary capability. Diagnose the obstacle first. Stop the old assignment, safeguard edits and pass only the remaining work and valid evidence under section 17.2. Do not start a second copy of a stalled task.
4. **Choose or change models** using the least costly capable model and effort actually available. Start with scripts for repetitive checks. Prefer Luna for routine evidence, Sol Medium for coding and debugging, Terra for visual comparison and Astra Light for complex security, architecture or independent review, or supported equivalents. Escalate for a specific risk, demonstrated capability gap or unresolved failure. Step down or stop when that need ends. Record the reason and any unavailable controls. Do not upgrade every participant for one difficult issue.
5. **Verify and close** each result against the acceptance criteria. The lead checks the evidence, resolves gaps and remains accountable. Stop idle workers at their exit criteria. A team decision cannot relax the independent integration or release gates in section 9.

### 17.2 One record for handoffs and reruns

Use the existing numbered completion matrix as the single source of truth. At a pause, failure, handoff or change of agent, the outgoing worker records a short checkpoint against the affected IDs. Include the tested commit and local changes or build identifier, device or browser, configuration, scenario, commands, results, private evidence location, fixture progress, unresolved failures, next action and exact reason for any required rerun. Never hand over secrets or personal saves in messages or public records.

The lead checks the evidence and assigns only unfinished, invalidated or explicitly independent checks. Give each change one editor and each test case one executor at a time. If a test tool fails, distinguish that failure from a game defect. Fix the failing part and resume at the last valid checkpoint. For example, if personal objectives 1–30 passed but shared camera observation failed, retain the personal results after confirming equivalence. Fix shared observation, run missing shared cases and continue personal play at 31. Reopen earlier cases when the changed observer or other inputs affect their proof. Never infer shared credit from solo results or count a pre-earned fixture objective as a new pass.

Record why evidence transfers or must be repeated. Repeat critical checks for independent verification and all mandatory final suites. Checkpoint coverage cannot replace an explicitly required uninterrupted journey. Give each agent only the relevant request, files and evidence links, plus all required governance and reviewer inputs.

### 17.3 Comparable performance measurements

Reserve the test machine for timed comparisons. Run one benchmark at a time, without competing builds, other browser jobs or agent workloads on that host. Keep required simultaneous multiplayer clients together as one workload. Match the baseline and candidate device, browser, viewport, pixel ratio, settings, fixture, cache state, warm-up, duration and trial count. Record these conditions, frame-time percentiles, observed variability and interference. Retain contaminated runs as diagnostics, repeat affected trials in isolation and label the evidence separately. Never cherry-pick the fastest run or infer physical-device acceptance from emulation.

### 17.4 Independent review and usage reporting

Batch related findings. A single independent reviewer may follow the same release through corrections and integration if still independent and using a fresh review context. The reviewer may use prior evidence as a guide and must inspect the actual candidate, challenge claims and repeat required checks. Authors and implementers cannot approve their work. Recheck the exact merged candidate and artifact identity before activation. Material changes require renewed review and affected tests. If independent review is unavailable, unapproved or blocked, hold the affected integration or deployment. All other safeguards remain in force.

At handoffs and closeout, report the actual number of distinct agents used, each model and effort if known, assignments, results, remaining findings, duplicated work and reasons, reused evidence and escalation decisions. Count a returning reviewer once and record each verdict. Distinguish tasks performed by the lead. Report cost or time savings only with comparable measurements. Reuse existing records and identify unmeasured usage explicitly.

After each substantive assignment, review efficiency and functionality with the owner using the existing completion report. Record zero for solo work. Compare distinct agents, handoffs, duplicated cases, avoidable reruns, review findings, unresolved defects and acceptance coverage. Include measured model usage or rate-limit consumption when available. If unavailable, label counts as proxies and savings as unknown. Identify what to keep, change or drop next time. Reducing OpenAI usage must never lower coverage, independent scrutiny, safety or functionality.

### 17.5 Release threads, test waits and weighted usage

Apply the [usage workflow](USAGE.md) to every Lantern Bend assignment. Default to a fresh thread at the next release boundary. If a fresh thread is unavailable, compact at a safe checkpoint and provide the handoff without abandoning edits or live jobs. Resume from CURRENT-STATE.md, the current acceptance matrix, applicable governance and the last verified checkpoint. Confirm branch, deployment and evidence validity. Keep related fixes together. Resume existing jobs by private run reference before scheduling anything again.

Give specialists the applicable criteria, scope, paths, fixtures, baseline, evidence links, output format and stopping point. Prefer fresh, limited context. The lead owns the queue, matrix, owner updates, publication and aggregate usage. Assign one executor per check. Return the verdict, counts, changed files, anomalies and evidence links at handoff or a material event. Surface failures, safety concerns and blockers promptly. Give the independent reviewer the full request, exact candidate and all applicable evidence. Preserve fresh, independent review before integration and activation, including renewed review of material changes.

Run long checks once with a deadline and private logs. Prefer completion notification or a blocking wait. When a tool returns early, resume waiting on the same job. Avoid clock polling, rereading unchanged logs and repeated no-change messages. Use a bounded diagnostic for a new failure, suspected stall, approaching safety deadline or required intervention. Retain mandatory updates, immediate GitHub checkpoints, release watches and incident response.

At handoff and closeout track weighted usage across the lead and every helper and reviewer, once per response. Record scope, measurement coverage, comparable workload and quality in the [completion report](templates/Completion.md). Aim for 50% lower weighted usage on comparable work. This is an improvement target, never a cap or a reason to skip evidence, authentication and save protection, all mandatory final suites, independent approval or release gates. Missing data means unmeasured. Incomparable work means unknown savings. Keep raw counts, estimates and measured allowance changes separate.

## Permanent quest clarity

Every quest must clearly identify its successful gameplay action, location, requirements and independent completion steps. Give platform-specific control guidance and preserve existing out-of-order and previous-save credit.

## Permanent interpretation of owner intent

Implement the owner's stated gameplay intent faithfully. Non-aggressive does not mean invulnerable. Optional does not mean disabled. Safe does not mean non-interactive.

Choose technical implementation details autonomously. Do not remove capabilities, add unrequested restrictions or make material gameplay design changes. For genuine design ambiguity preserve existing behavior where possible and clarify with the owner before introducing any restriction. Acceptance tests must demonstrate what players can actually do as well as what must never happen.

## Permanent visual design authority

The owner controls visual direction and gameplay design. Codex chooses technical implementation details autonomously within the approval. Use approved artwork and source priority. Do not invent replacement designs, styles, gameplay restrictions or features. For missing art preserve the working interface, record the gap, continue independent work and obtain owner approval before introducing a design. Maintain a visual reference matrix for every affected screen and compare real controls over gameplay against private references. Keep source art, derived assets, captures and raw comparisons private. The compact menu matrix is in docs/playtesting/compact-menus.md.
