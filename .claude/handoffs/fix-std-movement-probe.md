Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Movement investigation · 2026-12-18 · fix/std-movement-probe

Jeremiah requested movement and pathfinding investigation. No merge approval. Evidence only, based on main 602bec74. No gameplay change.
- 7e0ed134 replays the #161 haul endpoints. 7463fe8a adds the watchdog and Workshop discovery check.
- From this branch run `p="$PWD/.claude/handoffs/fix-std-movement-probe.cjs"; node "$p"`. To compare with a separate checkout run `(cd ../driving && node "$p")`.
- Main 602bec74 fails 4 of 5 as expected. Driving 06a89dfa passes 5/5. Each uses its own bundle sandbox. These checks simulate interruptions and place the truck at the recorded endpoint. They do not reconstruct the original timeline.
- With the watchdog clock aged 60 s during a simulated haul, main released the dig lock. Calling noticeNewPlaces then set the Workshop goal (53.8,3), 0.264 u from the recorded start. Driving kept the lock and target. See js/agent.js 1867–1889 and js/plants.js 1260–1310 on main.
- Three separate triggers reproduce 78.490922 u from (53.536,2.987) to (-8.5,-45.1) on main. A blocked walk resets the target (js/scene.js 2800), a timeout ends the wait, or the Workshop target replaces the door. js/postoffice.js 49 checks the current target, js/interiors.js 901 delegates, js/vehicles.js 971–983 boards and writes the vehicle position without a distance check. Both versions board at the door.
- When the subsequent drive also gives up, main credits 10.8 fill and empties all 4 loads anyway (js/landfill.js 111–135). Driving rejects the initial mount and keeps 4, with zero fill. The original trigger remains unknown.
- On fix/std-vehicles2 06a89dfa, 35/35 passed after npm ci with `node --test tests/{board-near,board-open-side,drive-gave-up,free-not-walking-to-drive,haul-hold,haul-no-jump,no-snap,one-drive-at-a-time,walkto-own-target}.test.js`. The evidence branch changes no runtime files. Run the probe directly since npm run test:affected selects no tests for it.

## Chromium diagnostics on main
- npm ci and npm run build:site, manifest cefc226070b50178. Used qa-tools 3685e0cd haul with HAUL_FILL=30 and pit, served _site with cache off, mocked external calls, 320×210 viewport, reduced resolution and shadows off. Temporary harness logged position writes, goals, flags, frame intervals, models and distances. For main, replace the absent landFillTipSpot(f) in the log with { x: f.x - 1, z: f.z - f.r - 3.2 }. The harness supplies equipment and sets starting positions. No busy flags cleared by the probe.
- Idle runs waited for keloIsFree with autonomous choices, discovery and life ticks paused. They overlapped on software rendering. Timing is not a device benchmark. Distance below is from the last riding position to the requested target. The first drive to the pile also stopped short, 14.01 u and 10.77 u respectively.
- Lake 269 s, 319 frames, max state step 3.34 u. Route found. After 90.21 s on the final leg, 23.21 u short, still 4 hauled, 10.8 fill, empty truck, zero page errors.
- Pit 263 s, 346 frames, max state step 3.33 u. After 90.07 s on the final leg, 14.65 u short, still 4 disposed, empty truck, zero page errors.
- Lake with background routines restored at haul start, running alone, 256 s, 541 frames, max state step 3.30 u. No target takeover observed. Pile 15.02 u short, lake within 0.49 u after 88.69 s, 4 hauled, 10.8 fill, empty truck, zero page errors. Loaded dumptruck.glb and excavator.glb, drvSize 11.648 × 4 and 11.261 × 4 u respectively. Width is the DRV_WIDTH_M override. The small viewport obscured the world with HUD controls. No visual clearance claim.
- No 78.49 u event in these three runs. All three first boardings within 0.57 u of the door, final boardings at the door. The slow first two runs and faster third run are not a controlled speed comparison.

## Next
1. Use the existing driving owner's work. Do not duplicate fix/std-no-snap 5b49a2a or fix/std-vehicles2 06a89dfa (includes earlier no-snap work, haul lock 0cee227, boarding checks, drive progress checks and false-credit handling). The latter is 171 commits ahead and 151 behind 602bec74. Check overlapping agent.js, postoffice.js and other changes before integration.
2. Driving owner to confirm end-to-end arrival at the pile and both destinations on current geometry, including a slow run. Check actual gaps and cargo, even if the harness reports hauled 4. No final integrated proof, independent review or trial here. Keep main unchanged without Jeremiah's explicit approval.
