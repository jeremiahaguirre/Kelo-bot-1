Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-realism, code head 04dd2fb, pushed. From origin/fix/job-times with fix/la-entry a3256c6 merged in (main 0caf8b7 included).
Owner: LA #1 (js/la*.js except lawallet.js, plus tests). No attribution lines, no force-push, no PR, no merge.

Done
- fix/la-entry a3256c6: ready for trial, reported (BUG-31, 37 renderLaStore, 44, 60 part, 61, 63, 64, 65, 67). Full gates passed there.
- Merge: laLifeStop keeps job-times' arrival checks and la-entry's 15 min wait; laTripReturn clears `resume` first.
- Hollywood fronts (ideas of 14fd5e4 in today's js/lahollywood.js): department bays, awnings, lanterns, tiles, neon. Star Lane's old box T-shirt racks left out on purpose (real stock is there now). tests/la-fronts.test.js.
- laMergeStatic: mirrored things no longer merge inside out (js/latrain.js).
- Towers: curtain wall 1.5 m bays, storeys 3.7-4.2 m (were 0.47 m). tests/la-towers.test.js.
- Pictures: branch qa-results-la-realism 0e87967 (glare main vs guarded, day and night survey, fronts).

Next
1. White glare on Medium/High (also on main): NaN pixels from three's perturbNormalArb on thin edge-on boxes with a bump map (M.yellow, M.paint). Asked the coordinator whether Performance render #1 adds it at look.js:157 or LA may: in ShaderChunk.bumpmap_pars_fragment replace "return normalize( abs( fDet ) * surf_norm - vGrad );" with "vec3 kn = abs( fDet ) * surf_norm - vGrad; return dot( kn, kn ) > 0.0 ? normalize( kn ) : surf_norm;". Proven headless in a scratch copy: 61 -> 0 bad pixels, 5 of 5 spots clean.
2. Bike path laid in giant bricks: js/laboulevard.js laBuildBikePath (laDressAllSteps in js/lamap.js picks 'brick' for any red colour).
3. Two kinds of palm: naturemodels.js:438 swaps only the first palm pair, not W.palmExtra's (js/lalook.js laLookExtraPalms). Cause read, not proven; naturemodels.js is not LA's file.
4. Station hall: ground shows through the glass, hall empty: js/lamap.js laBuildStation (the transit hall).
5. Blank walls (studio stages, bank, shop backs), near-black asphalt by day, lobby plants as green balls.
6. Full gates for this branch, then "ready for trial <sha>".

Waits on: the answer to 1; fix/job-times and fix/la-entry merging to main first.
Open, not verified: BUG-60 to 67 fixes live (unit tests only); black blocks at home from the same NaN; any real GPU or Windows; Medium not compared for la-entry; a lamp switched on in LA may still rebuild shaders (shaderwarm's stand-in lights are not on LA_LAYER); the new towers' effect on frame time.
On this branch only affected tests (189 files), build:site and smoke ran. NOT run: full npm test, build:web, old save.

Commands
- node --test tests/la-entry.test.js tests/la-home.test.js tests/la-fronts.test.js tests/la-towers.test.js
- npm run build:site && node scripts/la-entry-probe.cjs --graphics high   (freezes, about 2 min)
- node scripts/la-look.cjs _site high <outdir> 13 'street,plaza,f-*'   (stills; hour 21 for night)
