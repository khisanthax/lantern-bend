# Gameplay viewport acceptance
| ID | Requirement | Verification | Status |
|---|---|---|---|
| V1 | Native pinch and double tap blocked during active gameplay | Android-sized Chrome native CDP gestures, and WebKit synthetic gesture cancellation | TESTED (physical pending) |
| V2 | In-game pinch and simultaneous joystick, attack and jump | Chrome actual touch contacts move, change camera zoom, attack and jump, release stops movement. WebKit synthetic joystick + pinch | TESTED (physical pending) |
| V3 | Screen edges and orientation, including magnification recovery | Control rectangles after rotation, attempted Chrome magnification from menu then resumed, synthetic WebKit persistent magnification with inverse canvas coordinates and correct joystick knob | TESTED (physical pending) |
| V4 | Native accessibility zoom outside gameplay | Original viewport policy restored on menus. Chrome menu native scale 1.6 accepted. Startup and creator excluded by state, login separate Worker HTML | TESTED locally (physical pending) |
| V5 | Save/account integrity and matched release | Full suite, independent approval, prior rollback and hosted disposable smoke | IN PROGRESS |

Baseline source: the canvas and most movement controls already disallow touch action, but the root and HUD buttons do not. Native browser pinch can initiate across targets. The viewport meta remains unrestricted in all game states and the existing resize handler does not account for visual viewport offset or scale.
