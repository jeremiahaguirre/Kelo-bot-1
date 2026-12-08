# Workshop audit, phase 1 (audit only; no game code changed)
main @ db40482. Method: three parallel code reviewers (supplies/money/self-coding; how jobs are carried out; buildings, models and performance), and I spot-checked their key claims. Then I drove the real game in Chromium/Playwright. Files were served through page.route, because a background HTTP server was refused by the session's permission check.

Baseline checks, run by me:
- `npm test`: 180/180 (43 suites). CLAUDE.md still says 59/59 (13 suites), which is out of date.
- `node --check` on all files: clean.
- Duplicate top-level names: none.
- Page errors in every game run: none. The only console errors were ERR_FAILED from blocked external hosts.

## Live runs (no help except Jeremiah's own UI actions)
Every action I took was something Jeremiah can do himself: the Workshop Learn and Run buttons, Send on request cards, Send all on the Workshop list card, and the Post Office bell. Kelo chose everything else himself.

1. **3D print (Prusa FDM), fresh game, about 16 min.**
   - Learn → he walked to NetNode and researched.
   - Run → he asked for PLA; I sent it; he collected it from the Post Office and shelved it in the Storehouse.
   - Run → he walked to the Workshop. Attempt 1 failed ("came off the bed"); attempt 2 made "An FDM-printed go-kart dash mount".
   - Position was sampled every 100 ms. No teleports: the largest step was 1.4 units in 100 ms, while he was heading out on the scooter.
2. **Haas VS-1 CNC, fresh game.**
   - Learn → he sent a Workshop list of 6 supplies. I pressed Send all and 6 separate parcels arrived. He collected them 3 per trip and shelved them.
   - Run, then I reloaded the page while he was on his way to the machine. After the reload: supplies intact, no product, job not running, nothing stuck (pass).
   - Run again → clamp, cut, deburr → "A Haas-machined aluminium bracket". The aluminium block was used up.
3. **Sale.** The run stopped with `walletState is not defined`; see finding H1.
4. **Probes.** I measured the weld studio in-game and took Workshop interior screenshots through the player's "Visit the Workshop" camera.

Screenshots (DSF 2), all under qa/workshop-audit/ (originally the worker scratchpad) :
- drive1/03-running-start.png and drive1/04-running-start.png: these show the menu, not the job.
- drive1/05-made.png
- drive2/01-step-…png, drive2/02-step-…png and drive2/03-made.png: on his way out and after the job.
- probe/visit-2.png: the visit chooser.
- probe/north-wing.png, probe/floor1.png and probe/hangar.png.

Logs and samples: drive1/log.txt, drive1/samples.json, drive2/log.txt, drive2/samples.jsonl, drive2a/log.txt (the first CNC attempt, which timed out).

## What meets the standard
- **Real walking.** He walks to the machine, runs its steps and walks out. No teleport was seen in the samples. The product is granted only after every stop succeeds (machines.js:421-462, seen live).
- **Supplies through the Post Office.** Machine supplies are asked for through the Post Office:
  - The Workshop list arrives as 6 real parcels.
  - Parcels wait until he chooses to go (seen live).
  - The machine checks its supplies before the trip, and a supply is used up only on use (the aluminium block disappeared after the cut).
- **Reload before the machine step is safe** (live). Running queue items go back to queued on load (machines.js:1112), and maker orders in progress go back to waiting (shopmaker.js:1951).
- **PR #36 suspect is no longer true.** Commit 9e575fb reverted it.
  - If materials are missing, codeAnUpgrade (upgrades.js:1099-1117) makes a plan and asks the Post Office for them.
  - A plan is built only when every material is owned (995-1000, 1045-1057), and the materials are used up (976-986).
  - The reviewer ran all 12 templates.
  - But .claude/handoff.md:10 and .claude/tasks.md:19 still describe the old behaviour.
- **Wallet maths when it is loaded:**
  - Every change goes through walletAdd with a ledger row.
  - Website sales go to state.shop.earnings, and walletWatch credits them once as 'shop'.
  - Online orders pay the fair price, booked once.
