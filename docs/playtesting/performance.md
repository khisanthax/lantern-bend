# Milestone A local performance review

**2026-12-18 · Local candidate only.** Draft #1 contains the family preview. Draft #2 at `2e5296f` is the audited private preview. Draft #3 at `27aab58` carries both forward and adds player login. Only main, player and storage modules changed under game/src between #2 and #3. Measurements compare the current login baseline at `27aab58` with the local performance branch. No push, merge, infrastructure operation or hosted change.

## Changes worth keeping

- **Blocked taps.** After the original in-range success, check legal half-meter destinations within the complete requested radius. Skip the search only if none exist. Broad or exceptional ranges fall through. A clear destination still goes through the existing collision, diagonal and path checks. The downstairs wall required 66,701 collision queries in the baseline regression and one now.
- **Mesh construction.** Count the required vertex components, fill exact typed buffers and reuse scratch vectors. Output matched both styles byte for byte across 212 props, both floors, exterior, lot, distant landscape and character rigs. The same lighting, outlines, pixel budget and full-resolution menus remain.
- **Walker models.** Build one set of immutable geometry, including outlines, per live group and style. Each walker owns its transforms, joints and picking ID. Removing one only detaches it. The view releases the buffers when the group empties or the style changes.

## Comparable measurements

Each pair reads **before → after**. One browser ran at a time on Windows. Each revision and engine used three fresh page contexts with isolated practice saves. The local profiler holds the game at tick 0 upstairs, then at tick 240 downstairs with six walkers following the same stairs, walk, blocked tap and dusk inputs. It holds the drawing buffer constant during comparison. Each scene gets one second of warm-up and four seconds of animation callbacks. The table gives medians across runs, including the median of each run's p95. Stalls count all intervals over 100 ms in those windows. Normal-time play is separate below.

| Environment and drawing buffer | Scene | FPS | p50 ms | p95 ms | Stalls | Draw calls |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Chrome 159, NVIDIA, 1366×768 | Bedroom | 120 → 120 | 8.3 → 8.3 | 8.4 → 8.4 | 0 → 0 | 29 → 29 |
| Same | Night 3 Blocky | 120 → 120 | 8.3 → 8.3 | 8.4 → 8.4 | 0 → 0 | 44 → 44 |
| Same | Night 3 Storybook | 120 → 120 | 8.3 → 8.3 | 8.4 → 8.4 | 0 → 0 | 81 → 81 |
| WebKit 27.2, simulated tablet, 1097×823 | Bedroom | 15.3 → 15.7 | 65 → 64 | 73 → 71 | 0 → 0 | 28 → 28 |
| Same | Night 3 Blocky | 15.1 → 15.5 | 66 → 65 | 75 → 72 | 0 → 0 | 39 → 39 |
| Same | Night 3 Storybook | 15.2 → 16.1 | 66 → 62 | 74 → 69 | 0 → 0 | 71 → 71 |
| Chromium 161, SwiftShader, 783×587 | Bedroom | 21.7 → 21.7 | 50 → 50 | 50.1 → 50.1 | 0 → 0 | 28 → 28 |
| Same | Night 3 Blocky | 22 → 21.9 | 50 → 50 | 50.1 → 50.1 | 0 → 0 | 39 → 39 |
| Same | Night 3 Storybook | 19.8 → 20.1 | 50 → 50 | 66.7 → 66.6 | 2 → 0 | 71 → 71 |

Chrome ran at 1366×768 at 1×. Windows WebKit used a 1024×768 landscape touch viewport at 2×. Its driver string does not establish Apple hardware performance. Software rendering used a separate 1024×768 Chromium viewport at 1×. The measured frame rates vary across runs. The reduction in blocked input and switch time is much clearer than the change in sustained FPS. The **30 fps physical Safari target remains unverified**.

### Input, saving and scene changes

Movement and IndexedDB save columns give median / p95 in ms across 15 movement attempts per target and 24 saves per environment and revision. These measure synchronous routing and awaited save time. Zero means below timer precision. The first load includes development server and browser setup. The other two loads use fresh contexts with a warm server.

