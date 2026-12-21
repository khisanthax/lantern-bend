# Account and world contract

The owner requested continuity with an existing private system. This independent specification carries forward the approved behavior. No source, player records, provider clients, sessions, keys, account links or service dependencies cross the project boundary. The owner authorized live multiplayer in Milestone A on 2026-12-19. This contract is being implemented under the [shared worlds decision](../decisions/shared-worlds.md).

The [player access implementation](../../infrastructure/login/README.md) brings sign-in and recovery forward. The development site now requires an individual account. The shared gate is retired. Browser worlds remain device-local. The directory preserves authentication records and adds serialized world creation, membership and invitation metadata in the candidate. Live gameplay belongs to a separate room namespace. The existing personal and practice save formats remain local.

## Sign-in and recovery

- Offer **Continue with Google**, **Managed Player Login** and recovery. Use a dedicated client per environment and exact allowed origins. Verify the signature, issuer, audience, expiry, recent issuance and one-time nonce on the server. Resolve the verified subject to one stable local identity and create its personal world exactly once. Never merge by email or alias.
- Backup access is optional. Require explicit confirmation and fresh verification of the same subject bound to the session, purpose and a single-use three-minute challenge. Issue a high-entropy backup key once. Permit replacement or revocation with fresh verification. Without a configured key, recovery goes through the provider. No account claim through a friend or world code.
- A specifically authorized manager assigns an approved alias and three private words. A new or cleared browser must also present a single-use setup pass valid up to 24 hours. The manager or an authenticated device can issue a replacement, invalidating the old pass. Returning browsers need the words and a secure device proof. Keep that proof separate from the session.
- Temporary sessions last at most eight hours, remembered sessions up to 30 days and browser approvals up to one year. Sign-out, expiry, suspension and revocation preserve the player record. Replacing words revokes all old words, sessions, browser approvals and unused passes without resetting progress. Reserve retired verifiers against reuse.
- Separate purpose-bound verifiers, session material and lookup keys. Keep recoverable share codes encrypted and bind ciphertext to owner and purpose. Use secure HttpOnly cookies, origin checks, one-time challenges, persistent rate limits, progressive cooldowns and generic errors. Never log secrets, codes, identities or saves.
- No age prompt, inferred age, real name, contacts, public directory, chat, advertising or tracking. Google sign-in grants no manager role. Complete any required private notice and permission process before enrollment and separately before social sharing. Keep records outside Git.

## Membership and authority

One personal world and at most one active shared membership per account. Four shared seats include the owner. Keep last successful world, saved status, world switcher, menu and sign-out accessible independently.

1. **Create World** assigns one owner. **Invite Player** generates a single-use private link and QR that expires after 24 hours. This supersedes the reusable code proposal. Existing members retain access when joins close.
2. **Join World** previews a single-use invitation, then atomically enrolls an invited player or grants membership to the authenticated recipient on confirmation. Recheck access and capacity in the same transaction, including competing claims on the final seat. Allow the owner to be offline.
3. Friend codes have a different purpose. Require mutual acceptance. Friendship grants no admission. Support blocking, removal, leave and safe ownership transfer. Managed players start with only the assigned manager's world available. Hosting, other joins and friend features need separate grants.
4. Recheck active account, manager grants, membership, world role and policy version at commit. Invalidate live access on revocation. Every admitted member may use shared household storage, build and upgrade the house and stations, and place, move, repair or remove shared furnishings and barricades. Legacy helper and builder records receive identical gameplay access. Protect each member's private inventory. Owners retain ownership, admission, removal and deletion authority. World rank conveys no account authority.
5. Keep bag, skills, personal gold and equipped look per member per world. Share the clock, house funds, damage, chests and story. Keep account cosmetics separate from earned world furniture.

## Real-time authority and recovery

Use an authenticated Worker with one authoritative room per active world, for example a SQLite-backed Durable Object with WebSockets. Keep the same simulation contract as local practice. Keep identity, membership and invitation redemption metadata in the existing serialized directory so account creation and admission can commit together. A separate purpose-specific room binding owns gameplay revisions. Never reset or replace the directory. No shared-room binding has yet been activated.

Assign a unique command ID and monotonic sequence. Allow one controller per account in a world. Serialize collisions, harvesting, placement, hits, rewards and sleep. Reject invalid actions. Atomically record the state change, receipt and revision conditional on the expected head. A retry returns its existing receipt. Reconnect with the last acknowledged sequence and a snapshot plus ordered tail. Remove stale voters and freeze empty worlds. Advance time once regardless of client count.

Keep six confirmed rolling revisions plus a durable journal. Validate schema, checksum and ownership before restore. Preserve IDs and policy changes, test concurrent writers, restore into isolation and compare after a restart. Never roll back current permissions with an old gameplay snapshot. Confirm actual provider sign-in, device recovery and multiplayer only after separate live tests.

## Independent sign-in and My Worlds · 2026-12-21

Authentication resolves one immutable person ID. Login names are private and independent of public aliases. Account linking requires an authenticated identity and fresh verification. Never infer ownership from matching names, codes or membership. Existing manager grants and old invitations remain separate.

Each world has its own reusable, rotatable code. Older worlds acquire their code on first owner access. Only authenticated players can inspect or redeem codes. A QR fragment survives sign-in in tab storage and is removed from the address. Adding creates at most one membership with full shared gameplay permissions, with owner controls and capacity enforced by the directory. Only Play selects the destination and proceeds through first-time character creation to the existing room. Owners cannot obtain independent player credentials. Do not invent gameplay constraints or reset saves during upgrades.

Private credentials use a scoped server pepper, a unique random salt, Argon2id v1 (19 MiB, two iterations, parallelism one), and a separate keyed verifier. Limit simultaneous derivations and throttle attempts. A printed recovery code works once. Replacing the password invalidates password sessions. Linking requires fresh proof from both sides and never merges existing identities. Removing a member blocks re-entry until the owner explicitly allows it. Rotating a disabled code keeps joining disabled.

For recovery use the reviewed current identity and access directory with the preceding gameplay assets and matching room implementation. Never roll back to a directory that predates independent accounts. Verify the recovery fingerprint, version, bindings, protected paths, signed sessions and memberships before promotion. Do not restore obsolete permission records or player data.
