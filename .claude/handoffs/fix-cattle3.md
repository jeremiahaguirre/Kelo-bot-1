# Handoff: Cattle #3 (2026-12-24), branch fix/cattle3 (from fix/cattle2 e064a84 + fix/farm-inside4 12ab081; main not merged in)
Follow GEMINI.md section 3 Blender rules and 4.5 owners. Push only to this branch or its successor; no AI lines in commits; no pull request. Report to the coordinator, never to Jeremiah. Read fix-cattle2.md and fix-cattle.md for how the bodies work. The look is approved ("Yes, the cattle and the waves look right", 2026-12-24); going live is Jeremiah's own yes.
## Done
1. The herd by itself (js/cattle.js cattleStride, cattlePose; js/farm2view.js):
   - Hooves: each goes by its own place's way. In turns they had been left up to 0.37 m behind, off the ground and dragged; they snapped as she stopped. The leg reaches smoothly, no longer in fixed steps.
   - The calf's lifted, crossed hoof: the bones' rows were kept for life and given out again after 64, so two could wear one row. Now a row is given out anew every frame. LIKELY the cause, not proven: it was never seen again to compare.
   - At the feed she eats with ears laid back through the headlock (she lay down there with her head in it); she goes all the way into stall, feed and water; head low under the neck rail until she has backed out; called away from the waterer she backs straight out (she went over the stalls).
   - Barn floor also while she is on her way out (she sank 0.42 m the moment the morning came); over the slab's edge and the curb her trunk tilts and goes up as she walks.
   - Calves keep by their mothers.
2. Him: cattleTouch gives the place on her drawn skin for each hand, cattleHalf her width at her age (his way round her, js/solid.js bodies, where he stands). She gets up for him. A dead one goes over her lower hooves, no longer hanging halfway.
3. Old dairy-cow.glb and beef-cow.glb out, with their lines in tests, licences and tools/blender/animals. Until the new files are there the shapes in code stand in.
4. Far away (over 34 m on High) she is moved every third time, out of the picture every sixth.
