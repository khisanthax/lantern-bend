# Decision register

These decisions record the owner's setup requirements. Keep superseded entries and link their successors. Record the date, owner approval, impact on existing saves and verification for future changes.

| Accepted on | Decision | Consequence |
| --- | --- | --- |
| 2026-12-18 | The owner directs the product and retains ownership. Codex handles implementation and verification. | GitHub holds the public record. No open-source license, expanded scope or game release without approval. |
| 2026-12-18 | Establish infrastructure before game work. | The next milestone is the private family preview. Keep design targets separate from tested features. |
| 2026-12-18 | Keep game rules independent of graphics, assets, networking and persistence. | Use stable IDs and verify canonical state through swaps and reloads. |
| 2026-12-18 | Reuse the approved private account, recovery and multiplayer methods. | Implement the [behavior](../architecture/accounts-and-worlds.md) independently with new data, origins and credentials. |
| 2026-12-18 | Dedicate one free Cloudflare account to this game. | Keep development and production isolated, verify the account before each operation and protect all identifiers outside Git. |
| 2026-12-18 | The owner authorized milestone A, scoped runtime asset exceptions, a Windows preview and a draft pull request. | Start at home with an isolated practice save and two looks on one simulation. Keep online identity and multiplayer for B. Leave merging and release to the owner. |
| 2026-12-18 | The owner authorized a private, free, development-only hosted preview of A using Workers with Static Assets. Prefer email access where available. | Protect every asset before upload, disable alternate previews and preserve separate device saves and the launcher. Keep production and databases untouched. No merge or B work. See [implementation and limitations](../../infrastructure/preview/README.md). |
| 2026-12-18 | Move Google authentication and three-word managed login forward. This supersedes the timing of online identity in the earlier milestone A decision. | Preserve [account protections](../architecture/accounts-and-worlds.md). Keep the family gate until both methods work and are verified live. Keep saves on each device. Multiplayer stays in B. |
| 2026-12-18 | The owner approved the Google provider policy and the first manager for the development preview. | Keep the Google app in testing. Only approved identities may sign in with Google. The manager can issue separate managed player credentials. Keep identifying details private. |
| 2026-12-18 | The owner authorized performance work and private redeployment to the existing development site only. | Preserve accounts, sessions, player-specific worlds, both looks and the launcher. Keep authentication and storage unchanged. No production deployment, public release, merge or multiplayer. |
| 2026-12-18 | The owner opened Google player eligibility on the existing development site. This supersedes individual Google player approvals. | New verified Google subjects get independent player accounts. Preserve existing manager grants, managed login, revocation and separate browser saves. Keep authentication mandatory. No production deployment or multiplayer. |
| 2026-12-18 | The owner approved four visual changes for a local Milestone A build. | Use darker illustrated Storybook art, a wider adjustable camera, richer natural trees and reversible physical stairs. Preserve the plan, both looks, gameplay and saves. Leave Google access separate. No merge or deployment. |
| 2026-12-18 | The owner authorized the illustrated build on the existing development site. | Supersedes the local-only limit for this build. Keep the same address, identity service and browser saves. No merge or production deployment. |
| 2026-12-18 | The owner approved the remaining family feedback and performance work for Milestone A. | Add analog controls, orbit, equipment, visible strikes and damage, intentional window damage, outfits, status, practice guidance and display modes. Keep existing saves and access. Only the existing development origin may receive the verified update. No production, merge or multiplayer. |

The proposed implementation choices in [architecture](../architecture/README.md) can evolve within these constraints. Record product decisions here only after approval.
