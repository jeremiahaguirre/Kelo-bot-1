# Workshop layout plan: real sizes, forklift aisles, deeper bay 1, apron (revised 2026-12-08: the new layout is part of the world, not built by Kelo)

No code has been written for this plan. Scale: 1.6 units = 1 m.

**Spec status:**
- "est" marks an estimate.
- "unverified" marks a figure from the research where no spec sheet could be read.
- Sources are listed per machine in [Appendix A](#appendix-a-real-machine-dimensions-and-sources).

## 1. Why the building has to grow

Real footprints, each with its working zone and a forklift pick-up/drop-off (P/D) spot, plus aisles, give these floor areas:

| Zone | Machines (real) | Needed floor | Today |
|---|---|---|---|
| A. Additive (shop floor 1) | 28 m² | ~265 m² | |
| B. CNC routers (shop floor 1) | 40 m² | ~150 m² | |
| A + B together | | ~415 m² | shop floor 1: 10 × 9.4 m = 94 m² |
| C. Machining (wing) | 43 m² | ~185 m² | wing: 10 × 7.6 m = 76 m² |
| D. Electronics (floor 2) | | ~140 m² | |
| E. Garage (floor 2) | | ~260 m² | |
| D + E together | | ~400 m² | floor 2 decks: about 80 m² |
| F. Glass (floor 3) | | ~80 m² | |
| G. Wood (floor 3) | | ~180 m² | |
| F + G together | | ~265 m² | floor 3 deck: about 60 m² |

**How "needed floor" is worked out:**
- Each machine gets a cell of (W + 1.2 m) × (D + 1.2 m): 1.2 m between machines, and a 1.2 m standing / P/D strip in front.
- Machines face 3.5 m aisles from both sides.
- There is a 0.31 m margin each side of every aisle.

**The Waldrich Coburg Taurus is not in these totals.** Even the smallest TAURUS 25 has 2.5 m clearance width and a 2 × 4 m table. It is a foundation-mounted gantry mill of many tonnes. Its footprint was not found; my estimate is about 6 × 11 m with table travel. Options for Jeremiah:
- (i) its own heavy-machining hall;
- (ii) replace it with a real machine that fits a shop (for example a bed mill);
- (iii) drop it.

## 2. Proposed footprint

All coordinates are world units; the map is below.

```
 z -72 ┌──────────────────────────── NORTH BUILDING (new) ───────┐
       │ 16.6 × 25 m (x 24.0–50.5, z -71.6 to -31.6), 3 storeys │   pass / haul road
       │ fl.1: A additive + B routers   fl.2: D electronics + E garage │   x 51–73 (unchanged)
       │ fl.3: F glass + G wood          freight lift 2.5 × 5.0 m      │
       │ receiving dock door 4.2 m on the east side, to the haul road  │◄── haul road
 z -31.6└───────────────────────────────────────────────────────┘
       │      FORKLIFT ROAD 4.1 m (6.6 u), east–west, z -31.6 to -25        │
 z -25 ┌─── HANGAR (24 × 17 u, was 21 × 14) ┐┌── WING: C machining ──┐
       │ bay 1 17 × 12.7 u              ││ Haas VS-1, Haas VS-3, racks,│
       │ x 23.1–45.1                    ││ weld table, bench           │
 z  -8 └──── big door 22.8 u ─────┘└──── door 4 (re-aligned) ──┘
       │ APRON (new) 13 × 5 m, above lake level │  SHOP (old floor 1 becomes
 z  -0 └────────────────────────────┘    receiving / parts staging)
```

### North building (new)

- **Plot:** 16.6 × 25 m (x 24.0–50.5, z −71.6 to −31.6).
- **Ground:** currently flat at 0–1 units (measured from the game's terrain). It is west of the pass, so the haul road keeps its full width.
- **Floor 1:** additive (zone A) and CNC routers (zone B).
- **Floor 2:** electronics (zone D) and the garage (zone E).
- **Floor 3:** glass (zone F) and wood (zone G).
- **Freight lift:** cab 2.5 × 5.0 m. The forklift with a pallet is 3.2 m long and 1.2 m wide.
- **Receiving dock:** a 4.2 m roll-up door on the east side, onto the haul road.

### Forklift road

- An east–west road 4.1 m wide between the hangar's new back wall and the north building.
- It links door 5 (wing–hangar), the north building's west door and the haul road.
- A marked 5.6 × 5.6 m turnaround sits at its west end.

### Hangar

- **Size:** 21 × 14 u → 24 × 17 u (built in step 1; 22 in the first draft, see the note below).
  - The back wall moves north from z −22 to −25; the front door stays at z −8.
  - The west wall moves 3 u west, from x 24.1 to 21.1. The ground there is flat (0 u); the water is further west, at x 16–20.
  - **Step 1 note (2026-12-08):** 24 wide, not 22. The forklift lane needs 5.8 u (the 3.5 m aisle with its margin), and bay 1 needs 17 u, so the hangar is 24 wide. The big door is 22.8 u (14.25 m), so both the plane in bay 1 and the forklift in the lane come straight out onto the apron. The old parking 2 is now the lane, and a rear door (6.7 u) opens from it onto the forklift road.
- **Bay 1:** 17 × 12.7 u (10.6 × 7.9 m), against today's 16 × 9.7 u. For the ultralight (9.87 m span × 6.63 m long) that leaves:
  - 0.37 m each side of the span;
  - 0.64 m fore and aft;
  - both inside the 0.31 m margin rule.
- **Other bays:** they keep their world positions.

### Wing (zone C, machining)

- The wing keeps its walls and becomes the machining bay.
- Real Haas VS-1: footprint about 3.6 × 3.9 m. This is from Haas's layout drawing, whose axes are unlabelled, so it is unverified.
- Haas VS-3: estimated 4.9 × 3.9 m.
- The 185 m² zone does not fit the 76 m² wing. Choose one:
  - (a) extend the wing north by 5 m into the forklift-road strip, with the road moved north to match;
  - (b) move one Haas to the north building.
  I recommend (a).

### Shop (old floor 1)

- Becomes receiving and parts staging, with the forklift charger and the pallet racking.
- Floors 2 and 3 of the old shop (car elevator and decks) stay, holding the overflow.
- The car elevator (2.5 × 5.8 m platform) keeps the old upper floors reachable by forklift.

## 3. Forklift aisles and margin (Jeremiah's rule)

### The truck

- Real size: 1.09 m wide, 2.01 m to the fork face, 1.07 m forks, outer turning radius 1.6 m.
- Loaded with a 1.2 × 1.0 m pallet, it swings 1.66 m about its drive axle.

### Aisles

- Right-angle stacking aisle of about 3.4 m (turning radius + axle-to-fork-face + pallet + 0.2 m). I round this to **3.5 m (5.6 u) clear for every aisle.**
- This applies to the north building's floors, the wing, the shop staging area and between the hangar bays.

### Margin

- **No truck, fork or load pose comes within 0.31 m (0.5 u) of any machine envelope, rack, wall or door jamb.** All planned poses are checked with obstacles widened by this margin.
- The 5 cm and 0.07 u gaps the current layout forces are no longer allowed.

### Door 4

- Re-aligned onto the wing aisle centreline, 4.2 m wide.
- A clear 5.6 × 5.6 m turning box on each side, so the loaded truck can turn at the door.

### P/D points and dead ends

- Every machine, rack and bay gets a P/D point: a 1.2 × 1.0 m pallet spot in front of its loading face, at the aisle edge.
- The approach line is perpendicular to the aisle.
- They will be listed per machine in the build data.
- Every dead-end aisle gets a marked 5.6 × 5.6 m turnaround. There is no blind reversing.

### Storehouse

- Its shelf aisles will be measured against the same 3.5 m rule.
- If they are narrower, its shelving is re-spaced in its own stage.

### Proof

The forklift, with Kelo driving and no teleporting, drives down every aisle. It picks up and sets down a pallet at every machine, rack and bay P/D point. Every pose is checked with the margin, and any spot it cannot reach is reported.

## 4. Hangar apron (terrain fix)

**Problem:** the ground in front of the big door dips under the lake level (−0.22 at z −3; water is at −0.18).

**Fix:** a raised, drained concrete apron. It is part of the new layout, not something Kelo builds.
- **Size:** 13.1 × 5.0 m (x 24.4–45.1, z −8 to 0), about 65 m².
- **Level:** top at the hangar floor level at the door, falling 1.5% away from the door to a drain line at the outer edge. The outer edge sits about 0.25 m above the lake.
- **Build-up:**
  - compacted fill to raise the low corner: about 0.2 m over half the area, ~7 m³;
  - crushed-gravel base, 150 mm: ~10 m³;
  - 150 mm concrete slab with welded wire mesh: ~10 m³ (10.3 m³ with 5% waste);
  - a 0.3 m edge beam along the water side: ~2 m³.
- **Result:** the big door becomes a forklift and plane exit.

## 5. How it comes into the world (Jeremiah, 2026-12-08)

Kelo does not build the expansion, and there is no construction crew (no one lives in the home town). The new layout is simply part of the world:
- the north building;
- the bigger hangar;
- the apron;
- the forklift road;
- door 4, and the wing's re-fit;
- the machines at real size in their new spots.

There are no construction stages, no material lists, and nothing is paid from Kelo's wallet.

**Order of work (code):**
1. Apron, hangar 24 × 17 u and the forklift road (done, see `fixes-2026-12-08/layout-step1/`). These unblock the plane forklift and the big door.
2. North building shell (floors 1–3, freight lift, dock door) and its aisles and P/D points.
3. Machines to real size in their new spots, zone by zone (A, B, D–G), each zone proven with the forklift before the next.
4. Door 4 re-aligned, with its turning boxes.
5. Wing re-fit (zone C).

**On hold until Jeremiah decides:** the Taurus, and extending the wing by 5 m versus moving a Haas.

## 6. Old saves

**On load, a save migrates straight to the new layout.** `state.workshop.layoutVersion` goes from 0 to 1 once, and the migration is logged once (console, plus one diary line saying what moved).

| What | What happens |
|---|---|
| Builds in bays | Keep their progress and are re-sited with the same overlap check as the un-stacking: never on another build or a parked aircraft. A plane build that was moved to bay 3 may go back to bay 1 if it is free. |
| Machines | Move to their new spots and switch to their real-size models. |
| Kept supplies and stock at machines | Move with their machine. |
| Pallets and racks | Move to the new receiving area or racking. |
| Forklifts | Each moves to its own charger. |
| Jobs | Carry over. World-clock cycles keep their start time and length. A job running in a machine finishes there in its new spot. Queued jobs keep their order. |

Nothing is lost.

**Checks:**
- A save from today's layout loads in the tests: every build, machine, stock item, job and vehicle is still there after the migration, nothing overlaps, and the migration runs only once.
- Walk and forklift routes, doors, and the website, Haas and print jobs are proven on the new layout.

## 7. Decisions still open with Jeremiah

1. The Taurus: its own hall, a smaller real machine, or drop it.
2. Machining zone: extend the wing north by 5 m (recommended), or move a Haas to the north building.

## Appendix A: Real machine dimensions and sources

Collected by a research pass from web search results. It could not open haascnc.com or avidcnc.com pages directly.

- **"ord?"** means the source did not say which axis is width.
- **"ship"** means shipping weight.
- **Weights in the table** are given where the source had one.

| key | real model used | W × D × H (m) | weight (kg) | heavy | source | notes |
|---|---|---|---|---|---|---|
| printbench | Uline H-1137-ESD packing table | 1.83 × 0.76 × 0.76–0.94 | 73 | no | uline.com/Product/Detail/H-1137-ESD | stand-in |
| fdm | Prusa MK4 | 0.50 × 0.55 × 0.40 | 7 | no | help.prusa3d.com FAQ | |
| sla | Formlabs Form 3 | 0.405 × 0.375 × 0.53 | 17.5 | no | formlabs.com support (dimensions) | |
| dlp | Anycubic Photon Ultra | 0.222 × 0.227 × 0.383 | 4 | no | store.anycubic.com | |
| msla | Elegoo Saturn 4 Ultra | 0.327 × 0.329 × 0.548 | 14.5 | no | bhphotovideo.com | retailer |
| wash | Form Wash V2 | 0.396 × 0.372 × 0.530 | 8.6 | no | formlabs.com | may be package size |
| cure | Form Cure V2 | 0.337 × 0.404 × 0.372 (ord?) | 12.1 | no | formlabs.com | |
| sls | EOS FORMIGA P 110 Velocis | 1.32 × 1.067 × 2.204 | ~600 | yes | EOS datasheet (findlight.net) | |
| depowder | Formlabs Fuse Sift | 1.015 × 0.61 × 1.545 | 93 | no | formlabs.com Fuse Sift specs | EOS/HP station not found |
| beadblast | Clemco Zero BNP 220P | 1.42 × 1.02 × 2.12 | 524–912 | yes | directindustry PDF | |
| dmls | EOS M 290 | 2.50 × 1.30 × 2.19 | ~1250 | yes | EOS M290 datasheet (pitt.edu) | powder unit 1.3 × 0.8 m, 500 kg |
| edm | Sodick ALN400G | 2.19 × 2.425 × 2.205 (ord?) | ~3350 | yes | sales.sodick.com | |
| bandsaw | JET HVBS-7MW | 1.28 × 0.45 × 1.02 | 130 | no | usatoolsinc.com | figures differ between retailers |
| furnace | Nabertherm L 9/11 | 0.415 × 0.455 × 0.515 | 35 | no | profilab24.com | |
| mjf | HP Jet Fusion 5200 | 2.21 × 1.268 × 1.804 | 880 | yes | HP 5200 brochure (cadmicro.com) | |
| mjfstation | HP 5200 Processing Station | 2.99 × 0.934 × 2.40 | 485 | yes | same | |
| polyjet | Stratasys J850 Prime | 1.40 × 1.26 × 1.10 | 430 | yes | stratasys.com brochure | material cabinet 1.12 × 0.66 m |
| waterjet | PowerBlast / Oryx | not found | — | ? | — | est 1.0 × 0.8 m |
| binder | ExOne InnoventX | 1.208 × 0.935 × 1.434 | 500 | yes | desktopmetal.com spec sheet | |
| ded | Meltio M450 | 0.56 × 0.60 × 1.40 | 250 | yes | meltio3d.com specs | |
| ebm | Arcam Q10plus | 2.06 × 1.066 × 2.608 | 1681 | yes | directindustry PDF | |
| lom | Mcor ARKe | 0.88 × 0.633 × 0.593 | ~50 | no | pick3dp.com | |
| avid4896 | Avid PRO4896 | ~3.66 × 2.03 × 2.03 | — | yes | sigmaequipment.com (used) | official PDF unreadable |
| avid60120 | Avid PRO60120 | not found | — | yes | — | est 4.3 × 2.4 m |
| altmill | Sienci AltMill 4×8 | 1.676 × 2.896 × 0.975 | ~181 | borderline | resources.sienci.com | |
| shopsaber | ShopSabre IS 510 | not found | — | yes | equipt.com (table ~1.65 × 3.18) | est 2.2 × 3.2 m |
| laguna | Laguna SmartShop II 4×8 | ~2.29 × 4.06 | 1590–2040 | yes | equipt.com (dealer) | |
| dust | Laguna P\|Flux 1 | 1.07 × 0.64 × 1.73 | 105 | no | lagunatools.com | |
| haasvs1 | Haas VS-1 | ~3.6 × 3.9 (layout drawing, axes unlabelled) | — | yes | haascnc.com pre-install guide | unverified |
| haasvs3 | Haas VS-3 | not verified | 10,242 | yes | directindustry.com | travels 3.81 × 1.27 × 1.27 m |
| taurus | Waldrich Coburg TAURUS 25 | not found | — | yes | multistation.com overview PDF | clearance 2.5 m; tables 2 × 4 m or 2.5 × 5 m |
| esd | Uline H-6342-ESD | 1.83 × 0.76 | 105 | no | uline.com | |
| paste | DEK Horizon 03iX | 2.06 × 1.50 × 1.50 (ord?) | 700–820 | yes | exapro.com (used) | |
| pnp | Juki RS-1R | 1.50 × 1.81 × 1.44 | ~1700 | yes | jukiamericas.com | |
| reflow | Heller 1707 MK7 | 3.60 × 1.52 × 1.44 (ord?) | 1550 | yes | pcbdirectory.com | |
| aoi | Mirtec MV-6 OMNI | 1.08 × 1.47 × 1.50 | 950 | yes | pcbdirectory.com | |
| wave | Ersa POWERFLOW | 4.20–4.95 × 1.515 × 1.565 | 2200–3000 | yes | kurtzersa.com | |
| pcbmill | LPKF ProtoMat S64 | 0.68 × 0.80 × 0.56 | 95 | no | LPKF datasheet copy | |
| laser | Trotec Speedy 400 | 1.428 × 0.952 × 1.05 | ~300 | yes | Trotec datasheet (duke.edu) | |
| lift2 | BendPak 10AP | 3.43–3.68 W × ? × 3.68 | 784 (ship) | yes | bendpak.com | depth not found |
| lift4 | BendPak HD-9 | 2.80 × 5.09 × 2.24 | 733 (ship) | yes | zoro.com / bendpak.com | |
| tirechanger | Coats RC-45 | 0.89 × 1.12 × 1.78 | 272 (ship) | yes | Coats sale sheet | |
| balancer | Coats 1300-2D | 1.52 × 1.52 × 1.98 (operating envelope) | 290 (ship) | yes | Coats sale sheet | |
| brakelathe | Ammco 4000E | 1.07 × 0.86 × 0.56 | ~181 | borderline | govets.com | |
| hoist | 2 t folding engine crane | 1.57 × 1.04 × 1.50 | 74 | no | knockoutengine.com | |
| press | Dake F-20 | 0.86 × 0.66 × 1.78 | 128 | no | trick-tools.com | |
| partswasher | Graymills DH436R | 0.99 × 0.79 × 1.09 | 68 (ship) | no | southern-tool.com | |
| migtig | Miller Multimatic 220 + cart | ~0.6 × 1.0 × 1.1 (est) | 25 | no | weldersupply.com | cart size unverified |
| compressor | Ingersoll Rand 2475N5-V | 0.71 × 0.97 × 1.75 | 271 | yes | ingersollrand.com | |
| plasma | Langmuir CrossFire PRO | 1.38 × 1.77 × ? | 101 | no | langmuirsystems.com | |
| glassfurnace | Spiral Arts 200 lb pot furnace | 0.99 × 1.19 × 1.83 | 1180 full | yes | reach.dog (Spiral Arts) | |
| gloryhole | Spiral Arts medium | 0.99 × 1.19 × 1.42 | — | yes (est) | reach.dog | |
| marver | stainless work table | 1.42 × 0.86 × 0.76 | — | no | abrimagery.com | stand-in |
| lumberrack | Uline H-7837 | 1.42 × 3.05 × 1.52 | 145 | borderline | uline.ca | |
| jointer | Powermatic 60HH | 1.85 × 0.64 × 1.17 (ord?) | 222 | yes | beavertools.com | |
| planer | Powermatic 15HH | 1.22 × 0.71 × 1.10 | 228 | yes | woodcraft.com | |
| woodbandsaw | Laguna 14\|12 | 0.80 × 0.68 × 1.78 | 117 | no | penntoolco.com | |
| drillpress | Powermatic PM2800B | 0.46 × 0.51 × 1.80 | 112 | no | powermatic.com | |
| routertable | Kreg PRS1045 | 0.813 × 0.609 × 0.79–0.99 | 22 | no | kregtool.com | |
| mitresaw | DeWalt DWS780 + DWX726 | stand 0.83 × 1.52 | 25.5 | no | dewalt.com | |
| tablesaw | SawStop PCS 3 HP 52" | 2.17 × 0.84 × 0.86 | 204 | yes | sawstop.com | |
| wooddust | JET DC-1100VX | 0.94 × 0.71 × 2.01 | 47 | no | jettools.com | |
| woodlathe | Powermatic 3520C | 1.77 × 0.93 × 1.19 | 329 | yes | powermatic.com | |
| sanders | JET JSG-6DCK | 0.89 × 0.56 × 0.88 | 110 | no | woodcraft.com | |
| woodbench / workbench | Uline H-3626 96 × 36" | 2.44 × 0.91 × ~0.86 | 122 | no | uline.com | |
| spraybooth | GFS bench booth | 0.91 × 0.61 work area | — | no | globalfinishing.com | exterior not given |
| charger | Hawker 48 V cabinet | 0.89 × 0.71 × 1.17 | 145 | borderline | eliftruck.com | |
| pallet rack bay | Uline H-6191 | 2.74 × 1.07 × 3.05 | — | no | uline.com | |
| cantilever rack | Uline H-3846 | 2.03 × 1.02 × 2.44 | 165 | borderline | uline.com | |
| welding table | Siegmund System 16, 2400 × 1200 | 2.40 × 1.20 × ~0.88 | 518 | yes | siegmund.com | |

**Not found** (estimates will be marked in the data): the annealer, pipe warmer, glass bins, safety station, clamp rack, drying rack and air-tool cart.

### Appendix A note (2026-12-14): the Taurus's replacement, Haas GM-2-5AX 5-axis gantry mill

Jeremiah chose to replace the Taurus with a smaller real machine that has a published footprint.

| Figure | Value | Source and status |
|---|---|---|
| Travels X / Y / Z | 3683 × 2222 × 998 mm (145.0 × 87.5 × 39.3 in) | Haas's own comparison page (haascnc.com/machines/compare-machines.GM-2-5AX.html), as quoted in search results. **Verified** in the sense that it is Haas's own figure. |
| Table | 144 × 72 in (3.66 × 1.83 m) | Search-result text. One trade publication says 12 × 6 ft. |
| Weight | 22,040 lb / 10,000 kg | Haas GM-2-5AX pre-install guide, as quoted in search results; the page was not opened. A dealer listing says 20,000 lb / 9,072 kg. |
| Size (footprint and height) | 5.74 × 3.63 × 3.48 m (226.0 × 143.0 × 137.0 in) | The **domestic shipping size**, used here as the machine's footprint and height. From the Haas pre-install guide via search results; the same figures appear on dealer listings (surplusrecord.com, theequipmenthub.com). The export crate is 226 × 153 × 143 in. |
| Installed footprint | — | **Not found.** Haas's layout drawing (haascnc.com) does not resolve from these sessions, and Jeremiah has no sheet. |

**To check when it is placed:**
- floor loading at 10 t on the slab it stands on;
- that it arrives by truck and can be set down through its door: Haas says it cannot be lifted overhead.

## Appendix B (2026-12-15, fix/std-workshop): zone A east row, door 4, and the GM-2-5AX plan

All measured in the code (NORTH_BUILDING, WS_WING), 1.6 units to the metre.

### Done
- **Zone A east row (2239c857):** nine heavy additive machines in the north building at their Appendix A sizes:
  bead blaster, depowder, SLS, MJF processing station, MJF, PolyJet, binder jet, DMLS, EBM.
  - They face the main aisle with one P/D in front of each (A1-A9, south to north).
  - The row's front line is a pallet (1.92 u) plus 0.55 u west of the aisle edge.
  - Gaps are 0.64 u. The row runs from 0.5 u inside the south wall to 0.5 u off the lift aisle.
  - Test: tests/north-zone-a.test.js.
- **Door 4 (3f897eff):**
  - It is 6.72 u (4.2 m) wide. A 4.2 m door can't stay centred on x 5.85 (it would run past the shop's east wall at x 7.85), so its centre is now x 4.49 and its east edge is that wall.
  - Two marked 5.6 x 5.6 u turning boxes, one each side.
  - The drive-through stays on the car elevator's line (x 5.85). Its clear width on that line is 4.0 u (was 4.15), so the drive-through limit falls from 3.85 to 3.70 u vehicle width.
  - The shop-side box still holds the Avid PRO60120 and the ShopSaber, which wait for zone B.
  - Test: tests/door4.test.js.

### Zone B (open, Jeremiah's choice)
The strip east of the main aisle is 4.6 u deep to the column line.
- A P/D in front of a machine takes 1.92 u plus 0.55 u, which leaves about 2.2 u.
- Every router's short side is at least 2.68 u.
- A second aisle down zone A doesn't work either: with P/Ds in front, its west row has 0.68 u of depth left.

Options sent to the coordinator:
1. Lengthen the building north by 8-12 u. The ground there is 0.05-0.29 u. Past 8 u the yard's terrain blend (16 u off z -100) overlaps it.
2. Routers on floor 3 with wood (G).
3. Routers on floor 1 with no P/D.

### GM-2-5AX into the north building (step 5, option b): plan
- **Size:** shipping size 5.74 x 3.63 x 3.48 m = 9.18 x 5.81 x 5.57 u, 10 t. Haas says no overhead lift, so it is rolled off a low trailer on skates and rolled in.
- **Door:** both doors (south and dock) are 6.7 x 4.9 u (4.19 x 3.06 m).
  - The machine is 3.48 m tall (3.6 m on skates), so it fits through NEITHER door as built.
  - Width is fine (4.19 against 3.63 m).
  - Fix: raise the dock door (east, onto the haul road) to 6.4 u (4.0 m). Floor 2's deck underside is at 6.9 u, so it fits under it.
- **Floor:** 10 t over 20.8 m² is about 4.7 kN/m² average, which a 150 mm slab-on-grade carries.
  - Point loads on the levelling pads are not known (no Haas sheet).
  - The game marks floor 1 as a slab on grade rated for it, and the spot is noted as estimated.
- **Path and spot on today's floor 1 (measured):**
  - The west part of zone A (x -12.95..-3.2) can only be reached past the lift shaft's corner. The corridor there is x -8.4..-2.7 = 5.7 u, less than the machine's 5.81 u, and a 9.18 x 5.81 u skid can't turn in the 8 u lift aisle (its diagonal is 10.87 u).
  - The one spot that works today is the south-west corner of zone A: it comes in at the south door, goes up the main aisle and is skated west into place, facing the aisle (x -0.62..-6.43, z 10..19.2). That is where the bead blaster, depowder and SLS stand now, so they would move into zone A's west part.
  - Kelo reaches them on foot. The SLS and the bead blaster would lose their forklift P/D.
- **Recommendation:** decide the GM-2-5AX spot together with zone B's option. With option 1 (the north extension), the GM-2-5AX gets the new north end: it comes in the dock door on skates, along the dock aisle and up the main aisle, and nothing in zone A moves.
- **Not done:** the live truck delivery and skating. It waits on the low-loader model and fix/std-vehicles2's driving fixes.

### Appendix B, part 2 (2026-12-15): "Adding storeys" (Jeremiah), built in 5a0973ea
- **Storeys:** four. Floor 4 is at 20.0 u, 4.0 m floor to floor like floor 3. The walls go from 20 to 26.4 u (16.5 m), with the same roof rise. Window bands are on every floor. Columns run floors 1-3; floor 4 spans wall to wall under the roof.
- **Floor 1:** west of the main aisle, the Haas GM-2-5AX (the Taurus's key kept for saves) by the south wall, at its shipping size 9.18 x 5.81 x 5.57 u. Then the MJF station, MJF, binder, DMLS and EBM, with P/D A1-A6 in front.
  - The column line moved from x -6.1 to -7.2 so it clears the GM-2-5AX's back by more than 0.5 u.
  - The dock door is now 7.0 x 6.4 u (4.4 x 4.0 m): the GM-2-5AX's 3.63 m width plus 0.3 m each side, and its 3.48 m height plus skates. Its head is under floor 2's deck.
- **Floor 4:**
  - The routers are west of the aisle, their long side across it, P/D at the loading end (R1-R5), with 0.8 u gaps.
  - East of the aisle are the bead blaster, depowder, SLS and PolyJet (E1-E4) and the dust collector (no P/D).
  - Estimated router sizes: Avid PRO60120 2.4 x 4.3 m, ShopSabre IS 510 2.2 x 3.2 x 1.8 m, router heights 2.03 m where not found.
  - Weights: Avid PRO4896 279-283 kg (avidcnc.com), Laguna 1,590-2,040 kg, AltMill about 181 kg. The PRO60120 and ShopSabre weights were not found.
- **Freight lift:**
  - Rated 5,000 kg, the KONE TranSys class (5,000 kg up to 23 m of travel; this lift travels 12.4 m, 0.12 to 20.0 u).
  - The forklift is the Toyota 8FBE20U class: 2,450 kg without its battery and a 955 kg battery (Toyota spec sheet via search; the two sheets differ by about 130 kg), so about 3.4 t.
  - With a full 1.0 t sheet pallet and Kelo that is about 4.5 t, which is under 5 t. The car (2.5 x 5.0 m) takes every crate; the largest is the Laguna at 2.29 x 4.06 m.
- **Deck loads (ASSUMPTION):** the decks are marked 5 kN/m² (industrial mezzanine class); this is not a verified rating. The forklift's front wheel load with a 1 t load is estimated at about 16 kN per wheel, so the decks the forklift drives on (the lift landing and the floor-4 main aisle) need a wheel-load rating. That is not modelled yet.
- **Stair:** footprint reserved against the west wall south of the shaft (x -11.3, z -6.4, 3.7 x 7.2 u). It is a switchback with 9 risers of 0.222 m per flight. NOT built yet.
- **Not done yet:**
  - the stair geometry and Kelo walking it;
  - the forklift riding the lift to the floor-4 P/Ds (refused with a reason for now);
  - the Blender model of the shell (tools/blender/workshop/north_building.py);
  - the old-save load check;
  - a live job on floor 4;
  - the live check of door 4.
- **Tests:** tests/north-rows.test.js measures:
  - sizes, floors, gaps, aisles, columns and P/D;
  - head room under each deck;
  - the lift rating against the forklift with a load;
  - the dock door against the GM-2-5AX.
  Screenshots are in floor4-2026-12-15/ (0 page errors).
