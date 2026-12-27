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