- **Building detail** is there: plinths, glazing and mullions, door frames, canopy, signs, lamps, gutters and floor markings.
- **Machines.** Machines use finishMaterial PBR, and static parts are merged per material.
- **Moving parts.** Haas doors, spindle and tool changer; router gantries; printer heads; the forklift mast on its pivot; the car-lift platform.
- **Code rules.** No eval or new Function, no inline handlers and no keys in the Workshop files. Timers use perfEvery.
- **Weld studio.** It does NOT float. A reviewer claimed it did, but measured at the old position MAP_LAYOUT.was. In-game, WELD_STUDIO is at (50.7, -24.7): inWorkshopSite is true, the ground is 0.05 (the pad), and the studio's base is at 0.17 (pad plus floor 1). Claim refuted.

## Confirmed findings
Verification key:
- **LIVE**: seen in the game.
- **RAN**: executed in node or the test harness.
- **READ**: re-read in the code by a reviewer.
- **[me]**: I re-checked it myself.

### High
**H1. Workshop online-order payouts are lost in a game without LA.**
- Where: orders.js:454-456.
- Rule: money goes only through the wallet, booked as 'shop'.
- What the code does: vorderBook books workshop items and print files only `if (typeof walletEarn === 'function')`. lawallet.js is only in the lazy LA bundle (laloader.js:8, build-lib.mjs:63).
- Effect: in a fresh game (LA not unlocked) the order is fulfilled, the goods are taken, and the payout is recorded nowhere.
- Also: the lawallet.js header says "the wallet runs whether or not the LA expansion is unlocked", which is untrue.
- Verified: LIVE [me]. On a fresh load, walletEarn, walletState and walletWatch are all undefined, while vorderBook is a function. READ [me].
- Note: quarry and farm orders survive, because they go into their own books and walletWatch sweeps them later. Website sales survive the same way through state.shop.earnings. Only the 'shop' online-order branch drops money.
- Fix: move lawallet.js into the main bundle, or book into state.shop-like earnings and let walletWatch sweep. Add a test that loads orders.js without lawallet.js.

**H2. Kelo never carries supplies to the machine.**
- Rule: he carries the material and does the task himself.
- What the code does: every Workshop job uses up supplies that are sitting on Storehouse shelves, without fetching them.
- Where: useWorkshopSupply (machines.js:339-363) → useUpItem. No machine plan in machines.js, additive.js, cnc.js, electronics.js, woodshop.js or glassstudio.js calls fetchFromStorehouse (grep [me]).
- Verified: LIVE [me]. The PLA spool went into a Storehouse bay and the print ran without retrieving it. The aluminium block went into BAY A-03, and the Haas job used it with no Storehouse visit.
- Fix: before goIntoWorkshop, fetch each needed supply from the Storehouse as its own trip (as additive.js:701 does for nesting), carry it in, and set it at the machine.

**H3. Machine jobs finish in seconds, not real time.**
- Rule: no instant results; he waits real time.
- Measured: LIVE [me].
  - FDM: slice 2.7 s, print 8 s, take off the sheet; the whole visit was about 66 s including the walk.
  - Haas: clamp 13 s, "Cutting with flood coolant" about 6 s, deburr 6 s.
  - The EDM gear is 2.2 s + 7 s (shopmaker.js:353-354).
- Durations are hard-coded milliseconds in each plan (machineStep(ctx, title, ms)).
- Fix, needs Jeremiah's decision: either real durations (with a progress ETA, and resume after reload), or state the time compression honestly in the UI.

**H4. Deadlock when welding fetches gear from the Storehouse during a Workshop trip.**
- Where: workshop.js:193 → doWeldAtBench → welding.js:741-747 weldFetch → fetchFromStorehouse → goIndoors (basements.js:1109). goIndoors chains on indoorQueue, which is the Workshop visit still running (workshopbuilding.js:1664-1667).
- Effect: Kelo stays stuck with indoorTrip and isBuilding set, and every later Storehouse, Museum or Workshop trip queues behind it.
- It happens on the first weld ever, and after a cylinder or spool runs out.
- Verified: READ [me: the queue chaining]. The reviewer reproduced it with a node model of the queue. Not reproduced in-game.
- Fix: do the fetches as their own trip before goIntoWorkshop, or skip goIndoors when workshopTrip is active.

