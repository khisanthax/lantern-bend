# Milestone A · Illustrated interface

Continue [the account checks](independent-access.md). Candidate only. An art check means the expected private WebP was bound. A journey check covers the main path only. None substitutes for visual acceptance or device sign-off. Browser evidence is private.

| ID | Screen | Art | Function | Visual comparison | Chrome automation | Mobile | Live |
|---|---|---|---|---|---|---|---|
| 01 | Landing | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 02 | Sign In | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 03 | Create Account | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 04 | Choose login | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 05 | Managed login | Bound | Implemented | Compared, review pending | Rendered | Emulated | Pending |
| 06 | Recovery kit | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 07 | Recover account | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 08 | New password | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 09 | Mode choice | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 10 | Multiplayer | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 11 | Add world | Bound | Implemented | Adapted, review pending | Journey | Emulated | Pending |
| 12 | My Worlds | Bound | Implemented | Adapted, review pending | Journey | Emulated | Pending |
| 13 | Create world | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 14 | Owner controls | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 15 | Invite friends | Bound | Implemented | Compared, review pending | Journey | Emulated | Pending |
| 16 | Manage access | Bound | Implemented | Adapted, review pending | Rendered | Emulated | Pending |
| 17 | Choose look | Bound | Implemented | Adapted, review pending | Journey | Emulated | Pending |
| 18 | Starter appearances | Bound | Implemented | Adapted, review pending | Journey | Emulated | Pending |
| 19 | Customize | Bound | Implemented | Adapted, review pending | Journey | Emulated | Pending |
| 20 | Live HUD | Bound | Implemented | Adapted, review pending | Rendered | Emulated | Pending |

## Reproduction

Use the existing private build inputs and npm ci. Before npm run build, run node tools/prepare-interface.mjs with the private directory containing the verified SHA256SUMS, Originals and Screens. Keep the input, .work/interface.private.json and game/public/illustrated private. The original landing takes precedence. Only eight login derivatives are available before sign-in. The remaining twelve require a session. No boards or example credentials are runtime dependencies.

Run node game/qa/login.mjs chromium simplified independent linking screens and then node game/qa/screen-comparison.mjs with the same private input directory. Inspect all comparisons at 1280×720, 320×568, 1024×768 and 844×390. Recovery codes, password entries and QR images are masked for screenshots. Supplement with managed login, installation, prior assets, owner management and mixed endurance cases. Use a compatible recovery build retaining current sign-in assets and directory.

## Review notes

The image plates are flattened. Extra controls and status messages use adjoining areas. My Worlds uses live cards. Four existing avatar presets remain selectable. The editor uses the actual character and live categories. Gameplay uses extracted status details over the existing game. Physical devices and human usability are unverified.
