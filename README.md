# Lantern Bend

A family-friendly cooperative survival game about making a home and defending a neighborhood. Hang moon lights, gather supplies in the woods and turn an upstairs bookcase into a kitchen barricade before dusk.

**Milestone A is playable on the private development site and locally.** Families with the link and code can open the hosted game in a regular browser tab. Start with the [playing guide](game/README.md). The Windows launcher and the website keep separate saves. See [hosted checks](docs/playtesting/hosted-preview.md) and [operator instructions](infrastructure/preview/README.md).

**Local play.** On Windows, extract the checkout, install Node.js 24 if needed and double-click **Play Lantern Bend.cmd**. Keep its window open. The first run installs pinned dependencies and builds the game. The browser opens at `http://127.0.0.1:4177/`. Elsewhere run `npm start` and open that address in a WebGL 2 browser.

**Player login is under review.** See [Google and managed player access](infrastructure/login/README.md). The existing private family code stays active while live provider setup and both real login checks are pending.

A new player wakes upstairs on Day 1. Choose **Try Night 3** for a separately saved four-minute preparation period and your first defense. **Look** and **Room** pause the clock while safe at home. Follow the prompts to carry the shelf downstairs, barricade the window, gather wood and make a slow mat. Use **Ready for dusk** to start early. See the [playing guide](game/README.md) and [roadmap](ROADMAP.md).

| Start here | What it covers |
| --- | --- |
| [Working rules](AGENTS.md) and [decisions](docs/decisions/README.md) | Ownership, approvals and development practice |
| [Design handoff](docs/reference/README.md) | Preview, world rules, balance and acceptance targets |
| [Architecture](docs/architecture/README.md) | Rendering boundary, identity, real-time play and recovery |
| [Infrastructure](infrastructure/README.md) | Independent Cloudflare targets and local configuration |
| [Playtesting](docs/playtesting/README.md) | Evidence and private test practice |
| [Logbook](LOGBOOK.md) and [changes](CHANGELOG.md) | Verified progress and remaining work |

## Verify the checkout

Use Node.js 24 and Git from the repository root. Run `npm ci`, `npm test` and `npm run build`. Run `node --test` alone after installation for the governance, asset, infrastructure and login checks. See the [browser checks](docs/playtesting/milestone-a.md). Playing locally needs no service account.

## Ownership

The project owner retains ownership. All rights reserved. No open-source license has been granted. Publishing the development record does not authorize a game release. See [security and privacy](SECURITY.md) before sharing anything.