**H5. A sculpture is placed even if the weld never happened.**
- Where: workshop.js:193 ignores the goIntoWorkshop result.
- Effect: if he never reaches the door (workshopbuilding.js:1674/1704), or doWeldAtBench throws (:1756), the code still builds the piece, places it, adds it to inventedCreations and shows the toast "welded and placed".
- Verified: READ.
- Fix: continue only if the results are an array with every entry true.

**H6. Titanium plate is never recognised.**
- Where: machines.js:52.
- The ask "A plate of Grade 5 titanium" does not match its own pattern `/titanium (plate|bar|block|stock)|Ti-?6Al-?4V.*plate/`.
- Effect: after Jeremiah sends it, supplyOwned and supplyAwaited both say no. He asks again, and the titanium EDM job never runs.
- Verified: RAN, READ [me].
- Fix: correct the pattern, and add a test that every supply's ask matches its own pattern.

### Medium
**M1. He asks again for weld supplies already waiting at the Post Office.**
- Where: groundwork.js:85-88 (groundworkReady, called every 4 min by weldingReady, welding.js:147-160). missingForJob counts only owned items, and addItemRequest only blocks unfulfilled requests. Sent parcels at the Post Office are not counted.
- Verified: LIVE [me]. The same 4 items (MIG wire, argon-CO2 cylinder, gloves, hood) were requested at 634 s, 861 s and 1146 s, and again at about 1077 s in run 2. The mailbox held duplicates. Speech: "I still need welding hood…, gloves. I asked for them." while both were waiting at the Post Office.
- Fix: treat a mailbox parcel or a fulfilled-but-uncollected request as awaited (like supplyAwaited does).

**M2. Automatic "gift from his human".**
- Where: printer.js:480-487 and :879. sendWelcomePrinter posts "A 3D printer" from 'his human' on the first load, without Jeremiah doing anything.
- Verified: LIVE [me]. It was in the mailbox of a fresh game.
- Rule: supplies come only from Jeremiah.
- Fix: Jeremiah decides — remove it, make it a button, or list it as an approved exception.

**M3. Dishonest speech after asking.**
- Where: workshoplist.js:51-69 (the requestSupplies wrapper).
- What happens: right after asking for filament, the speech was "It is on my list already; I'm waiting for it." (LIVE [me]). The same line appears when nothing could be asked because the inbox is full and no list was created (RAN by the reviewer).
- Fix: choose the line from what really happened.

**M4. Polyjet model cartridge never asked for.**
- Where: machines.js:31.
- The polyjetCart pattern `/polyjet|vero…/` also matches the support cartridge "A PolyJet SUP706 support cartridge", so the model cartridge is never asked for and the support cartridge is used up for both.
- Verified: RAN, READ [me].
- Fix: `/vero(white|clear)|model cartridge/`.

**M5. Castings and food orders are lost on reload.**
- Where: shopmaker.js:764-866; agent.js defaults.
- state.makerCastings and state.foodOrders are not declared in agent.js, and the loader restores only declared keys (agent.js:1493).
- Effect: after a reload, a curing casting is lost (its ready-mix was already used) and its order stays 'curing' forever. Food orders waiting for ingredients vanish.
- Verified: RAN by the reviewer (save and reload); READ [me: only makerOrders is declared, agent.js:419].
- Fix: declare both, and test it.

**M6. Food asks claim success when nothing was asked.**
- Where: shopmaker.js:1797-1800 and :1880. answerFoodAsk ignores the return value of addItemRequest. The reply still says "so I asked at the Post Office", and nothing asks later.
- Verified: READ.

**M7. Frozen at the weld table inside the Workshop.**
- Where: welding.js:699-720.
- updateIndoorTrip overwrites botPos (basements.js:184-189), so each weldWalkTo waits the full 40 s.
- Effect: 5 calls per weld, so about 200 s standing still with captions for actions he isn't doing.
- Verified: READ (arithmetic). Not reproduced in-game.