| Environment | Right wall | Nearby walk | Save | First load ms | Later loads ms |
| --- | --- | --- | --- | --- | --- |
| Chrome | 128.1 / 167.5 → 0 / 0.2 | 0.6 / 1.6 → 0.8 / 2.2 | 2.55 / 4.4 → 2.5 / 4.4 | 843 → 3476 | 346, 330 → 295, 381 |
| WebKit | 103 / 132 → 0 / 1 | 1 / 2 → 1 / 2 | 6 / 21 → 6 / 21 | 966 → 971 | 509, 443 → 469, 516 |
| SwiftShader | 187.7 / 249.7 → 0.1 / 0.4 | 0.6 / 6.6 → 1.3 / 6.5 | 34 / 178.7 → 35.5 / 106.1 | 750 → 701 | 491, 533 → 361, 336 |

A separate WebKit touchscreen sequence hit the right wall near (10, 0) from the downstairs landing. All four taps still reported no clear path. Handler times fell from 126, 117, 95 and 77 ms to 0, 1, 0 and 0 ms. Input-to-display latency also depends on the next rendered frame. The isolated Node comparison matched 83 full waypoint lists or rejections, including 13 rejections. A second permanent digest includes placement and rotation. Seven paired timings gave wall medians of 157.70 → 0.004 ms. The 100-waypoint walk was unchanged in shape and measured 23.18 → 26.42 ms. No speedup is claimed for valid routes. High-percentile saves still exceeded 100 ms in software rendering. The save path was unchanged.

Eight alternating switches per page used the live palette control. The first pair samples the first entry into each style. Warm medians use the next three entries per style on each page. Each time is direct handler / elapsed through two animation callbacks in ms. This includes scheduling and drawing but cannot measure actual screen presentation. The final column counts renderer-tracked geometries after each switch, a resource indicator rather than total memory. Chrome and WebKit each reported one texture across all switches. SwiftShader reported zero with the existing software shadow policy.

| Environment | Style entered | First | Warm | Geometries |
| --- | --- | --- | --- | --- |
| Chrome | Storybook | 63.1 / 189.1 → 28.2 / 101.8 | 51.4 / 133.3 → 26.6 / 83.2 | 98 → 63 |
| Chrome | Blocky | 52.6 / 86.7 → 26.5 / 38 | 54 / 74.2 → 24.1 / 35.6 | 60 → 35 |
| WebKit | Storybook | 103 / 464 → 71 / 340 | 78 / 401 → 45 / 266 | 89 → 54 |
| WebKit | Blocky | 85 / 278 → 54 / 205 | 68 / 255 → 37 / 181 | 56 → 31 |
| SwiftShader | Storybook | 256 / 475.7 → 197.7 / 355.6 | 157.1 / 368.8 → 110.4 / 224.7 | 71 → 51 |
| SwiftShader | Blocky | 184.7 / 271.8 → 125.8 / 182.7 | 149.3 / 223.4 → 102.9 / 151.4 | 39 → 29 |

No growth appeared across repeated entries to a given style. All serialized gameplay fields matched before and after each switch. Storybook still produces a noticeable pause on this WebKit backend.

## Rendering experiments

The initial shadow, antialiasing, resolution and lot trials used the slower tablet configuration with the same six walkers at tick 240. Each option ran three times in both styles with a reversed middle pass. The short screening windows used a fixed 1097×822 buffer unless specified. FPS pairs below are Blocky / Storybook. Compare within each group.

