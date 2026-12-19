# Milestone A performance and private delivery

## Scope and method

The reference is the player-login build at `27aab58`. Its rebuilt Worker and all ten game files matched the private deployment receipt. The [initial review](performance.md) describes the route comparison, graphics experiments and earlier measurements. This pass keeps the original save reader, player guard, Worker, browser origin and Windows launcher. No changes to the clock, combat or rewards.

Run `npm ci`, `npm audit`, `npm test` and `npm run build`. For side-by-side tests, run each revision alone with `npm run dev` on loopback and use the same `node game/qa/matrix.mjs` harness from this branch for both. Keep raw output private. The harness uses three fresh pages per browser configuration. It fixes positions, the simulation step and the resolution during render measurements. Each sample has 550 ms of warmup and at least 1.5 seconds of measurement. A separate pass exercises the moving wave and adaptive quality.

The six scenes cover the bedroom, downstairs landing, garden, neighborhood overview, six-enemy defense and a stress case with eight active attackers and five patrols. The last case uses a synthetic progression setting to exercise the existing wave cap. Camera culling and animation phase can change visible triangle counts slightly. All 17 switches per page check for unchanged serialized state. Time through two animation callbacks includes rendering and scheduling. This is an estimate of visible response, without measuring the display itself.

### Desktop and simulated tablet results

The arrow runs from baseline to optimized. FPS is total intervals divided by sampled time across both looks and six scenes. The three percentile columns are medians of the corresponding sample percentiles in milliseconds. Counts above each threshold overlap. No warmup, loading or style change intervals enter those FPS figures.

| Windows browser | FPS | p50 | p95 | p99 | Over 33 / 50 / 100 ms | Total frames |
| --- | --- | --- | --- | --- | --- | --- |
| Chrome 1366×768 | 101.5 → 101.5 | 9.9 → 10 | 10.8 → 10.7 | 10.8 → 10.8 | 0/0/0 → 0/0/0 | 5497 → 5502 |
| Edge 1366×768 | 101.4 → 101.8 | 9.8 → 9.8 | 10.8 → 10.7 | 10.8 → 10.8 | 0/0/0 → 0/0/0 | 5489 → 5515 |
| WebKit touch 1× | 51.6 → 45.2 | 19 → 23 | 23 → 26 | 24 → 29 | 0/0/0 → 39/17/4 | 2803 → 2459 |
| WebKit touch 2× | 16.3 → 13.6 | 61 → 72 | 68 → 81 | 69 → 82 | 905/905/0 → 756/756/6 | 905 → 756 |

Windows WebKit used a 1024×768 landscape viewport with 1024×768 and 1097×823 drawing buffers respectively. No physical Apple hardware was tested. The slower WebKit runs include an abrupt change during the second optimized 1× pass. Keep this regression visible when interpreting the follow-up comparison. The driver label alone cannot identify the hardware.

For a second check we alternated the builds in one Windows WebKit process, in the order original, optimized, optimized, original, original, optimized. This time quality adaptation stayed enabled during the six-enemy scene. Each style was sampled for 2.4 seconds after settling. The 2× buffer reached 1097×823 on both versions. The change in 2× speed tracked run order more closely than code version. Neither achieved 30 FPS at that density.

| WebKit defense | Blocky median FPS | Storybook median FPS | Blocky median p95 ms | Storybook median p95 ms |
| --- | --- | --- | --- | --- |
| 1× | 54.2 → 52.0 | 51.8 → 51.1 | 21 → 22 | 23 → 22 |
| 2× | 14.9 → 14.9 | 14.2 → 14.5 | 72 → 75 | 78 → 75 |

### Interactions and memory

Median times in ms. The wall and long route columns time the movement command, including its path search. The long path has 100 waypoints. The save column includes the IndexedDB transaction. A zero fell below timer resolution. Switches here use the last three entries into each style during the six-enemy defense.

| Browser | Wall | Long route | Save | To Blocky | To Storybook | Neighborhood to Storybook |
| --- | --- | --- | --- | --- | --- | --- |
| Chrome | 113.6 → 0 | 29.7 → 4.7 | 2.3 → 2.1 | 71.5 → 28.2 | 132.6 → 63.1 | 281 → 76.8 |
| Edge | 146.9 → 0 | 28.4 → 4.7 | 2.4 → 2.4 | 69.7 → 27.5 | 152 → 59.6 | 307.2 → 72.9 |
| WebKit 1× | 68 → 0 | 13 → 4 | 14 → 14 | 129 → 119 | 241 → 212 | 527 → 237 |
| WebKit 2× | 56 → 0 | 11 → 4 | 7 → 7 | 204 → 224 | 293 → 306 | 576 → 339 |

The first navigation in each browser includes development server and startup effects. Later navigations use fresh browser storage against the warm server. Chrome's first optimized navigation was an outlier. No cold-start speedup is established.

