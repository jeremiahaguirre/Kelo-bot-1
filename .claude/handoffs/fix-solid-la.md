Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/solid-la (Solid LA and farm #1). NOT READY. In it: trial/sixtythird 2da8003a, fix/solid-world 51e34351. Main measured at 54cfb98c.

Done (all by the ONE index and ONE last check, js/solid.js; agreed with Solid world #1)
- Checker: scripts/solid-parts-out.cjs + solid-page-out.js: LA on foot, 31 LA activities, train, LA's cars and people, farm, quarry, built places, north yard, boarding, winter, what he carries. Two hooks in solid-check.cjs, faster gather in solid-page.js.
- solid.js: solid.living (people, cattle), userData.solidMover (LA cars, Kuber), indoorTrip.into (what carries him), solidPutIn (let out of what he was put in, of nothing else), solidWay* (way round where there is no floor plan).
- LA: the walk map asks the index (laWalkFree), index learnt behind the black; people no longer start in one heap, stand clear, solid to him; wheel bar opens under his hand; carousel stepped up to; cruiser mounted from beside.
- Farm: planner grid 1.25 u, each thing marks its own squares; ways out of narrow lanes; hen run gate; side of the shut farm gate by its fence.
- scene.js and motion.js skip o.drawn circles (planning only): standing among them he never got away. LIKELY also the cause of the coordinator's unreached walks to plants, helipad and rail stop (not checked; told to nobody yet but the coordinator).
- Measured, main -> branch (run W5 on cf27439e), "he": home places + winter mail/lift 11.4 s -> 1.6 s, all reached; LA streets 8.5 -> 0.3 s, all 8 parts reached; LA activities 129.2 -> 40.5 s (14.5 + 18.8 s of it are the Sky Lounge lift); person in a bench 5.7 cm for the whole run -> 0.
- After W5, not in those numbers: hen run gate, farm gate side, corner fix, cars see people on crossings (laOnRoad). lado-city-cafe: 98 cm car hit -> 0 touches.
- Winter: north floor 4 soles 0 to 0.5 cm in the floor, lift 0.2 to 2.1 cm; mail in snow fetched; 7 vehicles boarded.
- Tests: farm*.test.js 87, la* + solid* 393, all pass. Full npm test NOT run.

Next, in order
1. Merge trial/sixtyfifth 4770c749 (conflicts: tasks.md, GEMINI.md, solid-check.cjs, solid-parts.cjs: keep both sides' parts, our two hooks and our clock).
2. Two LA trips main finishes and we do not: city:officeTower stops at LA-local 152.7,59.3 (a closed row at z 59.6), coast:pacificSurf at -239.4,77.2 (wall or rack in the doorway). See .claude/handoffs/fix-solid-la/room-map.cjs. Cause not found.
3. Farm again (farmeast, farmwest, farmwork, farmwinter): W5 had 24 walks not reached and 44.7 s in things (main 0 and 26.8 s); the fixes after it are proven only on the hen run corner (dbg) and in tests.
4. Test state for studio:star and downtown:penthouse (needs walkOfFameAt / laLoftU...; not reached on main either). Parts cut short by the 110 s cap: city:park, arcade, beach, foodStalls, skyLounge, studio:act, latrain2: split or raise.
5. Sky Lounge lift: he rides inside the drawn tower body; name it an exception in the checker or cut the shaft.
6. winterday (one unbroken winter day, about 720 game s) never run. Then full gates on a clean checkout, old saves (home and LA), frame time in turns with main on Low and High: none of it done.

Open: walkers and Kelo keep kerb height on crossings (feet about 6 cm over the road, read, not measured). His knees brush fences 5 to 7 cm when he runs along them.

Commands (npm ci, npm run build:site; at most 4 browsers at once)
- SITE=$PWD/_site LOG=1 JOBS=1 node scripts/solid-check.cjs <part> out.json     node .claude/handoffs/fix-solid-la/sum.cjs <folder of json> [pattern] [lines]
- node .claude/handoffs/fix-solid-la/room-map.cjs $PWD/_site
