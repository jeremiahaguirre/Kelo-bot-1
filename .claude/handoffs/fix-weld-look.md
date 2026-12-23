Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/weld-look (Workshop work #26). trial/seventysixth c5a30f8d merged in. BUG-230, 237. No attribution lines, no PR.
Done by #26 (2026-12-23)
- The crumpled gloves were his wrists: aimed while the arms still hung at rest, both hands were folded back 112 and 157 degrees into their own cuffs. weldHandRound now goes by his forearm as drawn (weldForesDrawn): 0 and 28 degrees, live.
- Gloves (welding-gloves.py, js/weldgloves.js wgSewn, wgHemOff): palm, three fingers (he has three) and thumb sewn from pieces of their own, a hem that keeps its thickness. The other glove pairs are one skin and bend as before.
- Rod nearly along the seam (WELD_ROD.way): his left glove was 7 cm inside the hood, now 4 cm clear (TIG, part 2); MIG's right glove 0.8 cm clear.
- Arc: no new lamp. WELD_ARC.light, soft, scatter (bare metal throws it back all round, in the shader), whiter core. The task light of js/workshopbuilding.js stood 40 cm over his hood and burned a white spot into it: over the table now.
- Bead: darker dimes with grooves, the heat colours as a film that only darkens (multiplied), strips bent round a curve.
- Round parts in js/scene.js buildCreationGroup and js/weldstudio.js. weld-bench.glb (tools/blender/workshop/weld_bench.py): vise, grinder, spray can. MIG gun's neck one smooth bend.
- A part with a painted finish is bare steel on the stock and while welded (weldStockLook); after grinding he sprays it (weldPaintParts).
- Hood on the biggest heads: WELD_HOOD.big, weldHoodBig; numbers from a search in the game.
Tools
- scripts/weld-look.cjs HOT=<port> and scripts/weld-hood.cjs HOT=<port> SKIN=<id>: the scene stays open, POST game code to try it, GET /<view> for a picture.
- node scripts/weld-hood.cjs <out> 11 (PICS=0: numbers only); SEAM=1 node scripts/weld-look.cjs <out> tig|mig|stick 2.1 high eyes,explore,open,torch; JOB=1 TRACE=1 node scripts/weld-look.cjs <out> tig 13 fast. At most two browsers at once: three timed out.
- Cable and body in things: JOBS=1 SITE=<_site> node scripts/solid-check.cjs l10,l16 out.json.
