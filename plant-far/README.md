# Plants from afar (fix/world-integrity 3f6be15c)

Built site of a local trial merge (fix/world-integrity + fix/std-blender-buildings 6d682bf, not pushed), LA expansion
on, world clock set to about 13:15, SwiftShader WebGL, 1280x720. The camera was pinned in camera.updateMatrixWorld, so
the game's chunk culling and the render both used the pinned view. 0 page errors in every run.

- before-ramp-top-along-deck.png / after-ramp-top-along-deck.png (deviceScaleFactor 2): the viewpoint of
  qa-results-blender-buildings 14c785e rail-bridge/rail-bridge-ramp-top-along-deck.png, camera (85.2, 17, -92.5)
  looking at (157.2, 14.8, -92.5). Before: the far stand-ins are plain cylinders and blue boxes (2 draws per plant).
  After: the far version is the close-up model simplified (32 and 29 meshes). The whole frame went from 484 to 540
  draw calls and from 266k to 296k triangles.
- batch-close-up-asphalt-far.png (deviceScaleFactor 1): the batch plant is close up (it was forced near because Kelo
  was busy there), and the asphalt plant behind it is the far version. A same-plant near/far pair was not taken.
