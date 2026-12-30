# The film studio in LA: a right set for every acting job, a real inside for every building (BUG-721, BUG-730)
Jeremiah, 2026-12-30, on the new hall, kitchen and crew ("Does the new acting studio look right to you?"): "Yes but make sure each acting job has the right sets too and all the acting location buildings and their purposes interior is accurate design too, use blender the right way".
The hall, the kitchen and the crew (fix/la-studio 62485d055) are the measure for everything below. The look is approved, going live is his own yes.

## A. The sets: all eleven jobs
| job (js/lastudio.js LA_ROLES) | where | today | to come |
|---|---|---|---|
| Sunny Crunch | Stage 2 | kitchen, Blender, approved | done |
| Diner at Dawn, Valley of the Pines, Rain on Pier 4, Encore at the Roxy, Starlight Run, The Clockwork Vault, Okanagan Horizon | Stage 2 | boxes in code | one Blender set each, tools/blender/studio/set_<kind>.py; what each must hold: .claude/handoffs/la-studio.md on the branch |
| Coffee House Crowd | backlot DINER | flat painted wall, the coffee house is not one | a coffee house front with its terrace, counter and window seen into |
| Dust and Daylight | backlot SALOON | flat painted wall | a western street front: boardwalk, swing doors, rail, trough; the bar inside where the lens sees in |
| Midnight on Sunset | backlot THEATRE | flat painted wall | a picture palace: marquee with lamps, box office, doors, foyer seen through them |
Each set fits the job's title, its lines and what he does at every mark (read all scripts first); what he takes in hand is there.

## B. The buildings and what they are for (drawings docs/design/la/la-studio-lot-site-C103.jpg and la-station-studio-concept.jpg, lower half, on origin/design/map-plan)
| building | today, read in the code | inside to come |
|---|---|---|
| Sound Stage 1, 3 | solid boxes | real halls with their own work: a set being built on 1, a finished big set or a green cyclorama on 3 |
| Scenic shop, prop storage | one solid box | carpenters' shop with flats, saws, paint; shelves and racks of props |
| Camera & Grip | shell with nothing in it | camera cases, lens cabinet, stands, cable, dollies, a counter |
| Casting & Production Offices | lobby, board, audition room | reception, waiting chairs, audition room with camera and table, offices upstairs as in the drawing |
| Costume & Make-up | a few boxes | rails, fitting mirror, sewing table, make-up stations with lamps, wig heads |
| Gatehouses | piers and a barrier | a guard's room with desk, window, monitors |
| Backlot street: HOTEL, GENERAL STORE, BANK, POST OFFICE, BAKERY | one flat wall each, all the same shape | each its own front after its trade; false fronts stay false from behind (that is what a backlot is), a shallow furnished room behind glass and door |
| Lot | water tower, yard, trailers | against the drawing: gate, letters, stage doors, trailers, yard |
He can walk into each building he has a reason to enter; the way in and out is walked. Doors that have no use for him still show their room through door or window.

## C. "Use blender the right way"
Skill kelo-blender-model, and as set-kitchen and hall-stage were made: a script per building in tools/blender/studio/, real size in metres, after the real thing; edges with a bevel, real thickness, nothing floating or sunk; materials from the shared table; lamplight painted on (class 'baked') where it does not change; parts he uses on their own with a grip; one file per building so only what is near is loaded and let go again; few materials, merged meshes; colliders from the model; a measuring test. No rooms put together from boxes in code. No glare, no light without a lamp. Every one looked at alone first, close and from his eye height, then in the game by day and by night, before he sees it.

## Order
1) the seven Stage 2 sets, a sheet for Jeremiah after three and after seven; 2) the three backlot jobs; 3) costume, make-up and casting (he uses them for each job); these three go with update 4. 4) camera store, scenic shop and props, stages 1 and 3, gatehouses, the other fronts, the lot: BUG-730, own READY, does not hold up update 4.
