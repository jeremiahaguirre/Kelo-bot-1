# Visit the Workshop chooser, round 7 (fix/std-workshop 3260f0c)
Built site, Chromium SwiftShader (1-2 fps), desktop 1280x720 and phone 390x844, deviceScaleFactor 2.
- 00: the chooser open; 01-11: one shot per option (hangar, wing, f1-f3, north building n1-n4, garage hall, big hangar).
- Each option: lands on its own floor and area, eye 1.55 above that floor, on a free spot (log.txt).
- 20: north stair up floor 1 -> 2 (walked onto the up flight); stair down 2 -> 1 also proven (log).
- 21: the 20 t freight lift panel on the floor-1 landing ("1 2 3 4"); ride to floor 4 lands on floor 4 (log).
- 22: floor 4, machines list -> Laguna card. Workshop floor 3 stair down to floor 2 (log; was blocked before).
- 30/31: phone chooser (starts under the stats card, scrolls) and phone HUD on floor 4 (doc width 390).
- Page errors: desktop 0, phone 0. Old save: not checked (no saved-state change).
Run: KELO_ROOT=<checkout>/_site node visit.cjs <outdir>   (ONLY=1 for stairs and lift only)