| Browser | First load ms | Second and third load ms | Main-thread task time / elapsed | Final JS heap MiB |
| --- | --- | --- | --- | --- |
| Chrome | 835 → 3828 | 345, 332 → 290, 289 | 18.0% → 10.9% | 94.3 → 15.2 |
| Edge | 755 → 648 | 349, 333 → 292, 289 | 18.1% → 11.4% | 25.7 → 16.0 |
| WebKit 1× | 767 → 693 | 443, 431 → 506, 591 | unavailable | unavailable |
| WebKit 2× | 703 → 843 | 428, 414 → 548, 520 | unavailable | unavailable |

Task time and heap are medians of browser instrumentation readings. Task time includes movement and graphics swaps. Heap snapshots depend on garbage collection. The measurements exclude GPU memory and other browser processes.

In a second Chrome comparison across three profiles per build, 12 simulated pointer releases over the wall all produced the same rejection. Median response fell from 144.2 to 0.3 ms in the event handler and 152.6 to 19.6 ms through two animation callbacks. Reading and validating a previous practice revision took 1.5 ms on both builds across 30 reads per build. With the scene held still for three seconds, the number of SVG element creations fell from 2,695 to zero. Changes to the label container fell from 35 to zero. Labels still refresh as their contents change.

Three further Chrome profiles per build made 32 combat switches each. Every optimized return to Blocky used 34 geometries, one texture and 42 scene children. Storybook used 61, one and 42. Serialized game state stayed identical. After garbage collection at eight-switch intervals, optimized JavaScript heap readings ranged from 8.98 to 9.19 MiB. External backing storage held at 18.84 MiB compared with about 20.96 MiB before. There were 40 listeners at every optimized checkpoint. Some heap readings rose slightly. These finite runs give no evidence of accumulating models or listeners and cannot exclude a slow leak. Autosaves, player checks, audio activation and recovery remain on their original schedules.

### Rendering detail

Chrome Storybook samples at the original quality. GPU elapsed time uses the WebGL timer extension where available and discards disjoint samples. It does not measure utilization. Submission and GPU time are in ms. Calls and triangles are representative of the first baseline frame sample for that scene. The peak case varies with animation and culling.

| Scene | Calls | Triangles | Live geometries | Median submission | Median sampled GPU |
| --- | --- | --- | --- | --- | --- |
| Bedroom | 54 | 59852 | 60 → 60 | 0.5 → 0.5 | 2.47 → 2.49 |
| Downstairs | 50 | 50200 | 52 → 50 | 0.4 → 0.4 | 2.56 → 3.93 |
| Outdoors | 48 | 123712 | 54 → 45 | 0.5 → 0.4 | 2.33 → 2.49 |
| Neighborhood | 352 | 274480 | 354 → 38 | 1.2 → 0.8 | 2.30 → 3.79 |
| Night 3 | 81 | 61972 | 98 → 61 | 0.6 → 0.6 | 2.61 → 2.88 |
| Peak | 69 | 57616 | 104 → 61 | 0.7 → 0.5 | 3.07 → 2.74 |

GPU timings are mixed. There is no general GPU speedup claim. Buffer reuse reduces construction and allocation. It preserves separate transforms, picking, visibility, animation and outlines. The 167 trees and resource props needed nine geometry variants in the starting neighborhood. In a direct build comparison the median cost for those models fell from 20.2 to 2.4 ms in Blocky and 304.1 to 18.2 ms in Storybook. Buffer comparisons covered 212 items per style and changes in tree growth. The full neighborhood still has many draws. Combining them would need independent interaction and occlusion tests.

The renderer still uses the original lighting, antialiasing, materials and maximum pixel budget. Only the 3D drawing surface steps down to 87% and then 74% under sustained load. Two slow windows are required to reduce quality. Four fast windows are required to recover a step. Menu text stays at browser resolution. Returning from suspension resets the measurement window.

### Navigation and simulation

The endpoint check rejects only destinations with no legal grid point in range. A per-search index filters obstacle candidates by tile with enough margin for the first step and the collision radius. Exact validity, line checks, costs and tie-breaking stay in place. New searches see moved furniture and broken obstacles. The original 83 comparisons matched all 70 paths and 13 rejections. An additional 72 boundary cases exercise the filter. Seven isolated timings gave a median of 148.64 → 0.0032 ms at the wall and 23.30 → 3.33 ms on the long route. Seven deterministic replay checkpoints matched the player-login build.

### Software rendering and practical checks

A separate Chromium SwiftShader run used a 1024×768 viewport and 783×587 buffer. Across three runs, median bedroom FPS was 21.7 → 22.7. Blocky defense measured 22.0 → 25.8 and Storybook 19.8 → 23.2. Warm switches to Blocky fell from 223.4 to 102.5 ms and to Storybook from 368.8 to 175.3 ms. This software renderer differs from the desktop and Windows WebKit configurations.

Use the [browser commands](performance.md) one at a time. Run the preview, touch, control and device checks on disposable profiles. For a repeat of the cross-version check serve the receipt-matched build in the isolated [login fixture](../../game/qa/login.mjs), keep the origin and local directory running, then change only the static directory. Start with the normal and practice slots and valid previous revisions. Check the manager roster and signed-in managed profile after reloading. Exercise the [natural clock route](../../game/qa/real-time.mjs). Read the synthetic player's own revision keys. Check recovery with both builds, without copying any family data.

