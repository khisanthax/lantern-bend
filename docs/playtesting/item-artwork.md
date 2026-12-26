# Item artwork acceptance

> Historical checkpoint. See [current acceptance and release status](completeness.md) before using any pending status or rollback instruction.

Owner-approved Milestone A scope, December 21, 2026. Integrate reviewed item illustrations in the existing interface. The original contact sheets, checklist, isolated crops, derived atlases, raw captures and full visual review remain private. The permitted source map contains only existing item identifiers and sprite positions.

| ID | Requirement and expected evidence | Status and verification |
| --- | --- | --- |
| IA01 | Preserve and verify the two original private inputs; all 20 RGBA sheets, 313 foreground objects with stable order. | VERIFIED: Dropbox content hashes, ZIP CRC and source hashes; 19 × 16 plus 9, adaptive transparent-component extraction; 10 cross nominal grid boundaries, no source-edge clipping, all nontransparent pixels accounted for. |
| IA02 | Map and visually examine every source item against the current gameplay catalog. | VERIFIED: 185 recipe/upgrade outputs, 18 materials, 88 free furnishing variants, 22 base furnishing identities; 313 unique entries. All extracted sheets examined. |
| IA03 | Preserve entire authored objects, proportional padding and transparent backgrounds; identify unsuitable images. | VERIFIED: 303 accepted illustrations; 4 incorrect and 6 questionable retained privately with the corresponding previous icons in game. No absent objects or exact pixel duplicates. Three bookcase drawings are near copies; see private catalog. |
| IA04 | One reviewed art lookup across recipe tiles, materials and upgrades. | VERIFIED: both browser sweeps inspected every recipe tile and upgrade at all station levels; every selected recipe ingredient was checked against the central mapping. |
| IA05 | Bag, storage, detailed equipment, ten-slot hotbar and mobile equipment wheel share item artwork. | VERIFIED: Chrome and simulated WebKit inspected all inventory and storage fixture entries, all equipment pages, ten shortcuts, and 10 radial slots. |
| IA06 | Free furniture and existing managed furniture use the corresponding variant, with legacy beanbag and distinct bath/sink identities preserved. | VERIFIED: 88 catalog choices, 22 base types, existing private fixture rows, both browsers; crafted `seat` furniture keeps the chair ID and art when placed. No new scene markers; interaction marker logic unchanged. |
| IA07 | Item-related journal objectives, material details and relevant item notifications use the same lookup. | VERIFIED: 24 item-related journal grid objectives in each browser, storage transfer, consumable use, equipment equip/remove, and actual free furniture selection, placement and carry notifications; retained generic action art for abstract objectives. No shops or item-valued quest rewards exist in this build. |
| IA08 | Private review catalog shows item ID, name, exact previous primary icon, new image, status and searchable/filterable exceptions. | VERIFIED: 313 self-contained entries with previous icon logic from main c16dbb9, explicit absence of an item-specific icon on 12 prior text-only upgrade rows, 40 px previews, 10 withheld filter and search tested. |
| IA09 | Optimize private runtime art, preserve loading and responsiveness. | VERIFIED in comparable local browser sessions; 5 × 1024² WebP atlases with 128 px square slots, 112 px proportional image area. 1,627,772 transfer bytes total; normal bag and hotbar fetched three atlases (999,478 bytes). No full source sheet requested. Maximum decoded RGBA atlas footprint 20 MiB, browser JS heap measured separately. Physical iPad/Chromebook acceptance pending. |
| IA10 | Existing game, login and saves remain compatible; private media denied to anonymous callers. | TESTED: full 2,052 check regression, Chrome/WebKit gameplay routes, four simultaneous independent authenticated clients each, protected private-media route tests and remembered disposable managed identity, shared access and personal slot before deployment. Exact live candidate hash checks follow activation. |
| IA11 | Independent review, merge, reproducible clean build, target and rollback verification. | IN PROGRESS; no release claim before verified activation. |

## Withheld artwork

Keep the working existing representations until the owner supplies corrected art. This is a source artwork gap. No new asset is mapped to any of the following IDs.

| Actual ID | Finding | Status |
| --- | --- | --- |
| field_rations | A backpack, rather than rations | Incorrect |
| push_plate | A wall-mounted pushbutton, rather than a pushing ground defense | Incorrect |
| steel_bars | Metal ingots, rather than reinforced window bars | Incorrect |
| windup_lure | Fishing lure with hooks, rather than repeating distraction device | Incorrect |
| bolt_launcher | Handheld crossbow silhouette for a placed defense | Questionable |
| repulsor | Handheld spotlight silhouette for a placed defense | Questionable |
| runner_boots | Running shoes rather than boots | Questionable |
| free_bookcase_berry | Near duplicate of base and Fern bookshelf; Berry color unclear | Questionable |
| free_bookcase_fern | Near duplicate of base and Berry bookshelf; Fern color unclear | Questionable |
| free_mirror_moon | Interior scene reads as a painting; reflection ambiguous | Questionable |

Metal spear and sword tiers are similar but retain recognizable forms, different details and their existing labels. No exact image duplicate was detected.

## Before / after measurements

Three alternating cold-profile runs per browser with the same local dev-server fixtures. Median of the three runs; 3 s of visible game and 3 s with the bag open per trial, measured using animation frames. Page startup ends when the playable view initializes; bag time includes requested image decode.

| Metric | Chrome before | Chrome after | Simulated Windows WebKit before | Simulated Windows WebKit after |
| --- | ---: | ---: | ---: | ---: |
| Startup ms | 773 | 767 | 1270 | 1266 |
| Bag open + decode ms | 82 | 124 | 217 | 198 |
| Game avg FPS | 101.7 | 102.5 | 33.6 | 34.3 |
| Game p95 frame ms | 10.7 | 10.7 | 34 | 33 |
| Bag avg FPS | 101.7 | 101.9 | 12.2 | 11.8 |
| Bag p95 frame ms | 10.7 | 10.7 | 90 | 87 |
| JS heap MiB | 27.3 | 27.9 | unavailable | unavailable |

These are local Windows browser measurements (WebKit simulated high-density 1024 × 768 at DPR 2; desktop Chrome DPR 1), not physical mobile hardware. Existing WebKit bag frame pacing remains slow (baseline also 12 FPS). Chrome first bag load adds 42 ms in this cold-profile test; runtime FPS and frame pacing remained comparable. No external telemetry, full-resolution source sheets or changed gameplay data.

## Private visual reference matrix

Recipes and upgrades (six stations and hand crafting); crafting ingredients; bag and detail; storage; equipment; standard shortcuts and phone radial; room catalog and management; journal grid and detail; acquisition/transfer toast and craft progress. Real-interface before/after captures at 1366 × 768, 1024 × 768, 390 × 844 and 844 × 390 in Chrome and WebKit plus private 313-item contact sheet and review catalog. Inspect artwork at actual 20–44 px item sizes and expanded equipment tiles. Earlier icons retained for exceptions. No 3D assets or marker behavior altered. Independent review found rectangular compact tiles distorted artwork; fixed the square element, shortened six new journal tile labels and verified square bounds and label fit across four sizes in both engines. Added optional item identity to existing ephemeral room notices; it is local to the acting-player audience and excluded from archive/saves.

Rollback uses the verified prior application and matching asset set, with no schema changes: prior development version a1574e22-0e4b-4a54-b9db-830da1ca5f95. Follow the guarded operator and compare the current active receipt before any activation or reversal.
