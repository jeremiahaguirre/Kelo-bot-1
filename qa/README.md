# integrate/std proof (penthouse purchase, lighthouse stage 1, gates)

Run with qa/probe.js (Playwright, swiftshader), against integrate/std at 84739e9. The gates were run on b4d2d36.
`KELO_ROOT=<checkout> PORT=8901 OUT=<dir> node probe.js q12.js`

- penthouse-proof/q12.out: his own goal pick, the trip, the lobby, the lift, the look round and the purchase.
  It also contains the lift statistics, the ledger and the diary.
  - Lift: 35.8 m up in 17.7 s, top speed 2.71 m/s (sampled), the cab never moved with its doors open.
  - Ledger: one 'la' entry of -1500 "LA penthouse".
- penthouse-proof/ph-*.png: tower lobby, inside the lift shaft, stepping out of the core lift, the terrace after buying.
- mega-proof/q13.out: lighthouse stage 1, from his letters to the Post Office, each material carried to the site, built on site.
- mega-proof/mega-lighthouse-stage1.png is next to home-workshop-compare.png (same camera distance) to compare the look.
- oldsave.js: an origin/main save loaded on integrate/std (diary and wallet kept, no page errors).
- Console 404s in the logs: probe.js answers every non-local URL with 404, because the sandbox has no internet.
  - The 404 at load is fonts.googleapis.com (Inter, Newsreader and JetBrains Mono): seen with the URL logged.
  - The second 404 in q12 (around 108 s, after a NetNode lookup) did not recur in a 150 s rerun. It is an
    external request, not a missing game asset: no local file returned 404 in that rerun.
