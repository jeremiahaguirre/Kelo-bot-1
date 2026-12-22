Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models9 (Item models #12; trial/fiftyfifth 9e96ab8 merged in at 3cd6b6f)
## Done
- Part 1 = c24dc4e, reported READY: full gates 3160 of 3161; the one failure (tests/plain-clock-moves: js/metalbench.js, js/trackservice.js) is in trial/fiftyfifth by itself.
- BUG-104: js/loadingbays.js. state.trolleyAt follows the trolley while he pushes; state.trolleyTote { names, held } is what lies in the tote. After a reload: trolleyToteRestore, trolleyToteAtLoad; trolleyBringHome, then trolleyUnpack one thing at a time. A job that starts again with the tote still loaded uses it (trolleyFree(names)): unit test only, not seen live.
- BUG-222: js/heavygoods.js `wait` on a record: still with the post; heavyComesNow (he is 20 units off and the camera does not see the place, or 3 minutes). A job that wants one makes room itself (heavyMakeRoom): live, first pallet to the yard, second to the Workshop, 139 s, 0 jumps (JOB=53.5,4.4 postturn.cjs). BUG-223: HEAVY_POST beside the start of Workshop Road.
- BUG-172: seven models in tools/blender/items/models; imBackpackModel, imBurlapSackModel (js/itemmodels.js); js/longtools.js `board`, `inward`, `half`; "A canoe paddle" was taken for a canoe (js/trips.js).
## Open
- The empty tote appears on the trolley with the first thing and vanishes when it is empty or set down in the Workshop.
- Over 600 kg or 3.7 m still appears in the pallet yard or at the site (the delivery's own truck or crane), as before.
- A cello is laid down on its front. The surfboard indoors is only measured in tests/long-tools.test.js (a box of its size), not seen in a building.
- The four Post Office places: way home seen live (0 jumps), hands not measured there.
- Skins #4 was asked how a backpack sits on the new bodies: no answer yet. He carries it by its loop, nothing touches his back.
## Commands (NODE_PATH=$(npm root -g); build:site first, copy _site for each run; Blender needs apt-get install python3-numpy)
scripts/item-probes/: jobtrolley.cjs SITE PORT sla none|load|push|arms|back | postturn.cjs SITE PORT ["name|name"] | hold.cjs SITE PORT out.jpg "a|b" both | putdown.cjs SITE PORT out.jpg "a|b" | oldsave.cjs OLD NEW PORT plant|bar
