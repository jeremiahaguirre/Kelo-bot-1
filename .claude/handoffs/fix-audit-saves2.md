Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/audit-saves2, started from fix/audit-saves 13530932 (main 24c85912 merged in). No new code on it yet, only this file. Leave fix/audit-saves alone: its trial is running.

Done (all on fix/audit-saves, 13530932)
- BUG-01 to 15, 17, 18, 26, 27, 28, 30, 34, 37 (machines.js, shopkeeping.js) and 69. 1793 tests pass, 0 fail, 8 skipped; build:site, build:web, smoke 0 page errors.
- Rules the code now follows: the fix/audit-saves line at the top of GEMINI.md section 5.

Next (coordinator, 2026-12-21)
1. BUG-70 [read only so far]: phone settings lost at launch. js/native.js loadMemory moves every localStorage key that passes ownKey (kelo1_*) into its files and removes it, but the settings are read from localStorage: perf.js:27/65, explore.js:45, eyecam.js:124, main.js:849, portal.js:218, plus menuui.js, kelo-body.js, kelo-model.js, skins.js, talk.js, shopkeeping.js (contact), desktopupdate.js.
   - Move only the keys the game reads through keloStore: KELO_DISK_KEY in js/memory.js is that list. native.js loads before memory.js, so it needs its own copy; add a test that the two are equal.
   - Settings already in the files must be found again: put them back into localStorage once, only where localStorage has none.
   - Trap: perf.js reads at script load, before the files are read (loadMemory is async). Check each reader's timing.
   - keloSaveStore.getItem (memory.js) falls back to the files for kelo1_* keys; keep backups right. Tests: tests/save-backup-stores.test.js has a fake phone and a fake Capacitor to copy.
2. BUG-72 [read only so far]: an FDM print that should fail comes out good. additive.js:211 rolls `fail` inside the stop, wsCycleStep then sets run.leave and he leaves; wsCollectCycle (machines.js) runs its own collect stop and plan.finish, so `return false` at :226 counts for nothing. After a reload the plan is made again and `fail` is lost.
   - The outcome has to be saved on the cycle record and be found when he collects. See additive.js:273 (resin) and the other `fail`/printFailChance uses for the same fault.
   - A collect that returns false sets the order to 'waiting' and it is made again (makerOrderAfterRun, shopmaker.js). Check what a build part, a queued job and a board order do; the coordinator wants a fair remake or refund.
   - machines.js belongs to Workshop #10: fewest lines. workshop-work and the ws branches have plan.collect(ctx, title, rec) and plan.cleanup in wsCollectCycle; fit those.
3. BUG-13: confirm or rule out harm. On main parkMoveOld (machinepark.js) runs on every load; look for a heavy machine that legitimately stands within 0.6 of an old spot (YARD_SLOTS, YARD_OLD_SLOTS, rwParkingSlots, YARD_HEAVY_BAYS[1] for the excavator) and is moved on load.
4. Then: affected tests, push, short report (at most 10 lines). No PR, no merge.

Not ours: BUG-71 (Museum plants) world+chat #1; BUG-73 (forklift and pad crate) Driving #19.

Open findings
- Windows and phone storage was only simulated, never run on a device.
- An old save may hold finished hands-on cycles (BUG-69); each gives one extra item once, after a reload.

Commands
- node --test tests/save-*.test.js tests/saved-fields.test.js tests/shop-order-cycles.test.js
- npm run test:affected; npm run build:site && npm run smoke
- Merge check: git merge-tree --write-tree HEAD origin/fix/<branch> | grep CONFLICT
