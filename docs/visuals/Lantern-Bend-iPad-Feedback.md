# Lantern Bend · iPad fixes
**Milestone A family playtest · December 18, 2026**

**First priority — let anyone with a verified Google account play.** The QR code reached the game, but a second adult Google account got “We couldn’t confirm access.” The current build requires individual approval. The fix has passed local testing. The live site has not changed.

The remaining items come from the iPad playtest. Priorities here describe that playtest. See the [combined brief](CODEX.md) for the current work. The order below is a suggested sequence for Codex. Only the Google access change has a code patch.

## Approved graphics and stairs · December 18, 2026

The owner approved the wider illustrated street view and continuous stair travel for Milestone A. **Implementation and testing are pending.** The reviewed artwork and implementation instructions are in [the visual package](packages/Lantern-Bend-Visuals.zip).

**Visual quality at playing distance.** The existing iPad build looked flat at normal play distance. The owner wants the illustrated references’ depth and detail in actual gameplay. The upstairs floor should sit visibly above the yard. Give windows depth, furniture and feet grounded shadows, wood and cloth distinct textures, and lamps a local glow. Compare the same room and camera before and after, then record a continuous walk downstairs and outside. The new upstairs concept in the ZIP illustrates this standard. Check the result in the playable build.

- **Atmosphere.** Use the darker, hand-inked Storybook look. Make ordinary days uneasy with cold mist and signs of abandonment. At night, warm porch and bedroom lights guide players home. Keep threats and exits readable. Preserve both art styles.
- **Zoom.** Start one step wider, about 28% more visible width, and follow the player smoothly. Keep pinch, zoom buttons and mouse wheel. Free panning stays outside this pass.
- **Trees.** Give nearby trees branching trunks, textured bark, distinct silhouettes and layered autumn leaves. Fade branches that hide the player. Simplify distant trees to protect frame rate.
- **Stairs.** Walk continuously up and down, with feet landing on each tread and the camera following the change in height. Let the player stop, reverse and walk off either landing. Verify both ways with the bookcase and the floor label hidden.

The other requests below remain separate. This approval does not change Google access, controls beyond zoom and stair travel, the clock or attack schedule.

## 1. Open Google player access

- [ ] **Let new players in.** A verified Google account should start a personal profile without an invitation, an email list or a manager’s help. Returning players should get their original profile. Remove the “approved account” wording. If verification fails, offer a useful retry.
- [ ] **Keep account boundaries.** Signing in grants player access only. Keep existing manager permissions, managed players’ three words and setup passes, recovery keys, sign-out and revocation. Signed-out visitors still see the login screen.
- [ ] **Protect the family’s worlds.** Keep the same address and QR code, local player IDs, save slots and backups. New Google players must not be offered unassigned family saves on a shared browser. Worlds still stay on the device and browser where they were saved.
- [ ] **Check the live result.** On iPad Safari, sign in twice with a previously unlisted account and verify it has no manager controls. Switch accounts on the same device. Verify separate outfits and saves, the original manager’s access and a disposable managed login. Check PC sign-in too.

## 2. Make moving and fighting easier

| Fix | What a player should be able to do |
| --- | --- |
| **Joystick** | Steer continuously with a thumb instead of tapping each destination. Release to stop. Keep PC movement and object interactions working. |
| **Camera** | Drag with the other thumb to look around while walking, as in Roblox. Keep the character visible. Dragging or zooming must not accidentally move the character or trigger an attack. |
| **Weapon hotbar** | Tap the bat or axe once to equip it. Highlight the selected slot and show the item in hand. Keep a large **Swing** button within thumb reach while moving. Make successful hits obvious. |
| **Starting tools** | Show that the axe and bat are already in the bag. Make it clear that **Chop** uses the axe and show the remaining hits. |
| **Slow play** | Compare standing still, walking inside and outside, rotating the view and fighting on Night 3. Use **Menu → Frame rate**, close the menu and record FPS and frame times. Distinguish stutter, delayed taps and slow walking. Target sustained 30 FPS in physical iPad Safari. |

## 3. Make the house and zombie attacks easy to read

| Fix | What should change |
| --- | --- |
| **Walk upstairs and downstairs** | Show the character stepping up and down the staircase. Follow smoothly with the camera and reveal the destination at the landing. A player should know which way they traveled without reading a label. Repeat while carrying the bookcase. |
| **Intact doors** | Replace the fence-like boards with a recognizable door that visibly opens as the character passes. The character currently appears to walk through it. |
| **Broken doors and exits** | Remove the destroyed door but keep the frame and neighboring wall visible. Leave a clearly walkable gap. Check the view from inside and outside, before damage, after the break and after repair. A new player should find the exit without help. |
| **Zombie attacks** | Show the windup, strike, impact and growing damage to doors and windows. Make the breach unmistakable even with sound off. |
| **Player-breakable windows** | Allow a deliberate action to break glass and show the result. Climbing through windows remains undecided. |

## 4. Explain what the controls mean

- [ ] **Wardrobe.** “Stay safe · Time is still running” left the player guessing. Suppress the **Pick a look** suggestion while unavailable. If the player taps **Look** or the wardrobe, show the actual reason in a large, high-contrast message that leaves combat controls visible. For a wave, use the wording below. Otherwise say “Go inside to change clothes” or “A zombie is too close.” Restore the prompt when it becomes safe.

> **Zombie wave in progress!**
>
> You can change clothes when the attack ends and you’re safe inside.

- [ ] **Money.** Under the energy bar, use a recognizable gold coin and label the left balance **My gold** and the right balance **House gold**. Both numbers need to be readable on iPad.
- [ ] **Night 3 practice.** Make the separate practice world obvious. Explain that **Try Night 3** opens or resumes practice, **Restart Night 3** resets only practice after confirmation, and **Return to personal world** goes back to the original save. A player should be able to replay the attack without help.

## 5. Clothing and atmosphere

- [ ] **More outfits.** The player already made an avatar and wants more clothing choices. Add variety while keeping saved outfits intact.
- [ ] **A gloomier world.** Make the sky and surroundings a little scarier throughout the game, including ordinary days. Keep characters, threats, exits and controls easy to see.
- [ ] **Optional daylight mode.** Offer a brighter experience for players who find the gloom too scary. A visual-only setting is the suggested first option. Any change to the clock or attack schedule is still undecided.

## What the checks established

**Google access.** The local patch passed 31 repository tests, 24 game tests and a build. Chromium and WebKit passed the offline sign-in checks with simulated Google identities. The real Google audience, Cloudflare deployment and physical iPad sign-in still need verification.

**Gameplay.** In the [reviewed build](https://github.com/khisanthax/lantern-bend/tree/11c3146e67f4ae4eda53f4fd4a00695f92393f47/game/src), local tests confirmed the following.

- Both worlds start with one axe and one bat. Three chops on a fresh tree gave 4 wood and 1 resin.
- The stairs move the character directly between landings, including while carrying the bookcase.
- Both exits worked in both directions with intact and broken doors, including a trip outside during an attack. The visual problem remains. For now, use the map beside **Menu**, choose **Go downstairs** if needed, then reopen the map and choose **Back yard** or **Front door**.
- The wardrobe opens inside a safe house. Outdoors, during a wave or within 10 metres of a zombie, the same message appears. The distance check ignores floors. We do not know which condition applied during the playtest.
- The family reported very slow play. No physical iPad frame rate was recorded.

**Next playtest.** Use disposable accounts and saves. Check both art styles, iPad touch controls and PC controls. Keep production, multiplayer and cloud saves outside this Milestone A work.
