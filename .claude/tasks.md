# Open tasks (keep this list current)

## Current Status on `main` (PRs #4–#130 merged, Release `v1.1.2` / `package.json` `1.1.4`)
- **2026-12-15 merges (Jeremiah's yes each):** `fix/farm-soil`, `fix/firewood-one-worker` (`f8f5c91`), `integrate/std` (`13c3f98`: tower rooms, mega builds real quantities, walk-detour logger), `fix/farm-west-lanes` (`99a642d`: lanes off crops, gates, Blender bins/dryer/gate), `fix/perf-camera` (`c28db7b`: camera out of buildings, no long freezes, steady light count, lighter Workshop router), `fix/std-blender-buildings` (`56f63ad`, 16:50 UTC: rail bridge site A, yard B, town Blender buildings, no vehicles in town, real road widths). Also on main (merged 04:40 UTC, not by the coordinator): PRs #148 animals, #149 LA vehicles, #151 LA studio props (`97f718d`). Main gates: npm test 1019/1019, both builds, smoke 0 page errors, old save loads. Rule: bikes/e-scooter may use town footpaths; other vehicles stay out of town.
- **2026-12-08 merges (Jeremiah's yes each):** `fix/gfx-chosen` (`44ba302`), `fix/std-la` (`ed0ceab`), `fix/std-la-look` (`aac0749`; wet streets restored on leaving, night fountains start off, LA texture anisotropy, grass ring releases the old world; reviewed twice, audits on `qa-audits`). Main after `aac0749`: syntax clean, `npm test` 225/225 (needs `npm ci`, three 0.187), build:site and build:web OK. Follow-up tests merged (`fix/la-look-tests`, Jeremiah's yes): npm test 228/228. PR #134 animals merged (`6ea1811`, Jeremiah's "134 can go live"): npm test 289/289; follow-up `fix/animals-followup` (PR #137) merged as `f08fe11`, npm test 292/292; `fix/animals-followup2` (PR #138, b8a222c) reviewed: 295/295, but the parked-rig takeover flips the truck and trailer 180 degrees in view (MEDIUM), being fixed. Fixed (no takeover; west hauler off the South field) and merged to main as `1b76189` (PR #138, Jeremiah's "Yes"): npm test 301/301, builds OK. Home teleport cause found (driveVehicle mounts after an unchecked waitForArrival); fix on `fix/std-no-snap`.
- **Merged & verified (`npm test` 104/104 across 21 suites, `node --check`, `npm run build:site`, `npm run build:web`):**
  - **PRs #91–#120 (Long-Term Autonomy, Next-Gen Life Tab, LA Realism & Polish):** CSP/form/chunked boot fixes (`#91`), train door & Kuber street-lane routing (`#94`, `#96`), LA `state.wallet` persistence (`#97`), LA PBR buildings/fountains/traffic/palm sway (`#98`–`#104`), standalone Kelo life & legacy (`longterm-data.js`, `longterm-ui.js`), 50-feature expansion (`nextgen-data.js`, `nextgen-world.js`, `nextgen-ui.js`), and player-facing add-ins moved into dedicated `Life` tab (`#120`).
  - **PRs #121–#130 (30 Map Realism Upgrades, 20 Unique 3D Skins, Voice, Arcade, Workshop & Console Fixes):**
    - `js/map-realism-30.js` (`#121`, `#130`): 30 map- and building-specific realism/animation upgrades across Homeworld (1–15) and LA Expansion (16–30, deferred via `ensureLaBuilt()` until `LA_ORIGIN` loads).
    - `js/skins.js` & `js/skinsui.js` (`#121`, `#123`, `#128`, `#129`): 20 distinct 3D skins (10 Legendary with live `update(R)` animations + 10 unique Rare/Epic silhouettes), smart searchable/categorized `#skinsToolbar`, `<price> · Unlock` buttons, and instant free dev-mode unlock + equip.
    - `js/maintenance.js`, `js/workshopnorth.js`, `js/driving.js`, `js/machinepark.js` (`#122`, `#125`): Added `maintTowSpot` so tow machines park on the Workshop east vehicle lane (`door 1`) instead of the pedestrian glass door, guarded `drvBlockedMove` against `o.building` obstacles, added heavy-machine fallback in `garageHallWanted`, and added `parkUnstickFromWorkshop()` to relocate saved vehicles stuck inside the Workshop.
    - `js/voice.js` (`#124`): Ranked neural/natural human voices in `keloPickVoice()` (`keloScoreVoice`), tuned natural `1.0` pitch baseline for real voices, and smoothed technical abbreviations for natural speech pacing.
    - `js/nextgen-ui.js` (`#124`): Upgraded Pier Arcade into a 60fps 3-game retro cabinet (`Star Kelona`, `Breakout`, `Pier Runner`) with WebAudio chiptune SFX, power-ups, particles, lives, and keyboard/touch controls.
    - `js/growth.js`, `js/agent.js`, `js/workshopbuilding.js`, `js/skinsui.js` (`#126`, `#127`): Guarded `showToast`/`savePersistentBrainState`/`renderAllUI` in `catchUpOnGrowth`, honored `Retry-After` on Gemini `429`, deferred `buildWorkshop3D()` to `requestIdleCallback`, and paced skin thumbnail renders.
  - **PRs #4–#13 & Batch 4:** `agent/loading-validation`, `agent/inner-life`, `agent/vehicles2`, `agent/la`, `exploreFitToPanel` `ResizeObserver`, lazy valley near-LOD build, farm/storehouse/maintenance/quarry fixes, `npm test` suite, virtual orders (`js/orders.js`), contextual world SFX (`js/worldsfx.js`), follow-cam & jump (`js/followcam.js`), site interiors, LA districts night-lighting, companion free-roam (`js/companions.js`).
  - **PRs #14–#30:** Weather system fixes across Valley & LA, discovery-first mechanics (`js/discovery.js`), Talk tab interaction & action improvements (`js/talk.js`), LA Coast / Pier rides / EyeCam / skyscrapers & office jobs (`js/lacoast.js`, `js/ladowntown.js`, `js/eyecam.js`), world graphics & browser perf polish.
  - **PR #31 (`feat/mega-batch-8`):** `#sideMenu` glassmorphic UI/UX redesign (`index.html`, `css/style.css`, `js/menuui.js`), mobile browser `< 640px` & `visualViewport` keyboard/safe-area polish (`js/explore.js`, `js/main.js`, `js/talk.js`, `scripts/build-web.mjs`), Kelo hands & IK smoothing (`js/kelo-ik.js`, `js/kelo-clips.js`, `js/basements.js`, `js/animations.js`, `js/scene.js`), and hardened Windows shell/content updaters + `tests/updater.test.js` (`desktop/shell-updater.js`, `desktop/content.js`, `desktop/main.js`, `js/desktopupdate.js`).
  - **PR #32 (`feat/skating-boots-glide`):** Attachable skate boots (`buildKeloSkateBoots` / `setKeloSkates` in `js/kelo-body.js`), shore lace-up/unlace flow (`js/weather.js`), push-and-glide `KELO_SKATE_GAIT` physics (`js/motion.js`), `keloSkatePose` (`js/animations.js`), and leg-IK skip (`js/kelo-ik.js`).
  - **PR #33 & #34 (`feat/wildlife-water-fishing-polish`, `fix/kelo-can-swim`):** Upgraded procedural bird & deer models/animations (`js/wildlife.js`), strict water exclusion for all wildlife/pets/companion bots while keeping Kelo-1 free to wade & swim (`js/wildlife.js`, `js/companions.js`, `js/scene.js`), and upgraded fishing physics (segmented flexing rod, 13-point catenary line, ballistic cast arc, expanding ripples, nibble/fight/reel-in in `js/pastimes.js`).
  - **PR #35 (`fix/la-chat-lazyload`):** Audited LA expansion integration; updated `js/conversation.js` to await `ensureLaLoaded()` on LA/Hollywood/Pier/office chat commands.
  - **PR #36 (`feat/self-coding-upgrades`):** Self-coded upgrades in `js/upgrades.js` always install and build into `state.worldUpgrades` immediately instead of stalling on missing Post Office items; expanded `UPGRADE_TEMPLATES` to 12 blueprints, raised `MAX_WORLD_UPGRADES` to 24, added Brain-tab trigger button & chat command.
  - **PR #37 (`feat/swimming-physics-graphics`):** Smooth depth-based buoyancy (`keloSwimState` in `js/pastimes.js`), `KELO_SWIM_GAIT` water drag (`js/motion.js`), `keloSwimPose` freestyle/sculling/back-float animations (`js/animations.js`), leg-IK skip while swimming (`js/kelo-ik.js`), and dual surface wake ripples.
  - **PR #38 & #39 (`docs/claude-handoff-sync`, `perf/animation-graphics-polish`):** Synced handoff docs; pre-allocated `THREE.Color` temporaries in `js/weather.js`, kept EyeCam horizon level while swimming + reused `_eyeFwd` in `js/eyecam.js`, and skipped idle SSR pass in `js/look.js` when `LOOK.water.strength` is `0`.
  - **PR #40 (`feat/vehicle-aircraft-physics`):** Enabled 2-wheeler front-wheel steering, added boat turn heel, and added helicopter forward pitch/flare/bank + hot-air balloon wind sway in `js/vehicles.js`.
  - **PR #42 (`feat/la-acting-studio-museum`):** Expanded `LA_ROLES` to 8 gigs (`noir`, `vault`, `roxy`, `forest`) with matching `laStageSet` sets and 4×2 casting board (`js/lastudio.js`); upgraded Stage 2 Fresnel lights/beams/SpotLights, dolly track + cinema cameras, boom, and animated 3D clapperboard; upgraded `js/laclip.js` clip lights, slate, and walk leg/knee/elbow animation; wired `laPoster` lazy-load & `▶ Play film` button in `js/museum.js` & `js/viewer.js`.
  - **PR #43 (`feat/la-acting-costumes-scripts`):** Added `laSetStageCostume` & theatrical wearables/makeup (`tophat`, `bowtie`, `visor`, `badge`, `blush`, `star` in `js/lashops.js`), applied real makeup & costumes on Kelo in `laMakeup` -> `laShoot` with normal wardrobe restore, gave all 8 roles 3 distinct scripts/actions (`KELO_ACTS`) + 2 costume/makeup looks via `laPickGig` (`js/lastudio.js`), and replayed exact costume & actions in `js/laclip.js`.
  - **PR #45 (`fix/keloFrameHooks-tdz`) + Bundle Load Test:** Fixed `ReferenceError: Cannot access 'keloFrameHooks' before initialization` in the concatenated bundle (`js/scene.js` `var keloFrameHooks`/`keloFrameWaiters` + lazy init in `keloEveryFrame`), and added `tests/bundle-load.test.js` to catch any future concatenated-bundle TDZ or top-level throws.
  - **PRs #75–#76 (`perf/migrate-intervals-site-smoke`, `chore/bump-v1.1.1`) & Release `v1.1.1`:** Migrated UI/world intervals to `perfEvery(...)`, added `tests/site-smoke.test.js` (`_site/` CSP + asset verification), bumped version to `1.1.1` (`package.json`, `package-lock.json`), and published GitHub Release `v1.1.1` (`Kelo-1-World-Setup-1.1.1.exe`, `Kelo-1-World-Portable-1.1.1.exe`, `.blockmap`, `latest.yml`).
  - **PR #77 (`feat/workshop-la-autonomy-desktop-polish`):** Added 4 `MAKER_KINDS`, 2 `MAKER_FAMILIES`, 3 `FOOD_RECIPES`, and 3 `WORKSHOP_SUPPLIES` (`js/shopmaker.js`, `js/machines.js`, `tests/workshop.test.js`); made LA Pier stalls interactive + added 2 coastal wearables (`js/lacoast.js`); added `workshop_craft_day` & `coastal_unwind` goals (`js/goaltemplates.js`), mood-modulated voice rate/pitch (`js/voice.js`, `tests/voice.test.js`), and enriched `bodySymptoms()` (`js/needs.js`); added Electron `Tray` (`desktop/main.js`) and `#fpsCapSelect` (`index.html`, `js/perf.js`, `js/main.js`).
  - **PR #78 (`perf/migrate-remaining-intervals`):** Migrated remaining 30 world, LA, workshop, gameplay, and UI modules' permanent repeating `setInterval` timers onto `perfEvery(...)` (with `setInterval` fallbacks).
  - **PR #79 (`fix/audit-workshop-graphics-ik-la-bugs`):** Resolved full 7-part audit across Workshop integration/supplies/agenda/outcomes, 3D multi-floor pathing/hover/animations/VFX, Kelo IK/lighting/realism/weather/seasons/SSR disposal, and LA traffic signals/ocean PBR/crowd spatial grid/dreams-goals integration.
  - **PRs #81–#84 (`feat/escooter-house-dock-vehicle-realism`, `feat/vehicle-gait-exhaust-lights-ui`, `feat/vehicle-env-interaction`, `fix/scooter-always-known`):** Added Kelo's always-known rechargeable stand-up e-scooter (`electricScooterModel`, `scoot` IK pose, `js/escooter.js` outdoor house dock + cable/LED charging, `tests/escooter.test.js`), fixed vehicle bob/pitch rider-sync & `dt`/`acc` spikes, added `vehicleTerrainFactor` road/off-road/slope/shoreline physics (`tests/vehicle-env.test.js`), diesel exhaust, night headlight pools, bow spray, and battery UI.
  - **PRs #85–#89 (`fix/menu-cards-postoffice-orders`, `feat/machine-env-immediate-realism`, `ui/modernize-explore-bar`, `fix/workshop-entry-door-routing`, `fix/console-errors-audiocontext-form`):** Hardened full-mailbox request preservation & menu card cache (`tests/postoffice-cards.test.js`), added immediate moldboard/blade/bucket/tailgate soil VFX & faster live terrain/windrow updates (`js/grading.js`, `js/earthworks.js`), modernized `#exploreBar` and removed `#btnJumpKelo` (`index.html`, `css/style.css`, `js/followcam.js`), fixed Workshop/hangar door entry routing (`js/workshopbuilding.js`, `js/machines.js`, `js/assembly.js`), fixed `wsSetOpacity` `TypeError`, gated `AudioContext` on user gesture (`js/pastimes.js`), and wrapped `#aiConfigModal` in `<form>`.
  - **PR #90 (`perf/boot-idle-hmi-towers`) & Release `v1.1.2`:** Deferred heavy `initAggregatePlant3D` & `mining.js` dig restore via `requestIdleCallback`, added pulsing `MM_TOWERS` & dynamic `mmTickHmi` canvas screens (`js/machinemodels.js`), synced Claude handoff docs, and bumped/tagged `v1.1.2` for Windows desktop auto-updater (`latest.yml`, `.blockmap`, `.exe`) + `_site/content-manifest.json`.
- **Remaining open (infra/QA/next ideas):**
  - Live `callClaudeJSON` check and GPU-runner 7-scenario QA regressions.
  - Optional further code-splitting of large Valley subsystems (`farm2*`, `heavykit`/`heavymodels`, `roadworks`/`quarry`) to shrink initial `js/kelo.<hash>.js` bundle on mobile.

## Owner Roadmap Backlog (2026-12-04) — COMPLETED
- [x] **Vehicle cab accuracy and interaction improvement** (`js/cabs.js`, `js/cabdetail.js`, `js/eyecam.js`, `js/kelo-ik.js`, `js/roadworks.js`)
- [x] **Vehicle parking rules and location** (`js/machinepark.js`, `js/driving.js`, `js/vehicles.js`, `js/manoeuvre.js`)
- [x] **Better roads, with street lights when it's dark** (`js/roads.js`, `js/roadworks.js`, `js/materials.js`, `js/scene.js`, `js/lacity.js`)
- [x] **Better painting and row boat interaction** (`js/paintstudio.js`, `js/gearmodels.js`, `js/vehicles.js`, `js/kelo-clips.js`, `js/kelo-ik.js`)
- [x] **More building capabilities** (`js/assembly.js`, `js/bom.js`, `js/buildmodels.js`, `js/projects.js`, `index.html`)
- [x] **The ability to talk if sound is turned on** (`js/voice.js`, `js/pastimes.js`, `js/talk.js`, `js/agent.js`, `js/humanize.js`, `js/main.js`, `index.html`)
- [x] **Fix his self-coded bot friend and dog to current standards** (`js/companions.js`, `js/lighting.js`, `js/main.js`, `index.html`)
- [x] **Check current self-code logic and implementation** (`js/upgrades.js`, `js/agent.js`, `js/town.js`)

## Batch 4 Parallel Features (2026-12-05) — COMPLETED
- [x] **Automated Node test suite (`npm test`)** (`tests/*.test.js`, `tests/harness.js`, `package.json` — 39/39 passing across 7 suites)
- [x] **Virtual orders board (no NPCs)** (`js/orders.js`, `js/agent.js`, `js/main.js`, `js/brainrank.js`, `index.html`)
- [x] **Contextual world SFX** (`js/worldsfx.js`, `index.html` — WebAudio via `pastimeAudioCtx()`, mute & TTS-ducking aware)
- [x] **HUD Jump to Kelo / Active Job + Follow-Cam** (`js/followcam.js`, `js/explore.js`, `js/agent.js`, `css/style.css`, `index.html`)
- [x] **Site interiors & batch plant polish** (`js/plantsite.js`, `js/farm2models.js`, `js/quarry.js`)
- [x] **LA districts visual & night-lighting polish** (`js/lashops.js`, `js/lacity.js`, `js/lahollywood.js`, `js/ladowntown.js`, `js/lacoast.js`, `js/lamotors.js`, `js/lastudio.js`, `js/lamap.js`, `js/latrain.js`, `js/latraffic.js`)
- [x] **Companion free-roam & helper/alert routines** (`js/companions.js`, `js/postoffice.js`, `js/agent.js`, `js/talk.js`)

## API-backed inner life and character development (branch `agent/inner-life`) — MERGED (PR #5) & CHROME-TESTED
- Owner requirement (2026-12-03): build Kelo's persistent identity, emotional model, personality development, relationships, autobiographical memory, self-reflection, motivation and Brain dashboard; **leave the offline/procedural brain as-is**.
- Built on the branch: `js/innerlife.js` (persistent identity/values, traits with slow capped drift, emotional appraisal and recovery, drives, bounded episodes/milestones, relationships, self-narrative, self-model strengths/growth areas, reflection, prompt context and Brain dashboard); loaded after `memory.js` in `index.html`.
- Integrated API path: `callLLMJSON` appends inner-life context only when a provider key exists and offline mode is not selected; provider success sets a session flag. `generateLLMDecision` marks API-backed decisions, asks for a strictly bounded `innerLifeUpdate`, and `applyDecision` applies it only when marked. `recordVisitorMemory` updates relationships. `outcomes.js` contributes real success/failure events.
- Offline guarantee: `js/procbrain.js` is untouched. No-key/failed-provider/explicit-offline paths do not apply inner-life updates; shared hooks return without changing model state. No new action authority is granted to the model.
Added `state.innerLife: null` to the initial state schema in `js/agent.js` so `loadPersistentBrainState()` recognizes and restores the field before `innerlife.js` is loaded. A focused simulation of the loader's own-property/type gate restored an existing inner-life object successfully. Open: verify this in the running browser and exercise backup export/import end to end; browser test with mocked Gemini and Claude, including provider failure and explicit offline mode; inspect Brain dashboard on desktop/phone; run reload, chat, water, gear, haul, skills and printshop regressions; update screenshots/report before marking complete. Source-level validation completed 2026-12-03: `new Function` syntax parsing passed for all six checked JS files; `procbrain.js` fetched from `main` and branch is byte-for-byte identical. Isolated inner-life behavior tests passed no-API no-op, API state update, exact trait cap (0.25), exact drive cap (1.5), relationship creation, explicit offline no-op, dashboard output, and JSON serialization round-trip. Additional source-level verification on 2026-12-03: current branch `agent/inner-life` files `js/agent.js`, `js/innerlife.js`, and `js/procbrain.js` parse successfully in V8; script order is `braincharter.js` → `agent.js` → `memory.js` → `innerlife.js` → `outcomes.js` → `procbrain.js` → `menuui.js`; `js/procbrain.js` remains byte-for-byte identical to `main`. A fresh isolated harness reran no-API no-op, API update, trait cap (0.25), drive caps (1.5), emotion bounds, visitor relationship creation, bounded episode/milestone storage, API context/dashboard rendering, and explicit offline suppression; all passed. Source inspection confirms the main save snapshot includes `state.innerLife` and the loader restores it only for declared own state fields. Full app builds, real provider/browser tests, browser backup round-trip, responsive screenshots and gameplay regressions remain unverified because this environment has no checkout and GitHub DNS resolution fails; no CI runs exist for the PR head. Keep the branch isolated and do not merge without owner authorization.


Owner's rule: never drop a task. Every time work restarts (new session, a usage-limit reset or a container restart), read this file first.
Update it just before stopping, and whenever a task starts, finishes or changes.

Each helper agent works in its own git worktree at `/home/user/wt/<name>` on branch `agent/<name>`.
- Its unfinished work is committed there as "WIP" snapshots.
- If the worktree is gone, the branch may still exist locally; otherwise redo the task from this description.
- Merge each branch into `main`, run the regression tests (reload, chat, water, gear, haul, skills, printshop), look at the screenshots, then push.

## Vehicles 2: modern heavy machines (branch `agent/vehicles2`, results on `qa-results-vehicles2`) — STEP 1 (look) done, waiting for the owner
- Owner: vehicle graphics "very sloppy, looks like a game from 2009". Step 1: modern models of the grader, bulldozer, excavator and dump truck (outside + cab), before/after shots and draw calls; STOP for approval. Step 2 (after approval): dozer cuts/fills and pushes a berm, excavator digs ditches and loads the truck, truck dumps a pile (all through state.worldEdits), their cab specs, and REVIEW.md High #1 (road jobs never find a route: trees).
- Built: js/heavykit.js (metres x HV_U 1.6; rounded boxes, bevelled extrusions, lathe tyres with lugs, track chains round sprocket/idlers, rams that follow their parts, PBR paint with clear coat + shader dirt/edge wear, decal atlas, per-material merging), js/heavymodels.js (KD5 dozer, KG140 grader with userData.front, KX308 excavator with house/boom/stick/bucket, KT12 tandem dump truck with bed/loadMesh); they replace rwDozerModel/rwGraderModel/excavatorModel/dumpTruckModel. grading.js uses userData.front; vehicles.js skips noSteer wheels; cabs.js rounded dash, 3-spoke wheel.
- Step 1b (owner: "More cab detail and realism"): js/cabdetail.js (dashboard, switch panel + warning lamps, colour display pages, grips/boots, 3 pedals, stalks, belt, extinguisher etc., dusty glass, live driver's mirror). Shots on qa-results-vehicles2 shots/cabs. Waiting for the owner to approve the cabs before step 2.
- STEP 2 (owner approved the cabs; in progress): driving rules first (js/driving.js: route planner off steep ground/lake widened by the machine's width, roads first, parked machines solid, waits when blocked, turnarounds at a wide spot with short forward/back legs, waits for the town car/people), js/earthworks.js (saved cut/fill layer: dozer strips into a berm, excavator dig cycle digs ditches and loads the truck, truck tips into a pile), js/blasting.js (dynamite supply, safe blast procedure, rock removed + rubble, saved 'blast' edits; road lines may pass trees (felled) and short rock (blasted) = REVIEW High #1), js/boarding.js (doors open/shut on enter/exit, boarding spot clear of the machine). Owner also asked: Kelo interacts flawlessly; qa interact.js checks enter/drive/exit per machine + a blast. Still to do: roads/turnaround pads/parking bays for real-size machines, all other vehicles, other jobs reaching sites by road.
- Parking (done): js/machinepark.js Machine Park bays for the heavy machines (north yard), truck alone in a wide valley bay (option b: the yard is not levelled; it only falls 0.5 units to the helipad, so levelling gained no room and the helipad is untouched), js/manoeuvre.js hybrid-A* bay entry/exit and turns; on foot a parked machine is its body box + the raised bucket (the boom at rest, 3.09 units up, is walked under). interact.js passes for all 4 and the regression harness is clean (614278f). Next: road links/turnaround pads, review shots, blast dust look, library evaluation, other vehicles. Excavator cab sits in the house but Kelo/cab controls do not swing with it yet.

- QUEUED (owner, 2026-12-01, in this order after road links/turn pads):
  1. Aircraft BUG first: the airplane flies through the shop; he always flies the same course. Fix collisions, then free flight anywhere (3D route planner above terrain/obstacles, never into water, per-aircraft turn/bank/climb, wind; balloon drifts and steers by height), landing only on valid clear spots with go-around (plane: runway approach/flare/rollout/taxi; helicopter: helipad or checked flat clear spot; balloon: open field), cockpit/basket instruments + hands, preflight, fuel, wear/maintenance/breakdown = precautionary landing. Test per aircraft (random destinations; min clearance, water contact, landing validity) + old course through the shop gone; 2x shots.
  2. Maintenance: per-vehicle hours/km, oil life, oil/air filter, hydraulic fluid, tyres/tracks, brakes, battery; wear with use; dash lamp + service page; faults from wear. Parts ordered at the Post Office, parcel collected and carried to the workshop (no parts = no repair). Drive into the workshop/onto the lift without clipping (small vehicles on the lift pads; heavy machines to a service bay/pad: check door and lift size/weight). Visible repair steps (oil change in full: drain pan, plug, oil stream, filter, gasket, refill, dipstick, leak check, reset, waste drum; tyre, air filter, hose, battery). Neglect: lamp, then limp mode, then breakdown where it stands (saved); towing it in (tow truck/pickup, lowboy/heavy tow or a second machine with chain/bar), hook-up with his hands, towing on roads with the driving rules, unhook, repair, drive again. Service test (one lift vehicle + one heavy machine, order to finished; one breakdown + tow); 2x shots.
  2b. Plant access (owner: "concrete and asphalt plant properly sized ... machines like the concrete truck can access the plant properly, not tight or through the plant"): the look session rebuilds both plants with drive-under load bays, in/out lanes, queue lane and weighbridge in the shared site data on agent/map2026. Mine, once that lands: mixer, dump and paver supply trucks use those lanes with the planner (footprint + turning circle, no reversing through the plant, never through legs/conveyors/silos), stop exactly under the load point, load visibly (drum/chute; hot mix into the box), leave by the exit lane; a plant-access test (N trips per plant: min clearance to plant structures, collisions, stop position). Meanwhile: note in the report whether today's plant access is broken.
  3. Then the library/asset pass (CC0 textures and Kenney kits on assets/cc0-textures, take files from that branch).
## Vehicles that really work, pilot: cabs + motor grader (branch `agent/vehicles`, results on `qa-results-vehicles`) — PHASE 1 DONE, waiting for the owner (not merged to main)
- Owner's ask: thorough review of what is missing/broken; machines more complicated: through Kelo's eyes he steers and works the right levers/buttons with live screens and dials; vehicles really do their function (grader pushes dirt and changes the ground); then the same for all vehicles. Owner chose PILOT FIRST (grader), then roll out.
- Built: js/cabs.js (cab per vehicle kind from CAB_SPECS: wheel/bars/stick, levers tied to machine values, pedals, CanvasTexture screen, analog dials; hands go to the control that moves; built lazily when riding or the camera is near), js/grading.js (moldboard lift/angle/tilt/bank, articulation, dirt roll on the blade; road grading = 2 passes: cut to a straight grade + windrow, then spread + 4% crown; stored on the road edit `e.grade`, applied in groundAboveNatural via gradeRaiseAt). roadRibbon has 5 points across on graded roads. Eye cam tips down 0.3 in a cab.
- Fixed: new device wiped its first session on the 2nd load (fresh-start stamp, js/agent.js); ambience parked-car obstacles never removed.
- Verified (REPORT.md): real grading step, ground before/after numbers, crown, windrow, reload, old save from main, harness reload/ui/chat/vehicle/haul/basement clean, build passes; screenshots at 2x.
- Also fixed: soil-textured road stages were near-white (rwMat).
- Open (REVIEW.md): road jobs almost never find a route (trees); dozer/rollers/paver/excavator ditching don't animate or change anything; farm machines lack hitch/PTO/header parts; rollout of real function to all kinds.

## Loading and Windows updates (branch `agent/loading`; PR #3 merged to main; results qa-results-look2026 loading/ and desktop-updates/) — VALIDATION FOLLOW-UP IN PROGRESS
- Baseline (task 10): loading/BASELINE.md. Done on the branch: sky photo for the hour first, compileAsync warm-up, service worker (web, https only; second visit 37 kB, offline works).
- Lazy valley build: prototype drafted (73a7584), then reverted (88232df). Decision: revisit lazy valley construction first, after Windows validation, before broad code splitting. The baseline points to terrain/meadow build work as the likely first-frame cost; the scan found only ~80 KB of relatively safe split candidates and broad splits risk the existing load-time side effects/global dependencies. Re-measure on current main and account for Map 2026 plus farm/quarry terrain edits before implementing.
- Windows updates (owner): game updates from the website (desktop/content.js, _site/content-manifest.json with sha256 and minShell; file:// origin kept, verified in Electron 44), app updates with electron-updater 6.8.11 (desktop/shell-updater.js, GitHub provider, NSIS; portable gets the download page), Settings version line and Check for updates (js/desktopupdate.js), app 1.1.0, desktop.yml uploads latest.yml and the blockmap. Verified in Electron 44: download of changed files, restart on the new build with an old save, bad hash rejected, offline, needs-newer-app. Packaged Windows run #46930284118 (commit 6ac0be6) failed in Printshop. Follow-up run #46930332714 (source 9c65c30, before the Printshop fix) completed green but its log had only one listing after `tendShop()` reported true, so it was a false-positive. Fixed `js/shopkeeping.js` to return the listing promise (commit cda927e) and QA harness Printshop to await both listing operations and assert two listings (QA commit f3d67e5). Run #46938576885 attempt 1 completed green on cda927e: install-over-1.0.0 preserved memory; packaged shell updater installed 1.1.1 from loopback; failed-content fallback/retry suppression passed; reload, chat, water, gear, haul and Printshop completed; Printshop log now confirms two listings, sale state and STL download, and its site screenshot shows the two products. However, inspection found the skills scenario did not actually award the flying-helicopter skill (`done: false`); its harness left `state.isCollectingMail` paused and did not assert skill completion. Fixed QA harness on `qa-tools` in commit 6b077fa to release the pause, require riding to start, and fail unless the skill is awarded. Reran Windows job 143860923929 (run #46938576885, attempt 2) against QA commit 6b077fa. Attempt 2 completed with failure: upgrade/updater/fallback and reload/chat/water/gear/haul passed, but the stricter skills assertion failed because Kelo never entered `state.riding`; the log's response line was only `Flying the helicopter`, and the run stopped before Printshop. The attempt-2 artifact 15669032027 confirms the packaged checks and first five regressions; `skills.log` contains no skill award or practice screenshot. Updated `qa-tools/qa/harness.js` in commit da76428 to clear the sleeping flag, wait for the practice activity (`state.isPracticing`) rather than requiring immediate vehicle boarding, and emit state/vehicle/know-how diagnostics if it does not start. Reran the same job for attempt 3. Job ID 144333412149 remains in progress. Historical 1.0.0 build, current 1.1.0 build, temporary 1.1.1 feed, and packaged upgrade/updater/fallback step all completed successfully; required game regressions step is in progress. No attempt-3 artifact exists yet. Job-log download currently returns BlobNotFound while the job is running. Open: inspect attempt-3 logs and artifact; confirm skills is genuinely awarded and Printshop runs before calling the suite complete. Never push tags or create releases.


**Attempt 3 result (2026-12-03):** Windows run [#46938576885](https://github.com/jeremiahaguirre/Kelo-bot-1/actions/runs/46938576885), job [144333412149](https://github.com/jeremiahaguirre/Kelo-bot-1/actions/runs/46938576885) completed **failure**; artifact [15745690593](https://github.com/jeremiahaguirre/Kelo-bot-1/actions/runs/46938576885/artifacts/15745690593) was downloaded and inspected. The 1.0.0→1.1.0 upgrade preserved the memory marker; the packaged loopback updater installed 1.1.1; broken-content fallback and retry suppression passed. Reload, chat, water, gear, and haul passed with page errors: none. Skills failed before Printshop: after the request, Kelo said he would practise, but the harness diagnostic was busy:true, practicing:false, sleeping:false, riding:null, with helicopter fuel 100 and know-how 1. The exception was “Kelo-1 did not start the requested helicopter practice.” This is now a reproducible blocked/busy-state issue, but the log alone does not establish whether the production activity scheduler or QA scenario timing is responsible. Printshop was not run in attempt 3. Screenshots inspected: packaged 1.1.1 renders the game world; haul-after shows the truck at the Disposal Pit. The artifact has no skills screenshot and no Printshop logs/screenshots. Nonfatal resource 404 console messages recur in the scenarios even though each completed scenario reports page errors: none; their source remains unresolved. Next: inspect the skills request/activity scheduling path and make the test wait for legitimate availability or fix the production blocker; retain strict assertions for actual practice and skill award, then rerun all seven regressions and inspect the new artifact. Keep PR #4 draft. Never push tags or create releases.
- growth.json notice for old builds: dream.mjs pins desktopUpdateNotice entries, current code skips them; text sent to the coordinator for the owner (goes out only after the v1.1.0 release). Never push tags or create releases.

## Visual 2026 follow-up (branch `agent/visual2026`, draft PR #2; report qa-results-look2026 visual2026/REPORT.md) — LIVE ON MAIN (5a24fee)
- Owner (via parent, after Map 2026 went live): thinner haze, real detail on the North Yard hangar and garage hall, life on the meadows, cheap follow-ups; before/after shots; then the loading work.
- Done: crisp day haze (edge fades by itself, shafts only with a low sun); North Yard in the Workshop's look plus painted far stand-ins; js/meadowlife.js (flower patches in the ground colours, shrubs and rocks by cell, two pastures, two footpaths); one-way plant loop in his driving (plantLoopWaypoints + one hook in driveVehicle), batch stair tower out of the load lane, north-yard worn ground feathered, seam guard second ring.
- Verified: 6 regressions, old saves early/mid/late, build (2cfe055, latest main merged); loop drive twice; perf Low under main everywhere, Medium shore +6%.
- Open: farm fields' soil looks streaky under the terrain shader (colour tweaks had no effect, reverted); path grid still the old core (plants off-grid); real GPU/phones/Windows untested.

## Map 2026 (branch `agent/map2026`, based on main e673bba; results on `qa-results-look2026` map2026/) — GO 2026-12-01, IN PROGRESS
- Owner decisions: runway extends into the foothills (built as an 800 m field, 720 m strip); keep/reset list as in PLAN.md (staged road jobs + runway/taxiway keep their stage, free-form landscaping resets); build-stage table accepted; early/mid/late migration test.
- Built (pushed WIP): js/sitedata.js (SITE: every site, pad, road, rail corridor, Trade Counter plot, siteMapForAI), js/siteterrain.js (open valley, 1:7 foothills, low runway gap, portal hill, pads, colours, meadow tree clumps, cloud wrap), js/sitemigrate.js (one-time, stamp kelo1_map2026_v1 + state.siteVersion), js/plantsite.js (real-size batch and asphalt plants, one-way truck loop, weighbridge, washout, office; one solids list -> models, stand-ins, obstacles, map), js/quarry.js (state.quarry, staged plan, drill/blast/load/haul/crush shifts, stockpiles, feeds plants, sales, benches), js/railway.js (rails, cutting, portal, North Yard + Valley stations, crossings, Trade Counter building: ONLY with state.unlockedFeatures.laExpansion; hooks railHomeStationInfo, railLinePoints, tradeCounterSpot, laHomeStationSpot, laTunnelPortalSpot; crossings follow laTrainOnLine; quarry pauses on laIsAway). Valley mesh, forests, haze, clouds, Map tab whole-valley sheet, balloon field, farm sites, paths across the valley, AI map text.
- Verified: migration early/mid/late (runway unbuilt/half/finished, farm 0/1/2) kept, landscaping reset, trucks moved, second load no re-run, no page errors; quarry end to end (2 shifts, 800 t: 140 t to plants, 160 t sold $3,600, 500 t stock); build:site passes; regressions reload + ui pass (others running); boot shots, no page errors.
- Open: rail off/on + early/late + quarry renders (running), perf numbers (queued), remaining regressions, helipad (AIR_SLOTS left for the vehicles session), WORLD_* bounds still the old core (off-grid straight paths), real GPU/phone untested.
- LA: built by another machine (agent/la). I keep the home side (railway.js). Owner LA sheets: design/map-plan docs/design/la/.

## Look 2026 (branch `agent/look2026`, results on `qa-results-look2026`) — STEP 1 showcase, waiting for the owner's go-ahead
- Owner: "vehicle graphics ... very sloppy, looks like a game from 2009", "use any open source repos or dependencies", "for the entire game". Vehicles are on another machine (`agent/vehicles2`); this branch is everything else (light, post, sky, terrain, water, foliage, rocks, buildings/props, interiors, Kelo-1's look; not UI).
- Step 1 DONE (qa-results-look2026/look2026/REPORT.md, 9ba6eea): regressions reload ui chat vehicle haul basement clean, old save loads, build passes. Owner to approve before step 2 (plan in the report).
- Step 1 scope was: 5 views (street, meadow, shore, Workshop interior, golden hour) on High and Medium, before/after at DSF 2, plan with costs. Then STOP until the owner approves; step 2 rolls it out game-wide.
- STEP 2 approved (owner via parent, 2026-12-01). Done on the branch: water reflections (Medium/High), cliff/ground relief maps (generated, original), fir needle cards, long terrain shadows, window glow at dusk + night grade, Kelo-1 sky rim, townspeople builds, weathered walls, Storehouse realism (racking, labels, floor lines, roller drum, LED lights, pallets), item surface wear + locked explosives box for dynamite. Progress 1 shots: qa-results-look2026 step2-progress1.
- Owner's later asks (via parent): storehouse + all building realism; storehouse ITEMS realism (tools, belongings, toys, kit, machines, wreck pieces, dynamite box; close-ups of a tool shelf, a belongings shelf, a big item); "Kelo interacts with everything flawlessly": automated check qa/interact.js (put away, take down, hold, put back, NetNode and cafe visits; reports floating items, walking through walls, shelf overlaps/floating) + 3 frames of pick-up and put-away. Don't move the storehouse footprint or roads (vehicles session adds parking/roads there).
- DONE 2026-12-01: final QA on qa-results-look2026 (1ee3dc7) look2026/step2-final/REPORT.md: regressions clean, build passes, old saves (general + 11 stored items) load with the new look, interaction check: no wall clipping, no shelf overlap; open: carried item gap while putting away two things in one trip, real GPU/phones untested. Waiting for the owner; nothing merged to main.
- Built so far: N8AO ambient occlusion (vendored into three-global.js), sun in-scatter from depth, sky-dome clouds (Medium/High), leaf-card tree crowns with canopy light, curved grass blades, rounded townspeople, calmer far terrain grain, softer near bump, richer grade.
- Blocked hosts (proxy 403): ambientcg.com, dl.polyhaven.org, api.polyhaven.com. npm and raw.githubusercontent.com work.

## Owner's fresh start and menu reset (2026-11-17 / 2026-11-30): merged to main
- One-time fresh start (2039156): js/agent.js freshWorldOnce, stamp key kelo1_fresh_world_2026_11_17. On each device's next load it empties the Museum (inventedCreations, murals), the Storehouse shelves (shelf items only; vehicles, set-up machines and weld-studio kit stay) and the map (worldEdits, roads, fills, digs, plantings, builds, upgrades, concrete, farm incl. stage 2), and drops farm/build agenda tasks and farm goals. Diary, memories, skills, know-how, vehicles, skins, settings and keys stay. Verified incl. a real tree/hill/road and once-only.
- Menu reset (055a042): Menu > World > "Start the world over…" opens a warning ("You will lose this progress…", Keep everything is the default) and runs the same freshWorldReset, saves and reloads. Verified: cancel keeps all; confirm empties Museum/shelves/map and keeps diary and vehicles.

## Three.js r187 with the graphics pass (2026-11-30, 5aac54a): merged to main
- look.js ported to r187: final pass tone maps (r187 only tone maps to the screen), bloom uses the HDR threshold from KELO_LIGHTING, mist patch works with vFogDepth, 4x MSAA target, sky/haze refreshed after a level change. scatter.js: contact shadows use premultipliedAlpha (r187 multiply blending), InstancedMesh culling spheres set on the mesh; same for townspeople (ambience.js). surfacedetail.js normal maps are NoColorSpace.
- Verified: noon and night views on Medium/High within a few % of r128 (pictures sent to owner), mist on, no page errors or THREE warnings; brain.js 122/122, built site reload/chat, regressions clean.
- Not verified: Windows app (owner to run `npm start` once; r187 needs WebGL2), phones, real GPU.

## Farm stage 2: orchard, vegetables, livestock, hay and feed (branch `agent/farm2`, results on `qa-results-farm2`) — DONE, merged to main (2026-11-30, edf7c5d)
- Owner's ask (via the parent session): stage 2 of the big mechanized farm in the same style and systems: orchard and vegetables (stand and website), livestock (dairy, beef, hens; pasture, stalls, water, feeding, health, births, milk/eggs/beef; animals move and graze, instanced), hay and feed (cut, ted, rake, round/square bale, haul, stack; feed mixed from his own grain and hay; feed stock drives decisions). Laptops first, heavy effects behind Low/Medium/High.
- Built: js/farmlife.js, js/farm2models.js, js/farm2.js (plan "Grow a mixed farm", 17 steps), js/farm2year.js (yearly task, he picks the most urgent chore), js/farm2view.js; registries at the end of js/farmdata.js. Stage-1 fixes: diesel deadlock in `farmVehicleBlock`.
- Verified (REPORT.md on qa-results-farm2): plan end to end; 1.5 years of chores (hay x5 cuts, all four plots, calving, health, milk, eggs, feed budgets, sales, year rollover); orchard prune/cherries/apples in year 5; hens on bought ration after a winter that starved them (bug fixed); stage-1 qa/farm cycle passes on the branch; pre-farm and real stage-1 saves load; harness reload/ui/chat/vehicle/haul/basement clean; build passes; draw calls measured.
- Open: real GPU/laptop/phone untested; beef-steer path and orchard spray not reached in a run; many small supply lists over years; produce surplus spoils; see REPORT.md.

## Farm stage 1: land, buildings, grain (branch `agent/farm`, results on `qa-results-farm`) — DONE, merged to main (2026-11-17)
- Owner's ask: a big mechanized farm from scratch (land, buildings, machines, grain), designed for stage 2 (orchard, vegetables, livestock, hay, feed) on another machine.
- Built: js/farmdata.js (registries + `state.farm` + crop sim), js/farmland.js (site, grading, ditches, lane, fence, paths), js/farmmodels.js (models, instanced crops), js/farm.js (agenda goal "Build the farm", lists, buildings, field work, harvest, dryer, sales, flour, diary, Brain-tab Farm panel).
- Verified: whole cycle in fast time (build, plough to harvest, dry, bins, flour, website, truck sale), old save loads, goals API, regressions reload/ui/chat/vehicle/haul/basement clean, build passes, draw calls measured. See REPORT.md and shots/ on qa-results-farm.
- Open: real GPU/phone untested; big tractor not exercised; lane not in KELO_ROADS; stand sign text; minimap pins; stage 2 (orchard, livestock, hay).
## Graphics "richer stylized" pass (branch `agent/graphics`, QA on `qa-results-graphics`): merged to main
- Owner: the game "still looks too raw", "bring it to life", richer stylized look, laptops first, every effect behind a quality setting.
- New files: js/look.js (LOOK config: light, shadows, mist, grading, bloom, shafts, cloud shadows, ground; Low/Medium/High + first-run benchmark), js/scatter.js (trees joined per material with GPU sway and variety, grass + flowers, instanced valley flowers, contact shadows), js/ambience.js (air motes, chimney smoke, roof flags, townspeople, passing/parked cars, lamplight pools), js/surfacedetail.js (normal maps from the procedural finish textures).
- Done: before/after shots and measurements (draw calls -9/-10/-12% over 8 views on Low/Medium/High), regressions reload ui chat vehicle haul basement clean, navtest identical to main. Report: qa-results-graphics/graphics/REPORT.md.
- Open: frame rate on a real laptop GPU not measured (container has no GPU; the first-run benchmark picks the level on the device); height-fog patch must be redone in the Three.js upgrade (vFogDepth).

## Build step for laptop speed (branch `agent/buildstep`, results on `qa-results-buildstep`), DONE, live on main (fa95c3f)
- Owner approved a small build step. `npm run build:site` makes `_site/` (one minified hashed game script + source map, compiled Tailwind, local icons/fonts, HDR skies 512x256); the repo root stays the plain-files dev mode. Phone build (`build:web`) bundles too; Windows app packs `_site/`; `.github/workflows/pages.yml` publishes Pages once Settings -> Pages -> Source is "GitHub Actions". Guide: docs/BUILD.md.
- Leave three.js loading to `agent/threejs` (head scripts untouched). Models already webp + quantized; Draco/meshopt need WebAssembly, blocked by the strict CSP.
- Measured (2x CPU, 40 Mbit/s, software GL): world ready 8.2 s -> 3.5 s, DOMContentLoaded 5.0 -> 1.0 s, 7.5 -> 3.6 MB, 140 -> 34 requests. Regressions reload/ui/chat/vehicle/haul/basement pass built and dev. REPORT.md on qa-results-buildstep.
- Open: owner switches Pages source to GitHub Actions after merge; 3 of 10 built loads had a slow first frame in the software-GL container (WebGL context/shader compile), unverified on a real GPU; Windows installer and phones not run here.

## Brain 2 (branch `agent/brain2`, results on `qa-results-brain2`): merged to main (owner said merge)
- Owner's four items: (1) relevance-ranked decision context within a token budget (js/brainrank.js), (2) long goals goal -> stages -> tasks with blockers, reload resume, `registerGoalTemplate` API for agent/farm (js/goals.js, js/goaltemplates.js, GOALS.md), (3) learning from results (js/outcomes.js: lessons, no same failing plan, retry differently, learns when things work, which fix works, likes/dislikes; diary lines), (4) better no-key brain (js/procbrain.js).
- Owner added: "make him super adaptable through real learning" (context-aware outcome stats, decay, exploration, learned fixes, favourites).
- Tests: qa/brain2.js (memory/goals/learn/nokey/reload), qa/soak.js (2 game days, KEY=0/1, seeded), qa/brain.js, harness regressions. Numbers in REPORT.md on qa-results-brain2.

## North yard fixes (owner's annotated screenshot, 2026-11-12): branch agent/northyard, merged to main
- Arrow 1 (drive through the range), arrow 2 (land inside the buildings), arrow 3 (road between the hall and the hangar): fixed (far lands sunk under the finer meshes; paved Pass Road, Yard Street, Hangar Lane, North Apron). Report: qa-results-northyard/REPORT.md.

## Reference-photo paintings (branch `agent/refpaint`, merged; QA on `qa-results-refpaint`)

## Reference-photo paintings (merged to `main`; QA on `qa-results-refpaint`)
- Owner: "Enable Kelo on Netnode to search DuckDuckGo for live reference images rather than using pre-programmed paintings. Kelo should be able to paint directly from a single search result or creatively combine two different search results into one original painting."
- Status: built and tested with stubbed network (scenario `refpaint` in qa/harness.js, plus qa/imagesearch-test.js). Merged and live.
- Scope added by the owner (via the parent session): all photo sources, the NetNode photo-browsing pastime with a favourites board, and the legal rules (licence gate, risk check, measured originality, credits, website gate, Licences and credits page). Built and tested with stubs.
- Open: live DuckDuckGo/Commons calls were never reachable from the test container (proxy blocks them), so the real endpoints are untested; the phone apps' CapacitorHttp path is untested; see REPORT.md on qa-results-refpaint.
## Done and merged: skins (branch `agent/skins`, results on `qa-results-skins`)
- Ten skins (Classic; Explorer, Twirl, Kitbot, Marshmallow, Spark after the owner's pictures; legendary Ember, Aegis, Nebula, Clockwork), owner approved all ten, Kitbot as is. state.skins, in-place equip, World tab Skins UI, mock payments behind KELO_DEV_UNLOCK. origin/main (with the pick-up/put-down hand-off) merged 2026-11-13.
- Tests on the merged code: `skins` scenario 54/54; animation check 10/10 (every skin identical to Classic on all 9475 frames x 42 joint channels, carried items identical); reload/ui/chat/vehicle/haul no page errors; perf max +3.8% draw calls. Open items are listed in qa-results-skins/REPORT.md (real payments, rigid parts through seats, eye-camera height on big heads).

## Done and pushed to main (2026-11-04)
- Task 1 Paintings, task 2 Accurate welding + work bench, task 3 Humanize/eye cam/fluid motion, task 4 Garden, task 6 Code anything + self-upgrades, task 10 phase 1 audit (plan in .claude/review.md).
- Task 11 Talk tab (pushed).
- Task 9 Smarter vehicles (pushed 2026-11-05).
- Task 7 Workshop (pushed 2026-11-05): floors 1 to 3, hangar, north wing, forklift and three-stop elevator. The bigger garage hall and two full-size build bays move to 7b.
- Task 8 Concrete and asphalt plant (pushed 2026-11-05): on `KELO_ADDED_LAND` beside the workshop. Smooth paved road (fixed in landscape.js roadMesh), pale cured concrete.
- Task 5 Build anything (pushed 2026-11-05): BOMs down to the screw, list cards, builds in hangar bays 1 and 2, and the plane flies after training. Name clashes fixed at merge (buildSiteToWorld, buildGuitarModel).
- Plant moved EAST of the workshop (pushed 2026-11-05): WORLD_MAX_X is now 86, `AGGREGATE_PLANT_SITE` x 62.5 to 81.5, and the old site is meadow.
- Task 12 play-through QA done: all 34 harness scenarios clean (landscape test updated for research-first).
- **Owner's order (2026-11-05):**
  1. Task 13 audit phase 2 (`.claude/review.md`) NOW.
  2. Then a full run-through of the game: Kelo-1, his tools, environment, machines and vehicles all work as intended. Fix what's found.
  3. Then 7b (runway field, map growth, bigger garage) and the quality upgrade.
  4. The workshop viewer (`agent/shopview`, paused WIP) is LAST.
- Pushed 2026-11-05:
  - Audit phase 2 (perf: JS 5.83 to 0.94 ms per frame).
  - Movement fixes: box obstacles, robust A*, stuck watch, balloon on open ground, plane circuit over max(ground, water), no digging in buildings, no floating trees.
  - Treehouse rope fix.
- **Run-through DONE and pushed (2026-11-09):** js/shopmaker.js adds the 6 owner build and supply rules, fixes the helicopter pad, glass containers, woodshop safety, and the notice back-off. Open: the weld studio and the concrete plant are not routable shops; "make me a sandwich" goes to shops, not food; the stool sits in the meadow, not at the fire ring. Then merge it, then **the quality upgrade (owner: before 7b)**, then 7b runway and map, then the shopview viewer last.
- **Part of the quality upgrade (owner, 2026-11-09, second pass): town building interiors he really uses.**
  - **NetNode Cyber Cafe:** he walks in through the door and sits at a computer while he searches or researches (all NetNode trips).
  - **Bean & Byte Cafe:** he goes in, sits down, orders, and eats or drinks there.
  - **Post Office:** he goes in and opens his own mailbox. Parcels and items still also show for the owner on the table outside, as now.
  - **Rules:** real interiors (counter, tables, chairs, computers, PO boxes), the existing door positions, cutaway or roof-hide when the camera is inside, box obstacles and A*-friendly interior walk paths, phone OK, no regressions.
- **Run-through spec (owner, 2026-11-05)** of Kelo-1, tools, environment, machines and vehicles. Fix what's found. Specific checks:
  - Every shop machine asks for its real supplies, waits, and uses them up.
  - Products land in his inventory as real items he can use for their real purpose.
  - When a build needs a part a machine can make, he makes it in the shop instead of asking.
  - Visitor asks are routed to the right machine or declined.
  - **Owner:** builds and machine jobs must NOT be limited to hard-coded lists. He also takes ideas from the real internet (his NetNode research, with or without an AI key, e.g. Wikipedia and the existing web search): reads about a real thing, works out which machine and materials it needs from what the article says and what his machines can do, then asks for supplies and builds it. Hard-coded plans stay as the fallback and the examples.
  - **Owner:** an internet-sourced build still goes through the parts-list flow (js/bom.js): he writes a real bill of materials (sub-assemblies, exact quantities and specs, fasteners, consumables, tools and machine time) and sends it to the owner as list cards in the Post tab (send all, send some, copy). He builds only with what arrives. Machine-made parts on the list are marked "I'll make this on the <machine>", and those machines' supplies go on the list too.
  - **Owner:** if the WHOLE thing can be made on one of his machines (a CNC router, mill or 3D printer job, e.g. a printed phone stand or a routed sign), there is no parts list to send. He only orders that machine's missing supplies (filament, resin, sheet stock, bar stock, bits, powder, gas, coolant and so on) through the Post Office like any other request, waits for them to arrive, then makes it. Supplies are always ordered and delivered through the Post Office, never assumed. The same goes for ANY of his shops and tools that can make the whole thing or a part: CNC, 3D printers, the electronics line, the glass studio, the woodshop, the garage, welding, the plant, etc. He uses the right one, orders only its missing supplies, and lists only what no shop of his can make.
  - **Owner:** things he builds or prints in the Workshop are real, usable items. A stool is something he sits on; a shelf holds things; a cup holds drinks, and so on. Anything practical goes to his **Storehouse** (with the item-use rules for what it is for), and he takes it out to use it. Only art or abstract pieces go to the **Museum**. **Not hard-coded:** what a thing is for, and how he uses it, also come from what he reads about it on the real internet (NetNode/Wikipedia). For a thing he learned about online, work out its kind and purposes (sit, store, hold drinks, play, ride, etc.) from the article, and register it with the item-use rules, so new kinds of things work without anyone adding them to a list.
- Kelo-1 notices the new Workshop and plant once (`state.placesNoticed`, plants.js), and the AI prompt now describes the workshop layout.
- **This week's plan is done.** Next, after the weekly reset: 7b runway field, map growth and bigger garage, then QA, audit phase 2, and the quality upgrade.
- Task 8 plant: built on agent/plant; sent back to keep Kelo-1 out of the lake beside it, then merge.

## In progress (helpers resumed 2026-11-04 14:20 UTC; if one stops, resume it). Still open: 5 build anything, 7 workshop, 8 plant, 9 vehicles, then 10 phase 2.
1. **Paintings** (`agent/paint`): real oil, acrylic, watercolour, gouache, pastel, ink and charcoal paintings.
   - He researches each medium, then requests its supplies. Supplies are used up.
   - He paints at an easel, the paintings hang in the Museum, and visitors can ask for one.
   - Good originals are sold on the website at about:
     - $35–$120 for watercolour, ink and pastel
     - $60–$180 for acrylic and gouache
     - $90–$350 for oil
   - An original leaves the Museum when it sells.
   - 7 commits so far; it was on shop.js / shop.html.
2. **Accurate welding** (`agent/weld`):
   - The right gas bottle, wire, electrodes and filler.
   - He attaches the gas hose, work clamp and torch lead, opens the valve and sets the regulator.
   - He puts on his welding hood. The arc is visible, and the bead glows and then cools.
   - A separate work bench is used for non-welded builds.
   - It was writing js/welding.js.
3. **Humanize, eye camera, fluid movement** (`agent/body`):
   - Human-like body language.
   - A "Through his eyes" first-person camera.
   - Acceleration, smooth turns, blended animations and a damped camera.
   - It was tuning braking and the follow camera's bob.
4. **Garden** (`agent/garden`):
   - A visible water stream from the watering can, and wet soil.
   - Plants grow in stages only with water and fertilizer. Fertilizer is used up.
   - Plants wilt and recover, and growth catches up offline.
   - It was running its feed test.
5. **Build anything** (`agent/assembly`):
   - Research produces a bill of materials accurate down to the screw, e.g. for an ultralight airplane, a go-kart, a canoe, a shed, a drone, a guitar, a kayak or a tree fort.
   - Parts are requested as one list card, with send-all/some and copy options.
   - He builds sub-assembly by sub-assembly with a progressing 3D model.
   - Then inspection, and he can fly the plane once he has learned to fly.
   - It was writing js/bom.js.
6. **Code anything and self-upgrades** (`agent/upgrades`):
   - No cap on code requests; he asks for anything, paced about one every 20 minutes.
   - Each request is a spec, with copy and GitHub-issue links.
   - He builds safe declarative world upgrades (JSON, never eval), which the owner can view, toggle and remove.
   - It was writing js/upgrades.js.

## In progress (helper running, branch `agent/workshop`)
7. **Big workshop building** (worktree /home/user/wt/workshop).
   OWNER'S LATER REQUIREMENTS (2026-11-04/05), status:
   - DONE: hangar and assembly high bay (`WORKSHOP_HANGAR`, `workshopAssemblyBay()`, painted ultralight footprint, 20 t crane, 18.4 x 8 door); wider car elevator, door 1 and two-post lift; `workshopFits` + `sizes` test; floor 3 with stairs and a three-stop car elevator (landing gates, call buttons, floor selector, `wsVehicleTour`); glass blowing studio (js/glassstudio.js) and woodshop (js/woodshop.js); electric forklift with charger and pallet racking (js/forklift.js); router, Haas, tire changer and pick-and-place accuracy passes; plain job titles; stand spots checked. North wing CNC hall (`WS_WING`: Haas mills, pallet racking, forklift charger, east-west forklift aisle); drive-through hangar door -> wing -> door 4 -> east aisle over the car elevator -> door 1, pickup with a towed trailer (`wsDriveThrough`); hangar laid out from `WORKSHOP_HANGAR_BAYS` (build bays 1 and 2, two parking bays, the lane); multi-item `workshopFits([...])`; woodshop as the main path for wooden project builds; forklift trips via the car elevator and back to its charger; tire changer rebuilt (rim-clamp turntable, tilt-back column, bead breaker); Haas door windows, coolant streams and chips.
   - LEFT for 7b (needs the map to grow; the north edge z -22.9 is the only free land): a full 4+ bay garage hall with a straight drive-through for the pickup + trailer, the dump truck and the mixer truck (too tall for door 1 and the car elevator today), and a hangar with room for two full-size builds plus 2-3 parked vehicles. Bays are data (`WORKSHOP_HANGAR_BAYS`, `WS_WING`); see the handoff for what moves. `RUNWAY_FIELD` is task 7b.
   DONE SO FAR: PROGRESS: building + car elevator (js/workshopbuilding.js), models (js/machinemodels.js), machine framework (js/machines.js), printers (js/additive.js), CNC (js/cnc.js), electronics (js/electronics.js), garage + vehicle wear (js/garage.js) are written, wired in and tested job by job; final screenshot and regression passes in progress. `WORKSHOP_SITE = { x: 53.5, z: -7.1, w: 16, d: 15 }` (north of the plant's pad), `WORKSHOP_LAND` for the land it adds. The original brief: to the RIGHT of the helipad (AIR_SLOTS around x 38.5, z -2, in js/vehicles.js). Floor 1 is the main fabrication shop, holding all his 3D printers, work benches, welding and CNC machines. Each machine has full functionality and real requirements:
   - **3D printers**, every type: FDM/FFF, SLA, DLP, MSLA/LCD, SLS, DMLS/SLM, MJF, PolyJet material jetting, binder jetting, DED, EBM and LOM. Each has its real materials (filament, resin, nylon powder, metal powder, binder, wire feedstock, paper or laminate), post-processing (washing and UV curing for resin, depowdering, sintering, heat treating, support removal) and safety needs (gloves, ventilation, inert gas).
   - **CNC machines**:
     - Avid CNC PRO4896 / PRO60120: large-format modular routers for wood and plastics.
     - Sienci AltMill 4x8: a 4x8 production router.
     - ShopSaber IS 510: a heavy-duty steel-welded sheet router.
     - Laguna SmartShop: an industrial router for cabinets and signs.
     - Haas VS-1 / VS-3: large vertical machining centres for metal.
     - Waldrich Coburg Taurus: a giant gantry mill for marine and aerospace parts.
     Each needs its real tooling (bits and end mills), stock, workholding (clamps, vacuum table, vise or fixtures), dust collection or coolant, CAM/G-code, and power.
   - Things he makes in the workshop are usable for their intended purpose.
   - **Floor 2**, reached by a CAR ELEVATOR, has two areas:
     - **Computer manufacturing and electronics workshop**:
       - pick-and-place machine
       - reflow oven
       - wave soldering
       - PCB CNC mill
       - solder paste printer
       - laser marker/cutter
       - FDM and SLA printers for enclosures
       - AOI inspection machine
     - **Car garage and automotive workshop**:
       - two-post and four-post lifts
       - tire changer
       - wheel balancer
       - brake lathe
       - engine hoist
       - hydraulic shop press
       - MIG/TIG welder
       - air compressor system
       - CNC plasma cutter
       - parts washer

   - **Owner (2026-11-04):** the workshop must be big enough for his projects (the airplane being built) and vehicles (pickup and trailer, dump truck, mixer truck, cars on the lifts) to fit inside, with doors, bays and the car elevator sized to match. Every 3D printer, CNC machine and floor-2 machine must be visually, mechanically and functionally accurate: real layouts, motion that moves the right way during a job, real steps, materials and post-processing. Assembly builds move into the workshop's assembly bay (`workshopAssemblyBay`).

   - **Owner (2026-11-05):**
     - **Space:** a ton of space. The CNC shop must fit several big jobs at once with forklift aisles. The garage needs 4+ vehicle bays, including a drive-through bay for the pickup and trailer. The hangar needs room for 2+ builds plus vehicle parking.
     - **New FLOOR 3:**
       - **Glass blowing studio:** furnace with crucible, glory hole, annealer, marver, bench, blowpipes and punties, jacks, shears, blocks, frit and colour, fume hood, safety gear and gas. The real gather → blow → reheat → shape → punty → anneal process, with supplies used up.
       - **Woodworking shop:** table saw, jointer, planer, bandsaw, drill press, router table, mitre saw, lathe, sanders, dust collection, benches, clamps, hand tools, finishing booth and a lumber rack. Real milling, joinery, glue-up, sanding and finishing, with supplies used up. It becomes the main path, ahead of the outdoor `WORK_BENCH`.
     - **Large site:** a big yard and aprons around the building.
     - **Runway field:** moved to its own task, 7b, after the workshop merge (2,000 m). Exposed as `RUNWAY_FIELD`, `developed: false`. It is reserved: off limits except for future runway jobs. The map size may grow if needed (owner): extend from the WORLD_* constants, keep existing content in place, keep old saves working and check frame time. He develops it later (clear, grade, compact, base, asphalt from his plant, markings, lights).
     - **Car elevator:** serves every level (1, 2 and 3), with landing doors and call buttons on each floor.
     - **Electric forklift with charging station:** the battery drains and he recharges it. It has pallets and racking, uses the car elevator between floors, follows the vehicle and one-of-each rules, and needs training know-how first.

8. **Concrete and asphalt plant** (`agent/plant`, started), right beside the workshop. It positions itself from `WORKSHOP_SITE`.
   - **Ready-mix concrete batch plant:**
     - cement silos, aggregate bins, a weigh hopper, conveyor, water and admixture tanks, a twin-shaft mixer and a load-out
     - a concrete mixer truck he can drive
   - **Hot-mix asphalt plant:**
     - cold feed bins, a drum dryer with a burner, a baghouse and stack, a heated bitumen tank, a pugmill and a hot silo
   - He researches each plant, requests materials, and uses them up.
   - His own asphalt can be used for paving, and it is wasted if it cools.
   - Concrete is used to pour pads, paths and foundations, and it cures over days.
   - Status: done and tested on the merged main (with the Workshop): plantflow, reload, chat, haul pass with no page errors. The plant sits west of the Workshop's lane on added land (`KELO_ADDED_LAND`) with a dry walkway; roads are a continuous ribbon; cured concrete is pale with forms off.

9. **Smarter vehicles** (`agent/vehicles`, started 2026-11-03):
   - Fix the refuel loop (he fills the snowmobile again and again and the tank stays empty), for every fuel type.
   - Terrain rules per vehicle (snowmobile on snow only, boats on water, bikes on roads/gentle ground, trucks off deep snow and steep slopes unless chained, excavator short hops, helicopter anywhere with fuel and a landing spot, balloon by the wind) and fuel range.
   - A trip planner (`js/trips.js`): picks vehicles per leg, plans truck + trailer transport for ones that can't get there by themselves, checks fuel, know-how and gear (straps, trailer, hitch), explains once and requests exactly what is missing. He researches at NetNode first ("how to transport a snowmobile").
   - Trailers (snowmobile trailer, boat trailer, lowboy) with models that hitch behind the truck; loading, strapping, hauling and unloading are visible.
   - Everything is still requested. AI prompt lists his vehicles and a `takeTrip` decision field; the Brain/World tab gets a "His vehicles" list.
   - One of each vehicle kind (trailers included) until he has a friend or pet (`friend`/`pet` unlocked), then two. Owned + open requests + mailbox count; owner gifts always accepted.
   - Status: done on `agent/vehicles`, origin/main merged in (js/trips.js plus small hooks in vehicles.js, knowhow.js, itemuse.js, skills.js, agent.js, index.html, and a frame-rate fix in motion.js). Refuel loop root cause: AI-named fuel ("Gasoline for the snowmobile") was classed as a vehicle (0 uses, a phantom vehicle with an empty tank), and every empty can asked for another. Ready to merge into `main`.

10. **Performance, game quality, bug hunt and clean code** (`agent/review`, started):
    - **Phase 1, now:** measure, find and verify bugs, perf hotspots and cleanup items, and write `.claude/review.md` (tiny safe fixes only).
    - **Phase 2, after tasks 1-9 are merged:** apply the plan across the merged code, re-profile, and fix new bugs from the merges.

11. **Talk tab redesign** (`agent/talk`, started): "Clean up and improve the Talk tab of my interaction with him."
    - A clean chat thread: his and your bubbles with avatars, world day/time separators, a "Kelo-1 is thinking…" indicator, auto-scroll with "Jump to latest", NetNode lookups as inline cards, and status chips (queued → doing → done) for things he does because you asked.
    - One composer: multiline (Enter sends, Shift+Enter new line), send button, a "+" menu with Attach photo and Send a gift/tool/toy, character count, disabled and sending states.
    - Suggested reply chips that fit his context (the helicopter one only if he has one); your name saved on the device and edited in one place; an empty state for a fresh Kelo-1; "Load earlier" within MAX_CHAT_LOG.
    - Accessible (labels, focus, aria-live), re-render only on change, escapeHtml everywhere, no inline handlers (CSP).
    - New code in `js/talk.js` (after portal.js). Status: done on `agent/talk`, ready to merge. Talk tests pass on desktop (1024x720) and phone (390x844): empty state, saved name, Enter/Shift+Enter, thinking indicator, lookup cards, helicopter chip queued → doing → done (and no chip without one), photo and gift from +, load earlier, jump to latest, reload. Regressions reload, chat and skills: page errors none. Harness note: on a loaded machine use DOM clicks (`el.click()`) rather than `page.click`.

## Usage budget (2026-11-05): the owner is at 76% of weekly usage
- This week: merge the workshop, then finish the concrete and asphalt plant (task 8), then build anything (task 5). Both are nearly done.
- After the weekly reset: 7b runway field, map growth and the bigger garage, then the full play-through QA, audit phase 2, and the quality upgrade.
- Keep helper runs lean: one helper at a time, a final test pass only, and few re-shoots.

## Order of work (owner, 2026-11-05): one task at a time, in this order, to keep merge conflicts to a minimum
1. Task 7 workshop (only helper running). It exposes `WORKSHOP_SITE`, its land constant and `workshopAssemblyBay()`. Merge as soon as it is done.
1b. **Task 7b: runway field and map growth** (owner, 2026-11-05). **Built on branch agent/runway (2026-11-12): field, pass, north yard, garage hall, big hangar; waiting for review and merge (see the handoff's agent/runway section and qa-results-runway/REPORT.md).** This comes after the workshop merge. A 2,000 m undeveloped field (about 3,200 units at 1.6 units per metre, plus a cleared strip) behind the workshop, exposed as `RUNWAY_FIELD` with `developed: false`, off limits except for runway jobs. Grow the map from the WORLD_* constants: keep content in place, use a coarse far-field terrain or LOD, update A* and the minimap and Map tab, keep old saves working, and measure frame time. **Then expand the workshop on the new land:** a full 4+ bay garage hall (drive-through bay for the pickup and trailer, room for the dump and mixer trucks) and room for two full-size builds. The current site (x 24 to 62, z -22.9 to -6.8) is full, so these could not fit before.
2. Task 8 plant: resume `agent/plant`, rebase onto main after the workshop merge, join its site and land to the workshop's, then finish the road and concrete fixes.
3. Task 5 build anything: resume `agent/assembly`, rebase, move the build into `workshopAssemblyBay()`, then finish the label, site, grammar and flight-shot fixes.
4. Task 12 full play-through QA, done directly on main.
5. Task 13 audit phase 2 (from `.claude/review.md`), directly on main.
6. Task 14 quality upgrade, no new features.
Each step merges, passes the regression tests and is pushed before the next starts.

## Final steps (owner, 2026-11-04), in this order, after tasks 5, 7, 8 and 9 are merged
12. **Full play-through QA.** Run through the entire game and make sure everything works as intended and smoothly, without bugs:
    - every tab and panel
    - every building, including the workshop on both floors, the plant, the Museum and the Storehouse
    - every vehicle and trip
    - every hobby and skill: paintings, welding, garden, builds and upgrades
    - requests, the Post tab, the shop website, reload and offline catch-up
    - phone and desktop layouts
    Fix what is found.
13. **Task 10 phase 2:** apply the `.claude/review.md` plan across the merged code, re-profile and fix new bugs.
14. **DONE and pushed (2026-11-09): quality passes 1-3, town interiors (NetNode computer, cafe order and eat, Post Office mailbox), all Workshop machines, the menu (Diary journal, Brain dashboard). Small leftovers: grass tufts on the hangar floor; small foot slide when he stops mid-stride; no rain ripples on the lake; Workshop draw calls rose about 7% (watch on phones). DONE and merged (checked 2026-11-12): the four leftovers (agent/leftovers) and the town at real size (owner chose: grow town buildings, interiors and the forklift to real size at 1.6 units/m; Kelo-1 unchanged; agent/townscale). NEXT: 1b/7b runway field, then the shopview viewer last.** Quality upgrade, no new features (owner, 2026-11-04; after 12 and 13): raise every existing aspect to the polish level of a modern commercial farming and vehicle simulator (the owner's reference: Farming Simulator 25/26). Use it as a quality bar only: no copying its assets, models, UI or look.
    - Rendering: lighting, shadows, terrain texturing and blending, vegetation, water, sky and weather, post-processing.
    - Models: vehicles, machines, buildings, Kelo-1 and items, with detail, proper materials and scale.
    - Animation: vehicles and machines with suspension, wheels, hydraulics and moving parts, plus Kelo-1's motion.
    - Camera feel, audio polish, UI/HUD clarity and consistency, transitions, loading.
    - Steady frame rate on desktop and phone, with quality presets.
    - Polish and fix only what already exists. Add nothing new.
    - Owner, 2026-11-09:
      - Include the items he owns (Storehouse, in hand, at the Post Office), with real-looking models and materials.
      - Bring every other town building up to the detail level of his house: cafe, NetNode, post office, storehouse, museum, and the rest. Keep the footprints, doors and basements unchanged.
      - The Workshop machines on all floors look like the real machines, with footprints, stand spots and job animations unchanged.
      - The menu UI and UX, especially the Brain and Diary tabs (owner, 2026-11-09): a journal-style Diary and an at-a-glance Brain dashboard, plus a consistency pass on every tab, on desktop and phone.

- **DONE, merged to main (2026-11-30, 5aac54a): Three.js r128 → r187** on branch agent/threejs (origin/main 5b0c4df merged in). Report, screenshots, logs and the updated test kit: qa-results-threejs/REPORT.md. Open: run the Windows app once (`npm start`: file:// fallback unverified in real Electron), phones and a real GPU untested; graphics machine may flip KELO_GPU_DECODES_PICTURES.
- (Original order) **upgrade Three.js from r128 to the latest release** (owner, 2026-11-12): Start only after the five running machines are merged (anim3, runway + map redesign, hudux, shopview, engine), on its own machine. Needs: an ES-module loader shim that sets window.THREE before the classic scripts run (no build step, CSP-safe, works in the Windows/Capacitor wrappers); OrbitControls etc. from the matching examples/jsm version; colour management (outputColorSpace/SRGBColorSpace) and the physically based light intensities (re-tune every light, material, sky and water so it looks at least as good); renamed/removed APIs; vendor copies in qa-tools updated; full regression set, perf numbers, before/after screenshots.

- **Security audit (2026-11-12) merged.** Open items for the owner (details on branch qa-results-audit-security, REPORT.md): R1 stop importing the Anthropic SDK from jsdelivr at run time (call the API with fetch or vendor the SDK; then pin jsdelivr in script-src; also makes Claude work in the phone apps); R2 Subresource Integrity on the four CDN scripts; R3 Electron fuses and no devtools menu in release builds (needs a Windows build); R5 type-check nested save numbers on load (after the bug audits merge); R7 Android allowBackup (owner's choice). Run `npm ci && npm start` once before the next Windows build (Electron 44.11.2).

- **Open audit fixes (owner approved 2026-11-12), branch `agent/openfixes`, results on `qa-results-openfixes`:** 1 when-free keys, 2 Storehouse per-copy slots, 3 a shelf thing taken out shows an empty slot until he puts it back, 4 saved letter queue, 5 Settings Save. Done on the branch; tests in REPORT.md. Merge into `main` after review.

## Owner notes to keep in mind
- Owner (2026-11-04): helpers may add as much land as needed for machines, workshops and plants (natural shoreline, walkable, clear of town, one shared land constant/helper). Kelo-1 must never end up standing in water.
- Commits are authored as jeremiahaguirre <46036250+jeremiahaguirre@users.noreply.github.com>, with no AI attribution. Never commit API keys. Don't push tags or releases.
- "He can build anything", he can ask for lists of things, and code upgrades to his world.
- The shop sells only 3D print files plus his original paintings (once task 1 is merged).
- The 4 logo-bearing glTF models (car, sunglasses, candle holder, camera) are still waiting on the owner's decision.

## Owner gaps from the cleanup audit (branch `agent/gaps`, results on `qa-results-gaps`, 2026-11-12)
Six owner requests the audit (REPORT.md on `qa-results-audit-cleanup`, section 3) found unfinished. Status:
1. Routable shops: MAKER_CAPS now covers the weld studio, batch plant, SLS, MJF, DMLS, PolyJet, binder jet, DED, EBM, LOM, waterjet (finishing only), wire EDM and the garage, with real size limits (`maxCm`, `makerSizeCm`). The AI's wholeShop answer is checked (`makerShopCanWhole`). "Make me a steel X" goes to the Welding Studio. Old `workshopCanMake`/`workshopMakePart` removed.
2. Big builds without a key: `bomFromReading` (part families) instead of "no-plans"; `makerMarkBomLines` marks machine lines on every big-build BOM; "build me a table" goes to the woodshop path.
3. Food: "make me a sandwich" goes to the stove (`answerFoodAsk`, `state.foodOrders`); ingredients through the Post Office; the result is a real food item.
4. Foundations: footing/slab subs pour ready-mix (batched on his plant via a make-line) at the site and wait for the 7-day cure.
5. Supplies: upgrades order materials (`state.upgradePlans`, `upgradeMaterialsFor`) before they are built; welds need steel stock (`WELD_STOCK`).
6. Visitor paintings: painted once (`paintPlanRun(id)`).
- Also fixed: `perfInstances` (perf.js) now sets a bounding box over every copy. Before, js/chunks.js filed instanced sets in groups at chunk (0,0), so concrete pours away from the origin were never drawn.
- Open from this work:
  - end-to-end runs of a cast concrete item, a garage hitch and an EDM part (routing is tested, the run path is shared);
  - food can't be handed to the visitor yet (no outbox).
See handoff.md and REPORT.md on `qa-results-gaps` for what is left.

## Windows updater validation (branch `agent/loading-validation`) — IN PROGRESS
- Owner asked to close the three Windows validation gaps and choose the loading direction. Follow the existing branch/PR process; do not merge from the helper branch, push a tag, or create a GitHub Release.
- Validate the packaged Windows shell updater through a local-only generic feed (test environment override must accept only loopback HTTP and must never alter the production GitHub provider). Verify update check, download, ready state and installer handoff/restart.
- Build the exact historical 1.0.0 source commit and install it, then install the current 1.1.0 build over the same directory. Verify the app version and an existing userData memory value survive.
- Run a packaged-app load-failure test using a locally served, checksum-valid but deliberately broken content build. Verify the installed content is restored, the bad build is recorded, and it is not downloaded again.
- Loading decision: keep the sky-first + shader warm-up + service worker work. Revisit lazy valley construction next, before broad code splitting; the old prototype was reverted. Measure again against current Map 2026 and retain code splitting only for features with a safe, explicit load boundary. No implementation of lazy valley or code splitting is authorised by this validation task.
- Do not mark any test as passed until a Windows Actions run supplies the logs and artifacts. Note that the GitHub provider's real release lookup remains untested unless an owner-approved release exists; never create one for this test.

- Diagnostic runs (Windows Actions): first run installed 1.0.0 and 1.1.0 successfully, but the marker could not be read by 1.1.0. Second run proved the marker file still existed immediately after the installer and after app launch, and the userData path was unchanged. The 1.1.0 memory IPC reported `value: null`, `keys: []`, `usage: null`; the renderer URL used the Windows 8.3 path `RUNNER~1`. This identifies the cause as the `fromAppPage` URL-prefix check, not data deletion.
- Fix on this branch: `desktop/main.js` canonicalizes local file URLs and app/content roots with `fs.realpathSync`, then uses path-relative containment. It continues to reject non-file URLs and paths outside the installed app or current verified content directory. A fresh Windows run from the new commit must prove this before proceeding to the shell updater and fallback tests.

- Windows Actions run #46930284118 (tested commit `6ac0be60b169cbc8aaa1a2206defb4a77925e800`): packaged E2E step PASSED. It built the historical v1.0.0 installer, current v1.1.0 installer and an ephemeral local v1.1.1 feed; the v1.0.0 -> v1.1.0 in-place upgrade passed with memory continuity; the shell updater downloaded the local feed and restarted into v1.1.1; the valid-checksum broken content build fell back to installed content and was marked bad. Required regression scenarios (`reload`, `chat`, `water`, `gear`, `haul`, `skills`, `printshop`) are currently running sequentially; their results and screenshots have not yet been reviewed.
- Follow-up Actions run #46930332714 is queued on the final `fs.realpathSync` implementation at commit `9c65c30303fcdfa942b2658cb355aae0a988d7d2`. Do not declare the branch ready until that run and its regression/screenshots are inspected.


**Follow-up investigation and fix (2026-12-03):** Inspection of `js/skills.js` showed visitor skill requests used a one-shot `setTimeout(takeSkillAsk, 1500)`. If Kelo was still busy at that instant, the timeout returned without consuming the request; it depended on a later autonomous-life tick to retry. Replaced that path with the existing `doWhenFree` queue (1.5-second minimum delay, 45-minute expiry, keyed deduplication), and included `isCollectingMail` in the visitor-facing busy check. Removed the now-obsolete `skillAsks`/`takeSkillAsk` life-tick hook. Production commits: `13257c1230ece69db1c9904455fd0603040d754f` (`js/skills.js`) and `19fb400b9e0aabb92f96eec524e9c78e70816c41` (`js/agent.js`). QA harness commit `e7c755eac2f896e69aae5fe638a0144b81b283bf` adds mail-state diagnostics. This is a plausible root-cause fix based on code inspection, not yet validated by a completed run. The push to `agent/loading-validation` should trigger another Windows validation run; inspect its run number, artifact, skills award, and Printshop completion before marking done.

**Queue priority and timer race fix (2026-12-04):** Windows Actions run `47158649078` (on `19fb400`) passed Step 10 (1.0.0 upgrade, shell updater, and load-failure fallback) but failed Step 11 (`Run required game regressions (one at a time)`). Code trace showed `doWhenFree` only polled every 2.5 s via `setInterval` and neither `noticeNewPlaces()` (`js/plants.js`, always pending on a fresh save via its 20 s interval) nor `runAutonomousLifeTick()` / `scheduleNextOrganicImpulse()` (`js/agent.js`) checked for queued `freeQueue` jobs, allowing them to claim `state.isBusy = true` during the 1.5–2.5 s delay before `practiseSkill` ran. Added `hasQueuedFreeJob()`, prompt `setTimeout(runFreeQueue, delay + 25)` when `delay < 2500`, and `hasQueuedFreeJob()` / `keloIsFree()` guards in `noticeNewPlaces()`, `runAutonomousLifeTick()`, and `scheduleNextOrganicImpulse()` (commit `a6ab4bd`).

**Green Windows validation run (2026-12-04):** Run `47399728534` Attempt 1 (`a6ab4bd`) started helicopter practice (`shot skill-heli`, fuel `94.3`, Leg 2 lifted off), then timed out at 300 s waiting for `state.skills['flying helicopter']` under slow SwiftShader simulation. Extended the completion wait to 600 s in `qa-tools` (`qa/harness.js`, commit `373fd48`) and reran. Run `47399728534` Attempt 2 (job `145348289880`) **completed success**: Step 10 (1.0.0→1.1.0 upgrade with memory continuity, loopback 1.1.1 shell updater, broken-content fallback) and Step 11 (all 7 regressions: `reload`, `chat`, `water`, `gear`, `haul`, `skills` awarding `flying helicopter` level 1, and `printshop` with 2 listings + STL download; all `page errors: none`) passed, uploading artifact `15894527194`. Keep PR #4 draft for owner review; never push tags or create releases.
