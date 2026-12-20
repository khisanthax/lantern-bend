# Cloudflare boundary

Lantern Bend has a standalone Cloudflare account with a dedicated Workers subdomain and Workers Free. Both D1 databases are reserved for this game. One [private development preview](preview/README.md) is deployed without D1 bindings. Production remains undeployed. The [target definitions](targets.json) contain public names and binding declarations only.

| Environment | Worker target | Reserved D1 for future WORLD_DB | Save prefix |
| --- | --- | --- | --- |
| Development | lantern-bend-development | lantern-bend-development | lantern-bend/development |
| Production | lantern-bend-production | lantern-bend-production | lantern-bend/production |

Each environment has its own Wrangler configuration, variables, secret values and D1 identifier. The dormant Wrangler templates disable all routes and reserve database bindings. The development preview uses a narrower runtime with only the stable development hostname enabled. Do not deploy the templates over it. There is no automatic deployment.

The [live login service](login/README.md) uses a dedicated development Google client and a SQLite-backed Durable Object for authentication. Both live paths have passed verification. Keep the Worker in `players` mode. No database in the table above is used for authentication. Moonlight housing adds an application-level layout and shared-room archive version. Keep the previously verified housing-aware application and paired assets as the rollback target after any expanded world has been saved. Never restore the earlier furniture-only reader over newer housing data. See the [outstanding requirements and verified rollout record](../docs/playtesting/milestone-a-outstanding.md).

## Operator checks

1. Use the private operator directory `~/.lantern-bend/infrastructure/`. Preserve the original account creation record and verified target together outside Git. Never source IDs from the current browser tab alone. The creation record holds the login and previous account IDs. The target pins the same login, new account, exact name, subdomain and distinct database IDs.
2. `node infrastructure/check.mjs prepare development` creates a private Wrangler file exclusively on a configured machine. Repeat for `production` only with its verified pins. This never overwrites a file. There is no default target.
3. `node infrastructure/check.mjs local development` and `node infrastructure/check.mjs local production` compare the full private files with the exact allowed definitions. Local success only checks configuration consistency.
4. On the configured Windows workstation run `node infrastructure/check.mjs profile development` or `node infrastructure/check.mjs profile production`. Each checks the named keyring login, account scope, accepted administrator membership, namespace and D1 metadata. The check rejects any other accessible account, incomplete lists, duplicate names, conflicting account variables and mismatched resources. It never uses the default Wrangler login.
5. Before **each** dashboard operation verify the login, full selected account ID against the private pin, name, environment and resource. Before **each** future automated operation perform the equivalent live checks in the same process, bind the exact account and resource and reject overrides. Never use a previous check as a deployment permit. A denied request stops the operation. Review the plan and costs before provisioning anything. This repository exposes no deploy command.

## Isolated operator login

The Windows helper uses the project-specific configuration root `Lantern-Bend-Cloud` under local application data, with Wrangler 4.169.0 in its `cli` directory and a named `lantern-bend` profile. It requires the Windows keyring backend. The login covers user and account reads, Workers Scripts and D1 for this account alone. Keep the configuration root and keyring selection process-local. Never change the machine default or authorize access to all accounts.

On a different authorized machine first verify the original private pins independently. For a dedicated user credential supplied through a protected process environment as `LANTERN_BEND_API_TOKEN`, use `node infrastructure/check.mjs live development` or the explicit production equivalent. Only read access to user identity, memberships, account list, project Workers subdomain and D1 metadata is needed for verification. Never paste a token into a terminal command, log or issue.

## Secrets and hosting

Keep independent random login and code keys per environment. Preserve protected backups outside Git. Do not put credentials in variables or echo them. The private setup uses Windows user protection for the initial local key copies. Insert keys into each respective Worker's secret store only when an authorized service exists. Never rotate verification keys during routine deployments. Document a recovery and re-encryption plan first.

For hosted player accounts, use a dedicated provider client, cookie scope, private origin and backups per environment. Establish access control before any remote preview. Check a disposable restore and role revocation before enabling persistent worlds. Add the real-time room binding and migration only with its tested service. See [Cloudflare environments](https://developers.cloudflare.com/workers/wrangler/environments/) and [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).
