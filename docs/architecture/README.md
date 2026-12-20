# Architecture for the family preview

The [local preview](../../game/README.md) implements single-player boundaries. The [Milestone A shared-room candidate](shared-room-runtime.md) adds authoritative gameplay and durable revisions across authenticated clients, with independent verification and deployment still pending.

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

## Physical stair travel

The upper and lower interaction IDs refer to one continuous flight. The simulation navigates to the exact entry, checks both landings, then advances a normalized position over the sloped distance at the existing movement speed. The optional player field `stair` stores progress and automatic direction. Zero direction allows a manual hold. The departure floor owns the player until arrival, and nearby enemies can still see a player on the lowest part of the flight. A blocked exit prevents starting the climb. The carried item keeps its original ID and stays out of the obstacle and display lists until placed or returned.

The view projects a 3.2 m rise, fourteen steps and the same x/z centerline into the existing isometric camera. The entry apron precedes the treads. Plant and swing phases derive from tread position. Picking uses the current height. The render pass opens the near side before revealing the far rail, and yields the sightline at an attacked window. Neither cutaway changes collision.

Art meshes batch per-part color, material code and surface coordinates. Original painted patterns are generated locally and reused across style changes. Contact shadows use one instanced batch. Shared trees retain separate transforms and growth stages. The renderer owns its deterministic variation independently of the simulation seed. DOM controls are independent of the adaptive 3D buffer.

## Jumping and adjustable camera

Jump requests are parameterless authoritative actions. A bounded optional airborne state records launch count, age and initial height. The fixed simulation clock advances the arc; no jump changes account identity, floor, sprint speed or stamina. A second deliberate input is allowed after takeoff. Ground collision, every airborne path segment and floor/stair transitions remain authoritative. The room broadcasts immutable presence snapshots so remote browsers see the actual arc and landing. Old clients can read the same world at its last valid horizontal position and ignore temporary jump state.

The overhead camera is preserved. A smooth perspective progression lowers toward eye level. Rendering alone uses adaptive radial distance, atmospheric fade, distant tree and lot meshes, scoped scenery occlusion, and existing room cutaways. Obstruction tests pull the camera in or choose a higher safe angle. The simulation retains its previous entry visibility footprint when lowering beyond the legacy pitch. No new rendering detail setting changes world size, zombie rates, combat or save ownership.
