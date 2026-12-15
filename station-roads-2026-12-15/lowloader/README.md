# Loaded low-loader under the Pass Road span and on the bridge
LOCAL trial only (fix/station-roads 37a5f78 + origin/fix/std-vehicles2 3588863, never pushed), built site, Chromium.
The rig (lowloader.js) with the bulldozer tied on its deck was PLACED, not driven (state.vehicles + renderVehicles3D;
lowloaderFrame put the dozer on the deck). Measured after the bridge GLBs were in (they took about 19 s after LA on).
- Loaded height 3.98 m (rig 3.79 m, dozer on the 0.85 m deck), 3.22 x 16.12 m.
- Under the Pass Road span (rig on Pass Road at x 62, centred under it): 1.70 m from the load's top to the span's
  drawn underside (raycast up over the whole load footprint; nearest hit deck__bridge_concrete).
- On the bridge deck over the rail (x 128): 1.64 m to each road edge (6.5 m road), nothing overhead.
- 0 page errors. Night, brightened 2.5x.
Live-site plant check (live-site-plant.jpg, https://jeremiahaguirre.github.io/Kelo-bot-1/ bundle kelo.ab2da4c2a0.js,
LA off, 45 s after load, cache off): the asphalt plant draws the Blender model. CORRECTION: the concrete (batch) plant is
drawn too: its far model is in the scene (plantStandInMeshes.batch, x 162..184, z -86..-52, 23 u tall) and both close-up
models are built. It is missing from live-site-plant.jpg only because that shot was rendered from a moved camera while
js/chunks.js still culled chunks for the game's own camera (window.KELO_CHUNKS_OFF = true before such a shot fixes it).
The meadow/ and lowloader/ counts and gaps are from the scene graph and raycasts, not from the shots.
