v9 (scripts/solid-check.cjs, LEVEL=high), "the fuel trailer to the excavator", one run each, same checker and seed:
| build | done |
|---|---|
| live main c7fcce53, trial 45d19cf8 | yes |
| fix/hands-items5 c1582a56 alone; + 45d19cf8; + 87f92a77; + farm 928c3da6; + world-looks2 8eb24484 | yes, 261 s |
| fix/solid-vehicles8 joined, without hands-items (3709341d) | yes, 158 s (old filling, no hose) |
| 928c3da6 + fix/solid-vehicles8 + fix/hands-items5 | NO |
| 516a51b6, 79f2a2e1, f28be7c8 (hands-items6), 2b02ad41 (vehicles9) | NO |
On 2b02ad41: pickup (57,-164.3) heading 1.6, trailer (56.8,-157.2), excavator (52.4,-161) heading -1.6, dump truck (75.5,-161). He gets out at (55.3,-161.6),
in the gap between them, and choreStand to the trailer's nozzle (56.2,-154.3) finds no way (path 0 points): eight seconds without a step, js/fuelhose.js
fuelStandAt gives false, fuelDepotRefuel false. The spot itself is free (solidStandSpot gives it back unchanged).