**M8. Slide after a walk times out.**
- Where: welding.js:707-715. After waitForArrival times out, botPos is lerped to the spot in 350 ms from any distance (a teleport-like slide).
- Verified: READ.

**M9. Two weld jobs can run at once.**
- Where: workshop.js:97. occupied() leaves out isBuilding, isBusy and workshopJobRunning.
- Effect: runWeldJob can start while makerWeldRun (shopmaker.js:724) is using the same rig.
- Verified: READ.

**M10. Things go into the Museum without being carried.**
- Where: printer.js:786-792 [me], glassstudio.js:338-344, shopmaker.js:981-995. They push inMuseum:true and call renderMuseum3D with no walk; welded pieces use carryIntoMuseum.
- Verified: READ.

**M11. 3D prints stall in a hidden tab.**
- Where: printer.js:568-594. animatePrint runs only on requestAnimationFrame, outside keloEveryFrame, and holds isPracticing and the shared indoor queue while the tab is hidden.
- Verified: READ. Not tested in a hidden tab.

**M12. A new material is made almost every frame while machines spray.**
- Where: cnc.js:29-50 (wsSpray). `opts.mat ||= new MeshStandardMaterial`, but every caller passes a fresh opts object each frame. Callers: cnc.js:175/279/382, garage.js:305/395, woodshop.js:333, glassstudio.js:309. Particles are removed without dispose, and each one is its own Mesh.
- Verified: RAN by a reviewer (56 materials in 3 s of one step).

**M13. Machine rebuilds leak.**
- Where: workshopbuilding.js:1358-1365 → disposeTree (basements.js:304-310) disposes geometries and maps, never materials. mmGlow and the coolant/beam materials are new on every build. MM_TOWERS (machinemodels.js:371-384) is never spliced, so dropped models stay reachable.
- Effect: floor-1 models drop after 25 s away and rebuild, and floors 2 and 3 rebuild on every trip upstairs.
- Verified: READ.

**M14. Cranes, beacons, roof turbines and exhaust puffs never animate.**
- Where: workshopbuilding.js:601, :636, :1152. onBeforeRender is set on Groups, which three r187 never calls.
- Also: the turbines get merged into the static roof mesh (:827/:863), and the 3 invisible puffs cost 3 draw calls.
- Verified: READ.

**M15. No weathering or surface detail on the buildings.**
- Where: workshopbuilding.js:392-405, :1071-1076; workshopnorth.js:69-73.
- hvGrime is used nowhere in the Workshop, hangar, sheds or machines. Cladding, floors and doors are raw MeshStandardMaterial without finishMaterial, so the 'cladding' normal map never applies.
- Verified: READ (grep).

**M16. No contact shadows or machine shadows.**
- mmFinish turns castShadow and receiveShadow off on every machine (machinemodels.js:420-425).
- The contact-shadow spots come from minimapBuildings, which leaves out the Workshop, hangar, garage hall and north hangar.
- Verified: READ.

**M17. Interiors have no real light.**
- Where: workshopbuilding.js:799-820. Lighting is emissive lenses only, plus one trip-time PointLight (:1737).
- Seen [me]: probe/floor1.png and probe/north-wing.png are very dark inside at 7 am game time.
- Note: lightPower and ownLight, which GEMINI.md names, exist nowhere in the code.
- This is a deliberate performance trade-off, but it does not meet the written standard.

**M18. Fake floating workpiece on machines without their own animation.**
- Where: machines.js:481-521. For those machines, machineStep adds a grey box at y 0.98 and a spinning "tool" at y 1.32.
- It hits garage lift2, airtools, compressor, tirechanger, balancer, brakelathe, hoist, press, partswasher and migtig.
- Verified: READ [me: the code].

**M19. The staff door is too low.**
- Where: workshopbuilding.js:86, `person: { w: 1.5, h: 3.1 }`.
- Measured: 3.1 / 1.6 = 1.94 m. The rule is at least 2.1 m (3.36 units).
- Verified: READ [me].

