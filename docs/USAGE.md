# Lantern Bend usage workflow

Apply [section 17](DEVELOPMENT-AND-QA-STANDARDS.md#17-development-efficiency-and-ai-usage-conservation)
and all release rules. This is the project-specific companion to the personal
skills. Carry it on the branch. No separate skill installation is required.

## Start and resume

- **Onboarding:** use a new thread per release when available. Also hand off
  when the previous milestone's context repeatedly crowds out the current task.
  Keep a small fix and its retest in the same thread. The lead reads governance
  and the latest state, checks for drift and loads relevant code and decisions.
- In CURRENT-STATE.md point to the single matrix, the tested revision and
  outstanding IDs. Include the next command, blockers, running checks and
  evidence references, including the private usage window. Keep session IDs,
  local paths, captures, personal data and raw logs private.
- **Agent orchestration:** Solo is the default. Prefer a script for predictable
  operations. Give a helper only its assignment and dependencies. Use the
  least expensive capable model and reasoning effort. One owner per case,
  no parallel copies of a failing run. One fresh qualified independent reviewer
  can cover a coherent batch. Do not replace independent replay with the lead's
  summary. New material changes require renewed review.

## While testing

- **Feature verification:** attach each requirement to its expected result,
  test and evidence. Reuse results only after documenting equivalence of the
  code, inputs, device, configuration, assertions and scenario. A prior personal
  pass never covers shared play. Run focused checks during fixes, broader
  regressions at integration and the complete applicable suite before deployment.
- One lead-managed queue. Save the run reference privately. Wait for a completion
  signal or block on that job. Prefer one compact outcome with case counts and
  any failed IDs. Open only the relevant error window, then drill down as needed.
  A timer displaying a clock while waiting for an unchanged log is not a test.
- Set a justified stall threshold or timeout based on the expected runtime.
  Surface blockers promptly and keep normal owner updates and checkpoint pushes.
  On interruption inspect the existing exit status and completed cases before
  resuming. Never equate silence, a counter or a timeout with a pass.
- Run measured comparisons in isolation, with all required simultaneous
  clients together. Keep rendered evidence, physical checks, identity and save
  protection, recovery, exact-candidate review and all release gates intact.

## Closing a run

Use the [completion report](templates/Completion.md). Compare only like scope,
quality and release stage with the same rate card. Report costs as estimates.
Log a measurable change, known failures, avoidable reruns and review outcomes.
Do not call incomplete or lower-coverage work a saving.

### Run a local check once

```sh
node tools/qa-once.mjs --seconds 120 -- policy node --test tests/governance.test.mjs
```

Use a direct executable and arguments. The private run directory holds run.log
and result.json. Give the runner a single noninteractive QA command.
Set its own test and child-process deadlines first. This simple wrapper waits
for the immediate process only. Use the existing process-tree supervisor for
browser farms, jobs needing cleanup or progress alarms, and the guarded
operator for releases. Never pass secrets. An absent result, signal or timeout
requires diagnosis, including checking for surviving workers. EXIT_ZERO still
requires verifying actual counts, assertions, artifacts and skipped cases.

## Weighted usage scorecard

Start a private UTC window just before the assignment. For each checkpoint
use **one** report from the same start with an updated exclusive end, or
disjoint windows. Never add overlapping reports. At handoff remember every
contributing session, including replacements, returns, failed attempts and
reviewers. Match the roster to the assignment record, recording missing
listeners explicitly. Do not start a spreadsheet or a duplicate requirements
matrix. Each release gets one sanitized summary in LOGBOOK.md and the existing
completion report. Retain private receipts in ignored .work locally.

```powershell
# Use only authorized, private local rollout paths. First file is the lead.
node tools/weighted-usage.mjs $fromUtc $untilUtc $leadLog @helperLogs > .work/usage.json
```

Use ISO UTC with Z. Supply only the task's lead and delegated rollouts in
parent-first order. Finish delegated runs before final measurement. Use one
connected work tree of sessions per invocation and combine non-overlapping
handoffs once. The tool cannot discover omitted files. If telemetry is partial,
the model is unpriced, a reset or time boundary is unclear or only cumulative
snapshots exist, report known counts, mark the total **unmeasured** and do
not claim savings. Never feed rollout files to the model or publish them.
Record zero **helpers** for solo work, never zero model usage by default.

LB-1 uses fixed Standard comparison weights per million tokens from the
[OpenAI rate card](https://help.openai.com/en/articles/12642688).
The calculator uses local per-response usage records. Deduplicate by response
ID, ignore cumulative counters and never add reasoning to inclusive output.
For each model calculate
`((input - cached) * freshRate + cached * cachedRate + output * outputRate) / 1000000`.
Sum the lead and every agent including review before rounding. Keep the same
weights for both runs. If rates change, version them and rescore both sides.
The score is a credit-equivalent estimate, not a bill, a dollar value or the
percentage of the plan remaining. Track allowance separately if observed.
Do not disable caching: reduce repeated requests and unnecessary context.

| Model | Fresh | Cached | Output |
|---|---:|---:|---:|
| GPT-6.2 Sol | 50 | 2.5 | 250 |
| GPT-6 Astra | 250 | 25 | 1,250 |
| GPT-6.2 Astra | 200 | 10 | 1,000 |

### Comparison series

| Assignment | LB-1 lead | Helpers incl. review | Total | Comparable savings | Quality and scope |
|---|---:|---:|---:|---|---|
| Four tasks through PR 59, December 26, 2026, through hosted checks | 570.77 | 573.22 | 1,143.99 | Baseline | Three deployed corrections, 10 conditional art inputs pending. 65 + 2,006 checks, one reviewer found a quest defect and verified the fix. Physical tablet and listening outstanding. |

The baseline aggregates 1,144 responses across four separate sessions. A
per-response recount resolved the discrepancy with the earlier running-counter
estimate. The 50% goal for a comparable workload is about 572 LB-1 units.
Use `100 * (baseline - current) / baseline` only for a positive, comparable
baseline. Retain negative results. Check coverage, scope, build stage, reruns,
independent findings, escaped defects and remaining human gates against both
reports. Compare a policy edit to another policy edit, never to a game release.
If the scope differs, compare a matched subset only with attributable receipts,
or begin a separate series. At the next closeout record what to keep or change.
