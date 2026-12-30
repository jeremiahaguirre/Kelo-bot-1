# Frame times, e2d81eb94 beside live, nothing else running, day 180, 12 o'clock, both orders in turn
| level | place | frames a reading | live mean ms | ours mean ms | ours slower % | each reading |
|---|---|---|---|---|---|---|
| Balanced | LA street, walking (play_la) | 1440 | 14.3 | 13.4 | -7.9 | -10.8 -6.7 -8.3 -5.7 |
| Low | Workshop, about 70 s of his round | 4200 | 19.2 | 18.9 | -1.8 | +0.4 -1.7 -2.3 -3.5 |
| Low | Workshop, 200 frames: NOT LIKE FOR LIKE | 200 | 17.4 | 18.6 | (+7.9) | +11.1 +13.0 +12.3 +2.5 +2.6 +5.7 |

The short Workshop reading is thrown out: he walks his round at another moment in each build (8 u apart). At 53.8, 0.2 solid.js takes about 2.4 ms a frame for about 20 s on BOTH builds (plan-see.js, one look, no pictures drawn); 3 s of frames can catch one there and the other walking. cd44b5b and 4c919a6 gave +9 to +13 % the same way.
The 70 s readings hold little of that spot (solid.js 0.27 to 0.45 ms on both). In the one look it was the same on both, but it was not measured frame by frame with pictures. What takes the time there: not found.
Measure `workshop` with FRAMES=4200, never 200.
