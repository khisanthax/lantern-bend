# Local family preview verification

Tested 2026-12-18 on Windows with Node.js 24, the local milestone A branch, synthetic worlds and disposable browser profiles. The presentation checkpoint is `2f3ba37`. See the [logbook](../../LOGBOOK.md) for the packaging and installation checks. Keep recordings, test exports and screenshots private.

## Repeat the checks

From the checkout run `npm ci`, `npm test` and `npm run build`. Browser checks use Playwright. Install its engines if missing with `npx playwright install chromium webkit`. Start `npm run dev` in another window for the first four rows. Only the development build exposes the in-page test adapter.

| Command | Purpose and observed result |
| --- | --- |
| `npm run qa -- chromium` | 1280 × 768. Edited the room, checked shelf selection in both looks, carried it downstairs, gathered, crafted and placed a mat, switched during combat and reloaded. Advanced simulation steps to check dawn, slot isolation and the missing-model label. |
| `npm run qa -- chromium phone` and `npm run qa -- webkit` | 390 × 844 and 1024 × 768. Touch wardrobe, room lights and recovery after reload passed. A blank area over the avatar in a narrow capture prompted a canvas fix. Reviewed the corrected captures. |
| `node game/qa/controls.mjs` | Keyboard walk, wheel and two-touch pinch, rotated seat placement, save, reload, sit and stand, cupboard, stove, meal, sprint and block map passed. The map button originally wrapped under another control. After correction, visible HUD controls passed 48 px size, center hit and viewport checks at 320 × 700, 390 × 844, 844 × 390, 1024 × 768 and 1366 × 768. |
| `node game/qa/performance.mjs` and `node game/qa/performance.mjs webkit` | Five-second animation-frame samples per scene at 1024 × 768, without recording. Results below. |
| `node game/qa/real-time.mjs video` with the launcher running | Compiled game at 127.0.0.1 port 4177. Used touch controls at 1100 × 750 and the natural clock. Recorded on a fresh profile. Optional video stays under the ignored work directory. |

## Gameplay and timing

The automated player entered practice at 1 second, saved an outfit at 5 seconds, changed lights at 7 seconds, secured the kitchen, gathered wood and fiber, crafted and placed the mat, then chose Ready for dusk at 47 seconds. A change to Storybook and a reload took the displayed wave from 2m44s to 2m43s with six enemies remaining. It retreated upstairs and waited. The 180-second simulation limit took 183.7 seconds of wall time including the reload and browser work. The player slept to Day 4 with 18 house gold and returned to Day 1 by 237 seconds. No page or resource errors were detected. This fast automated route used the optional skip. With four active minutes to prepare and a full defense, the expected duration is about seven minutes. A child's first attempt remains unmeasured.

The test suite passed 14 repository checks and 14 game checks. The latter cover both victory paths, reserved attackers, barrier damage and repair, navigation, noise, stamina, respawn, rewards, placement safety, transactional cooking, old saves and ordered inputs. Normal play was tested by advancing the real fixed-step simulation, including the 90- and 130-minute first-wave schedules with and without sleep.

## Graphics independence

The same ordered commands drove a headless simulation, the Blocky and Storybook model builders, and a Blocky run switched to Storybook with a serialized reload at tick 960. All four runs compared equal using full canonical SHA-256 at each checkpoint. The following are shortened for human comparison.

| Tick | Digest prefix |
| --- | --- |
| 0 | `3adb41c74813` |
| 420 | `73ce8a6cd87c` |
| 930 | `f876b44d801a` |
| 960 | `068347da5aae` |
| 1120 | `2f7214bb1232` |
| 1580 | `e70763de71ca` |
| 4200 | `287010525009` |

A separate Chromium assertion invoked the visible palette button during an active wave and compared every serialized gameplay field in the same browser task. The style changed and state was byte-identical. This check includes inventory, health, timers, navigation and damage. A subsequent reload kept the wave in progress.

## Performance and open checks

| Browser on Windows | Bedroom | Active defense |
| --- | ---: | ---: |
| Headless Chromium with SwiftShader | 24.2 fps | 29.4 fps |
| Playwright WebKit | 63.0 fps | 55.3 fps |

Software rendering initially measured about 8 and 10 fps. Restricting nearby geometry and reducing software graphics costs improved both scenes. Chromium software rendering still falls below 30 fps. The measurements track browser animation callbacks on one computer. Confirm sustained frame delivery, touch ergonomics, first-run comprehension and browser save retention on physical hardware, especially iPad Safari. The build also reports a JavaScript chunk above 500 kB. Check loading times on target devices before considering a hosted build.

These results cover the local preview. Household membership, simultaneous players, private hosting, persistence beyond the browser and live reconnect remain separate milestone B work.
