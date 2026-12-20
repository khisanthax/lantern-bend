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
