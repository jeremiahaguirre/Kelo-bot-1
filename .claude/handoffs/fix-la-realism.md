Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-realism, code head fd8d5002, pushed. Owner: LA #2 (js/la*.js except lawallet.js). main merged at 49529508; origin/main has moved since. fix/job-times is inside: this goes live AFTER fix/audit-life. No attribution lines, no force-push, no PR, no merge.

Done
- BUG-60: called home he ends the activity early (js/latrip.js laCalledHome, laWait, laJobLeft; wheel, cruiser, sits, shops, studio). Live, from "Come home" to done: wheel 121 s, bike rental 33 s, Sky Lounge 111 s; each time home, nothing stuck, next visit's day started.
- BUG-61 live: reload on the ride home, he stays home. BUG-67 live: reload mid-visit, he sets off for LA again.
- BUG-63 live: one pickup bought, three tries, wallet charged once.
- BUG-80: 4 trips, kept per trip after the first: main 14.7 MB heap + 42.2 MB buffers, now 1.3 + 0.3. Causes: shader queue and lamp list (shaderwarm.js shaderWarmForget), activity list (laAddActivity), crowd list, landmark notes (longterm-world, nextgen-world), refitted shapes (surfaces.js).
- BUG-81: real strawberry cone, new paper cup and root beer float (Blender, sizes from webstaurantstore.com), seen in his hand.
- Lamps (task 4): no fault found, nothing changed. Count constant at 13 places, in/out of 2 shops, at 22:00 (Medium 5 point + 6 spot, High 5 + 8). Lift and Kuber rides not measured.
- Look: bike path is red asphalt, roads and boardwalk in real colours. Pictures: qa-results-la-realism, folder la2.

Next
1. git merge origin/main: conflict in js/landscape.js.
2. Two kinds of palm: naturemodels.js:438 swaps only the first palm pair, not W.palmExtra's (js/lalook.js laLookExtraPalms). Read, not proven.
3. Station hall: earth for a floor, empty (js/lamap.js, the transit hall).
4. Blank walls: stage sides (js/lastudio.js), shop sides nearly black (Bright Byte, Star Lane east). Bank backs not photographed.
5. Lobby plants as green balls; plaza paving still dark; boardwalk has no board joints.
6. BUG-85 arcade joystick (js/lacoast.js laPlayArcade): main's kelo-ik.js now swaps hands to their own side; not checked live.
7. Full gates, then "ready for trial <sha>" to @parent, saying it comes after fix/audit-life.

Open, not verified
- Affected tests (234 files): 2286 pass, 0 fail, 8 skipped. NOT run on it: npm test in one go, build:web, smoke, old save. Look at Low and Medium not checked; no frame times for the paving.
- Proof shortcuts: drawing off, he was put at the place and at the station; walks and the ride home speeded up after the activity ended. BUG-67: I freed him by hand after the reload.
- SURFACES.asphalt tile 3 m is an estimate. Test edits in tests/job-timing.test.js are stand-ins for main's new garage and lathe steps.

Commands (after npm run build:site)
- node scripts/la-home-proof.cjs reload-ride | reload-visit | pickup | coast:wheel   (VERBOSE=1 for progress)
- node scripts/la-memory-probe.cjs 4 [--why]; node scripts/la-lamps-probe.cjs --graphics high
- node scripts/la-look.cjs _site high <outdir> 13 'street,l-*'   (l-* = the look list)
- Blender export needs numpy for python3.12: pip --target <dir>, then PYTHONPATH=<dir> blender --python-use-system-env -b -P <script>
