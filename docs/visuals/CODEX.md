# Codex prompt · Lantern Bend, Milestone A

## Goal

Bring the approved hand-illustrated look into the running game, make the default view wider, replace the simple trees and let players walk continuously between floors. Work autonomously through implementation, visual review, testing and correction. Deliver a playable local build.

## Start with the playable code and the reference art

1. In khisanthax/lantern-bend, read AGENTS.md, the README, security rules, roadmap, decisions, logbook, recent changes and playtest instructions. Inspect the working tree and current draft pull requests. Preserve unrelated changes, especially login, saves and performance work.
2. Read this folder from the separate `codex/visual-handoff` branch. A safe way to inspect the files without switching your game checkout is to fetch that branch and use a separate detached worktree. Keep it out of the application bundle.
3. Read [the original chat prompt](prompts/Original-Chat.txt), [the earlier package prompt](prompts/01-Previous.txt), [the revised prompt](prompts/02-Current.txt), [the visual criteria](Approved-Direction.md) and [the iPad observations](Lantern-Bend-iPad-Feedback.md). This brief combines the two visual prompts. The revised quality bar applies throughout. Inspect the four primary PNGs and [stair animation](art/Lantern-Bend-Stair-Climb.mp4) before coding. The PNGs and clip are visual targets. Capture your evidence in the actual game.
4. Find the latest playable Milestone A checkout. At publication it was [draft PR 4](https://github.com/khisanthax/lantern-bend/pull/4) at `11c3146`, on `codex/milestone-a-performance`. Use its verified successor if one exists. Work on a dedicated new implementation branch that includes the playable code. Leave the reference branch and main untouched. Record the design decisions on the implementation branch.

## Build and verify one upstairs scene first

Use [the upstairs concept](art/04-Upstairs-Quality.png) to judge quality at ordinary iPad play distance. Keep the real floor plan, room scale, equipped avatar, player-placed furniture, selection targets and walkable paths. Match the illustration's depth and finish in a live, interactive room.

- Make the second story visibly elevated above the yard. Show wall thickness, trim, recessed windows, a rail with individual posts and a stairwell that opens to a visibly lower level. Lower or fade only what obstructs the player.
- Give wood grain, woven rugs, plaster, metal, glass and fabric distinct textures. Use dimensional furniture, creases, shadowed edges and stable ink accents that remain readable when zoomed out. Give the character a clear, expressive silhouette.
- Anchor furniture and feet with contact shadows. Use directional window light across the boards, warm lamps with local falloff and cooler corners. A moved seat should take its shadow with it. A switched-off lamp should lose its glow.
- Capture a matched before/after pair with identical save, time, camera angle, zoom, player position and viewport. Show the new default with controls visible too. Walk, move a seat, toggle a lamp and lift the bookcase. Review these captures next to the reference, correct visible gaps, then continue through the other scenes without waiting for another instruction.

A global tint, extra triangles, a screen filter or a flattened concept image cannot demonstrate the requested quality. Use original game assets and techniques suited to the current renderer. Favor a modest number of strong silhouettes and carefully textured surfaces. Reuse geometry and textures. Keep static shading separate from shadows on movable objects.

## Carry the look through the neighborhood

Match [the wide street](art/01-Wide-Street.png) outdoors and [the kitchen at night](art/02-Night-Stairs.png) indoors. Extend the same detail to people, zombies, furniture, doors, windows, stairs, yards and the street. Even daylight should feel unsettled. Use cool mist, weathering, signs of abandonment, fading autumn color and warm windows that show the way home. Dusk and Night 3 should deepen the shadows while preserving readable players, threats, exits, controls and usable objects. Keep the game family-friendly without gore, jump scares or harsh flashes.

Use Storybook as the initial look for new players. Respect existing saved style choices. Keep Blocky visually distinct and functional. Both styles must support the improved camera, richer trees, continuous stairs and live switching on the same save.

## Widen the camera

Start normal play one zoom-out step wider, about 28% more visible width. The reviewed span was 10.2. Try 13.056 and compare on an iPad-sized viewport. Keep the same elevated isometric orientation and smooth player follow. Preserve pinch, wheel, plus/minus, room and block views, wardrobe close-up, recenter and reduced motion. Restore the selected gameplay zoom after temporary views, interactions and floor changes. Zoom gestures must never issue move, action or attack commands. Leave free panning out of this pass.

## Rebuild the trees

Use varied maple, birch and evergreen silhouettes. Give nearby trees branching trunks, bark, irregular foliage and layered autumn leaves. Fade branches that obscure the player. Keep distant woods inexpensive through shared geometry, instancing, textured layers or simpler distant models. Avoid conspicuous switching. Preserve selection, collision, chop counts, yields and regrowth.

## Walk up and down

Use [the cutaway](art/03-Stair-Cutaway.png) and the clip to understand continuity. Align the real foot and top of the staircase with the existing circulation paths. Replace instant floor reassignment with continuous, simulation-driven traversal. Let players walk on, stop, reverse midway and walk off either end. Handle keyboard, touch, existing stair interactions and map shortcuts consistently. Preserve the normal pace of play.

Plant feet on individual treads and animate knees, body height and arm swing. Follow the player vertically without rotating the camera. Reveal the next landing while the old floor recedes. Keep the player and carried bookcase visible. No teleport, forced movie, camera snap or hidden floor swap. Keep picking, collision, pathfinding and floor membership coherent. Preserve one copy of the same carried object through a reversal, reload or style change. Maintain simulation and renderer separation, old saves, world clocks, Night 3 and both save slots.

## Proof and deliverables

- Run the repository's documented install, tests and build. On the reviewed preview these include `npm ci`, `npm test`, `npm run build`, Chromium desktop and phone, WebKit tablet, controls, replay and performance checks. Use disposable saves. Add regression tests for stair travel, interruption, carried objects, zoom retention and style switching. Investigate failures, fix them and rerun. Explain any changed replay fixtures.
- Verify both directions, both styles, both input methods and a mid-stair reversal with no floor label and no sound. Test carrying the shelf in both directions, reloading mid-stair, switching styles and placing the same shelf behind the kitchen window. Check old saves and a live Night 3 attack.
- Keep private evidence of the matched upstairs comparison, day and night exteriors, close and wide trees, and an uncut live route from downstairs through a reversal to the bedroom, carrying the bookcase down and reaching the kitchen. Include the yard and street. Confirm the depth survives movement. Identify any remaining visual differences honestly.
- Compare baseline and revised frame rates and frame times indoors, on stairs, near trees and in combat. Target sustained 30 FPS in physical iPad Safari. Separate physical results from emulation. State what remains unverified if no device is available.
- Deliver the local build, launch instructions, branch and commit, test outcomes, paths to private evidence, open issues and rollback instructions. Update the logbook and relevant project records. Distinguish verified features from proposals.

Stay within these four changes. Preserve Google and managed login, local saves, existing gameplay, the launcher and unrelated edits. The Google access kit and remaining iPad backlog have separate scopes. Do not apply the login patch as part of this visual task. No merge, deployment, paid services, production operations or multiplayer work.
