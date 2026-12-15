# Handoff: fix/std-vehicles2 (2026-12-15)
Follow GEMINI.md section 3 Blender rules (main ab734aa).
Head: see `git log -1` (handoff commit on top of f6c95fb). Branch contains main 75d17b0 + fix/std-no-snap e6cebe0.
Commit as jeremiahaguirre, no AI attribution; never push main/tags; small commits.

## Done (key commits)
- Review 561e37f fixes: HIGH-1 348a601, HIGH-2/LOW-4 1660db8 (rwDrive), MED-3 a0002c5, LOW-5 9d09965 (llGo), LOW-6 bb76f15 (worldHoursMs), LOW-7 36e2ebc, quarry diary 8185d97/30955e8, drvArticClipped b007eb1, parkUnstick e48bf44, tests 8222baf 7a7b2e3 a28fab7.
- no-snap merges 11f8643, b5e3b21: road works return 'unreachable' (job waits) via rwDrive; driveVehicle returns `reached` (DRIVE_ARRIVE_TOLERANCE 4). Runway base J.baseTipped 3f5babb.
- Low-loader lever blocker FIXED, live-proven (t14 run 21 on 0a43368: reach -> loaded -> tied -> towed-in, 0 page errors):
  keloIsFree false while llRecovering (fdeb95a); llGo waits game time; lever/chain/winch spots at llSideOff(ll) outside the rig's own parked box (0a43368).
- Pit approach (partial): drvOpenSpotNear (driving.js), manOpenPoseNear (manoeuvre.js, whole footprint clear), excavator parks by pile (r true in last 2 runs), truck parks within the excavator's swing / tailgate to pit rim; tip uses half measured length (disposal.js). 180226e 0a43368 078ad36.
- main merge f6c95fb: npm test 854/854, build:site ok, build:web ok, reload/ui clean (rest of gates not read).

## Next (in coordinator order)
1. Turn routine (driving.js drvStep turning legs ~l.489; drvTurnSpot) : truck facing away fails to turn round.
   Measured: at the turn spot (26.9,-1.4) all 12 headings clear, manPlan fails at MAN_MAX_EXP 45000; finds a plan at 46k-98k exp but costs 6.5-14 s main thread (headless) -> don't raise budget.
   Proposal sent: wheeled machine with room -> forward-only Dubins loop at turnR (reuse articRoute, lowloader.js) then short reverse into pose; manPlan only for tight spots; legs last resort, margin-aware.
   Yard report: qa-results-workshop 7628ad1 qa/workshop-audit/fixes-2026-12-14/yard-live-drive-log-2.txt.
2. Full haul: 4 loads tipped, vehicle disposed true; excavator brought by low-loader (not placed). Stock kit registerVehicle puts Excavator at (54.2,-161).
3. Long tracked moves by low-loader (choose + state an on-site distance). 4. Quarry crusher/screens delivered + set up physically (quarry.js 'setup'; old saves stage 4+ keep plant).
5. Decks: widen lowboy/low-loader to ~2.5-2.6 m for a 2.2 m excavator; forklift charger park pose (manPoseHits 9 hits at 48,-15.55).

## Waits on
- Dump-truck haul / pit live proof: dump-truck model (vehicles-models). Low-loader deck width + load fit: low-loader/excavator models.
- Quarry plant live proof: crusher/screen GLBs.

## Open findings
- no-snap itself fails stock kit haul (hauled 0) and vehicle (disposed false); basement "put away: false" on main too.
- Live drives are flaky (same excavator target arrived / failed between runs).

## Commands
- Affected tests: `git merge origin/main && npm run test:affected`; syntax: `node --check <changed files>`.
- Probes (scratchpad, may be gone): p/probe.js + t14.js (low-loader), t32.js (haul, machines placed), t33-t36 (planner checks): `KELO_ROOT=<repo> PORT=<p> node probe.js tNN.js`.
- Gates: verify.sh <root> <port> <tag> (tests, builds, six /home/user/qa/kit scenarios, brain).
