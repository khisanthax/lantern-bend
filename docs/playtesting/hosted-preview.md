# Milestone A · Hosted family playtest

Tested on Windows on 2026-12-18 from draft #1 at `ea25362`. The development gate is recorded in `7e0add5` and the browser changes in `d100345`. The hosted page used the production build in the **development** account environment. All browser tests used disposable worlds. The local launcher and existing family saves were left alone.

## Repeating the run with player accounts

The measurements below describe the original protected preview. The [login record](login.md) covers the current deployment. The commands now use an approved disposable managed player with a fresh setup pass per new profile. Old access codes cannot run these checks. The device test targets the disposable player's own local save and verifies that the same player returns after restart. Hosted recording is disabled to keep credentials out of media.

Run the [local checks](milestone-a.md), then follow the [operator verification steps](../../infrastructure/preview/README.md). Hosted tests require the configured Windows operator profile with protected access material, Playwright WebKit and the installed Chrome and Edge channels. There is no arbitrary URL argument. Keep QA profiles, media and access details private.

| Run from the repository root | Observation |
| --- | --- |
| `npm test` and `npm run build` | 17 repository tests and 14 gameplay tests passed. Seven replay checksums agreed across renderers and reload. TypeScript and Vite passed. Vite reported a 716 kB JavaScript chunk, about 199 kB gzipped. |
| `node game/qa/real-time.mjs hosted chrome` | Chrome 159, 1366 × 768, mouse. Outfit and room lights at 11 seconds, dusk at 48 seconds. Reloaded from 2m45s to 2m44s with six walkers. Defense including the reload took 185.2 seconds. Returned to Day 1 by 238 seconds. |
| `node game/qa/real-time.mjs hosted webkit` | Playwright WebKit 27.2 for Windows, touch and mobile layout at 1024 × 768, device scale factor 2. Outfit at 20 seconds, lights at 23 seconds, dusk at 69 seconds. Reloaded from 2m42s to 2m31s with six walkers. Defense including the reload took 189.2 seconds. Returned by 267 seconds. |
| `node game/qa/devices.mjs chrome`, then repeat with `msedge` and `webkit` | WebGL 2 initialized. Movement, visible HUD targets, leaving and returning, closing and relaunching a persistent profile and recovering a deliberately damaged current revision passed. The star sweater survived both restart and backup recovery. The corruption test is restricted to a new temporary profile. |

Both full runs entered the private site through the code form, used Try Night 3, carried the bookcase downstairs, barricaded the window, chopped three times, gathered fiber, crafted and placed the slow mat and chose Ready for dusk. They swapped Blocky to Storybook during the wave, saved, reloaded and sheltered upstairs to survive the timer. Both slept to Day 4 with 18 house gold and returned to the separate personal world. There was no clock acceleration. An attack notification could replace the style message before the test read it. The harness now checks the persistent menu choice.

## Controls and recovery

- Tested keyboard walking, mouse interaction, wheel and injected two-finger pinch in Chromium. WebKit used touch to walk and interact. The local control suite measured visible HUD targets of at least 48 CSS pixels with an unobstructed center at 320 × 700, 390 × 844, 844 × 390, 1024 × 768 and 1366 × 768.
- Confirmed audio oscillator activity following input and after returning in Chromium browsers. The Windows WebKit engine lacked Web Audio even on a standalone test. The game stayed playable. Native headless freeze did not deliver the expected lifecycle events. In Chrome and Edge, simulated visibility changes stopped and resumed audio and the clock. A forced WebGL context loss and restoration stopped and resumed the clock. Navigating away and back sometimes restored the last autosave a few seconds earlier. Use **Menu → Save** before closing.
- The live root and all runtime paths required authentication. All ten built files matched authorized downloads byte for byte. Anonymous GET, HEAD, Range requests and damaged cookies produced 401 responses. A wrong code created no session. Source, old probe and configuration paths were unavailable even with access.

## Frame samples

Append `bench` to the device commands to sample animation callbacks for six seconds each in the bedroom and downstairs during the wave. Headless rates depend on the test machine and can exceed the display refresh rate.

| Hosted browser | Bedroom fps | Wave fps |
| --- | --- | --- |
| Windows Chrome, 1366 × 768 | 82.0 | 88.7 |
| Windows Edge, 1366 × 768 | 111.6 | 111.1 |
| Windows WebKit, simulated tablet, 1024 × 768 at 2× | 11.7 | 11.7 |
| Same WebKit settings, second run | 8.8 | 10.4 |
| Same WebKit settings, isolated repeat | 12.4 | 13.7 |
| Windows WebKit, same mobile viewport with `bench 1x` | 51.2 | 50.9 |

The local launcher was still rendering during earlier measurements and its browser consumed most of the available CPU. Those runs dipped to 2 fps in high-density WebKit. The table shows sequential tests with the launcher tab in the background. The adaptive renderer reduced its tablet buffer to 1097 × 823. High-density Windows WebKit remained slow. Changing only the simulated device scale to 1× made a large difference on the same hosted build.

For comparison, a standalone WebGL 2 canvas clearing to a solid color with the same 1097 × 823 buffer measured 19.1 fps at 2× and 51.7 fps at 1×. Even at half the buffer width and height the 2× control reached only 22.1 fps. A disposable copy of the game with antialiasing off and a 505 × 379 buffer still ran at 11.4 fps at 2×. Kept the adaptive resolution and original text quality. These measurements cannot predict hardware Safari speed.

## Physical device follow-up

A physical iPad and a child's first playthrough remain untested. On iPad Safari, use a normal tab in landscape. Check two-finger zoom, edge controls, audio after a tap, locking and unlocking the device, returning from another app, full browser closure and a sustained wave with the same save. Record the model, iPadOS version and observed frame times privately. Browser storage is per device, profile and origin. Export both worlds before removing site data.
