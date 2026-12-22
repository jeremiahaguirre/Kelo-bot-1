Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models9 (Item models #12; trial/fiftyfifth 9e96ab8 merged in at 3cd6b6f)
## Done
- Part 1 = c24dc4e, reported READY: full gates 3160 of 3161; the one failure (tests/plain-clock-moves: js/metalbench.js, js/trackservice.js) is in trial/fiftyfifth by itself.
- BUG-104: js/loadingbays.js. state.trolleyAt follows the trolley while he pushes; state.trolleyTote { names, held } is what lies in the tote. After a reload: trolleyToteRestore, trolleyToteAtLoad; trolleyBringHome, then trolleyUnpack one thing at a time. A job that starts again with the tote still loaded uses it (trolleyFree(names)): unit test only, not seen live.
- BUG-222: js/heavygoods.js `wait` on a record: still with the post; heavyComesNow (he is 20 units off and the camera does not see the place, or 3 minutes). A job that wants one makes room itself (heavyMakeRoom): live, first pallet to the yard, second to the Workshop, 139 s, 0 jumps (JOB=53.5,4.4 postturn.cjs). BUG-223: HEAVY_POST beside the start of Workshop Road.
- BUG-172: seven models in tools/blender/items/models; imBackpackModel, imBurlapSackModel (js/itemmodels.js); js/longtools.js `board`, `inward`, `half`; "A canoe paddle" was taken for a canoe (js/trips.js).
- Hands at the Post Office places, live, four things: 6.7 cm at most there, 7.7 cm on the way home, 0 jumps.
## Next (from the coordinator, not started)
1. BUG-240: the tote has a home on a shelf; he takes it from there and puts it back. Now trolleyToteOn (js/loadingbays.js) makes it when the first thing is fetched; trolleyUnpack removes it when empty; wsSetDownSupplies (js/machines.js, setCarriedObject(null)) lets it vanish at the machine. js/machines.js: agree lines with Workshop #21. Old saves: state.trolleyTote { names, held } must still load.
2. BUG-241: over 600 kg or 3.7 m comes into the pallet yard with the post truck or the forklift, never by itself. Now heavyMatch (js/heavygoods.js: `r.at === 'post' && !heavyMoves(r)` -> 'home') and heavyOutThere, heavySiteOf (at a big build's site). Crane and forklift side: Forklift #4 (session_014qc4kJwswFYG2WmaP1dECr). No motor vehicles in the home town.
3. Full gates, old saves, READY with the sha.
## Open
- A cello is laid down on its front. The surfboard indoors is only measured in tests/long-tools.test.js (a box of its size), not seen in a building.
- Skins #4 was asked how a backpack sits on the new bodies: no answer yet. He carries it by its loop, nothing touches his back.
## Commands (NODE_PATH=$(npm root -g); build:site first, copy _site for each run; Blender needs apt-get install python3-numpy)
scripts/item-probes/: jobtrolley.cjs SITE PORT sla none|load|push|arms|back | postturn.cjs SITE PORT ["name|name"] | hold.cjs SITE PORT out.jpg "a|b" both | putdown.cjs SITE PORT out.jpg "a|b" | oldsave.cjs OLD NEW PORT plant|bar
