# Workshop floor 2: two layouts (waits for Jeremiah's choice)
Read in the code: main deck 4.78 x 9.19 m, plus a bay behind the lift 2.56 x 3.22 m (deck drawn, no machine registered there; not walked live). North wall 7.34 m in all. Clear height about 4.25 m under the floor 3 beam. Lift platform 2.5 x 5.8 m, sign 4,500 kg. Its landing gate on floor 2 is only 1.0 m wide. No load rating is written for this deck.
Jeremiah's own list (tasks.md, item 7) names machine TYPES for this floor; the makers' names (DEK, Juki, LPKF, Trotec) come from our code.
Source of every size: web search summaries. All makers' pages were blocked when fetched, no datasheet was opened. "maker" = the summary cites the maker's page; "reseller" = only a seller.

| Machine | W x D x H mm | kg | Source | Gate now (1.0 m) |
|---|---|---|---|---|
| DEK Horizon 03iX | 2060 x 1500 x 1570 | 800 | reseller; others say 1314 x 1601 x 1486, 760 kg | no |
| Juki RS-1R | 1500 x 1810 x 1440 | 1700 | maker | no |
| Heller 1505 MK5 oven | 2000 x 1400 x 1600 | 1300 | length maker, rest reseller | no |
| Mirtec MV-3L desktop AOI | 975 x 1200 x 595 or 655 | 160 (one says 100) | reseller | 2.5 cm to spare |
| Manncorp 16.350 wave | 1650 x 1150 x 1650 | 780 | maker, axis order assumed | no |
| Manncorp ULTIMA TRZ bench-top selective | 940 x 620 x 442 | 120 | maker | yes |
| LPKF ProtoMat S104 mill | 680 x 800 x 560 | 95 | maker | yes |
| Trotec Speedy 100 laser | 973 x 765 x 457 (reseller: 1000 x 800 x 800) | 80 to 100 | maker catalogue / resellers | yes |
| LPKF ProtoPrint S4 | 530 x 370 x 130 | 20 | maker | yes |
| NeoDen4 pick and place | 870 x 680 x 480 | 60 | reseller (LPKF ProtoPlace S4: 90 kg, size not found) | yes |
| LPKF ProtoFlow S4 oven | 555 x 480 x 300 | 38 | maker | yes |

Layout A, real production line (worked out on paper, not built): along the north wall DEK, 0.5 m conveyor, Juki, short link past the column at x 3.65, oven: 0.53 m left at the west end, 0.47 m at the oven's exit, 0.51 m behind the Juki, 0.90 m in front of it in the bay. South of it two rows 4.13 m long: west (rail side) mill, laser, AOI, enclosure printers = 3.63 m; east (lift side) ESD bench 1.5 m + wave 1.65 m + gloves 0.5 m = 3.65 m; aisle between 2.43 m. Storage 0.45 m deep on the south wall, 1.39 m aisle to the lift. The lift gate has to become 1.7 m wide.
A leaves out: a separate test bench (with the floor-standing wave). With the bench-top selective machine instead, a second hand bench fits.
Layout B, bench-top line: ProtoPrint, NeoDen4, ProtoFlow, ULTIMA TRZ, Mirtec, mill and laser on benches. All go through the gate as it is; room for separate soldering, microscope, test and storage. It drops the Juki and the DEK.

## Layout A with plain boxes at real size (fix-electronics-layoutA-probe.js, live page, his own route planner)
Decided by the coordinator: bench-top selective solder machine and a separate test bench, no full wave machine. A or B itself still waits for Jeremiah.
- Nothing overlaps. From the lift he gets to all 13 work spots with the most room his route planner asks for (34 cm round him).
- Walkways about 1.1 m or more; the narrowest is 0.91 m, in front of the oven behind the lift (front of the line to the lift rail). The aisle between the two rows is 2.59 m, so the 1.5 m wide Juki can be brought through it.
- To fit all, the test bench is 1.2 m wide and the shelving moves to x 1.7 on the south wall. Positions are in the probe.
- Not checked: turning a machine or a cart round, only the widths.
Lift gate, planned, not built: opening z 4.1 to 6.8 (1.69 m) on every landing, his own step-on point stays at z 6, so routes and saves do not change. Found on the way: the platform's own side fence (js/workshopbuilding.js, 'fence') is shut along its whole west side, so he walks through it; it needs the same opening.
Deck rating, planned: 7.5 kN/m2 (est.); Juki 1700 kg on 2.7 m2 is 6.1 kN/m2. Needs beams under the main deck and a sign.
