# LA expansion QA (branch agent/la)

## 2026-12-01 — measured
- Trip there and back (stand-in home station): completed, 0 page errors; LA build 136–334 ms behind the tunnel black.
- Purchases: LA snow globe ($14) and fedora bought in LA; after the train home both are in belongings + unstoredItems; LA disposed, camera back on layer 0, state.isBusy false.
- Old save made by main's code (farm.earnings 1234.5): loads on agent/la with 0 page errors; wallet 1234.5 with one migration ledger line; expansion off = 0 LA objects; unlock/lock toggles cleanly.
- Acting job (diner): audition → make-up → 3 takes → fee $380 credited (300 → 680), poster in Museum (1), still 4.6 KB.
- Clip player: 0 builds before Play; plays (replay data); geometries 815 → 906 playing → 860 after close (leak vs drift not yet separated).
- npm run build:site passes (140 scripts, no duplicate top-level names).
- Screens: shots/2026-12-01 (deviceScaleFactor 2). Test scripts: qa/.

## 2026-12-02 — measured (agent/la 498f0c8)
- Walk-through audit (every LA activity run once, each scripted walk segment ray-tested at knee/waist/chest ±0.3 m against LA solids):
  32 → 14 → 3 on full runs (19/19 activities ok, nothing left carried); after the last fixes the affected activities re-ran at 0
  (food stalls 3 runs at 0; Pacific Surf, arcade, studio acting 0). A final full 19-activity run on 498f0c8 has not been done yet.
  Moving traffic cars are excluded from the audit (they stop for him); crowd people are excluded (separate check pending).
