# fix/la-surf13 (Surf #13)
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf13, from fix/la-surf12. No pull request. Not merged, not live. fix-la-surf10.md to fix-la-surf12.md still hold for the rest.

## What was wrong and is cured
- Getting on and off the board: his foot jumped 57 and 43 cm in a frame, his head up to 67 cm at a fall, his hand was 3.3 cm in the board (js/lasurfer.js).
- The card's words while he takes the board back (js/lacoast.js).
- Far off, a wave changed its shape in one picture each time one died on the sand (up to 42 cm of water; js/lasurf.js laSurfThin, LA_SURF_THIN.pass). Test in tests/la-surf.test.js.
- The leash's cuff sat in the shoe of the Knight (2.3 cm) and Nebula Violet (3.8 cm) (js/lasurfmark.js laSurfAnkle).
- Kneeling at the leash, eight skins had a foot 2.1 to 2.8 cm in the board: he kneels 0.07 u further off (LA_STRAP.side).

## Measured
- One whole surf, shop to shop, Classic and Dragon: fix-la-surf13/whole-surf-*.jpg, 0 page errors. (Filmed before the last three cures above.)
- Ten stops (home at strapping, riding, taking off; reload at carrying, strapping, paddling, riding; night; rain; a flat sea): home on land, board returned, hands empty, $18 paid once. Two old saves of main (saved in LA, saved at home): whole.
- Frame time, him riding against him alone in main's sea, limit +5 %: -35 to +3 % on all three levels (scripts/la-surf-ride-main.cjs). Within this build riding costs +1 to +6 %.
- Walk from 45 to 10 u: film with the sea standing still and moving; with the last code 413 pictures, no jump.
- All 30 skins at the leash (real ids): palm to the ankle at most 13.1 cm (allowed 20), leg or shoe through the cuff at most 0.1 cm, whole cord at most 3.8 % too long (so the long single rows are not to be seen: one colour, one thickness).

## Not cured
- Over 2 cm: Kuber's foot 2.1 cm for 6 pictures at the leash; Autumn Maple's trunk 2.9 cm for 11; the Dragon's thigh 2.7 cm for about 6 climbing on, his trunk 2.2 to 2.3 sitting.
- The far view still costs more than main: about +2 % at 24 u, +5 to +6 % at 45 u. Made normals instead of FLAT_SHADED: no gain, left out.
- PART=water on the last code: the Diver's thigh 2.9 cm for 7 pictures and the Dragon's 2.7 cm for 5 wading in; Classic's hand 2.1 cm for 3 (PART=off). All else at or under 2 cm.
- Once in 29 runs (Dragon, PART=water, "Wading out with the board", just off the board) both hands moved 80 cm in one picture. Not caught again with every frame written down, nor by taking hold of the board one or two frames late. Cause not known.

## Traps
- A skin is named by its id: the Dragon is `ember`, the Knight `aegis`, the Diver `lake_emerald`. The game takes an unknown name for Classic without a word; the surf scripts now stop on one (skinId in scripts/perf-lib.cjs). Surf #12's numbers for Knight, Diver and Dragon may be Classic's.
- Parts under a hidden group are still visible=true themselves: walk down from the top, do not `traverse` (the plain boots hidden under a skin's own were measured as his feet).
- In a page script do not wait on laWait before the script outside runs frames: it hangs.
- Five browsers at once ran the machine out of memory; three or four hold.
- START=lineup with PART=water makes him get off in deep water: not a scene of the game.

## Checks on 99fb9fa3 (game code; after it only words and pictures)
test:affected exit 0; smoke 168 models, 0 page errors, 0 local 4xx; build:site and build:web built. The full npm test was not run. Old saves, the ten stops and the frame time were run on earlier shas of this branch.
Clip: fix-la-surf13/surf.mp4, 32.9 s, 1280x720, sha256 a33653f4505c77a8a7459ec89a24b34201e381b7db2a6d1678dbcf0a0822d29e (filmed before the last change, far waves after a slow frame). Bodysurfing to its end: fix-la-surf13/bodysurf-to-the-end.jpg.
