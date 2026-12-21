# Compact menu acceptance · Milestone A

Base c21d6f5 includes logout, the protected opening, revised radio and all 50 objectives. No simulation, membership or storage change. Status is IN PROGRESS until final evidence is recorded in the progress log.

## Source and verification matrix

ID | Screen | Approved reference | Behavior and evidence
---|---|---|---
01 | Signed out | Game Screens Originals/Landing.png | Exact artwork with live aligned Sign In and Create Account. Check portrait crop and landscape overflow.
02 | Access and recovery | Game Screens 02–08 | Keep each account and recovery flow. Local independent screens and account isolation.
03 | Mode, My Worlds and invitations | Game Screens 09–16 | Add before explicit Play. Verify QR, reconnect, owner tools, separate identity and rollback.
04 | Creator and gameplay | Game Screens 17–20 | Keep actual character and interactive world. Confirm independent access route.
05 | Personal and shared root | View-0 and Routes 01,13 | Resume, Worlds, Settings, Account with bottom logout. Friends keep playing.
06 | Worlds and practice | Routes 02–04,14–15 | Solo, shared, guest, owner, start, resume, cancel and return.
07 | Settings | View-4 and Routes 05 | Four destinations. Back one level, close to gameplay.
08 | Journal | Six-Panels top left, Journal.jpg | Six per page. Check active, upcoming, completed, all IDs, details, rewards, guidance, tracking and camera skip.
09 | Equipment | Six-Panels top middle, Equipment.jpg | Backpack entry, real owned items and equipment checks, context action and details.
10 | Display | Six-Panels top right, Display.jpg | Real quality, art, daylight and stats.
11 | Audio | Six-Panels lower left, Audio.jpg | Independent sound and music.
12 | Controls | Six-Panels lower middle, Controls.jpg | Motion, hints, touch preference and real opacity steps when enabled.
13 | Help | Six-Panels lower right, Help.jpg | Movement, Combat and Building, device-specific guidance.
14 | Saves | Routes 09–11 | Revisions, cancel, explicit restore, transfer, copy, export and import.
15 | Account | Routes 12 | Permissions, name, players, installation outside standalone.
16 | Craft and bag | View-21 and View-16 | Reference density, real costs, inventory, existing recipes and shortcuts.
17 | Furniture and map | Views 29–30 and Routes | Move and House distinct. Retain Walk, Track and Travel.
18 | Quick access | Existing radial interface | Movement, combat, camera, equipment and furniture independent of detail panels.

Use game/qa/compact.mjs, compare-compact.mjs, opening-ui.mjs, journal-details.mjs, mobile-radials.mjs, menu-perf.mjs and login.mjs with disposable worlds. Private comparisons pair reference on left and actual on right. Tracker is intentionally hidden in mobile radial mode. Verify the standard HUD separately. Where the six examples have no matching approved illustration, retain existing game pictures, symbols and labels. Returning-player Continue remains pending design approval. No archive images or sample values are runtime content.

## Local evidence, December 21

The six panels passed layout, hit testing and navigation at eight desktop and touch viewport sizes in Chrome and WebKit. Compared 48 live captures against the source crops. Dynamic labels, pagination and available items vary with state. The startup and account harness also checked 80 view and width combinations. Chrome and WebKit covered all 50 journal details and the mobile furniture flow. The accelerated stair test now waits for the downstairs actions before opening the wheel. Installation and account tests follow the nested Worlds and Back routes.

The protected player-mode build is the release target. The isolated legacy import fixture returns 404 for illustrated assets on the old family route. Do not enable that route in development. See the progress branch for measured frame samples, independent review and deployment results. Physical phone and iPad checks remain separate.

### Rendering review

Independent review blocked the first draft. At 1024 × 768 and device scale 2 in Windows WebKit the Display panel fell from 20.1 to 11.5 frame callbacks per second. Removing the panel filter alone did not restore performance. The corrected CSS centers directly, avoids the extra shadow and rounds the panel to even pixel dimensions where supported. A focused repeat measured 22.7 on Display and Journal, 25.8 on Equipment. The benchmark measures Bag separately on both revisions. Samples cover 3.8 seconds per open panel, not physical iPad or sustained gameplay FPS. Four authenticated local clients also verified independent radio delivery, reconnection and recovery.
