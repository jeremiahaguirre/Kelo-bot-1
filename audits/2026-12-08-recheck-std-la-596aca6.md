# fix/std-la @596aca6: check of the re-review fixes (2026-12-08)

- Diff 9eff6f6..596aca6: latraffic.js now clears `committed` when the car is at rest at or before the line (line > -0.5), or can stop there at K.brake; latrip.js clears overBridge in laTripAbortHome and laTripTeleport.
- The reviewer's repro (rv/2026-12-08-std-la-amber-redrun.test.js), rerun on 596aca6:
  - L0 = 25, 28, 30 and 33: the car rests at line 0, committed is cleared, minLine stays 0 on red, so there is no red run. On 9eff6f6, L0 28 and 33 ran the red at minLine -122.
  - L0 = 20: too close to stop, so it goes through on amber (committed). That is the intended behaviour.
- npm test: 142/142, after a fresh build:site. The first run showed 1 failure in site-smoke because the worktree's _site was stale.
- Trial merge with origin/main: clean (git merge-tree).
- Verdict: both re-review findings are fixed.
