# Visual creator · Milestone A

Choose Single Player or select a multiplayer world. New accounts pick Boy or Girl and a starting look. All choices are free. Tap a category, then a picture. Drag the character or use arrow keys to turn. Reset restores the starting outfit. Done enters the chosen world. Returning players can open Dress to change their look. Practice remains an independent slot.

## Verification matrix

Baseline 25f2ab7. Use disposable contexts only. Private evidence stays outside Git. Review and hosted status are recorded in the logbook.

| ID | Expected | Verification and evidence |
| --- | --- | --- |
| A1.1 | New Google and managed player wait after mode selection | Local signed fixtures in login.mjs. No cinematic supplied. |
| A1.2 | Invitation remains valid until entry | Multiplayer and simplified flows, including interrupted enrollment. No socket before confirmation. |
| A1.3 | Existing profiles skip the gate | Legacy verify routes and installation transfer. Imported wardrobe seeds pending account. |
| A2.1 | Boy and Girl, four illustrated presets each | login.mjs with avatars flag captures both groups. |
| A2.2 | Skin, face, eye shape and iris, brow and tint, nose, smile and tint, freckles | avatar.mjs inspects nonempty images and selection per option. |
| A2.3 | Short, medium, long, straight, wavy, curly, braids, ponytail, fringe, hair tint | Same test, Hair and Hair tint. |
| A2.4 | Tees, sleeves, hoodie, knit, jacket, jeans, pants, shorts, skirt, dress, sneakers, boots, shoes and palettes | Same test, six clothing groups. Existing clothing indices retained. |
| A2.5 | Hats, hair decorations, glasses, scarf | Extras, Glasses and Scarf. |
| A3.1 | Touch, mouse, keyboard rotation, face zoom, full outfit, selection, Back, Reset, Randomize and Done | Compare rendered screenshots and resulting gameplay. Exercise Dress and initial creator. |
| A3.2 | Portrait and landscape phone, tablet, desktop, standalone | 390×844, 844×390, 1024×768, 1280×768. Browser emulation only. |
| A4.1 | Immutable account cosmetics, no inventory writes | tests/login.test.mjs checks session binding, bad values, separate devices and old identities. |
| A4.2 | Shared entry, changes and reconnect | Room lease reads account on connect. Existing equip action and presence distribute changes. Test four independent clients. |
| A4.3 | Restore after reload and preserve independent practice | Avatar QA plus installation copy and legacy imports. Optional numeric fields preserve existing clothing identifiers. Prior client ignores new fields. Never remove profile rows on rollback. |
| A5.1 | Responsive on demand | One preview renderer, bounded static canvas cache, released on exit. Compare 120 idle frame intervals per viewport. |
| A5.2 | Regression gates | Build, audit, node and simulation suites, gameplay, login, verification, shared worlds and standalone. |
| A6.1 | Exact independent approval and integrated build | Match reviewed tree and approved private build inputs. |
| A6.2 | Existing development origin and rollback | Compare target, bindings, staged hashes, prior receipt, signed identity and memberships. Retain previous Worker and assets together. |

Run `node game/qa/avatar.mjs` and `node game/qa/login.mjs chromium multiplayer avatars` from the provisioned checkout after building. Use isolated local verification mode only. No personal account or save is required.
