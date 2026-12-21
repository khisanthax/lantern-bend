# Milestone A · Illustrated interface

Continue [the account checks](independent-access.md). PR #41 verified on development. Each screen has four private comparison pairs. Hosted journey indicates path coverage. Files only means the deployed build was checked without repeating that interaction live. An art check means the expected private WebP was bound. A journey check covers the main path only. None substitutes for visual acceptance or device sign-off. Browser evidence is private.

| ID | Screen | Art | Function | Visual comparison | Chrome automation | Mobile | Live |
|---|---|---|---|---|---|---|---|
| 01 | Landing | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 02 | Sign In | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 03 | Create Account | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 04 | Choose login | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 05 | Managed login | Bound | Implemented | Compared, 4 sizes | Rendered | Emulated | Files only |
| 06 | Recovery kit | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 07 | Recover account | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 08 | New password | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 09 | Mode choice | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 10 | Multiplayer | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 11 | Add world | Bound | Implemented | Adapted, 4 sizes | Journey | Emulated | Hosted journey |
| 12 | My Worlds | Bound | Implemented | Adapted, 4 sizes | Journey | Emulated | Hosted journey |
| 13 | Create world | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 14 | Owner controls | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 15 | Invite friends | Bound | Implemented | Compared, 4 sizes | Journey | Emulated | Hosted journey |
| 16 | Manage access | Bound | Implemented | Adapted, 4 sizes | Rendered | Emulated | Files only |
| 17 | Choose look | Bound | Implemented | Adapted, 4 sizes | Journey | Emulated | Hosted journey |
| 18 | Starter appearances | Bound | Implemented | Adapted, 4 sizes | Journey | Emulated | Hosted journey |
| 19 | Customize | Bound | Implemented | Adapted, 4 sizes | Journey | Emulated | Hosted journey |
| 20 | Live HUD | Bound | Implemented | Adapted, 4 sizes | Rendered | Emulated | Hosted journey |

## Reproduction

Use the existing private build inputs and npm ci. Before npm run build, run node tools/prepare-interface.mjs with the private directory containing the verified SHA256SUMS, Originals and Screens. Keep the input, .work/interface.private.json and game/public/illustrated private. The original landing takes precedence. Only eight login derivatives are available before sign-in. The remaining twelve require a session. No boards or example credentials are runtime dependencies.

Run node game/qa/login.mjs chromium simplified independent linking screens and then node game/qa/screen-comparison.mjs with the same private input directory. Inspect all comparisons at 1280×720, 320×568, 1024×768 and 844×390. Recovery codes, password entries and QR images are masked for screenshots. Supplement with managed login, installation, prior assets, owner management and mixed endurance cases. Use a compatible recovery build retaining current sign-in assets and directory.

## Review notes

The image plates are flattened. Extra controls and status messages use adjoining areas. My Worlds uses live cards. Four existing avatar presets remain selectable. The editor uses the actual character and live categories. Gameplay uses extracted status details over the existing game. Physical devices and human usability are unverified.
