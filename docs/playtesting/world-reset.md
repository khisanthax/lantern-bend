# One-time hosted world reset

Owner approval on 2026-12-20 covers all players' personal worlds, practice worlds and shared world gameplay state. Keep the private recovery export of the affected earlier game. Credentials, accounts, manager powers, memberships, browser approvals, preferences and the development hostname remain in place.

## Acceptance matrix

| ID | Expected outcome | Evidence required |
| --- | --- | --- |
| RESET-01 | Old hosted browser world records for every player, legacy slots, previous revisions and recovery side records clear once in the existing database. | Disposable v2 fixture across multiple namespaces and browser engines; v3 cannot be opened by a v2 writer. |
| RESET-02 | New progress survives reload and a reset-aware compatible bridge; user settings, claim marker and cookies remain. | Actual browser v2 to v3, bridge and re-upgrade; no storage reset outside gameplay records. |
| RESET-03 | All existing shared world gameplay archives and revisions reset once to the current furnished starter world; world identity, name, member roles and account directory remain. | Room store and directory integration tests, interrupted reset retry, live verified completion of server migration. |
| RESET-04 | Old client cannot create a copied room or connect with stale wire protocol; no externally callable reset action. | Worker and connection checks, fresh authenticated browser play. |
| RESET-05 | A blocked save read shows recovery and reload/account controls; stale writes remain rejected and do not repeatedly autosave. | Synthetic contention tests in Chromium and WebKit. |
| RESET-06 | All applicable regression checks and independent review pass; existing development site and access policies verified. | Exact candidate build, auth regression, operator receipts, compatible rollback and deployed smoke. |

Device-local IndexedDB cannot be erased remotely while a browser is offline. The hosted application upgrades it when that browser next opens the updated game. Closing outdated tabs enables the upgrade. A browser running the retired script cannot reopen version 3 using its version-2 reader. The Windows launcher at a different origin is not remotely controlled by the hosted Worker.

Shared rooms retain their directory identity, owner and authorized members while the gameplay archive, previous revisions and command receipts are replaced in a single durable transaction. The internal directory tracks pending rooms and retries interrupted requests; an already-reset room never replays the reset. The shared wire protocol increases to version 3. Old world copies are refused without the current release epoch.

Release rollback must use a v3-aware compatible bridge. The bridge disables new construction and shared play temporarily. Before server reset completion it opens the extant database version. After completion the hosted reset marker also applies to the bridge, so a device returning for the first time cannot continue its old world and lose subsequent progress upon re-upgrade. Already-upgraded devices retain new progress. Never reactivate the retired v2 application after a device upgrades. Retain the existing private login bindings and room namespace.

## Verified release

| ID | Observed result |
| --- | --- |
| RESET-01 | Chromium and simulated WebKit cleared every seeded namespace, legacy slot and previous revision once, fenced v2 readers and retained the claim. Actual hosted disposable browser opened v3 after activation. |
| RESET-02 | Actual compiled bridge and re-upgrade preserved new progress, setting and session cookie data in both browser engines. Late v2 device pre-reset bridge, post-reset bridge and re-upgrade passed. |
| RESET-03 | Directory and room tests cleared old head, revisions and receipts atomically, retried interrupted reset without erasing new progress. Actual signed disposable live membership and owner ID remained unchanged, room restarted at Day 1 with fresh Moonlight layout and reconnected. Reset completion was required before serving authenticated new gameplay. |
| RESET-04 | Stale wire/copy checks, no public reset route, four actual authenticated Chrome players, QR enrollment, permissions and reconnect passed. |
| RESET-05 | Actual Chromium and simulated WebKit held read, timed-out write, stale write and resumed save tests passed. |
| RESET-06 | 1,576 automated tests passed in exact clean merged main. Both regular and verify-mode Chromium/WebKit login journeys, full hardware Chrome practice defense, mid-wave style swap, save/reload and independent personal return passed. Independent source and deployment reviewers approved exact artifacts. |

Main commit a5882f784e812cfa54802974245d0de8e7a1a6fb, [PR #25](https://github.com/khisanthax/lantern-bend/pull/25). Development active version 22797cc6-bd2c-4e61-bb28-42286e30390c and compatible bridge 16502a4e-b500-4df5-8118-1796d2e59097. Actual hosted 288/288 protected paths denied anonymous access, both sign-in screens available, unauthorized world list refused. Exact account, bindings, route and free-plan safeguards passed. The private earlier recovery export is retained. Owner's closed game tab and unresponsive account tab prevented a direct PC observation after the reset; each device applies the reviewed one-time reset on its next updated visit. Physical iPad acceptance and direct real Google reauthentication remain unavailable. No account or session was reset. No server-side gameplay records are restored from the historical v2 version.

For compatible rollback use the reviewed reset-specific private operator against the exact existing development account, version and bindings. Activate only the verified reset-aware bridge through its rollback routine; recheck protected assets, session and new v3 world persistence. Never use the historical v2 application or restore old room archives over new gameplay. The owner explicitly directed preservation of every post-reset world.