- Real bug found by the audit: shop front walls ignored openings listed out of order, so the arcade door (and its windows) were walled over. Fixed.
- Page errors: 110 in one run (paused async home routines returned undefined; noticeNewPlaces().catch threw). Fixed: 0 in every run since.
- Draw calls, beach-shops view, Low: 1056 → 654 per frame (identical plain materials shared before merging; roofs and the wheel merged;
  the sign's letters on one atlas = one mesh; interiors cast no shadows). Per-frame by view (q-after2.log):
  - Low (1 render per frame): hollywood 267, studio 459, downtown 297, station 266, pier 378, beachShops 664, motors 271, park 227; tris 246–294k.
  - Medium/High run post-processing (63–66 render() calls per 3 frames), so their calls per frame are about total/3:
    Medium 264–814, High 286–861 (beachShops highest). Not yet reduced further: next is district sectioning (far interiors/props off).
- Renderer geometry count grows only when new parts first come into view (scene objects constant at 1945; flat when the camera stays still): upload, not a leak.
- LA build time behind the tunnel: 353 ms (Low), 371 ms (Medium), 404 ms (High).
- Home activity card no longer shows home text in LA ("Found a Workshop" / dream summary): it now refreshes while he is away.
- Gates on 498f0c8: node --check all js, no duplicate top-level names, npm run build:site passes (142 scripts).
- Shots: shots/2026-12-02 (dsf 2), 8 districts × Low/Medium/High. Note: the 2026-12-02 shots were taken before the card fix, so they still show the stale home card.

## 2026-12-02 (later) — on agent/la merged with main 5bc95a0 (map2026)
- Merge of origin/main: no conflicts; node --check all js, no duplicate top-level names. Stand-in station removed: LA uses
  railHomeStationInfo + railLinePoints only (guard: no station/line = no trip, laTripTeleport refuses).
- Real trip on the home map's station (merged.js, dsf 2): locked = 0 LA objects; Valley Station (LA line), line 730 points;
  to-station → ticket → waiting → boarding → riding-out → tunnel → LA; bought LA snow globe ($14, Star Lane); acting job
  "Diner at Dawn" (+$380): 5000 → 5366; train home → home: LA world gone, 0 LA objects, camera layer mask 1, isBusy false,
  snow globe + ticket stubs unpacked into his things; 0 page errors. Shots merged-arrive-LA / merged-back-home.
- Full walk-through audit on 498f0c8: 1 (Star Lane exit diagonal) → fixed (exits keep to the aisle); 6 aisle shops × 2 runs: 0, 0 errors.
- 5 round trips (rounds2.log): scene objects and JS heap back to baseline every time; textures +17..+20, geometries +50..+70,
  programs +16..+17, flattening from trip 4. Found and fixed a real leak first: each crowd clone's skeleton bone texture
  (8x8 DataTexture) was never disposed, +26 textures per trip (textures were +238 after 5 trips before the fix).
- Regressions on agent/la 72cb5d5 (qa-tools harness.js, unlock off): reload, ui, chat, vehicle, haul, basement — each "page errors: none"
  (regress.log; chat's mocked unknown-word lookup took 486 s in one reply, not compared with main).
- Save in LA, reload (saveinla.js): saved in LA with a snow globe in the bag ($486, botPos on LA coordinates) → after reload: phase home,
  botPos (103,-3) at the home station (not LA), 0 LA objects, camera layers 1, unlocked, wallet $486, snow globe unpacked into his things, 0 page errors.

## 2026-12-02 (evening) — agent/la 98aa09d
- Draw calls per frame (q-after3*.log; Medium/High = total over 3 frames / 3, their post-processing renders ~22 times a frame):
  | view | Low before→after | Medium before→after | High before→after |
  | hollywood | 267→186 | 264→230 | 273→176 |
  | studio | 459→363 | 572→437 | 630→550 |
  | downtown | 297→244 | 440→322 | 483→440 |
  | station | 266→248 | 374→322 | 420→396 |
  | pier | 378→316 | 550→460 | 588→506 |
  | beachShops | 664→534 | 814→667 | 861→704 |
  | motors | 271→226 | 418→322 | 462→396 |
  | park | 227→187 | 352→276 | 420→352 |
  Causes: the home caster sweep (updateShadowCasters) was turning every LA mesh's shadow back on (LA meshes now castLocked);
  on Low small props (<1.2 radius) and people cast none; shop goods one instanced mesh per shelf. Shadow pass at beachShops Low ~300 → ~144.
  Sign letters unchanged on Low (bright glow on High is bloom). 0 page errors at all levels.
- Crowds and traffic (crowdtest.js, 120 s while Kelo strolls, Medium, 45 people, 9 cars; distinct events):
  first run: people through solids 0, person-person overlap 60 (one pair stuck at the studio gate: a walker blocked by a person standing
  still waited for ever; two walkers stopping on one spot), person-Kelo 0, cars through solids 0, off road 0, car-car 0, car-person 0, car-Kelo 0.
  Fixes: walkers pass people standing still on the other side, never stop on an occupied spot, keep a 0.55 gap (0.9 from Kelo).
  final run (crowd3.log): every count 0; 0 page errors.

## Looks pass (to the owner's sheets), High, dsf 2, HUD hidden — shots/looks/looks-{before,after}-high-*.png
- Hollywood (A-101, C-102), agent/la 3b14eed: the four storefronts stood 28 m wide on ~41 m lots, so the boulevard showed
  ~18 m gaps of bare hillside between shops. Added side bays either side of each front (A-101's flanking bays) in each shop's
  own materials (maroon+gold, steel+aluminium, stucco+terracotta, blue+white with gold stars), lit display windows, plinth,
  cornice, awning; closed (not enterable), on the lot behind the sidewalk. Gaps now ~6 m as on C-102. 0 page errors.
  Not done yet vs A-101: Star Lane's tall deco marquee fins; Sunset Threads' ornamental frieze.
- Studio lot (C-103), agent/la 2624c70: backlot false fronts were flat colour slabs (black door, grey patch) with the same colour
  on the back. Now painted set flats: pilasters, framed door, shop window with sill, upstairs windows with sills, a canopy on
  brackets above head height with a fascia, cornice and sign; behind, bare plywood with the bracing. All flat roofs (shops,
  offices, Pacific Motors) were textured with a stained wall photo (concrete_wall_003) that read as mud from above; they now
  use a light gravel-ballast roof (gravel_embedded_concrete, CC0, already in the repo). 0 page errors.
  Not done vs C-103: equipment yard contents, honeywagon/trailer parking, Stage 1 and 3 detail.

## 2026-12-02 — full scale (agent/la 2823f96)
- Hollywood Blvd street fixes (shots/sheets/hollywood/looks-street3-high-hollywood-row.png, looks-street2-high-hollywood-west.png):
  real palms (15-22 m, ringed tapered curved trunks, leafleted arching fronds, dead-frond skirt; ~12 m apart; none in front of
  a shop's centre bay so the signs stay in sight), chaparral clumps + dry grass on the hills (replacing faceted boulders),
  sidewalk slab joints and kerb lines, Walk of Fame paver grid with two full rows of 0.9 m stars, tyre-worn lanes and asphalt
  patches, real-size lamps/signals/benches/bins (they were ~0.6x), promenade planters, benches, bins, bike racks, signs.
- Full walk-through audit at full scale (all 19 activities): 2 hits at one spot (a coaster support on the walk to the wheel;
  the grip store over a sidewalk was found and fixed just before) -> fixed; wheel + arcade re-run: 0 walk-throughs; 0 page errors.
- Known: paving still reads mid-grey in daylight; other districts keep their old building sizes inside the full-scale map
  until their turn (owner approval of Hollywood first).

## 2026-12-08 — Hollywood street work on fix/std-la (c6af548), measured
- No port needed: agent/la 2823f96 (the approved Hollywood street work) is already an ancestor of origin/fix/std-la; each piece
  checked present on fix/std-la (palm sight lines, real palms, chaparral, paving joints + Walk of Fame stars, real-size lamps,
  signals, benches, promenade). No branch pushed (fix/std-la-hollywood would be identical to fix/std-la).
- Gates on fix/std-la c6af548: node --check js/desktop/scripts/tests all pass; duplicate top-level names: none; npm test 133/133;
  build:site ok (_site 43.9 MB, 166-file manifest); build:web ok (167 scripts + 18 LA scripts bundled).
- Live walk (Playwright, High, LA loaded through ensureLaLoaded): stroll + Sunset Threads + Bright Byte + Casa Luz + Star Lane,
  all ok; 0 page errors; walk-through audit 2 hits at Casa Luz's door in the multi-shop run. Not reproduced: Casa Luz alone
  twice = 0; the door sampled every 100 ms during a visit was fully open (1.00) at every sample around his crossing; the audit's
  exact rays at the door hit nothing with the door closed, after a visit, or forced open. (The audit tests the scene as it stands
  at the end of the run; the new real doors from laPolDoor open/close during the visit.)
- Shots: shots/2026-12-08-stdla/looks-stdla-high-hollywood-{row,west,east}.png.

## 2026-12-08 — full gate list on fix/std-la c6af548 (qa-tools c9e5f21 harness, Playwright Chromium)
- Scenarios: reload, ui, chat, vehicle, haul, basement — each exit 0 and "page errors: none" (logs qa/gates-stdla/).
  chat ran to its end (vocabulary check printed); haul tipped 4 loads into the Disposal Pit. Times: chat ~3 min, haul ~10 min.
- Brain test: 122 / 122 passed, page errors none.
- With the earlier: node --check all, no duplicate names, npm test 133/133, build:site and build:web ok, Hollywood live walk 0 page errors.
- Not run: old-save load on this branch. Note: fix/std-la has moved on since c6af548 (other machine's proof references 087e35e).
