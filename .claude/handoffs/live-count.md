# Live count #1 (from 2026-12-29), branch fix/live-count from trial/update4c 9d80630. No PR, no AI lines. The CHECK only, no game code
## The checker: frozen, mark 917c48a7ba (61ca3f651); scripts/all-jobs.cjs from a29fad8 on (LA cars, Kuber, people, carried: seconds of their own)
trial + fix/cab-skins3 1804c3d69 + fix/whole-roads2 c303b810d. New: it also sees what is hidden only for a far camera (userData.solidKept). CHECKER=1 node scripts/unlisted.cjs <site> (LA=1, FULL=1) lists what it leaves out itself: on live nothing solid found. tests/unlisted-things.test.js comes with cab-skins3's game code (js/solid.js solidWords).
## final.sh counts each build by itself
Later machine: build the new site to <scratchpad>/b/new, then for each part 1 to 4: WHO=new STEP=jobs, and STEP=trips for 1 and 2. Then: node .claude/handoffs/trial-update4c/final/count.cjs table .claude/handoffs/live-count <scratchpad>/counts <table.md>. Every entry in a game of its own.
Pages side by side on 4 cores, ten entries: 4 pages 314 s, 3 pages 292, 2 pages 344; seconds and touches the same to the digit in all three. So 3 pages.
## Live's counts: .claude/handoffs/live-count/live-<part>.json, pushed every 30 minutes while they grow
Not on live: la place:parkTrucks, la place:parkTrucks by Kuber, la:city:parkTrucks (marked absent).
