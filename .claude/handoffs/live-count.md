# Live count #1 (from 2026-12-29), branch fix/live-count from trial/update4c 9d80630. No PR, no AI lines. The CHECK only, no game code
## The checker: frozen, mark 917c48a7ba (61ca3f651); scripts/all-jobs.cjs from a29fad8 on (LA cars, Kuber, people, carried: seconds of their own)
trial + fix/cab-skins3 1804c3d69 + fix/whole-roads2 c303b810d. New: it also sees what is hidden only for a far camera (userData.solidKept). CHECKER=1 node scripts/unlisted.cjs <site> (LA=1, FULL=1) lists what it leaves out itself: on live nothing solid found. tests/unlisted-things.test.js comes with cab-skins3's game code (js/solid.js solidWords).
## final.sh counts each build by itself
Later machine: build the new site to <scratchpad>/b/new, then for each part 1 to 4: WHO=new STEP=jobs, and STEP=trips for 1 and 2. Then: node .claude/handoffs/trial-update4c/final/count.cjs table .claude/handoffs/live-count <scratchpad>/counts <table.md>. Every entry in a game of its own.
Pages side by side on 4 cores, ten entries: 4 pages 314 s, 3 pages 292, 2 pages 344; seconds and touches the same to the digit in all three. So 3 pages.
## Live's counts: .claude/handoffs/live-count/live-<part>.json, pushed every 30 minutes while they grow
Not on live: la place:parkTrucks, la place:parkTrucks by Kuber, la:city:parkTrucks (marked absent).
Table: .claude/handoffs/live-count/table.md (made by count.cjs); finds: .claude/handoffs/live-count/finds.md.
The 20 trips "with LA" are the same trips in the VALLEY, in a game that has the LA expansion: no trip in LA is among them, the table counts them as at home. LA is counted by its 99 entries.
Does the checker SEE LA? Tried on live, truly there: he put on the faces of 124 kinds of thing in 608 places: 607 counted. A town car put across things: 19 of 20. The Kuber on a real ride (761 m, la place cafe): 20 of 20 put in the way counted, the ride itself 0. So the low LA numbers are real for what the entries do.
CORRECTED: scripts/unlisted.cjs LA=1 never went to LA until now (it kept him busy, busy he is not let go; it looked at the valley). Now it does and says "not in LA" when it is not. CHECKER=1 LA=1 truly in LA: left out are shadows, light, floors not drawn, curtains, people (counted another way), tree crowns; nothing solid seen in that list.
The checker's report has no second WHEN a touch begins, only how long it lasts.
