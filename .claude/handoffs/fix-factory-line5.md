Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/factory-line5, Electronics floor #11 (after #10, .claude/handoffs/fix-factory-line4.md), holds trial/eightythird ca486b2. Going live is Jeremiah's own yes, after the big update. The look of the six machines is approved: do not change it.

## How to check it
- `node scripts/line-clock.cjs [job]` (head of the file: VISIT, RELOAD, SITE2, SKIP, TIMES, FROM): a floor 2 job on the checker's clock, 20 to 50 times quicker than real. Measures the board against the line's clock, his jumps, his hands.
- Pictures: scripts/play-check.cjs with --do; --cam 0.2,2.2,2.3 looks from beside him.

## Proven
- Whole board job at its real pace on the merge with trial ffab10d (reload at 30 %, back on floor 2 at 60 %, old save of main with the placer running): board on the clock, 0 jumps, 0 page errors. Again on the merge with 8c48f33 with the machines' waits cut short.
- Solid checker there: shop23 0 touches, jobs1 0, jobs2 1 (3.7 cm, glass tools, floor 3).
- Frame time on floor 2 against the trial (merge with ffab10d, not measured again after): 4 seats, Low and High, both starting orders, at most +2.7 % (limit 3). On the merge before (beae211) Low was up to +3.7 % in one order; averaged over both orders its seat 4 was +3.1 %.
- The mill, the laser and the board line watched in pictures from behind and from the side; the line's enclosure on the FDM printer only, not the SLA one.

## Cured here
- js/holds.js: forkliftBringHome was not on the list. Cards of the mill, laser, reel and microscope steps. At the laser he steps back 0.2 u while it cuts: elbows 13 cm lower, clear of his head.

## Found, not mine
- BUG-270: fails here, he leaves the build unit in the aisle; cured by 16519611 on fix/machine-looks (two whole jobs there).
- BUG-271: no lost job. runMachineJob refuses while his hands are full; asked by doWhenFree, as the game does, the second job runs to its end.
- BUG-289: cured, 4 rides out and 4 home. BUG-290: Driving writes it (cause: canDriveThere looks at the straight line home; 11 of 16 rides left out, snow or town).
- Follow camera: once it stood inside the AOI machine as he laid the board on the line's first belt (js/followcam.js).

## Open
- The delivery of the line for new games (.claude/handoffs/fix-factory-line3.md part B): only after the big update is live.
