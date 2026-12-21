# Opening v2 acceptance

Local evidence only. Individual credits are asserted by game/qa/opening-route.spec.ts using a fresh solo simulation. The browser subset uses first-contact.mjs. Remaining visual and shared checks are separate gates.

| ID | Goal | Evidence or open gate |
|---|---|---|
| Q01 | Walk across the lounge | Simulation and first-contact Chrome |
| Q02 | Look around | Simulation and first-contact Chrome |
| Q03 | Take your radio | Simulation and first-contact Chrome |
| Q04 | Check your bag | Simulation and first-contact Chrome |
| Q05 | Open Journal | Simulation and first-contact Chrome |
| Q06 | Open the cupboard | Simulation and first-contact Chrome |
| Q07 | Store one spare item | Simulation and first-contact Chrome |
| Q08 | Look at the stove | Simulation and first-contact Chrome |
| Q09 | Check the kitchen window | Simulation and first-contact Chrome |
| Q10 | Look at the workbench | Simulation and first-contact Chrome |
| Q11 | Equip your bat | Simulation and first-contact Chrome |
| Q12 | Swing once | Simulation and first-contact Chrome |
| Q13 | Try the slingshot | Simulation and first-contact Chrome |
| Q14 | Walk upstairs | Simulation and first-contact Chrome |
| Q15 | Try a practice target | Simulation, browser follow-up pending |
| Q16 | Check the other rooms | Simulation, browser follow-up pending |
| Q17 | Find a bed | Simulation, browser follow-up pending |
| Q18 | Learn when to sleep | Simulation, browser follow-up pending |
| Q19 | Check your outfit | Simulation, browser follow-up pending |
| Q20 | Carry the bookcase downstairs | Simulation, browser follow-up pending |
| Q21 | Move furniture to the window | Simulation, browser follow-up pending |
| Q22 | Find Home on the map | Simulation, browser follow-up pending |
| Q23 | Find the back door | Simulation, browser follow-up pending |
| Q24 | Pick up loose wood | Simulation, browser follow-up pending |
| Q25 | Gather fiber | Simulation, browser follow-up pending |
| Q26 | Gather 3 stone | Simulation, browser follow-up pending |
| Q27 | Make a stone pick | Simulation, browser follow-up pending |
| Q28 | Select your axe | Simulation, browser follow-up pending |
| Q29 | Chop one pine | Simulation, browser follow-up pending |
| Q30 | Pick berries | Simulation, browser follow-up pending |
| Q31 | Fill your cup | Simulation, browser follow-up pending |
| Q32 | Boil water | Simulation, browser follow-up pending |
| Q33 | Make a meal | Simulation, browser follow-up pending |
| Q34 | Eat and drink | Simulation, browser follow-up pending |
| Q35 | Make and place a slow mat | Simulation, browser follow-up pending |
| Q36 | Make a spare bat | Simulation, browser follow-up pending |
| Q37 | Secure one doorway | Simulation, browser follow-up pending |
| Q38 | Find a neighboring house | Simulation, browser follow-up pending |
| Q39 | Search a residential garden | Simulation, browser follow-up pending |
| Q40 | Collect scrap | Simulation, browser follow-up pending |
| Q41 | Discover a landmark | Simulation, browser follow-up pending |
| Q42 | Make nails at home | Simulation, browser follow-up pending |
| Q43 | Upgrade the workbench | Simulation, browser follow-up pending |
| Q44 | Build a sewing table | Simulation, browser follow-up pending |
| Q45 | Reach the forest | Simulation, browser follow-up pending |
| Q46 | Fell 3 trees in total | Simulation, browser follow-up pending |
| Q47 | Mine a rocky deposit | Simulation, browser follow-up pending |
| Q48 | Fire from cover | Simulation, browser follow-up pending |
| Q49 | Survive a wave | Simulation, browser follow-up pending |
| Q50 | Check the house afterward | Simulation, browser follow-up pending |
| S01 | Landing-Board | Prior illustrated interface checks, see illustrated-interface.md |
| S02 | Sign-In | Prior illustrated interface checks, see illustrated-interface.md |
| S03 | Create-Account | Prior illustrated interface checks, see illustrated-interface.md |
| S04 | Choose-Login | Prior illustrated interface checks, see illustrated-interface.md |
| S05 | Managed-Player | Prior illustrated interface checks, see illustrated-interface.md |
| S06 | Recovery-Kit | Prior illustrated interface checks, see illustrated-interface.md |
| S07 | Recover-Account | Prior illustrated interface checks, see illustrated-interface.md |
| S08 | New-Password | Prior illustrated interface checks, see illustrated-interface.md |
| S09 | Play | Prior illustrated interface checks, see illustrated-interface.md |
| S10 | Multiplayer | Prior illustrated interface checks, see illustrated-interface.md |
| S11 | Add-World | Prior illustrated interface checks, see illustrated-interface.md |
| S12 | My-Worlds | Prior illustrated interface checks, see illustrated-interface.md |
| S13 | Create-World | Prior illustrated interface checks, see illustrated-interface.md |
| S14 | World-Owner | Prior illustrated interface checks, see illustrated-interface.md |
| S15 | Invite-Friends | Prior illustrated interface checks, see illustrated-interface.md |
| S16 | Manage-Access | Prior illustrated interface checks, see illustrated-interface.md |
| S17 | Choose-Look | Prior illustrated interface checks, see illustrated-interface.md |
| S18 | Starter-Looks | Prior illustrated interface checks, see illustrated-interface.md |
| S19 | Customize | Prior illustrated interface checks, see illustrated-interface.md |
| S20 | Gameplay | Prior illustrated interface checks, see illustrated-interface.md |
| M01 | Personal | opening-ui Chrome and WebKit |
| M02 | Worlds | opening-ui Chrome and WebKit |
| M03 | Multiplayer | Authenticated or recovery flow, final inspection pending |
| M04 | Practice | opening-ui Chrome and WebKit |
| M05 | Settings | opening-ui Chrome and WebKit |
| M06 | Display | opening-ui Chrome and WebKit |
| M07 | Audio | opening-ui Chrome and WebKit |
| M08 | Controls | opening-ui Chrome and WebKit |
| M09 | Saves | opening-ui Chrome and WebKit |
| M10 | Transfer | opening-ui Chrome and WebKit |
| M11 | Restore | Authenticated or recovery flow, final inspection pending |
| M12 | Account | Authenticated or recovery flow, final inspection pending |
| M13 | Shared | Authenticated or recovery flow, final inspection pending |
| M14 | Shared worlds | Authenticated or recovery flow, final inspection pending |
| M15 | Active practice | Authenticated or recovery flow, final inspection pending |
| M16 | Help | opening-ui Chrome and WebKit |
| R01 | Contact | radio-routes browser checks, final rerun pending |
| R02 | Stairs | radio-routes browser checks, final rerun pending |
| R03 | Barricade | Caption only, individual trigger check pending |
| R04 | Wood | Caption only, individual trigger check pending |
| R05 | Cooking | Caption only, individual trigger check pending |
| R06 | Salvage | Caption only, individual trigger check pending |
| R07 | Nails | Caption only, individual trigger check pending |
| R08 | Emergency | radio-routes browser checks, final rerun pending |
| I01 | Anonymous asset denial | login.test.mjs |
| I02 | Authenticated playback and Skip | Chrome login.mjs menu-logout opening |
| I03 | Full playback | Chrome local capture through downstairs practice |
| I04 | Blocked autoplay, failure and fallback | Browser follow-up pending |
| L01 | Menu logout | Chrome disposable account, WebKit previous check |

Shared test uses four isolated clients and the local authenticated Worker fixture. Two collect and two ascend without pickup. No external provider or physical tablet attestation. Keep raw captures and source media outside version control.