| Candidate | FPS or time | Decision |
| --- | --- | --- |
| Existing filtered 1024 shadow map | 15.6 / 15.1 fps | Keep existing quality |
| Basic filter | 16.0 / 14.5 fps | Less smooth edges and no consistent gain |
| 512 shadow map | 16.6 / 15.4 fps | Small change with coarser shadows and worse Storybook p95 |
| Omit lot as shadow caster | 16.4 / 16.1 fps | Risk of missing shadows, inconsistent Storybook results |
| Sun shadows off | 15.8 / 15.2 fps | Lost depth cues for negligible benefit |
| Separate context without antialiasing | 16.4 / 16.5 fps | Insufficient improvement to justify rougher silhouettes |
| Lower 3D budget to 798×599 | 16.1 / 16.6 → 16.9 / 16.7 fps | Keep current adaptive range and UI clarity |
| Frustum culling by seven-meter lot cells | 39 / 71 → 69 / 101 draw calls | Fewer triangles but more calls and inconsistent frame times |
| Delay landscape until first wide zoom | 63.4 / 126.4 → 70.1 / 132.7 ms | Four first-zoom trials in Chrome. Keep eager construction to avoid adding work to the first zoom |

The existing adaptation samples three seconds at a time, steps down below 27 fps and recovers above 46 fps. No new quality switch, renderer recreation, terrain removal or effect change. First wide zoom can still hitch. A separate test of the built game used four alternating fresh Chrome contexts per revision, timing navigation to the Look button plus two frame callbacks. The median was 420 → 348 ms. The large first development-server load did not recur in that test.

An independent construction test used nine warmed samples per option with alternating order. In the final repeat, landscape creation took 63.2 → 23.1 ms for Blocky and 52.1 → 19.4 ms for Storybook. Building six walkers took 15.9 → 6.0 → 1.2 ms and 75.3 → 67.4 → 11.7 ms respectively, comparing original, typed buffers alone, then shared geometry. These CPU costs occur on construction and switching.

## Normal-clock play and regression checks

The built game completed a 180.3-second defense using normal time on the simulated 2× tablet. The route covered outfit and room changes, shelf placement, gathering, crafting, slow mat placement, dusk, a live style switch and a mid-wave reload. The clock went from 2:46 to 2:45. After sheltering upstairs and sleeping, the saved practice world was on Day 4 with exactly one Day 3 payout entry and 18 house gold. The entire personal save still matched the original Day 1 record before returning to it.

| Live WebKit portion | Frames | FPS | p50 / p95 ms | Over 100 ms |
| --- | ---: | ---: | --- | ---: |
| Blocky downstairs | 193 | 14.9 | 67 / 76 | 0 |
| Storybook downstairs after reload | 209 | 14.5 | 68 / 83 | 0 |
| Storybook upstairs to dawn | 1925 | 13.3 | 72 / 98 | 79 |

These intervals exclude the switch, screenshots and reload. The adaptive buffer finished each sample at 1097×823. The longer upstairs sample exposed stalls missed by the shorter fixed-tick windows. A plain WebGL canvas clearing a color in the same Windows WebKit viewport, without game code, held the buffer at 1097×823 and measured 51.7 fps at 1× versus 16.7 fps at 2× over three runs each. This shows a large cost on this high-density test backend. It does not explain all of the upstairs stalls.

The production build passed with the existing Zod annotation and bundle warnings. Minified JavaScript grew from 718.17 to 719.37 kB, or 200.23 to 200.66 kB compressed. All 27 repository and 19 game checks passed, including all seven complete baseline SHA-256 digests in the simulation, each art style and the switch-and-reload replay. Additional Chromium, phone and WebKit tests passed for clothing and bedroom persistence. Desktop tests also passed for shelf picking, two switches while carrying it, placement, mid-wave save and reload, both slots, keyboard, mouse wheel, pinch and touch targets at five sizes.

Local built-game checks on Chrome, Edge and 2× WebKit retained a changed outfit across profile restarts and restored a valid backup after damaging the current revision in a disposable profile. WebKit initially returned HTTP 304 on restart. Adjusted only the local response assertion to allow cache revalidation and repeated the complete recovery check successfully. Both desktop browsers passed audio activation, simulated visibility pause and resume, and WebGL loss and restoration. The native headless freeze did not deliver lifecycle events. The Windows WebKit backend had no Web Audio API. Four isolated Chromium and WebKit login checks used synthetic accounts and passed.

The existing quick moving-wave smoke tests saw 35.2 fps in software Chromium and 47.7 fps in WebKit at 1×. Scene, adaptation and sampling differ from the controlled comparisons above. Historical 1× or hosted data should stay separate from the 2× local findings.

