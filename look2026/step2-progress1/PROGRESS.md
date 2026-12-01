# Look 2026 step 2 — progress 1 (High, DSF 2)
Code: agent/look2026 (a703616 for these shots; night grade fix 1 commit later is included in night/lake).
New since step 1:
1. Water: reflections of hills, buildings and trees on Medium/High (march through last frame's picture and distances; no second scene render). See compare/high-lake.jpg, high-shore.jpg.
2. Cliffs and ground: original generated tileable relief maps (assets/textures/terrain/rock_n.webp, ground_n.webp; scripts/make-terrain-normals.py), rock wrapped from three sides, big light/dark patches on cliff faces. See high-street.jpg (mountain).
3. Firs: drooping needle-branch cards round a slimmer dark core (feathery outline). See high-street.jpg (right).
4. Long terrain shadows (Medium/High) from baked heights past the sun's shadow map (in place of cascaded shadow maps, which would need every material re-hooked).
5. Town window glass glows warm from dusk; night grade keeps the dark town readable. See high-night.jpg.
6. Kelo-1: soft sky-light rim on every skin's materials (rim arrived after some shots).
Known: lake reflections show some speckle near the camera on High (tuning next); golden-hour haze slightly strong on the mountain.
