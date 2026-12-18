# Private family preview

The only live game target is the development Worker in the dedicated Workers Free account. Its stable HTTPS address and code are shared privately. No local server is needed. The original launcher still works on loopback. Production, D1, routes on other domains and other projects are outside this deployment.

## Access boundary

Cloudflare Access was preferred. No approved family email list was available and the scoped operator could not administer Zero Trust. The development Worker therefore uses a shared random family code. Anyone who knows it can play. Individual revocation and email verification are unavailable. This protects downloads from the hosted origin. The approved source repository remains public.

- [The Worker](worker.mjs) runs before every static asset using [Worker-first routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/). Only the expected HTTPS origin is accepted. Version previews are disabled. There is no public bucket, alternate asset server, SPA fallback or direct static route.
- Before authorization, the root returns a code form with HTTP 401. Direct file requests return 401 without asset bytes. A same-origin form post verifies the code using a keyed digest, then redirects to the root with a signed, host-only, Secure, HttpOnly, SameSite=Lax cookie for seven days. Responses are marked private and no-store. The login page has no external dependencies.
- The preview has an assets binding, the environment, host and save namespace settings and two secret bindings for session signing and code verification. The private operator keeps protected local material and a deployment receipt outside Git. Never place the code in a link, command line, test report or public issue.
- The Windows owner can open `Show Lantern Bend Code.cmd` in the private operator home folder. Give the code only to intended players. Use a regular browser profile for saves. Authentication is independent of local storage. Never clear site data as a way to sign out.

## Deployment checks

1. Work from a reviewed checkout. Run `npm ci`, `npm test` and `npm run build`. Keep the [account safeguards](../README.md) in force before every operation. Use only the dedicated operator profile. Refuse changed pins, broader account scope, unexpected scripts or receipts, a plan change or an API denial.
2. On the configured workstation run `node infrastructure/check.mjs profile development` then `node infrastructure/preview/inspect.mjs status development`. The status tool checks the pinned live script, deployment receipt, exact bindings and both route flags. It performs its own live checks. It cannot deploy or enable a route.
3. On initial setup the private operator uploaded the gate with two inert files before allowing game traffic. It tested anonymous GET and HEAD, authenticated reads and anonymous reads after authentication in a fresh request. The game upload repeated the gate check, reviewed the runtime manifest and used `run_worker_first: true` with both HTML handling and not-found handling set to `none`. Keep that order for any authorized replacement. Never upload source, QA files, the working directory or the local startup marker.
4. Check the live bindings and route again. Compare each authenticated download with the local build byte for byte. Test direct unauthenticated GET, HEAD and Range requests, an invalid cookie and a wrong code. Run the [hosted checks](../../docs/playtesting/hosted-preview.md). A successful upload alone is insufficient.

## Rollback

Once a player directory is bound, use the [login rollback instructions](../login/README.md#rollback) for any replacement deployment. The guarded disable command still supports that stage.

1. For a suspected leak or bad deployment, use the verified operator checkout and run `node infrastructure/preview/inspect.mjs disable development`. This checks the project and receipt, switches off the development hostname and version previews, then reads both flags back. Recheck with `node infrastructure/preview/inspect.mjs status development` and a fresh browser without cached credentials. Confirm the former game and asset URLs cannot serve content. Stop on a mismatch and reconcile the private receipt with the owner.
2. Closing the route prevents new downloads once the change propagates. Already loaded tabs can continue to run. Leave browser saves, secret backups, the launcher and databases alone. If the code may have leaked, replace both the code and signing key before reopening to invalidate all previous sessions.
3. The predecessor of this first game deployment was a protected test page. To return to it under rollback authorization, verify the exact reviewed Worker source and account and use the private operator's `revert` mode with the pinned receipt. Keep the route off during recovery. Reopening is a separate deliberate action. Verify the gate with inert files before allowing a reviewed build through it again. There is no database migration to undo.
4. For a local rollback, export both worlds first and switch back to the previous launcher checkout. Keep the same loopback port and profile. Switching Git revisions alone does not change the hosted game.

The live status check and the protected inert phase were exercised. The emergency shutdown and rollback were left unexecuted on the working site.
