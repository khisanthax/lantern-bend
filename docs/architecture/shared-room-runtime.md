# Shared-room runtime and compatible recovery

Status: implementation candidate. The existing development site still serves its previously verified solo application. New room infrastructure has not been activated.

## Authority

The development Worker keeps its existing player session and identity checks. The serialized player directory owns membership, world ownership, permission grants, custom names and invitation redemption. Directory records are additive. The room binding is a separate SQLite Durable Object namespace and accepts one authenticated immutable player ID per connection; it never accepts a client-supplied actor, inventory, currency, position, reward or save state as a gameplay command.

A world can be explicitly seeded from the owner's validated personal copy once. Historical local saves are device-created, so that starting point is an acknowledged owner import. The original browser save remains separate. The shared simulation advances once at 20 Hz, with per-member inventory, quest and equipment state, one world clock, one set of resources and zombies, and shared structures and storage. The client sends bounded input and sequenced actions, interpolates views and never writes the shared projection into a personal or practice slot.

A room stops its timer when empty. Persistent progress uses a checked head, six rolling revisions, and command receipts. Successful command receipts are saved before acknowledgement. Movement and other transient progress checkpoint periodically and on disconnect; a sudden process loss can rewind uncheckpointed movement. The session and membership directory is independently authoritative at every relevant action and is never restored from gameplay snapshots. A verified backup can be restored into an empty isolated rehearsal store. The recovery helper refuses a nonempty target.

## Invitations

The Account invitation button lets an eligible owner create, explicitly copy or invite to their world. The private link uses a 52-character random token as its URL fragment. The browser removes the fragment after capturing it. The directory retains a purpose-separated digest, expiry and state. An interrupted new enrollment retries with the same independent claim, with a sealed receipt until the recipient acknowledges saving their credentials. A new friend does not need Google, and a recognized existing account can accept an invitation without creating another identity. The server serializes claims and seat capacity; four seats include the owner. Managed hosts require their manager's grant. A room role grants no account-management authority.

Names are display data only. New aliases have normalized, case-insensitive availability checks, family-friendly restrictions and reserved-name validation. Existing aliases stay in place until a player requests a change.

## Rollback design and release gates

Cloudflare Durable Object lifecycle changes can make a version from before a migration ineligible as a rollback target. Before activating any multiplayer enrollment, establish a compatible release with the same current player directory, new room namespace, same signing configuration, and explicit `LB_SHARED_MODE=disabled`. That version must authenticate invited players and keep all room data, but decline new room routes and invitations. The candidate uses the same classes, bindings and `LB_SHARED_MODE=enabled`. Keep both releases and their matched assets; do not remove or rename a namespace or revert to retired identity logic. Test disable, re-enable, reconnect and existing account access in disposable local storage first.

Initial lifecycle provisioning needs a separately reviewed exact guarded deployment operation. The proposed sequence is (1) provision only the new SQLite room class using an inert export added to the previously serving Worker and matching assets, with room ingress disabled; (2) activate and verify the guest-aware compatible disabled version on both existing namespaces; (3) activate the same reviewed runtime with room ingress enabled. Keep step 2 as the compatible multiplayer rollback target irrespective of earlier application versions. Never use the historical family uploader. Before each provider operation, recheck the account, worker, environment, host, original directory, migration tag, current deployment and asset fingerprints. Verify the room's separate namespace and free plan. Activation is blocked until exact candidate and compatible fallback are independently approved, tested and recorded. Roll back application versions without restoring over current player records or room progress.

Cloudflare references: [Durable Object lifecycle](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/), [pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [limits](https://developers.cloudflare.com/durable-objects/platform/limits/).
