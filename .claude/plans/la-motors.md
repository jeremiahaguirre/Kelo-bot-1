# Pacific Motors as drawn (BUG-723), fix/la-motors
Jeremiah 2026-12-30: "also check the accuracy of the dealership design to the photos provided". C-101 leads for the site, A-102 for the rooms (parts department instead of the staging lane). Mirrored north to south after C-102: the showroom faces Ocean Avenue in the north, the car lot lies south.

## What the drawings measure
- A-102 gives the workshop's outer width as 75'-0" = 22.86 m over 765 px of the 1493 x 2000 picture: 0.02988 m a pixel. By that the building is 36.9 x 23.4 m, a bay 4.57 m (15 ft), an office 3.6 x 4.3 m, the corridor 1.8 m, a door 1.0 m: all real. C-101 draws the building at the same size on the sheet, but its lot at 300 ft over 1235 px (0.074 m a pixel): two scales on one sheet.
- The lot's parts by the lot's scale: a stall 9 x 18 ft (2.74 x 5.49 m), aisles 24 ft (7.32 m), delivery about 30 x 32 m, wash bay 8.5 x 14 m, staff parking 10.7 x 10.4 m, fence 8 ft (2.44 m).
- Building 23.4 m + drive 8.1 m + car lot 60 m = 91.5 m: the drawn 300 ft depth, both scales kept.

## The room there is (measured in the game)
- Width between the pavements of Studio Way and Station Street: 78.5 m (125.64 u). Both streets stay: it cannot grow.
- Depth: 62.7 m to the map's old edge; south of it nothing stands and the finely built ground lies level at 0 for another 37.5 m (js/lamap.js: 60 u). **The lot gets its drawn 91.4 m (146.3 u)**; streets, park and station corridor are not touched.
- So: every part at real size, full depth; two double rows instead of three (the width), about 100 vehicles in all.

## Layout (metres in the lot: x from the west edge, z from Ocean Avenue's edge south; 1 m = 1.6 u). One table: LA_MOTORS in js/lamotors.js, the same numbers in tools/blender/la-motors/plan.py
Building point of a drawing pixel: x = 9 + (px - 150) k, z = 1.5 + (1862 - py) k, k = 0.029882.
| part | x | z |
|---|---|---|
| showroom | 9.0 to 25.1 | 1.5 to 13.8 |
| offices, corridor 1.8 | 25.1 to 36.9 | 3.2 to 13.8 |
| workshop, 5 bays | 14.1 to 36.9 | 13.8 to 24.7 |
| service reception | 36.9 to 45.9 | 3.2 to 10.0 |
| parts department | 36.9 to 45.9 | 10.0 to 24.7 |
| forecourt, pink paving, palms | 0 to 9 | 0 to 13.8 |
| customer and accessible parking (west) | 1.2 to 14 | 13.8 to 32 |
| visitor parking (east of the building, C-102) | 46 to 78.5 | 0 to 24.7 |
| drive behind the building, 24 ft | 0 to 78.5 | 24.9 to 32.2 |
| car lot, fence 2.44 | 1.2 to 50.9 (56.4 behind the delivery) | 32.2 to 90 |
| delivery, concrete | 51.2 to 75.5 | 32.2 to 63.6 |
| equipment yard | 56.4 to 75.5 | 63.6 to 77 |
| wash and detail bay, covered, trash | 56.6 to 64.9 | 77 to 90 |
| staff parking | 65.2 to 75.5 | 79 to 90 |
| green buffer with shrubs | 75.5 to 78.5 | 32 to 91.4 |

The showroom's street door is not on A-102 (C-101 has an arrow beside the lounge): automatic doors, 1.8 m clear, between showroom car 2 and the lounge. The door to the customer parking is where C-101 has it.

## Models (Blender, tools/blender/la-motors, assets/models/la-motors)
building.glb (shell, two roofs, doors, rooms), site.glb (fence, gates, kerbs, stall lines, wash bay, trash, lamps, signs' posts), one shrub, instanced. Plain walls stand until they have come. Parked cars: one instanced body and one instanced rest for each part of the lot, far shapes by the nearest.

## Order
1 plan 2 site 3 rooms 4 SHEET 1 for Jeremiah 5 what he does (looks round, car, lounge, coffee, restroom, buying), tests, frame times against d54389262.
