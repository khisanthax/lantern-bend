# Lantern Bend · Approved visual direction

**Approved by the owner on December 18, 2026 for Milestone A.** Implementation and iPad acceptance are pending. The owner approved the gloomy illustrated look, wider default view, richer trees and continuous stair travel in both directions. The reference scenes guide the look and motion. Their incidental details do not change the house layout, equipment, enemy count, timing or rules.

## Reference guide

| File | What to match |
| --- | --- |
| 01-Wide-Street.png | Primary exterior reference. Match the elevated diagonal framing, autumn tree silhouettes, faded blue roof, empty street, mist, clear threat silhouettes and warm route home. |
| 02-Night-Stairs.png | Lighting and character reference. Notice how the cold kitchen window and amber landing tell the player where danger and shelter are. |
| 03-Stair-Cutaway.png | Spatial reference. The first and last treads join usable floors, with the near wall cut away. Reveal the relevant parts of both floors during travel. |
| 04-Upstairs-Quality.png | Additional concept for comparing the existing upstairs layout with the approved illustrated quality at gameplay distance. Keep the game’s real stair path, room dimensions, doorways, furniture and walkable space. |
| Lantern-Bend-Stair-Climb.mp4 | An illustrated ascent study. Follow the player from approach through foot placement to departure. Use regular gameplay pace. The clip does not demonstrate descent or carrying. Verify those in the build. |

## How to judge the playable art

The owner found the iPad preview too flat. Use that build to establish the starting point. Use the artwork as the standard for depth, finish and atmosphere. The new upstairs illustration shows one interpretation of the approved look. It is a concept, and it does not supersede the level plan or authorize extra gameplay objects.

Start with a disposable save in the upstairs hall and compare like for like. Capture the same player position, camera, time, furnishing layout and viewport before and after. Also show the revised default zoom with the regular controls visible. A close-up alone cannot establish legibility at play distance.

| Inspect | Evidence in the running game |
| --- | --- |
| Floor height | From upstairs, the porch, wall below, sill depth and stairwell make the drop to the garden obvious. Revealing the next floor keeps the player in view. |
| Lighting | Daylight casts a coherent direction across the boards. Lamps brighten nearby surfaces and fall off with distance. Switch a light off and check that its glow disappears. Night preserves readable faces, hazards and exits. |
| Materials | At normal zoom the player can tell a creased quilt from the bed frame, woven rug, worn boards and painted wall. Ink accents describe forms cleanly without shimmering during zoom. |
| Contact and movement | Feet touch the ground and stair treads. A relocated seat takes its shadow with it. A carried shelf leaves no shadow behind. Rails, tree branches and foreground walls reveal the player without removing the whole building. |
| Consistency | Show the upstairs hall, kitchen, doorstep, street and approaching zombies in a single gameplay recording. Maintain expressive silhouettes, layered foliage, light and surface detail across the route. |

Use the existing renderer where practical. Consider hand-painted textures, reusable illustrated details, baked shading on fixed architecture and low-cost contact shadows for movable objects. Preserve the existing rules and interaction anchors. Use custom game assets for the running scene. Record actual results, remaining visual differences, frame timings and any simplifications made for tablet performance. If an area still looks flat, identify it and iterate before reporting completion.

## Engineering notes for the reviewed preview

The reviewed source was draft PR #4 at 11c3146. Check newer work before editing. The following are starting points, not permanent API requirements.

- The game currently selects Blocky when there is no saved style. Treat Storybook as the initial look for a fresh profile and preserve explicit preferences. Keep distinct models in each style. Use the approved mood, wider camera, improved trees and stair behavior in both.
- In game/src/main.ts and view.ts the normal span is 10.2 and one zoom-out press multiplies it by 1.28. A span of 13.056 is the starting point. Centralize the gameplay default, including recenter and return from temporary views. Keep wardrobe framing separate. Test getting back to the chosen zoom after a close-up. Keep reduced motion usable.
- Look at game/src/art.ts for harvestable trees and woodland.ts for distant trees. A bent trunk, uneven branches and broken-up foliage outlines matter more than a smooth cone. Reuse meshes and textures, vary a few shapes and check frame times near trees and during waves. A nearby tree must still be easy to select.
- Check game/src/sim.ts, nav.ts, content.ts, environment.ts and view.ts. The reviewed stair handler instantly toggles the floor and assigns a landing. The renderer displays one floor. Make movement progress part of the simulation. Interpolate the character and camera for display. Keep floor ownership, pathfinding, picking and collision consistent with position. Avoid duplicate triggers at the landings. Preserve item identity and the original save slots through reloads. Keep day and night clocks running under the existing rules.
- The visual test is whether someone can tell which way they traveled with labels and sound off. Start downstairs, reverse partway up, finish climbing, pick up the bookcase, carry it back down and barricade the kitchen window. Check that the same shelf arrives exactly once. Repeat with touch and keyboard. Verify old saves, an interrupted climb and a mid-climb style switch. Use disposable saves. If timing changes affect replay fixtures, explain and verify the difference independently.
- Use the project's documented npm test, npm run build, Chromium desktop and phone, WebKit tablet, controls and performance checks. Compare matched baseline and revised scenes. Keep new playtest captures and unreviewed media outside the public repository. Include paths to private review evidence, failures, fixes, outstanding checks and rollback instructions.

The scope here is limited to these four changes. Other family feedback remains separately tracked.
