# Round 10: GM-2-5AX casting onto the table with the pillar jib, live (fix/std-workshop 0746251 build, _site)
Test aids (castrun2.cjs): free will paused once he was free (340 s); the 7 job supplies given as belongings
(shelved by the game, casting BAY A-08); machine marked known; a forklift registered (new game).
- Job ran to "Left the GM-2-5AX gantry mill running" (returned "running"); page errors 0.
- 593db29 re-proved: the skid drawn in bay 1 while he loads it (uuid 11601320..., in the scene, a skid) is the one the
  forklift lifts (same uuid). Skid set down at (38.35, -39.1), P/D A1 (38.15, -38.99).
- Forklift: 54 drawn poses (23 loaded), rechecked on a fresh load with the skid's size (recheck2.cjs): 0 hits
  (33 inside the Workshop, 21 outside). The run's own end check counted the truck itself and the scooter parked later.
- Jib (every frame it moved, 46): remote in his hands 46/46; hook and casting never inside the GM-2-5AX above its
  table (fixture plates count as table), another floor-1 machine or the pillar; highest point y 5.08, deck 2 underside
  6.95; gantry at home (-2.5) before the first jib move; jib parked and remote in its holder at the end;
  table casting shown, workshopState().gmTable 'casting'; skid record marked empty.
- Kelo's largest drawn move between frames 3.16 u, while riding to the north building (headless low frame rate).
- Shots 01-11: dark, the casting hard to make out; the numbers above are the proof.
- jibplan/skidplan.cjs: forklift runs to A1 and A2 plan ok with the model's pillar collider (0.72 u half), with the
  skid's size too; 0 page errors. oldsave.cjs: main c3331cb save loads on the branch, 0 page errors.
