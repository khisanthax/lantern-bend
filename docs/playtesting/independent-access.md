# Milestone A · Independent accounts and My Worlds

Baseline 1545e37. Use only isolated fixtures. Detailed deployment state in LOGBOOK and codex/progress-record.

| ID | Acceptance | Evidence |
|---|---|---|
| A1 | New independent login, private name, availability, confirmation, visibility, rejection, remembered session, logout, single-use recovery and isolation | tests/login.test.mjs and game/qa/independent.mjs |
| A2 | Owner-only codes, authenticated inspection, helper membership, duplicate, disabled, rotated, full and removal cases | tests/login.test.mjs |
| A3 | Landing, Google, password, managed access, verified linking, existing avatars, personal saves | login.mjs and legacy verification |
| A4 | Create, copy, multiple worlds, My Worlds list, Add then Play, reconnect | simplified and install routes |
| A5 | Scan QR, authenticate, confirm destination, customize before entering, switch safely | independent and multiplayer routes |
| A6 | Responsive UI, keyboard, standalone, household concurrency, sustained movement, backward compatibility and performance | Private browser evidence and rollback rehearsal |
| A7 | Reviewed exact tree, verified clean build, gated private rollout, signed live test | Approved and verified on development, PR #41 |

## Recovery

Recheck the private operator receipt, development identity, active version, routes, bindings, assets and plan before every operation. Stop on any mismatch. From the retained reviewed release checkout use `node .work/account-motion-ops.mjs rollback:candidate` only for the matching deployment in CURRENT-STATE. Confirm bridge 59bcbfdd, protected asset denial, signed access, world continuity and recovery. Preserve all storage. The earlier pre-password Worker cannot serve new accounts.
