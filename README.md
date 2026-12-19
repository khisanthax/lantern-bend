# Lantern Bend

**Reference branch** · [Open the visual handoff and combined Codex prompt](docs/visuals/README.md). This branch carries reviewed artwork and instructions. For playable code, see [the Milestone A preview](https://github.com/khisanthax/lantern-bend/pull/4) or its latest successor.

A family-friendly cooperative survival game about making a home and defending a neighborhood. Hang moon lights, gather supplies in the woods and turn an upstairs bookcase into a kitchen barricade before dusk.

**Current milestone** · Infrastructure and design handoff. This checkout contains no playable build. The next milestone is the private, local [family preview](ROADMAP.md).

| Start here | What it covers |
| --- | --- |
| [Working rules](AGENTS.md) and [decisions](docs/decisions/README.md) | Ownership, approvals and development practice |
| [Design handoff](docs/reference/README.md) | Preview, world rules, balance and acceptance targets |
| [Architecture](docs/architecture/README.md) | Rendering boundary, identity, real-time play and recovery |
| [Infrastructure](infrastructure/README.md) | Independent Cloudflare targets and local configuration |
| [Playtesting](docs/playtesting/README.md) | Evidence and private test practice |
| [Logbook](LOGBOOK.md) and [changes](CHANGELOG.md) | Verified progress and remaining work |

## Verify the foundation

Use Node.js 24 and Git from the repository root. Run `node --test`. The checks use built-in modules, synthetic fixtures and local files. No provider login, installation or network access is needed.

## Ownership

The project owner retains ownership. All rights reserved. No open-source license has been granted. Publishing the development record does not authorize a game release. See [security and privacy](SECURITY.md) before sharing anything.