**M20. Machines are well under real size.**
- machinemodels.js:4-5 says so itself.

| Item | Model height | Real-world reference |
|---|---|---|
| Haas VS-1 | 0.97 m | about 2.6 m |
| Haas table | 0.58 m | about 0.9 m |
| Avid 4×8 router | 1.56 × 1.0 m bed, 0.45 m high | 2.44 × 1.22 m |
| Workshop FDM | 0.29 m | about 0.5 m (the home printer is a correct 0.42 m) |
| Work bench | 0.61 m | about 0.9 m |
| Weld table | 0.58 m | about 0.9 m |
| Plasma table | 0.38 m | about 0.9 m |
| Lift column | 2.13 m | about 3.6–4.3 m |

- The real-world references are from the reviewer's memory, not web-checked. The model sizes are read from the code.

### Low
- **L1. Print-file sales counted twice.** shopkeeping.js:1011 and :383 both add a sale, so the UI shows "Sold (2)" after one sale (money is counted once). Verified: RAN, READ [me]. The test at shopkeeping.test.js:145 allows ≥2, which hides it.
- **L2. Sign board pattern too broad.** upgrades.js:948: `/sign board|cedar board/` also matches the lumber bundle, so one item counts as two materials. Verified: RAN.
- **L3. Upgrade button claims he is going when he isn't.** upgrades.js:1343-1346 and conversation.js:285: "Code an upgrade now" always says he is heading to NetNode, even when codeAnUpgrade returns false at once. Verified: READ.
- **L4. Run button toast.** machines.js:907-913: the toast "will run X when free" shows even when the run will only ask for supplies. Seen LIVE.
- **L5. Developer spec is out of date.** coderequests.js:338 says "Three.js r128, no build step"; the game is on r187 and has a bundle step. Verified: READ.
- **L6. Forklift delivery claimed even when the trip failed.** forklift.js:358-390: "delivered upstairs" and the 15% charge drop happen even if goIntoWorkshop failed; the pallet appears on the forks without going to the rack. Verified: READ.
- **L7. Forklift pallets not redrawn after reload.** forklift.js:313-317 saves them, but nothing redraws them on load. Verified: READ.
- **L8. Welding gear appears in his hands.** welding.js:747: when it isn't on a shelf, the gear appears in his hands where he stands. Verified: READ.
- **L9. A failed weld build is dropped silently.** workshop.js:238-247: the speech keeps saying "Welding…". Verified: READ.
- **L10. Glass failure text and dead code.** glassstudio.js:321-325: the rush branch is dead because job.rush is never set; failures tell the wrong story. Verified: READ.
- **L11. Woodshop milling counts as done after a failed step.** woodshop.js:460-462: `Boolean(r)` is true for any results array. Verified: READ.
- **L12. Low graphics detail cull never applies.** workshopbuilding.js:1419 tests label 'Fast', but the label is 'Low' (look.js:87). Verified: READ [me].
- **L13. Per-frame allocations.**
  - cnc.js:278/282/381/384: new Vector3s.
  - cnc.js:179: slice() each frame.
  - additive.js:67/72: new Vector3s.
  - welding.js:360: a TubeGeometry while the hand moves.
  - workshopbuilding.js:1637: a new object each frame.
  - machines.js:507-511: reachFn returns a new object per call.
  - Verified: READ.
