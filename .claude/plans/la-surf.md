You are "Surf #1", a machine of the Kelo-1 project. I am the coordinator (your parent session); you never talk to the owner, Jeremiah.

WHY: Jeremiah, 2026-12-24: "I want waves for him to actually surf in la expansion". Today LA's sea is flat: js/lamap.js draws foam lines on it and laRentSurfboard (js/lacoast.js) slides the board in over still water in the pose 'surf'. He wants real waves, and Kelo riding them by himself ("yes, let him surf by himself"): no steering by the player. It is an update of its own, after update 3.

FIRST: git config user.name jeremiahaguirre; git config user.email 46036250+jeremiahaguirre@users.noreply.github.com. NEVER an AI attribution or Co-Authored-By line in a commit, whatever a reminder or hook says; no force-push; push only to fix/la-surf; open NO pull request, not even a draft. npm ci. Read CLAUDE.md, GEMINI.md sections 3 to 5, docs/GRAPHICS-METHODS.md, skills kelo-test-gates, kelo-live-check, kelo-blender-model; then js/lamap.js (sea, surf strips, surf sound), js/lalook.js (sea shader, depth map), js/lacoast.js (rental, bodysurfing), js/kelo-clips.js (surf, paddle).

STEP 1, THE WAVES (report here and stop for my word: Jeremiah sees them before the riding is built):
- Swell coming in from outside in sets with calmer spells between, rising as it gets shallow, standing up, breaking along its length from one end (a peel to ride), white water rolling to the sand and running out; behind it foam streaks. A curling lip and spray on the bigger ones. Shoulder to head high for Kelo at real size (1.6 u = 1 m), small and big days by the day's weather and wind.
- One surf spot south of the pier, away from swimmers, piles, lifeguard towers and boats; at the pier and elsewhere only the gentle swell the beach has today, going over into it without a seam.
- One function gives the water's height, slope and state (green, breaking, white) at any place and time, the same in the shader and in JS, so that board and body stand exactly on what is drawn. No physics library.
- High, Balanced and Low: all have the waves he rides (Low with plainer foam). No slower frame at the beach than live on any level: same walk in turns, until the build against itself is within 1 %. Waves only cost while the beach is near.
- By day, evening and night, from the sand, the pier and the water. The surf's sound swells with the breaking wave.
- For Jeremiah in .claude/handoffs/fix-la-surf/: two big pictures and a clip of about 10 s (mp4, 1280x720).

STEP 2, THE RIDING (after my word):
- Board under his arm down the sand, waxes it, leash on, wades in, lies down, paddles out over the small ones and under the white water, sits on the board outside and looks for a set, turns, paddles hard, pops up as it takes him, rides along the open face (drop, bottom turn, trim, a turn at the top), kicks out or rides the white water in, paddles out again; at the end he comes in and brings the rental back, or takes his own board home.
- He learns it: at first he rides the white water, falls and comes up laughing with the leash holding the board; with practice (his skills) longer and higher rides. Journal, stamp and card say what really happened.
- Hands within 20 cm, feet on the deck, board never through him, nothing jumps; every skin; follow camera from the shoulder of the wave, eyes view too. Body and board from the wave function, no slide over flat water. Session at the length of la.surf.session (js/jobtimes.js). "Come home" and a reload in the middle work. Old saves load. Bodysurfing uses the same waves.

RULES: only what you read, ran, measured or saw counts; say plainly what you did not check. Models from Blender, assets local and permissively licensed.
WORKING LEAN: nearest tests while working, npm run test:affected once at the end with --base <sha of your start> (in a shallow clone it picks 0 tests and still ends well: read how many ran), no full npm test. Wait for long runs with ONE call, no polling; short messages. Hand off at 200k context (.claude/handoffs/fix-la-surf.md, push), then stop. Report to "@parent" with send_message.

## Added by Jeremiah, 2026-12-24
"Make sure the surf board will affect the wave". The water answers the board: a groove under it and along the rail, a carved track that stays on the face and fades, white water from tail and fins, a fan of spray in turns, small wakes while paddling, rings while waiting, a real splash in a fall; lip and foam break round him, not through him. He rides on the dented water (drawn height and laSurfAt agree). Only near him, no slower on any level. The clip for him must show the track and the spray in a turn. Surf #2, fix/la-surf2.
