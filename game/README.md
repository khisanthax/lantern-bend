# Playing Lantern Bend

Open the private link in a regular tab. On iPad, use Safari in landscape. On Windows, use Chrome or Edge. Choose **Continue with Google** to use your Google account, or enter your three words. On a new browser, open **New browser? Enter a setup pass** and add the one-time pass from your manager. Choose **Play Lantern Bend**.

You can also use the [Windows launcher](../README.md). The launcher and website each keep their own worlds. Keep one game tab open. Play on the same browser profile and address each time. Your bedroom opens immediately. Tap the floor to walk, a chair to sit or the wardrobe to dress up. **Look** and **Room** let you take your time at home outside danger. Tap the palette to try another art style.

The [player sign-in guide](../infrastructure/login/README.md#player-guide) describes Google sign-in and three private words for managed players. If the browser offers to copy earlier worlds, accept only for the intended player. Only one player can copy them. Sign out from **Menu → Player account** before handing over a shared device.

## Play with two thumbs

Use a regular Safari tab in landscape. Keep the same player and browser for your existing world. Move the round pad with your left thumb. Push farther to walk faster. Let go to stop. Drag the floor with the other hand to look around. Pinch or use **+** and **−** to zoom. The circular arrow above **+** restores the starting view. Taps and keyboard controls still work.

- Tap **Bat** or **Axe** and use **Attack** while moving. Stand within two metres with a clear path. **Chop · Axe** selects your axe and takes one chop. Three chops give four wood and one resin. The cup collects water at the stream.
- Walk up to either door to open it. At the kitchen window **Strike glass** deliberately damages the pane. It takes five full hits from intact. Watch for cracks and flying chips. Use **Bag → Repair nearby** with wood. Move clear before rebuilding an opening.
- **Look** pauses time inside when safe. Scroll to **Mix & match**, tap a piece and choose **Wear it**. **My Gold** is your share. **House Gold** belongs to the household.
- **Try Night 3** opens a separate practice save. Use **Resume Night 3** to continue it. In practice, open **Menu** for **Restart Night 3** or **Return to Personal World**. Restart requires confirmation. Do not clear site data.
- In **Menu**, tap **Graphics** to cycle through **Automatic**, **Performance**, **Balanced** and **High Quality**. Try Performance on a slower tablet. **Daylight Mode** keeps nights bright. The wave banner and clock still show danger. **Frame rate** shows local three-second readings without sending data.

## Playing together — shared-world candidate

This feature is under local authenticated testing. It will appear on the development site only after approved deployment.

- In **Menu → My World / Play Together**, choose your own device-local world or your shared world. Create a fresh shared world or choose **Copy my personal world** to copy the original once.
- Open **Account → Invite Player**. Send the private QR image or copy the invitation link to a friend. It expires after 24 hours and works once. You can revoke unused invitations in Account.
- Your friend opens the link, selects a username, confirms permission and joins. They receive their private three-word login and optional new-device setup pass. Save these securely for later. Existing players can sign in and accept using the same account.
- Up to four players share one world with its own clock, enemies, resources, storage and house. Your bag, equipment, health, personal gold and quests remain your own. Names above teammates identify them. The room saves on the server and pauses when everyone leaves.
- The owner manages the roster and construction permissions under Account. A helper can gather, fight, craft and use shared storage. Ask the owner before placing or moving furniture.
- Choose **Return to My World** in Menu to continue your original device-local save. Practice remains separate. You can change your display name in **Account → Username** without moving your account or saves.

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
| Interact or fight | Tap a prop, the prompt or Attack | E or F |
| Jump / double jump | Tap Jump, then tap again while airborne | Space (press twice) |
| Adjust camera | Drag vertically for overhead or lower views, sideways to turn | Drag the world with mouse, or use Recenter |
| Zoom | Pinch, wheel or use plus and minus | Use the visible buttons |
| Rearrange | Room, move a piece, tap a spot, rotate and place | R rotates, Escape cancels |

Music begins after the first input unless you previously switched it off. A faster rhythm signals an active wave. Open **Menu** for sound, music, hints, reduced motion and save tools. Local IndexedDB has a current and previous revision per world. Use export before resetting a slot or clearing site data. Browser profiles, loopback ports and devices have separate data. Hide the tab to suspend local simulation. Avoid running duplicate tabs.

## Changing the game

- `src/sim.ts`, `nav.ts`, `kitchen.ts` and `content.ts` own gameplay. The catalog uses three reviewed data tables in `content/`. Keep IDs, dimensions, approach points, cooldowns and recipe weights here. Validate saves before applying them.
- `src/art.ts` builds characters, wearable pieces, props and tool shapes. To replace a character, change `avatar` and preserve the limb pivots used by `gait`. To change the shelf, update the model for its existing kind in both palettes. Keep the center and floor anchor fixed. Leave the footprint, item ID and window socket alone. A missing model gets a labeled fallback.
- `src/environment.ts` and `woodland.ts` supply the neighborhood, interiors and background. `src/view.ts` owns the camera, picking, effects and style swaps. Display assets are procedural or local. Fonts and icons come from pinned packages. `src/audio.ts` synthesizes cues and music.
- `src/main.ts` and `style.css` handle accessible controls, hints and feedback. `src/session.ts` routes local commands with a world, actor, tick and sequence. `src/store.ts` owns IndexedDB transactions. These adapters are local. B still needs a server clock, per-player state, authenticated authority, deduplication and durable recovery.
- After a visual change run the [replay and browser checks](../docs/playtesting/milestone-a.md). Verify selection in each look and compare canonical state through a live switch and a reload.

## Exploring town

Tap Map or press M. Pick a destination to track its direction. The arrow points directly to your goal. Walk within 18 metres to unlock a landmark for that world. Home starts unlocked. Put down furniture and finish other actions before travelling. Escape nearby danger and wait out attacks.

Walk behind the house into the grove. Use the axe on trees for wood and resin and gather berries, fiber and stone nearby. Return after several game days for regrowth. Music starts on interaction and changes during attacks. Toggle Music separately from sound effects. The browser remembers the choice for this player.

## Username

Open Menu and choose Username. Pick a first word and an animal and tap Save username. Google players see a number that keeps the name unique across accounts. Use the same sign-in as before. Managed players see their manager's choice. The local launcher stores its choice in this browser. The badge hides in wardrobe preview, when zoomed far out and during respawn. Names apply across personal and practice worlds.

## Quick controls

Choose Bag, then a picture to equip a tool or use an item. The check marks your current tool. In Craft, select a recipe and compare the quantities before crafting. In Room, choose Move, tap a spot and look for a check before placing it. Use the Map icon for Track, Walk or Travel. Nearby opens local shortcuts. Menu contains Help, preferences and recovery.

## Survivor’s Journal

Tap Journal beside the right-side quest tracker. Choose an objective for its guidance, progress, reward and requirements. Track up to three. Complete tasks in any order. Use Collapse when exploring. The starting sling fires unlimited shots. Tap Run or hold Shift while moving to sprint at full speed, even with a small joystick extension. Watch the energy bar and rest when needed.

Carry heavy furniture downstairs and approach a window or entrance. Tap Barricade to align the preview. Check the position and tap Place. Walk near a damaged defense to see its durability and repair supplies. A full repair uses the displayed materials. With fewer materials, the game indicates how much you can partially repair. During waves, aim ranged weapons through a clear broken window or other legitimate defensive gap. Solid walls and opaque doors obstruct shots.
