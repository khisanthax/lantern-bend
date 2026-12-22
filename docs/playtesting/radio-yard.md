# Moonlight House · radio and supply acceptance

Each player gets the table call five seconds into a normal world, with a 30-second repeat interval until pickup and intermittent static. Pickup silences table static and prevents another call. An active pickup call continues to its natural end on the carried radio. See [candidate exceptions](completeness.md). The stair warning takes priority over the call. Emergency guidance takes priority over ordinary dialogue. Radio first changes presentation order only. Keep early credits and immutable quest IDs. Personal automatic cue receipts survive shared recovery. Bag offers deliberate replay while advice remains relevant.

## Available stock and routes

Seconds from downstairs spawn through the use command at walking pace, including interaction. West / east are separate shared sites. Additional old sources excluded. Four-player column is the minimum remaining after four first gathers on fully stocked patches. Refill in four equal increments every ten active minutes, retaining fractional scrap credit. No grants on reload. A moved obstruction can relocate a patch without changing its key. No advanced deposits or new spawns.

Material | Combined | Per use | Base W/E seconds | All upgrades W/E | After four
---|---:|---:|---|---|---:
Wood |200|10|4.4 / 4.75|4.4 / 4.75|160
Stone |120|6|6 / 6|6 / 6|96
Fiber |120|6|7.25 / 7.45|7.25 / 7.45|96
Scrap |100|5|5.9 / 6.05|7.05 / 6.05|80
Berries |80|4|6.75 / 6.7|6.9 / 6.7|64
Resin |40|2 with axe|8 / 7.9|8 / 7.9|32
Water |Unlimited|1 with cup|6.75|6.75|Unlimited

Four copies of the listed recipes budget 64 wood, 12 stone, 4 fiber, 12 berries, 4 raw water and 12 scrap before optional repairs. Store spare stacks in the cupboard. Neighborhood, garden, landmark and forest visits still require travel.

## Objective audit

No. | ID | Objective | Prerequisite or source
---|---|---|---
1 | radio | Take your radio | Table by green chair · no movement required
2 | walk | Walk across the lounge | Lounge
3 | camera | Look around | Rotate and zoom or skip
4 | bag | Check your bag | Inspect an item
5 | journal | Open Journal | Journal
6 | cupboard | Open the cupboard | Kitchen
7 | store | Store one spare item | Spare meal from starter bag
8 | stove | Look at the stove | Kitchen
9 | inspect | Check the kitchen window | West kitchen
10 | workshop | Look at the workbench | Workshop
11 | bat | Equip your bat | Starter bat
12 | swing | Swing once | Bat
13 | aim | Try the slingshot | Starter sling, unlimited shots
14 | stairs | Walk upstairs | Stair landing
15 | target | Try a practice target | Upstairs or fallback practice
16 | welcome | Check the other rooms | Both bedrooms and office
17 | rest | Find a bed | Bedroom
18 | sleep | Learn when to sleep | Bed inspection
19 | look | Check your outfit | Dress
20 | move | Carry the bookcase downstairs | Existing heavy furniture
21 | window | Move furniture to the window | Kitchen window
22 | map | Find Home on the map | Home
23 | exit | Find the back door | Exit to yard
24 | gather | Pick up loose wood | 4 loose wood
25 | fiber | Gather fiber | 1 loose fiber
26 | stone | Gather 3 stone | 3 loose stone
27 | hand | Make a stone pick | By hand · 2 wood + 3 stone
28 | axe | Select your axe | Starter axe
29 | pine | Chop one pine | Yard pine or another tree · axe
30 | berries | Pick berries | 3 berries
31 | water | Fill your cup | Well · cup
32 | boil | Boil water | Stove · 1 raw water
33 | cook | Make a meal | Stove · 3 berries + 1 clean water
34 | care | Eat and drink | Meal and drink from bag or cook again
35 | trap | Make and place a slow mat | Hand · 2 wood + 1 fiber and place
36 | weapon | Make a spare bat | Hand · 3 wood
37 | door | Secure one doorway | Heavy furniture · leave another exit
38 | neighbor | Find a neighboring house | Residential street
39 | garden | Search a residential garden | Residential garden only
40 | scrap | Collect scrap | Yard salvage or cars
41 | landmark | Discover a landmark | Visit a landmark
42 | trade | Make nails at home | Workbench 1 · 1 scrap → 3 nails
43 | upgrade | Upgrade the workbench | Workbench 1 · 3 wood + 1 nail
44 | sewing | Build a sewing table | Workbench 1+ · 6 wood + 2 scrap
45 | forest | Reach the forest | Forest
46 | timber | Fell 3 trees in total | Axe · cumulative
47 | mine | Mine a rocky deposit | Rocky forest · pick
48 | cover | Fire from cover | Sling through broken or barred opening
49 | wave | Survive a wave | Every third night
50 | repair | Check the house afterward | Inspect after attack or repair if needed

## Reproduce

Use the private build procedure. Run npm test, including yard, opening-route, journal and broadcasts. Run radio-idle and broadcast-browser in game/qa on local Vite port 5196, first with Chrome and then with the webkit argument. Run radio-routes and first-contact. Run login.mjs chromium multiplayer with yard-test and radio-test in separate disposable rooms. See the progress-record log for exact release evidence. No physical iPad or human listening acceptance inferred from automation.
