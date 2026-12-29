# Camera #13 (2026-12-29), on fix/camera-out. READ FIRST. For whoever comes next

From fix/fresh-eyes5 ad22ed85c with trial/update4c aa25147 merged in (conflicts GEMINI.md, js/farmcoop.js: both sides kept).

## Done
1. Getting in and out, one rule for every vehicle (js/followcam.js, fcamCab...): a place for the lens is looked for from which where he will stand, each step of the cab, the open door's leaf and
   the seat are all seen, with a free way there; it goes there in under a second, stands still while he climbs, and lets go once he has walked 2.6 u off. In its own bay, the drive over, it
   goes there before he moves, and after he has got in it stays till the vehicle rolls.
   After it: a turn of more than a quarter goes round him by the side without a vehicle, or waits (fcamWayRound); a vehicle between him and the lens's place asks for another side (fcamBehindIt).

## Tools
- `node scripts/cam-cabs.cjs <_site> <out dir> --save farm.json [--only 'dump truck|mixer'] [--drive 1] [--shots 0.6]`: the table over all 25 (100 s); `--table <dir> <dir>`: beside one another.
  farm.json: `gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz`. --drive: really out of the bay and back in, and out at once.
- `--ways 1`: his walks past the storehouse, the Workshop's corner, the north building, NetNode's step.