## Repeat locally

From the review branch with Node and the Playwright Chromium and WebKit browsers installed, run the following commands in order. The Chrome and Edge checks use the installed Windows browsers. Close other rendering tabs during measurement. Each browser command needs to finish before the next starts.

```powershell
npm ci
npm test
npm run build
npm run dev
```

While the development server runs on loopback port 5177, use a second terminal in the same checkout.

```powershell
node game/qa/profile.mjs chrome
node game/qa/profile.mjs webkit
node game/qa/profile.mjs software
node game/qa/preview.mjs chromium
node game/qa/preview.mjs chromium phone
node game/qa/preview.mjs webkit
node game/qa/controls.mjs
node game/qa/performance.mjs
node game/qa/performance.mjs webkit
```

For baseline comparisons, run the same profiler against a clean, separately installed copy of `27aab58` serving port 5177. Only one server should own that port. The profiler is a development-only test. It uses a fresh browser and fixes the tick and render size there. Save its JSON locally outside version control.

Stop the development server. Run the built game on its own loopback port from the review checkout.

```powershell
node node_modules/vite/bin/vite.js preview game --host 127.0.0.1 --port 4277 --strictPort
```

Open `http://127.0.0.1:4277/` in a separate browser profile. Choose **Try Night 3**, take the stairs, tap the solid right wall and then a clear floor tile. During defense use the palette to compare both styles. Port 4277 uses independent browser storage. The regular Windows launcher and private hosted preview are unchanged.

To repeat the full route and browser checks, close the review tab and run these commands in the second terminal. Keep the `review` argument on device checks so they use loopback. Login checks use isolated simulated accounts.

```powershell
node game/qa/real-time.mjs webkit review
node game/qa/devices.mjs chrome review
node game/qa/devices.mjs msedge review
node game/qa/devices.mjs webkit review
node game/qa/login.mjs chromium
node game/qa/login.mjs webkit
node game/qa/login.mjs chromium verify
node game/qa/login.mjs webkit verify
```

### Physical iPad acceptance

When this revision is available on an authorized test iPad, use landscape Safari, note the model and OS, and attach Safari Web Inspector from a Mac. The PC loopback address is local to the PC. Confirm the revision before collecting results. Start the following in the page console at dusk, keep Safari foregrounded through the wave, and repeat three times per style. The script reads frame cadence locally. It sends nothing and stores no player information.

```js
(() => {
  const intervals = []
  let start, last, interrupted = document.hidden
  const cancel = () => { interrupted = true }
  document.addEventListener("visibilitychange", cancel)
  function frame(now) {
    if (last !== undefined) intervals.push(now - last)
    start ??= now
    last = now
    if (!interrupted && now - start < 180000) return requestAnimationFrame(frame)
    document.removeEventListener("visibilitychange", cancel)
    if (interrupted) return console.log("Interrupted. Repeat in foreground.")
    intervals.sort((a,b) => a-b)
    const n = intervals.length
    const canvas = document.querySelector("canvas")
    console.table({
      fps: 1000*n/(now-start),
      p50: intervals[Math.ceil(n*0.5)-1],
      p95: intervals[Math.ceil(n*0.95)-1],
      over100ms: intervals.filter(dt => dt > 100).length,
      buffer: [canvas.width, canvas.height].join("×")
    })
  }
  requestAnimationFrame(frame)
})()
```

Check for at least 30 sustained fps and record long frames separately. Note power mode and repeat with sound on and off after the iPad warms up. In another run check pinch, the first wide zoom, sound, background and return, a mid-wave reload and both saves after closing Safari. Keep captures and disposable worlds private.

## Rollback

Stop the port 4277 preview and return to the unchanged player-login checkout and its normal launcher. No data migration or account action is needed. For a code rollback on a separate local branch, revert `98fdb81` and then `c14c388` to remove the rendering and navigation changes, respectively. Both commits include their own feature regression tests. The independent replay checks still apply. Keep each browser's saves on its original origin. No hosted rollback applies.
