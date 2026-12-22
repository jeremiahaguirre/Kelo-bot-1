# Welding gloves (BUG-78, BUG-98), fix/ws-welding2
- putting-on.jpg, wearing.jpg, taking-off.jpg: overviews; the single pictures are in the folders. `fetched/`: the pair hanging from his fist. `full-job/`: a whole weld from an empty rig.
- wearing: commit e877922 (black background: everything but him left out). putting-on and taking-off: 2 commits earlier in js/weldgloves.js (only the leather between thumb and palm changed after). fetched, full-job: earlier builds of the same branch.
- Set-up: scripts/live-gloves.cjs stands him at the welder, free will and shadows off, clock stepped 1/30 s a frame, extra even light. full-job: scripts/live-weld.cjs, gear given, bead time shortened.
- Measured: putting on, biggest step of any glove point 6.4 cm a frame, holding palm at most 2.2 cm from the leather. Taking off: 1.8 cm; one 31 cm step at the very start, where the check put him there out of a snow-wading pose.
- Still to see: a few dark pixels by the thumb in a full fist.
