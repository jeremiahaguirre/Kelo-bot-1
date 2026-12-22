Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-fronts (LA shop fronts #1, BUG-188). Code head 8e8d99b0, merged into trial/fiftieth (5310794c). Main merged at the 4ceebbfe step; main's commits up to 16:33 UTC were notes only.

## Done
- Old branch fix/std-la-hollywood-fronts: already in the code, nothing missing (compared in code and pictures).
- js/lafronts.js: surfaces (laFrMat), painted tiles (laFrTiles), signs (laFrSign), awning print, neon tubes (laFrNeonWords), gooseneck lamps, light on walls (laFrPool, joined by laFrDone: one mesh a shop, not drawn by day), window panes joined (laFrJoinGlass), door bulbs (laFrDoorBulbs).
- Shops joined in their own steps (js/lahollywood.js laHollywoodShops): no step longer than before beyond noise.
- Meshes per shop -3 to -15 on Low and High. Frame time 22:00: Low 13 to 15% lower, High no measurable change (software renderer).
- npm test 3061/3061, both builds, smoke 0 errors, a save made in LA on main e21c5937 loads with 0 errors.

## Next (coordinator, 2026-12-22 16:36 UTC), on a new branch fix/la-fronts2 from origin/trial/fiftieth
1. BUG-218 (not in tasks.md yet when this was written): every LA shop lit from inside while open (warm at Sunset Threads and Casa Luz, cool at Bright Byte, coloured at Star Lane), a dim night light when closed, a soft pool of light on the pavement before the glass. No new real lights if a baked glow does it; no visible quality loss, no dearer frame, Low and High.
   Start: laFrPool/laFrPoolsDone (its quads stand upright: a pool on the pavement needs a flat kind), W.nightMats (driven at js/lamap.js laBuildWorldSteps, once a second, by the sky's darkness only: it knows no opening hours), laShopLampMat and laInteriorLight (js/lashops.js).
2. BUG-178: the room light comes on at once as he enters: laInteriorLight(shop) sets L.intensity in one go (js/lashops.js about line 1049, called at 778 and 803). laHallLightFrame below it already eases the same light; it is the model to follow. Performance #6 (session_014qc4kHh1TswtMBiLHQNCRx) was asked whether it has begun; no answer yet when this was written. Do not start 2 before the answer.
3. Whole arrival trip live, train to shop and home, Low and High, in parts: no frame over 100 ms that the trial does not have. scripts/la-entry-probe.cjs --graphics high --there-only did not reach LA within its own limit here, on the build before the fronts either; Low not tried.
4. Full gates on a clean checkout, before/after sheet, sha to the coordinator.

## Open findings
- Never measured: a real GPU, Medium, frame time at noon (alt.cjs ran out of time).
- Whole arrival trip unproven (see 3).

## Commands (npm run build:site first; copy _site away per build to compare)
- Pictures, draws: node scripts/la-fronts.cjs <site> high <out> 12,22 all front 0 (about 95 s alone). At most two browsers at once: with three on 4 cores the start alone took over 57 s, on the build before the fronts too. Views: front, near, left, right, street.
- In .claude/handoffs/fix-la-fronts/ (give absolute site paths): alt.cjs A B level hour frames (alternate frames; SHOPS=casaLuz picks shops), count.cjs site level (meshes, shadow casters), steps.cjs site level (build steps), MAIN=.. SITE=.. lasave.cjs (save made in LA).
- Tests: node --test tests/la-fronts.test.js tests/la-shop-stock.test.js
- Letters laid over lamp light need renderOrder 3, or the light washes them out.
