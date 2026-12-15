# Handoff: fix/la-life (LA life #1) — draft PR #158, not merged
Read GEMINI.md 3-5 first. Owner files: js/lalife.js, js/lamap.js, js/lacrowd.js, lacity.js walking code, js/latrip.js, Kuber block of js/conversation.js, Places in js/explore.js. Tests: tests/la-life.test.js (12, each part fails on main's code).

## Done (commits af250b0..HEAD)
1. Kuber from anywhere in LA (lalife.js laKuberAsk/laErrand/laErrandRunOne/laPlaceInText, conversation.js chatKuberAsk + talkRunTrackedAction `now`).
   Cause: every chat action went through doWhenFree (never free in LA); phase!=='la' meant "not in LA"; destination random.
   Now: place parsed; street walk dropped (laRedirectError via laLifeNow.streetWalk/redirect + laStopWalkNow); inside an activity he says "in the middle of X" and goes after; inbound train (incl. 'arriving-la') books for arrival; 'leaving-la' only the station.
   Live (2 fps headless, twice): walking to a pier stand -> asked -> "Calling a Kuber to the bank" in 1.5 s, real car, ride, out, at=bank (189 s); max frame step 4.9 u, max 15 u/s (no teleport); 0 page errors.
2. Places = viewer (Jeremiah's correction): both maps listed, his own first (LA by district in LA; LA blocks from LA_LOTS at home); choosing one shows that exact spot in its world (latrip.js laViewWorld: home layer+bounds from LA; LA built read-only from home, disposed on return to Kelo) and marks it (.is-selected). Never moves Kelo (no laErrand).
   Live, all 4 cases, 0 page errors, errand null every time: home->LA block (layer 5, cam on Sunset Threads, marked); home->house (marked); in LA ->bank (LA list first, cam 12111,157, marked); in LA ->his house (home layer, cam -9,-15 = house, marked, he kept walking in LA); back to Kelo restores LA view. Shots: scratchpad pl-*.png. Unverified: LA lighting when viewed from home (shot was at 7 AM, dark).
3. Gait: latrip.js laGaitStep/LA_GAIT (home motion.js cruise 4.9-8.4 u/s, KELO_GAIT accel/decel, corner slow 2.2 u/s) for street walks; jump-for-joy (playEmote 'jump' = home's hop) at a new LA place (laDiscoverHere).
   Open: coordinator asked for a "real jump wherever home allows one". Verified by grep: home has no physical jump (motion.js/scene.js none; 'jump' maps to the 'cheer' emote). Needs Jeremiah/coordinator decision.
4. Free walking: lacity.js laWalkMapBuild/laWalkRouteGen/laWalkWay(Async): 1 m grid (sidewalks, painted zebras R+1.3 +-1.0 only; lots, station hall, palms, lamps blocked), A* with his lane preference + noise, straightened, crossings kerb-to-kerb (walk signal still works); graph kept for doors/pier/bridge. laNavBuild no longer puts street-end nodes in a crossing road.
   Measured 40 trips x8: road outside zebras 2420 u (old lines) -> 0; buildings 0; posts 0; routes/trip 1 -> 5.8; length 0.99x; A* median 10 ms, sliced at 4 ms/frame. Live: 103 ground samples, road 0, lot 0.
Old save (made on main build, LA owned, wallet 42, trips 3) loads on branch: intact, 0 page errors (same port/origin!).

## Open
- FYI from coordinator ("Practising riding the bike" during LA walk): seen only on the home side when a test called laTripStart directly while he was busy (laTripStart doesn't check isBusy; callers do). Not seen in LA. Unverified in a normal trip.
- Full npm test not run on the branch. Frame time not measurable headless (2 fps).
- Live scripts (scratchpad, not in repo): live/lib.cjs, kuber.cjs, places2.cjs, oldsave.cjs; navmeasure.cjs.

## Commands
npm run test:affected; node --test tests/la-life.test.js; npm run build:site; node <scratch>/live/places2.cjs $PWD/_site
