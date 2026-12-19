# Player login verification

The local fixture uses synthetic identities and disposable storage. The live results below separate the owner sign-in, managed test player and simulated tablet from physical hardware.

## Repeat locally

With Node.js 24 run `npm ci`, `npm test`, `npm run build` and `npm audit`. Browser checks use Playwright Chromium and WebKit, OpenSSL on PATH or the Git for Windows copy, and the locked Miniflare runtime. Run these sequentially on a machine with WebGL 2.

- `npm run qa:login -- chromium verify`
- `npm run qa:login -- webkit verify`
- `npm run qa:login -- chromium`
- `npm run qa:login -- webkit`

The harness generates a temporary TLS certificate in memory for the loopback server. It blocks browser requests outside that server except a simulated Google script. The server uses a fresh signing key pair, local JWKS response, bundled Worker, SQLite directory and production game assets. The deployed code has no test login. The test certificate never enters the operating system trust store.

The verification mode exercises the family form and one-time save copy. Both modes exercise a signed test identity, managing a player, first and returning sign-in, word replacement, rejection of the old session, independent saves on a shared browser, fresh verification and backup recovery. The server tests cover failed checks for signature, audience, issuer, time, nonce, origin, account and manager approvals, expired and competing passes, browser revocation, access to assets and premature retirement of the family code.

## Live development acceptance · 2026-12-18

The owner approved the testing setup and first manager. The Google application remains in testing with one authorized manager and only the exact development HTTPS origin. The credentials and test artifacts are private. The deployed runtime came from `77f5e16`. Later edits covered QA and documentation.

| Check | Observed result |
| --- | --- |
| Before switching | The family form opened the game while both new methods were available. The first comparison during rollout found a different HTML version at one path. Rechecking after propagation matched all 10 files at 11 paths. Direct unauthenticated access failed. |
| Google | A real Google sign-in in a Chromium-based Windows browser opened the game. The account menu showed the manager roster. Repeated after removal of both old bindings. |
| Managed player | Created a synthetic alias. The three words plus the single-use pass opened the game. Reuse of the pass was rejected. Words alone worked in the approved browser after sign-out. Checked the player's limited account view, self-service setup pass and return to the same local world. Repeated setup and words-only return after the switch. |
| Retired access | A working family cookie captured in memory before the switch received 401 on the home and document routes. The old form submission returned 405 without issuing a cookie. The provider retained the omitted bindings. An initial bulk change did not clear them. Removed each explicitly, checked both the secret inventory and runtime bindings and verified the route with version previews disabled. |
| Asset protection | All 44 direct signed-out checks across 11 game URLs denied access, including HEAD, byte ranges and invalid sessions. An authenticated managed account received the matching build, allowing for the player meta tag. Follow-up anonymous reads still failed. The login form requested no Google resources before choosing Google. |
| Desktop and tablet | Windows Chrome and Edge 159, and Windows Playwright WebKit 27.2 in a touch-enabled 1024 × 768 viewport, opened the player-only login. The play button was 48 CSS pixels high with no horizontal overflow. |
| Full game after switching | Ran `node game/qa/real-time.mjs hosted chrome` and `node game/qa/real-time.mjs hosted webkit`. Fresh profiles completed wardrobe, room lights, carrying, barricading, gathering, crafting, placing the mat, defense, style swap, mid-wave reload, shelter, sleep and dawn. Both reached Day 4 with 18 house gold and returned to personal Day 1. Chrome finished in 226 seconds and WebKit at 2× in 234 seconds. |
| Save recovery | Ran `node game/qa/devices.mjs` with `chrome`, `msedge` and `webkit 1x`. All retained the signed-in player and sweater on restart and restored a damaged disposable current revision from backup. Chrome and Edge also passed pinch, wheel, audio, simulated background and WebGL loss checks. The headless freeze did not produce native lifecycle events. Windows WebKit had no Web Audio API. |

After QA, the manager paused the synthetic player. A browser previously authorized for words-only return was refused. A previously valid session became signed out, and its direct document request returned 401 with no game bytes. The temporary test credential file was removed.

For six-second samples with `node game/qa/devices.mjs chrome bench` and `node game/qa/devices.mjs webkit bench`, Chrome measured 120.2 fps in the bedroom and 110.2 during defense. Windows WebKit at 2× measured 11.9 and 10.0 fps respectively with an adaptive 1097 × 823 buffer. The [earlier measurements and control](hosted-preview.md) also showed slow high-density rendering on that backend. Treat these as workstation samples only.

## Repeat hosted QA

1. Verify the exact development target and deployment with the [operator checks](../../infrastructure/preview/README.md#deployment-checks). Use only an authorized disposable managed profile. Keep a fresh single-use pass for each new browser. On the pinned Windows operator machine supply a current-user Windows-protected secure string at `~/.lantern-bend/infrastructure/disposable-login.development.dpapi`. Its protected JSON contains `origin` (exact preview root including trailing slash), `alias`, `words` and `pass`. Never put these values in shell arguments, screenshots, recordings or Git.
2. Complete one sign-in before preparing a new pass for the next browser. Overlapping attempts with one credential file produced a rejected login. A fresh pass and sequential sign-in fixed it. Each test uses isolated browser data. The save test reads the signed-in player's slot only. Its suspension check reads the hidden clock while asserting the screen is concealed. The previous visible-text check failed during this intentional privacy guard.
3. Repeat anonymous file and account checks after every deployment. Check Google sign-in using the approved account. The manager must be able to pause a disposable test account, invalidating sessions and remembered browser approvals. Check a previously valid session and discard temporary test material. Keep test accounts paused between runs.
4. Continue to test Google backup replacement, expiry, unauthorized Google identities, competing setup attempts, save import and word replacement in the isolated fixture. These checks did not use real family credentials or change anyone's recovery options.

## Still open

On a physical iPad verify Safari account selection, the on-screen keyboard, background and resume behavior, audio, frame pacing and persistence after fully closing the browser. Windows WebKit simulates layout and touch input. Physical device behavior and family feedback remain unverified.

## Verified Google player enrollment

The development site now accepts new verified Google subjects as regular players. This changes the individual approval requirement in the earlier playtest. Existing grants stay bound to their original subjects and retain the same revocation checks. A new player gets a separate local namespace and no unassigned-world import option. The Google client and device-local save format are unchanged.

Reproduce locally using Node 24 and the locked packages. Run `npm ci`, `npm test`, `npm run build` and `npm audit`. Run `npm run qa:login -- chromium` and `npm run qa:login -- webkit`, then repeat each with a final `verify` argument. That argument selects an isolated transition fixture only. The 55 automated checks and all four rehearsals passed. Chrome and Windows WebKit also passed a paired Worker and game rollback rehearsal on a disposable directory. The two independent subjects sharing one browser had separate outfits and no earlier-save prompts. The managed sign-in, previous backups, manager access and eligible import checks passed locally.

The live profile, Worker, player directory, binding inventory and deployment were verified on the existing origin. The two login scripts matched the reviewed bundle. Chrome, Edge and simulated tablet WebKit reached the Google challenge and managed sign-in fields. All 13 tested game paths denied anonymous requests before and after activation. The old family form remains disabled.

Still pending on the live site, sign in twice with a previously unlisted Google identity. Check for an independent profile, returning outfit, separate normal and practice slots and no manager controls. Recheck the existing manager and a disposable managed player's setup, return, sign-out and revocation. Check physical iPad Safari separately. Do not alter an existing family world or publish identity data. See [paired rollback](../../infrastructure/login/README.md#google-player-update).
