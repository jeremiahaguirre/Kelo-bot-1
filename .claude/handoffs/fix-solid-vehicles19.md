Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #49 (2026-12-24), branch fix/solid-vehicles19 (from fix/solid-vehicles18 91158856, fix/solid-vehicles17 dcfa2a2 merged in). Game code head 5c08f5e
Live = 8c6d6d21 built here, the same checker for both. High, day 200, seed 7, one play each, Classic only.
## Done
1. The checker (scripts/solid-page.js): what of a vehicle he goes through as he climbs in or out counts as 'climbing' (shut door, wall, glass, steps); his seat and the controls stay 'boarding'. The way in was never looked at before. Climb seconds from before this branch cannot be compared. ALSO: the row-crop tractor was never looked at by any run, "crop" in its name matched the soft plants.
2. Pickup: a driver's door on its front hinge. Combine: a door on its back hinge; its steps lean in clear of the landing (he went up through the grating), rail each side, his spot beside the steps (userData.boardX), not behind the front tyre. Both from their Blender scripts. The combine's steps, landing and rails LOOK different: Jeremiah has not seen it. Pictures in the folder.
3. Steps (js/kelo-cab.js KELO_STEP_HEEL, KELO_STEP_SWING): his heel stands out from the tread, a foot goes up before it goes in, out before it goes down.
4. fix/solid-vehicles17 merged, no conflicts. No tow was played again on the merged code.
## Every vehicle: deepest touch, longest single part, in / out
A pickup truck 
    live ('true ', '12.5 cm 0.63 s trunk body_paint_blue', '12.5 cm 0.40 s trunk body_door_trim') 
    new  ('true ', ' 0.0 cm 0.00 s ', ' 6.9 cm 0.10 s thigh body_frame_dark')
A heavy wrecker tow truck 
    live ('true ', ' 6.9 cm 0.10 s thigh hv-black', '12.5 cm 0.23 s trunk hv-black') 
    new  ('true ', ' 5.0 cm 0.27 s shin hv-atlas', ' 5.0 cm 0.23 s shin hv-atlas')
A helicopter 
    live ('true ', ' 0.0 cm 0.00 s ', ' 0.0 cm 0.00 s ') 
    new  ('true ', ' 0.0 cm 0.00 s ', ' 6.9 cm 0.07 s thigh rotor_frame_dark')
A combine harvester 
    live ('true ', '12.5 cm 2.37 s trunk body_steel', '12.5 cm 2.03 s trunk body_steel') 
    new  ('true ', ' 6.9 cm 0.37 s thigh body_chassis_dark', ' 6.9 cm 0.27 s thigh body_chassis_dark')
A low-loader: a heavy-haul tra 
    live ('true ', '12.5 cm 1.30 s trunk body_frame_dark', ' 9.4 cm 0.97 s trunk body_paint_blue') 
    new  ('true ', ' 5.0 cm 0.10 s shin body_steel', ' 5.0 cm 0.17 s shin body_paint_blue')
A snowmobile 
    live ('true ', ' 0.0 cm 0.00 s ', ' 0.0 cm 0.00 s ') 
    new  ('true ', ' 3.1 cm 0.10 s shin body_black', ' 0.0 cm 0.00 s ')
A 180 hp row-crop tractor with 
    live ('true ', '12.5 cm 1.43 s trunk body_chassis_dark', '12.5 cm 1.23 s trunk body_chassis_dark') 
    new  ('true ', '12.5 cm 1.23 s trunk body_chassis_dark', '12.5 cm 1.03 s thigh body_chassis_dark')
A KX308 excavator 
    live ('true ', '10.8 cm 0.23 s trunk house_glass', '12.5 cm 0.50 s trunk house_black') 
    new  ('true ', '12.5 cm 0.23 s trunk house_glass', '12.5 cm 0.50 s trunk house_black')
A mountain bike 
    live ('true ', ' 5.0 cm 0.07 s shin body_frame_teal', ' 6.9 cm 0.17 s thigh body_frame_teal') 
    new  ('true ', ' 0.0 cm 0.00 s ', ' 0.0 cm 0.00 s ')
A 450 hp four-wheel-drive arti 
    live ('true ', '12.5 cm 1.80 s trunk body_steel', '12.5 cm 1.50 s trunk body_steel') 
    new  ('true ', ' 0.0 cm 0.00 s ', ' 5.0 cm 0.20 s shin body_chassis_dark')
A bulldozer 
    live ('true ', '10.4 cm 0.37 s trunk door_glass', ' 6.9 cm 0.37 s thigh body_console_grey') 
    new  ('true ', '12.5 cm 0.13 s trunk body_black', ' 7.5 cm 0.27 s shin body_console_grey')
An electric scooter 
    live ('true ', ' 0.0 cm 0.00 s ', ' 0.0 cm 0.00 s ') 
    new  ('true ', ' 0.0 cm 0.00 s ', ' 0.0 cm 0.00 s ')
A 55 hp compact utility tracto 
    live ('false', ' 0.0 cm 0.00 s ', '12.5 cm 2.77 s trunk A 55 hp compact ut') 
    new  ('true ', '12.5 cm 0.63 s trunk A 55 hp compact ut', '12.5 cm 1.47 s trunk A 55 hp compact ut')
