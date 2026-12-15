Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch integrate/std (NOT merged to main). Main merged at d96a912.
## Done (commits on integrate/std)
- Tower rooms: sky lounge, core lift (landing doors), penthouse, js/latowerrooms.js (LA bundle); tests/tower-rooms.test.js.
- Mega builds: real quantities (8b5ee65), stage hours x0.1 on the world clock, forklift asked for as a vehicle (1ec4db4/caa7af5).
- Stage materials stay at the site between sessions (04f921c); sent-away sessions stop cleanly, food/drink stop at 45 (733c1d5).
- Walk detour logger: pathDetourNote (448b8e3) + pathTripTrack (6b19ab6): window.keloPathDetours, kind 'trip'; tests/path-detour.test.js (6).
- Firewood double-split fix is on its own branch: fix/firewood-one-worker 6ebb9c6 (from main 16c2e5a), NOT merged.
Gates on this head: npm test 876/876, builds ready, six scenarios page errors none, brain 122/122 (old-save check and screenshots not rerun).
## Next
1. Merge fix/firewood-one-worker to main (owner: nature machine; js/landscape.js workFirewoodPile).
2. (127,-68) firewood detour: NOT reproduced. Tree must be east of town; (35,-4) is off-limits (startJob refused). Rerun .../probe/fw.js idea: chopTree on a tree near (61,1) with readyToOperate forced true, read window.keloPathDetours; name the router from the trail. No collider/model mismatch traced.
3. q13j (boathouse stage 2 deck + forklift): never finished (killed by restarts). Last seen: 40 boards hauled, screws set, 4 sessions, ~0.3 of 2.3 world h. Probe: scratchpad/probe/q13.js (env KELO_ROOT PORT MEGA PRE). Report materials, hours, max per-frame step, page errors.
4. Still short: Tower A roof stair has a door but no flights; steel footbridge erection has no crane; procedural wood texture shows big rings.
## Waits on
- Nature machine for the firewood pile guard merge; nothing else.
## Open findings (unverified)
- Why mega sessions are slow between sessions (skill practice, forklift-return job): seen in q13i, not measured further.
- Old-save check and screenshots were not rerun on the latest merged head.
## Commands
- `npm run test:affected`; syntax: `for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done`
- dup names: `grep -ohE '^(function|const|let|var|class) [A-Za-z_$][A-Za-z0-9_$]*' js/*.js | awk '{print $2}' | sort | uniq -d`
- full gates: npm test; npm run build:site; npm run build:web; harness scenarios reload ui chat vehicle haul basement; brain.js.
