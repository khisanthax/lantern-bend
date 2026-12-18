# Player login verification

The tests below use synthetic identities and disposable local storage. An actual Google account, hosted directory and physical iPad require separate evidence.

## Repeat locally

With Node.js 24 run `npm ci`, `npm test`, `npm run build` and `npm audit`. Browser checks use Playwright Chromium and WebKit, OpenSSL on PATH or the Git for Windows copy, and the locked Miniflare runtime. Run these sequentially on a machine with WebGL 2.

- `npm run qa:login -- chromium verify`
- `npm run qa:login -- webkit verify`
- `npm run qa:login -- chromium`
- `npm run qa:login -- webkit`

The harness generates a temporary TLS certificate in memory for the loopback server. It blocks browser requests outside that server except a simulated Google script. The server uses a fresh signing key pair, local JWKS response, bundled Worker, SQLite directory and production game assets. The deployed code has no test login. The test certificate never enters the operating system trust store.

The verification mode exercises the family form and one-time save copy. Both modes exercise a signed test identity, managing a player, first and returning sign-in, word replacement, rejection of the old session, independent saves on a shared browser, fresh verification and backup recovery. The server tests cover failed checks for signature, audience, issuer, time, nonce, origin, account and manager approvals, expired and competing passes, browser revocation, access to assets and premature retirement of the family code.

## Live acceptance still required

1. Check the development target, approved manager, test audience, exact client origin, route and bindings. Exclude cookies, words, pass values, email addresses and account identifiers from the record.
2. In a fresh browser confirm anonymous asset requests fail. Use the family form and verify earlier progress. Visit the player screen, complete a real Google login and verify manager access. Confirm that an unapproved subject cannot play and a play-only user cannot manage accounts.
3. With permission, create a managed test player. Use a separate new browser for three words plus setup pass. Verify the same pass cannot be reused. Sign out and return with words on that approved browser. Check retained local progress after switching players and signing back in.
4. Verify revocation, word replacement, recovery and session expiry. Record both login outcomes against the exact build. Only then retire the shared code, remove its secret bindings and repeat both sign-ins and anonymous download checks. Check old family cookies separately.
5. On a physical iPad check Google account selection, the managed form with the on-screen keyboard, background and resume behavior, and returning after full browser closure.
