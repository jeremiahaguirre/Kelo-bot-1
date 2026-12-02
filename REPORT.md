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
