Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/weld-look (Workshop work #22), from main 5c15c54c. BUG-230, Jeremiah's welding video. No attribution lines, no PR.
Cause, measured on main in the same job ("TIG welding part 3 of 4", 2 a.m.)
- The arc's lamp gave 28 to 55 candela 0.15 units from the plate, on top of three glows one on the other; sparks were round points; a material's colour is read as sRGB (js/lighting.js), so a "bright" colour of 3 is 14 in light.
- The bead stopped at 140 ripples for the whole piece: from part 3 on there was none. The big yellow lump was a decorative weld blob of the finished model (js/materials.js) taken off the stock and welded on as a part.
- A box on a post was welded along its own edge, in the air.
Now
- js/weldlook.js (loaded after js/matterstate.js: it needs vKeloWorld): the arc, its light, sparks, bead, tools, hands, rod, lens. WELD_ARC, WELD_BEAD, WELD_LENS hold every number.
- One lamp still (forgeArcLight, decay 2.001 marks it in the shader): softened near, glints capped, stopped by his body (7 bars) and the table. No shadow map, no new lamp. Intensity goes by the exposure: the same by day and night.
- assets/models/workshop/weld-tools.glb: TIG torch, MIG gun, tongs, filler rods. The torch leans the right way along the seam, both wrists turn to what they hold, the rod is taken from its tray, dabbed every 0.9 s, laid back.
- From his eyes: the hood's lens (js/weldlook.js weldLensFrame), a narrower view on the pool; he bends his knees for a joint under an overhang.
- Welding anywhere else (js/scene.js, keloWeldPose) uses the same arc (weldRig.loose).
Checks
- node scripts/weld-look.cjs <out> tig|mig|stick <hour> high|balanced|fast [eyes,follow,explore,side]: pictures of that job and the white in them; JOB=1 the whole piece with his hands measured (2 min); CLIP=6 CLIP_VIEW=eyes|follow an mp4.
- tests/weld-look.test.js: white share and size, light by day and night, streaks, the joint, real sizes, the bead's room.