A motor grader with a 14 ft mo 
    live ('true ', '12.5 cm 1.73 s trunk body_frame_dark', '12.5 cm 1.20 s trunk body_frame_dark') 
    new  ('true ', ' 6.9 cm 0.73 s thigh body_frame_dark', ' 5.2 cm 0.37 s shin body_frame_dark')
A go-kart 
    live ('true ', ' 0.0 cm 0.00 s ', ' 0.0 cm 0.00 s ') 
    new  ('true ', ' 0.0 cm 0.00 s ', ' 0.0 cm 0.00 s ')
A grain truck 
    live ('true ', '12.5 cm 1.33 s trunk body_paint_white', '12.5 cm 1.00 s trunk body_paint_white') 
    new  ('true ', ' 6.9 cm 0.07 s shin body_paint_white', ' 6.9 cm 0.03 s thigh body_paint_white')
A tracked asphalt paver with a 
    live ('true ', '12.5 cm 1.70 s trunk body_steel', '12.5 cm 1.37 s trunk body_steel') 
    new  ('true ', '11.0 cm 0.97 s thigh body_frame_dark', '11.0 cm 0.60 s thigh body_frame_dark')
A tracked jaw crusher 
    live ('true ', '12.5 cm 0.17 s trunk flywheels_frame_da', '12.5 cm 0.23 s trunk body_paint_yellow') 
    new  ('true ', ' 0.0 cm 0.00 s ', '12.5 cm 0.23 s trunk body_paint_yellow')
A dump truck 
    live ('true ', ' 6.9 cm 0.53 s thigh body_frame_dark', ' 8.0 cm 0.40 s thigh body_frame_dark') 
    new  ('true ', ' 3.6 cm 0.07 s shin body_steel', ' 6.9 cm 0.03 s thigh body_paint_red')
A single-drum vibratory soil c 
    live ('true ', '12.5 cm 0.83 s trunk body_glass', '12.5 cm 0.73 s trunk body_black') 
    new  ('true ', ' 6.9 cm 0.17 s thigh body_frame_dark', ' 6.9 cm 0.10 s thigh body_frame_dark')
A tracked screening plant 
    live ('true ', '12.5 cm 0.17 s trunk body_steel', '12.5 cm 0.10 s trunk deck_paint_yellow') 
    new  ('true ', '10.5 cm 0.20 s trunk body_steel', '11.2 cm 0.17 s trunk deck_steel')
A concrete mixer truck 
    live ('true ', ' 6.9 cm 0.53 s thigh body_frame_dark', ' 8.0 cm 0.40 s thigh body_frame_dark') 
    new  ('true ', ' 3.6 cm 0.07 s shin body_steel', ' 6.9 cm 0.03 s thigh body_paint_white')
A tandem vibratory asphalt rol 
    live ('true ', '12.5 cm 1.57 s trunk body_steel', '11.2 cm 1.30 s trunk body_steel') 
    new  ('true ', ' 6.9 cm 0.63 s thigh body_steel', ' 6.9 cm 0.53 s thigh body_steel')
A forklift 
    live ('true ', ' 6.9 cm 1.07 s thigh body_paint_yellow', ' 6.9 cm 1.13 s thigh body_paint_yellow') 
    new  ('true ', ' 5.0 cm 0.23 s shin body_paint_yellow', ' 5.5 cm 0.47 s thigh body_paint_yellow')
## Open
1. BUG-541, worst first: row-crop tractor (12.5 cm, 1.2 s): the doorway beside the mudguard is only 15 cm wide at the floor, a door cannot swing past the mudguard; the cab must be laid out anew. Compact tractor (no Blender model). Paver. Excavator: from its step on the track straight through the front window; one more point by the doorway at z -1.1 made it worse and broke the bar test, taken out again. Bulldozer (mirror by the way in). Crusher, screening plant.
2. The doors open by themselves as he comes up (as the grain truck's), NOT by his hand at the handle. No passenger door was looked at.
3. LA's rides (Kuber, train, gondola, coaster, carousel, rental bike) are not measured: they use indoorTrip.into, not vehClimb.
4. Slightly worse than live: helicopter out 0.07 s at the rotor, snowmobile in 0.10 s, 3.1 cm. Cause not looked for.
5. NOT started: a breakdown elsewhere that ends in the hall, hooking up grader and combine, BUG-507, 511, 515, the bike 20 u short, the busy watchdog on the low-loader trips, the low-loader past (66,-0.6), the 20-part table.
## Tests
test:affected --base 91158856 on 5c08f5e: 87 of 87 files. New: tests/climb-check.test.js. NOT run: full npm test, build:web, smoke, an old save, frame time, the 20-part table, other skins.
## Tools (folder; paths are this session's)
climbs.cjs the list (ONLY='name|name'), tab.py the table, pix2.cjs pictures, bl.sh Blender with numpy (np/pkg: the numpy wheel for python 3.12), bs.sh, run.sh, q.sh, marks.py, nodes.py. They need solid-high.cjs = scripts/solid-check.cjs + trial-eightysixth/last-round/solid-high.diff.
