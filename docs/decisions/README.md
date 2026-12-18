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

The proposed implementation choices in [architecture](../architecture/README.md) can evolve within these constraints. Record product decisions here only after approval.
