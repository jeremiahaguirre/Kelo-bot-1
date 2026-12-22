Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models10 (Item models #13; trial/sixtieth bbf8c5e merged in)
## Done
- BUG-240: js/loadingbays.js, one real tote. Shelf: SITE.toteShelf, tools/blender/buildings/tote_shelf.py. state.trolleyTote: null (on its shelf) | { names, held } as in older saves | + down { x, y, z, ry, stand, yaw, stop, spot } (stands at a machine). toteFetch, toteTake, toteShelve, trolleyReady, trolleyCarryIn, trolleyTakeOut (a sheet for the forklift comes off the trolley). js/machines.js: wsFetchSupplies, wsLiftHeavySupplies, runMachineJob, wsSetDownLow / wsSetDownSupplies(names, stop). Live, sla job with a reload in the middle: 0 jumps, one tote at all times, hands 19.7 cm at most.
- js/workshopbuilding.js wsClearSceneryInside took the trolley at the Workshop door out of the scene when a save was read (he pushed an invisible one): skips chunkDynamic things now.
- BUG-241: js/heavygoods.js heavyUnseen, heavyBigPlace, `going`; js/projects.js material loop. Unit tests only, not seen live.
- BUG-216: cured by fix/forklift-real2 (megaPalletPut), read, not run by me.
- BUG-173 + the pictures of BUG-172: the old distances were to the nearest corner. To the surface (grip.cjs): canoe paddle 2.3 cm, rug 2.1, tripod 2.9 in the fist that holds it. Really wrong and cured in js/kelo-handoff.js: hands went to the model's origin (watering can 25 -> 13 cm), height times scale twice, a guitar in one fist (23 -> 9), 27 cm as a lying guitar came up. Cello and guitar lie on their back.
- Checker: scripts/pop-check.cjs + pop-page.js (needs solid-check.cjs, solid-parts.cjs).
## Next (coordinator): on fix/item-models11 from the ready sha, the sweep's list, worst first (none cured yet)
One helper first ("taken from / put to a real place"), not nine cures. 1 = BUG-244, 2 = BUG-245, 3 = BUG-246, 4 = BUG-247. js/assembly.js and the wood lathe: agree with Workshop #22 (session_014qc4kLgcyGpHowUWHsTgDo); the copper-clad blank: Electronics floor #8 (session_014qc4kKNZ1Ko8zpgA37WBV3). Then pop-check.cjs: the harmless ones known by name (smoke, print layers, stand-ins while loading) so that its number can reach 0, plus garage, woodshop and north building jobs; it becomes a gate: no set may raise its number.
1. Machine jobs: stock and product come into his hands from nowhere: copper-clad blank, sheet and plate (pcbmill, laser, plasma, migtig, 10 times), bowl blank and turned bowl (woodturning; the bowl then vanishes). js/machines.js, js/woodshop.js, js/pcb*: Workshop #22's files, agree.
2. The new 3D printer: into his hands from nowhere, set down at the bench and gone (live2, 5, 6).
3. The e-scooter's charging cable comes and goes by itself (20 + 20 times, js/escooter.js); the e-scooter jumps 0.6 m at "Bringing the bike home".
4. A cut-resistant glove jumps 0.4 m at the plasma table.
5. Not looked at: the first seconds after loading (house, storehouse, museum, shelter models in for their stand-ins), vehicle models in for stand-ins, decks on the stairs.
Runs: jobs of sla fdm pcbmill laser plasma migtig glassstudio woodturning, live1 to live6, town, indoors, drive1. garage and woodshop never started in the checker (0 s); farm and the north machines' jobs give nothing or were not run.
## Open
- BUG-227: Workshop #22 was asked whether they cure it; no answer yet.
- A north building job with a forklift not seen live since the change (without one: the sheet is set down, the rest goes home on the trolley, seen).
## Commands (NODE_PATH=$(npm root -g); build:site first, copy _site for each run)
node scripts/item-probes/grip.cjs SITE PORT "A|B" [out.jpg] | jobtrolley.cjs SITE PORT sla none|load|push|arms|down|back | SITE=<copy> JOBS=2 node scripts/pop-check.cjs job-,live,town out.json
