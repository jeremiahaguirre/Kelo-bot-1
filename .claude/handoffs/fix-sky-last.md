# fix/sky-last (Sky last #1, 2026-12-24), from trial/eightysixth d0ff0d55. NOT live, for update 3.
## Done
- js/realism.js: the sky is drawn after every solid thing (renderOrder 1e6), before all that is see-through. It lay at the far plane and wrote no depth already.
- js/lamap.js: LA's ground after what stands on it (renderOrder 1e5) with depthFunc Less, so it loses exact ties as when it was drawn first.
- js/twins.js, BUG-516: a thing given another shape between the scan's measuring and its turn had no bounding sphere; measured then. tests/twins.test.js fails with the same error without it.
- tests/sky-last.test.js: nothing is ordered after the sky; it keeps what the order rests on.
## Numbers (High, noon, 640x360, old order against new in one page, software drawing)
Picture: 0 dots differ in every combination run (scripts/sky-same.cjs; High, Balanced, Low; noon, dusk, night, dawn mist, rain, snow; not each with each).
Dots shaded, sky alone: town -14 to -29 %, farm -47, Workshop -20, LA street -25, pier -30. LA's ground on top: street -20, beach -3, pier -23.
Time a picture, both: town -0.6, farm -1.9, Workshop -1.0, LA street -22, pier -24; Low: town -1.3, farm -6.1, street -14, pier -17. Same against itself at most 0.7 % apart.
With fix/carousel 5bcfb2de merged in: pier -18.0 % (Low -12.6), picture the same.
perf-same town (script time only, no drawing) old against new: +0.2 and 0.0 %, old against itself +0.4 % (a first short run said +3.3 +/- 2.7).
## Tried, not taken
Home's ground drawn last: 2 to 20 % fewer dots, but 1 to 24 dots of 230,400 change (exact ties); with Less the valley's tiles tie among themselves (up to 418 dots); tiles turned round cost more (+144 % on the farm). It would need Jeremiah's yes to a few changed dots, or seams without ties.
## Not checked
A real graphics card; photos, trip pictures and mirrors by themselves (same sorting); LA's night rain on High; full npm test, build:web.
Merging fix/carousel conflicts in js/vehicles.js: wheelSlabAt and axlesStand were added at one spot, keep both (and close the first with a brace); tried in a throwaway copy only.
## Commands
node scripts/sky-same.cjs <site> high|balanced|fast town,walk,shore,farm,street,pier 12.5,20.3 clear,rain,snow   (LATE='la-ground.*' for LA's ground, TIME=16 for time, WHO=1 who shades most)
