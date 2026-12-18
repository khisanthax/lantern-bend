# Architecture for the family preview

The [local preview](../../game/README.md) implements a single-player version of these boundaries. The future room service will need to enforce authority and durable revisions across clients.

| Component | Owns | Boundary |
| --- | --- | --- |
| Simulation | Tick, command order, motion, floor links, collision, AI, health, inventory, rewards and random streams | Runs headlessly from versioned content, initial state and ordered commands. No browser, storage, renderer or network imports. |
| Content | Validated permanent IDs, dimensions, recipes, loot and costs | Visual assets can be replaced without changing these IDs or footprints. |
| Input and UI | Keyboard, pointer, touch, accessible controls and feedback | Translate picks to world IDs and requested actions. Rules validate reach, ownership and placement. |
| Renderer | Camera, cutaways, interpolation and effects | Consumes snapshots and events. Model bounds and frame rate cannot affect the rules. |
| Asset catalog | Models, anchors, icons, palettes, animation and audio | Maps stable IDs to a device-selected style. A missing asset gets a labeled fallback. |
| Transport | Local dispatch first, authenticated WebSockets later | Delivers the same ordered actions and acknowledgments to a single authority. |
| Persistence | Save versions, validation, migration, recovery and revisions | IndexedDB for local slots. The online service alone writes shared progress. |

## From a tap to a saved action

A tap on the kitchen window resolves to its socket ID. The authority checks the player's floor, distance, carried bookcase, occupancy and escape path. It commits the placement once, updates collision and emits an event. The renderer animates the placement. A dropped frame, missing model or retry leaves the same bookcase in the same socket.

## Acceptance boundary

Use fixed simulation steps with stable ordering within a tick, including edits while paused. Compare the full canonical state after a seeded replay headlessly, under each visual style and through a mid-wave swap plus reload. Include RNG, pending attacks, inventory, path targets, clocks and reward receipts. Exclude only presentation settings and file timestamps. Check picking and missing-model behavior separately.

Keep save schemas versioned from the first build. Separate normal, practice and test slots. Validate imports into temporary storage, retain the previous good revision and offer recovery on failure. Conserve IDs, item ownership, world phase, attacker queues and currency. Never silently reset, duplicate a reward or replace a shared world with a local save.

See the [account and world contract](accounts-and-worlds.md) for the service boundary.
