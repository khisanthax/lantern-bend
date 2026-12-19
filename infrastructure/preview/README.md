# Private family preview

The only live game target is the development Worker in the dedicated Workers Free account. Its stable HTTPS address is shared privately. No local server is needed. The original launcher still works on loopback. Production, D1, routes on other domains and other projects are outside this deployment.

## Access boundary

Use the [player access guide](../login/README.md) for setup, recovery and live checks. The shared family code was retired after both Google and managed login worked on the development site. The public source repository contains no live configuration or approval list.

- The [active Worker](../login/worker.mjs) uses [Worker-first routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) on the exact development origin. Version previews are disabled. There is no public bucket, alternate asset server, SPA fallback or direct static route.
- Signed-out visitors see the login screen at the root with HTTP 401. The sign-in pages and their scripts are available to start authentication. The managed player form loads no Google code. Only the dedicated Google screen loads the provider. The game document and every game asset require a valid player session. Signed-out asset requests return HTTP 401 without the file. Responses are private and marked no-store.
- The Worker uses Static Assets, the internal player directory, the development settings and the three [player secrets](../login/rollout.mjs). Keep private operator material and receipts outside Git. Never include credentials in a URL, command, recording or issue. Do not clear site data to sign out.
- The [original Worker](worker.mjs) is retained for historical transition tests. Neither the old code nor a prior signed family cookie opens the site. Keep both retired bindings absent. Never run the historical uploader on a Worker with a player directory.

## Deployment checks

1. Work from a reviewed checkout. Run `npm ci`, `npm test` and `npm run build`. Keep the [account safeguards](../README.md) in force before every operation. Use only the dedicated operator profile. Refuse changed pins, broader account scope, unexpected scripts or receipts, a plan change or an API denial.
2. On the configured workstation run `node infrastructure/check.mjs profile development` then `node infrastructure/preview/inspect.mjs status development`. The status tool checks the pinned live script, deployment receipt, exact bindings and both route flags. It performs its own live checks. It cannot deploy or enable a route.
3. On initial setup the private operator uploaded the gate with two inert files before allowing game traffic. It tested anonymous GET and HEAD, authenticated reads and anonymous reads after authentication in a fresh request. The game upload repeated the gate check, reviewed the runtime manifest and used `run_worker_first: true` with both HTML handling and not-found handling set to `none`. Keep that order for any authorized replacement. Never upload source, QA files, the working directory or the local startup marker.
4. Check the live bindings and route again. Compare each authenticated asset to the local build. The authenticated game document includes one additional player meta tag for local storage. Confirm anonymous GET, HEAD, Range and invalid session requests cannot fetch the game. Run the [login](../../docs/playtesting/login.md) and [hosted](../../docs/playtesting/hosted-preview.md) checks. A successful upload alone is insufficient.

## Rollback

Once a player directory is bound, use the [login rollback instructions](../login/README.md#rollback) for any replacement deployment. The guarded disable command still supports that stage.

1. For a suspected leak or bad deployment, use the verified operator checkout and run `node infrastructure/preview/inspect.mjs disable development`. This checks the project and receipt, switches off the development hostname and version previews, then reads both flags back. Recheck with `node infrastructure/preview/inspect.mjs status development` and a fresh browser without cached credentials. Confirm the former game and asset URLs cannot serve content. Stop on a mismatch and reconcile the private receipt with the owner.
2. Closing the route prevents new downloads once the change propagates. Already loaded tabs can continue to run. Leave browser saves, secret backups, the launcher and databases alone. Revoke affected sessions and approvals in the directory. If signing material may have leaked, plan recovery of the keyed account records before rotating keys.
3. Preserve the directory and its compatible bindings. Reopening requires a separate decision. Recheck the account, build, route and asset protections before restoring access. Recheck both sign-in methods and revocation after reopening.
4. For a local rollback, export both worlds first and switch back to the previous launcher checkout. Keep the same loopback port and profile. Switching Git revisions alone does not change the hosted game.

The live status check and the protected inert phase were exercised. The emergency shutdown and rollback were left unexecuted on the working site.
