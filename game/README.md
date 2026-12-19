# Playing Lantern Bend

Open the private link in a regular tab. On iPad, use Safari in landscape. On Windows, use Chrome or Edge. Choose **Continue with Google** to use your Google account, or enter your three words. On a new browser, open **New browser? Enter a setup pass** and add the one-time pass from your manager. Choose **Play Lantern Bend**.

You can also use the [Windows launcher](../README.md). The launcher and website each keep their own worlds. Keep one game tab open. Play on the same browser profile and address each time. Your bedroom opens immediately. Tap the floor to walk, a chair to sit or the wardrobe to dress up. **Look** and **Room** let you take your time at home outside danger. Tap the palette to try another art style.

The [player sign-in guide](../infrastructure/login/README.md#player-guide) describes Google sign-in and three private words for managed players. If the browser offers to copy earlier worlds, accept only for the intended player. Only one player can copy them. Sign out from **Menu → Player account** before handing over a shared device.

## Illustrated development preview

This branch starts new players in Storybook. A saved Blocky preference still wins. Try **+**, **−**, the wheel or a two-finger pinch. **Follow player** restores your playing distance after a floor or block view. Dressing up has its own close-up.

Tap the stairs or choose a floor from the map. During the climb, choose **Up**, **Stop** or **Down**. You can also tap the screen above or below your character. With a keyboard, walk into the open end of the flight. Hold **W + D** to go up or **S + A** to go down. Release to stop. Turning around keeps your furniture in hand. Finish stepping off before placing anything. In practice, take the bookcase down and choose **Barricade** to fit it behind the kitchen window.

This is a local review build. Use the [launch and rollback notes](../docs/playtesting/illustrated-stairs.md) to keep it separate from other versions.

## A first defense

1. Tap **Try Night 3**. This starts or resumes a separate practice world. To repeat the first attack choose **Menu → Restart Night 3** and confirm. Your Day 1 world stays separate.
2. Pick a sweater and hang the moon lights. Choose **Carry bookcase**, **Downstairs** and **Barricade**.
3. Use **Chop** three times on the same tree. You start practice with one fiber. Tap **Craft** and choose the slow mat. Walk to the kitchen window and place the mat. The map button also offers shortcuts to supplies.
4. Wait for dusk or choose **Ready for dusk**. Use **Swing** when walkers come close. Watch the glass, shelf and door. Use wood for repairs or retreat upstairs. Defeat the attackers or survive three minutes. Tap **Sleep** after the wave.
5. Check the house and your gold at dawn. Choose **Menu → Return to personal world** to go back. **New World** resets the personal slot after confirmation.

## Controls and saves

| To do this | Touch or mouse | Keyboard |
| --- | --- | --- |
| Walk or run | Tap a destination, toggle the footprints for running | WASD or arrows, hold Shift to run |
| Interact or fight | Tap a prop, the prompt or Swing | E or Space |
| Zoom | Pinch, wheel or use plus and minus | Use the visible buttons |
| Rearrange | Room, move a piece, tap a spot, rotate and place | R rotates, Escape cancels |

Open **Menu** for sound, music, hints, reduced motion and save tools. Local IndexedDB has a current and previous revision per world. Use export before resetting a slot or clearing site data. Browser profiles, loopback ports and devices have separate data. Hide the tab to suspend local simulation. Avoid running duplicate tabs.

## Changing the game

- `src/sim.ts`, `nav.ts`, `kitchen.ts` and `content.ts` own gameplay. The catalog uses three reviewed data tables in `content/`. Keep IDs, dimensions, approach points, cooldowns and recipe weights here. Validate saves before applying them.
- `src/art.ts` builds characters, wearable pieces, props and tool shapes. To replace a character, change `avatar` and preserve the limb pivots used by `gait`. To change the shelf, update the model for its existing kind in both palettes. Keep the center and floor anchor fixed. Leave the footprint, item ID and window socket alone. A missing model gets a labeled fallback.
- `src/environment.ts` and `woodland.ts` supply the neighborhood, interiors and background. `src/view.ts` owns the camera, picking, effects and style swaps. Display assets are procedural or local. Fonts and icons come from pinned packages. `src/audio.ts` synthesizes cues and music.
- `src/main.ts` and `style.css` handle accessible controls, hints and feedback. `src/session.ts` routes local commands with a world, actor, tick and sequence. `src/store.ts` owns IndexedDB transactions. These adapters are local. B still needs a server clock, per-player state, authenticated authority, deduplication and durable recovery.
- After a visual change run the [replay and browser checks](../docs/playtesting/milestone-a.md). Verify selection in each look and compare canonical state through a live switch and a reload.
