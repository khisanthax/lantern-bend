# Passive upstairs residents and first-floor starts

Owner follow-up to Milestone A. Implementation branch `codex/passive-upstairs`.

| ID | Acceptance and evidence | Status |
| --- | --- | --- |
| P1 | Exactly three idle zombie residents on floor 2 in normal personal and shared worlds. Both shipped house layouts checked for clear initial positions. They remain independent of hostile AI, cannot move toward players, attack, deal damage or affect waves and rewards. Unit tests and actual Chrome and simulated WebKit stair traversal passed. | VERIFIED locally |
| P2 | New normal personal worlds, new shared rooms and newly joining members start safely on floor 1. Four distinct ground-floor starts and both stair directions verified. | VERIFIED locally |
| P3 | Existing save positions and shared member reconnects are preserved. Practice starts stay upstairs. Existing schema, storage, accounts, credentials and permissions unchanged. Representative legacy save and archive round trips passed. | VERIFIED locally |
| P4 | Full regression passed 1,588/1,588, including focused 22/22. TypeScript and production-quality build passed. Independent focused source review APPROVED. | VERIFIED locally |
| P5 | Private hosted activation and signed live verification require explicit release authorization. Existing deployment remains current per prior verified record. | NOT STARTED |

The residents are ambient, stationary, non-colliding characters, so they cannot be attacked and do not consume any hostile population capacity. Fixed positions are clear in the default house layouts. Custom furniture can overlap these positions. The feature introduces no new persisted state. No performance benchmark or physical iPad test was conducted. Local browser screenshots remain private.