In both builds a beanbag centered at (−3.25, −4.5) can leave stairs and beds reachable but cut off the bookcase. Moving it to (−7, −1.25) leaves a route to the shelf and back to the stairs. A hidden help paragraph also mentioned rotation. Wait for the visible rotation control during QA. Placement policy is unchanged.

### Check an iPad privately

Open the development site in normal Safari in landscape. Sign in as usual. Open **Menu**, tap **Frame rate · Off** to turn it on and choose **Continue Playing**. Wait three seconds. The first number is frames per second. The second gives the frame time at or below which 95% of recent frames finished. Lower times are better. Try the bedroom, the neighborhood map and a practice defense in both styles. Let each settle for at least 15 seconds. The goal is 30 FPS or higher in play. The readout is local, resets on resume, sends no samples and turns off on reload. Also check sound, the app switcher and reopening the same Safari profile.

### Rollback

1. Recheck the private operator profile and live status with `node infrastructure/check.mjs profile development` and `node infrastructure/preview/inspect.mjs status development`. Verify the exact pinned account, permissions, Worker, deployment, binding inventory and routing flags before every operation. For an exposure follow the [emergency shutdown](../../infrastructure/preview/README.md#rollback) first.
2. Use the private pre-performance receipt to select the **immediately preceding player-login version**. Match the Worker hash, directory namespace and migration tag, inherited login bindings, save namespace, player mode, Worker-first asset policy and host. Reject any mismatch. Never select a historical shared-code version or a dormant template.
3. Switch 100% of development traffic back to that immutable version with the guarded operator. Preserve the route flags, credentials, directory and data. Reconcile the new deployment receipt, rerun both checks and repeat anonymous denials and disposable-player verification. Keep emergency shutdown in effect if access controls fail. A rollback does not require clearing browser data or restoring a database.

### Final isolated playthrough

The clean build and all 51 automated checks passed. The fixture uses a synthetic Google identity with a local signing key, the bundled account Worker and an isolated player directory. It created a managed player in the old build, exercised the first setup and remembered login, wrote both slots and backups, and swapped the game assets without changing the origin. The manager retained the roster and the managed player retained the same ID. The old practice world and its backup matched before further play.

Using visible Chrome controls, the returning player changed clothes, placed the moon, moved and rotated a beanbag, carried the bookcase downstairs, barricaded the window, gathered wood and fiber and placed a crafted slow mat. The player started Night 3, switched styles and reloaded with six attackers and 2:46 remaining. The save recorded attack credit after the breach. The 180.7-second defense paid a single Day 3 reward of 18 house gold. The player slept, reached Day 4 and returned to Day 1 after a deep equality check of the personal world. Switching back to the prior assets let that build open the Day 4 save and sign in again using the remembered browser.

| Chrome at 1366×768 | FPS | p50 ms | p95 ms | Intervals above 100 ms |
| --- | --- | --- | --- | --- |
| Blocky downstairs | 101.6 | 9.9 | 10.7 | 0 |
| Storybook downstairs after reload | 102.8 | 9.8 | 10.7 | 0 |
| Storybook upstairs until dawn | 101.9 | 9.9 | 10.8 | 0 |

Samples cover the three foreground observation windows. The switch, navigation and reload fall outside them. Device checks also passed in Edge and simulated WebKit with browser restart and recovery. Audio and simulated suspension were verified in Chrome and Edge. Physical sleep, mobile audio and real iPad frame pacing remain open.

### Private development rollout

The player-login Worker bundle was rebuilt byte-for-byte. The private operator checked the account, operator, development target, original receipt, permission scope, exact version and player namespace before updating assets. Of ten files in the manifest, only the entry document, game script and stylesheet required upload. The operator used [versioned asset uploads](https://developers.cloudflare.com/workers/static-assets/direct-upload/) and [inherited bindings](https://developers.cloudflare.com/workers/configuration/multipart-upload-metadata/#inherit-bindings). The staged version passed a comparison of runtime, bindings, directory and Worker-first routing before traffic changed.

The provider confirmed the approved version at 100% on the existing development origin. Both documented profile and status checks passed before and after. Version previews stayed disabled. The immediately previous player-login version passed the read-only rollback check after activation. Live traffic was never rolled back. There was no new subscription, resource, database write, production change or secret rotation.

Before and after the change, the root returned the sign-in screen with HTTP 401. All 12 distinct prior and current game paths denied anonymous GET, HEAD and range requests with a synthetic retired cookie. The former entry endpoint returned 405. The sign-in scripts matched across deployments. Chrome, Edge and simulated WebKit each rendered the managed login and setup controls, completed the signed-out profile and challenge requests and loaded the Google provider frame.

**Still outstanding** — The browser was signed out and the previous disposable test player was paused after earlier QA. A manager must sign in through the normal interface to enable a fresh synthetic test. Repeat [hosted acceptance](login.md#repeat-hosted-qa), including approved Google sign-in, managed return, comparison of authenticated asset bytes, slot recovery, gameplay and performance. Do not use a family world for these tests. Provider acceptance and signed-out checks cannot establish signed-in session continuity.