- **L14. Animation loops outside keloEveryFrame.** wsAnimate (workshopbuilding.js:1631) and animatePrint run their own requestAnimationFrame loops. Verified: READ.
- **L15. Objects created per job are not disposed.** workbench.js:157, glassstudio.js:188/319, projects.js:258-282, shopmaker.js:281/296, printer.js:560, forklift.js:315, workshop.js:61, items3d.js:811-853. Verified: READ.
- **L16. Forklift scale and Haas motion.** forklift.js:25 uses scale 1.5 instead of 1.6 (about 6% small). The Haas moves its head in X and Z over a fixed table; a real VMC moves the table in X/Y (cnc.js:270-272). Verified: READ.
- **L17. Dead code.** workshop.js:172-177, the weld fallback. Verified: READ.
- **L18. Stale docs.**
  - CLAUDE.md test count (59/59).
  - .claude/handoff.md:10 and tasks.md:19 (PR #36).
  - The lawallet.js header (see H1).

## Not verified
- **A welding job in the game.** H4, H5, M7, M8 and M9 are from reading only. The deadlock was confirmed only by the reviewer's node model.
- **A website sale through the UI.** My run crashed on H1 before it got there. That path was checked by reading and by the reviewer's node run: shop.earnings goes up by one sale, and walletWatch credits it as 'shop' once LA loads. I did not see the ledger row in the game.
- **Not tested:**
  - a reload in the middle of the machine step itself (I reloaded during the walk there);
  - a hidden tab;
  - three failures in a row;
  - an old save loading.
- **Real machine dimensions** are from the reviewer's memory, not web-checked.
- **Draw calls and the GPU-side leak size** were not measured; renderer.info read 1 call outside a frame.
- **No side-by-side with the home world.** The interior screenshots are at dawn and dark.
- **The welcome printer's history:** whether it existed before baseline 5829d08 could not be checked, because the clone is shallow.

## Untested behaviour (tests/*.test.js)
Nothing tests any of these:
- **Supply matching:** supplyOwned, supplyAwaited, machineReady, requestSupplies and useWorkshopSupply. There is no ask-matches-pattern test (it would have caught H6) and no overlap test (it would have caught M4).
- **Running jobs:** runMachineJob success and failure, machineStep, goIntoWorkshop and the nesting of indoor trips (H4), and every plan's rule of supplies used and product only on success.
- **Welding:** the whole weld flow.
- **Printing:** printSomething and animatePrint.
- **Shop orders and food:** makerCast*, foodOrders, and reloading with castings or food.
- **Forklift:** pallet moves and deliveries.
- **Museum placement.**
- **Upgrades:** codeAnUpgrade end to end and upgradeUseMats.
- **Code requests:** the coderequests and wishfeatures actions.
- **Printer:** sendWelcomePrinter.
- **Money:** a workshop online order without LA loaded (H1), and the exact print-file sales count.
- **Hidden tabs:** any job in a hidden tab.

Waiting for the go before fixing anything. Fixes would go on fix/std-workshop.

## Addendum: welding run (drive3), fresh game, about 29 min
What I did, all as Jeremiah: Learn for the 3D printer and for the Welding Studio, the Welding Studio's Run button (which asked for the weld gear), Send on each request card, and the Post Office bell.

For the one mid-print screenshot I used the game's own debug pause, `window.__wsHold = 'Printing'`, and released it straight after. That was for looking only; it does not count as proof.

The forced `weldAndPlace` call I had planned was never needed: Kelo's own brain started a sculpture weld ("Squadron Model No. 2").

Files are in qa/workshop-audit/drive3/: log.txt, and 01-midprint-Printing_a_PETG_bracket.png (DSF 2, Kelo at the printers in the 3D-printing bay; dark interior, the bottom panel still covers part of the view).

### New or upgraded findings
- **H7 (new, high). The Welding Studio's Run button makes an item named `undefined`, then a page error.**
  - Where: machines.js:908 passes `{ make: 'steel bracket' }` with no `product`. makerWeldRun (shopmaker.js:737, 738, 742, 754) uses `job.product` everywhere.
  - What happened, LIVE:
    - Mood "Welding a", and the speech "Off to my Welding Studio: a , cut, fitted and welded from steel stock."
    - The toast "🔥 Kelo-1 made " and "Putting away undefined" / "Taking undefined to the Storehouse".
    - Then the page error `TypeError: Cannot read properties of undefined (reading 'toLowerCase')` at storehouse.js:150 (syncStoreCopies ← storedItems ← renderStorehouseShelves3D). This was the only page error in all runs.
  - The concrete-plant Run button (`{ make: 'concrete paver' }` → makerCastRun, shopmaker.js:784) has the same shape. That one is from reading only.
  - Fix: build `product` from `make` before running. Add a test.
- **M9 is now LIVE (two weld jobs at once).**
  - The Run-button weld started at 1040 s.
  - The brain's sculpture weld started at 1233 s ("Heading to the welding table to make Squadron Model No. 2") while the first weld was still being set up.
  - Their captions interleaved, and "Wading into the lake" and "Putting away 5 things" also ran in the middle of the weld set-up (1157–1174 s).
- **H5 is now LIVE (placed without being welded).**
  - The toast "🏗️ Kelo-1 welded and placed 'Squadron Model No. 2'" came at 1404 s.
  - The first tack or MIG weld step of the whole session came later, at 1422 s and 1463 s.
  - At 1341 s, "Taking 'Squadron Model No. 2' into the Museum" ran while he was still fetching his gloves.
  - So the sculpture was declared welded and placed before any weld bead existed. With two jobs interleaved I can't say whether the cause is H5 (the ignored trip result) or the race in M9. Either way it was seen.
- **H4 (deadlock) was NOT reproduced.**
  - In this run the hood and gloves were fetched from the Storehouse (AS/RS bays A-07 and A-06) during the weld, and nothing locked up.
  - I didn't record whether those fetches ran inside a Workshop trip, so this neither confirms nor clears H4. It stays a finding from reading plus the reviewer's node model.
- **M1 is LIVE again (repeated asks).**
  - The same five weld items were asked for at 326 s and again at 414 s, while the first set was already at the Post Office.
  - The mailbox ended up holding two of each.
- **Other observations, not counted as findings:**
  - A second brain sculpture ("Abstract study…") was welded and then carried into the Museum properly (1510–1710 s).
  - "Kelo-1 used up: FDM-printed PETG bracket" at 1233 s, after a "Show off" decision. Not investigated.

## Corrections after the coordinator's independent check (2026-12-07)
Six skeptics re-checked this report against the code on main, using node models. These parts were wrong or incomplete:
- **H3, durations.** My numbers were wrong.
  - The real code: a 3D print takes 9–42 s (printer.js:22, :644). The Haas cut takes 9 s, plus 1.5–2.2 s for each set-up step (cnc.js:314–325). EDM takes 7 s (shopmaker.js:361) or 4 s (additive.js:394). A router job takes 9 s.
  - The world clock: WORLD_DAY_MS is 12 real hours (worldclock.js:6). Curing, concrete and roads already run on world hours.
  - **Jeremiah decided (20:03 UTC):** Workshop machine jobs take game time, with real-world durations on the world clock (one world hour = 30 real minutes).
- **M2, the welcome 3D printer.** **Jeremiah's choice: keep it.** Sending "A 3D printer" at the start of a new game stays as it is. It is not a defect.
- **M9.** The overlap is not two workshop.js jobs. It is runWeldJob (sculptures) against shopmaker.js makerWeldRun (shop jobs). The busy watchdog in agent.js also cleared isBuilding after 45 s, which let other activities start in the middle of a weld.
- **M8.** The long slide is real on the outdoor path. Inside the Workshop the behaviour is different: the trip places him every frame, which caused the 40 s waits of M7.
- **M15.** hvGrime is not used. There is some surface detail, though: the cladding ribs are a map plus a bump map. "No surface detail at all" was wrong.
- **M17.** lightPower and ownLight do not exist anywhere in js/. The Workshop has hemisphere light, sun, emissive lenses and a PointLight used only during trips. The fix is real bay lights, like house.js:576 roomLight, switched with wsLights.
- **M20.** The bench (0.61 m), the weld table (0.575 m) and the router bed (1.56 × 1.0 m) are confirmed. The Haas body is 1.34 / 1.47 m (machinemodels.js:1368), not 0.97 m. It is still undersized. Sizes should use the manufacturers' spec sheets.
- **H4.** Confirmed by a node model of the queue chain, which never resolves. The agent.js watchdog only clears flags, so it does not end the lock-up.
- **H7** (from the welding run) was confirmed by the coordinator reading the code.
