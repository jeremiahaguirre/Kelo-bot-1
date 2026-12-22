# Graphics methods: what we have, what is worth adding

Jeremiah's list (2026-12-22) checked against the code. Two rules decide: great performance on every level, and no visible loss. Nothing here starts before Kelo and the vehicles stop going through things (docs/COLLISION.md) and the welding light is right. Reading only: nothing was measured for this page.

| Method | In the game today | Decision |
| --- | --- | --- |
| Ambient occlusion | N8AO on Medium (half size) and High (js/look.js) | Keep |
| Emissive + bloom | Medium and High; windows, lamps, signs | Keep, with a ceiling: stacked glows made the welding light a white ball (BUG-230). No new glow without a look at it by night, from his eyes too |
| Volumetric lighting | valley mist on every level; sun shafts on High; drawn beams at the LA studio | Later: a drawn beam (one see-through cone or sheet) where dust and one strong light meet, such as the glass furnace or a Workshop window. No ray-marched light |
| Particle system | smoke, dust, sparks, chips, fireflies, drops | Improve: soft edges where smoke and dust meet a surface, so no hard line shows (Medium and High have the depth picture already) |
| Alpha masking | leaves and grass (js/scatter.js, hard cut at 0.4 to 0.45), dithered fading (js/naturefade.js) | Improve: alpha to coverage on Medium and High, which already draw with 4x samples: smoother leaf edges, less flicker far off. To be proven by pictures and frame time |
| Fractal noise | ground, cliffs, cloud shadows, paintings: three layers of noise | Keep; also the way to hide repeats on big rock faces (BUG-242) |
| Procedural texture | almost everywhere, with real photos on Medium and High (js/surfaces.js, js/floors.js) | Keep |
| Displacement mapping | none; relief is done by light only (normal maps) | No for ground and floors: WebGL cannot split the ground finer by itself, and feet and wheels would float over or sink into a shape only the graphics card knows. Real shape comes from models |
| Planar reflection | the driver's-side mirror in a cab shows the world behind, a few times a second (js/cabdetail.js); the lake mirrors what is on screen (Medium, High), floors mirror the sky | Later, only for a real mirror and only while it is looked at up close: it draws the scene a second time. Not for floors or water |
| Flow map | none; ripples drift | No for now: it shows a current, and the lake has none. Worth it if a stream is ever built |

## In the queue, in this order
1. Smoother leaves (alpha to coverage).
2. Soft smoke and dust.
3. One drawn light beam as a trial at the glass furnace.
4. A true wall mirror in Kelo's house (Jeremiah 2026-12-22: yes).

Each: before and after at the same spot and light, frame time in turns with main on Low, Medium and High.

## Sources (read as search extracts)
N8AO: https://github.com/N8python/n8ao | alpha to coverage: https://bgolus.medium.com/anti-aliased-alpha-test-the-esoteric-alpha-to-coverage-8b177335ae4f and https://research.nvidia.com/sites/default/files/pubs/2017-02_Hashed-Alpha-Testing/Wyman2017Hashed.pdf | flow maps: https://www.advances.realtimerendering.com/s2010/Vlachos-Waterflow(SIGGRAPH%202010%20Advanced%20RealTime%20Rendering%20Course).pdf | relief: https://en.wikipedia.org/wiki/Parallax_occlusion_mapping | mirrors: https://threejs.org/docs/pages/Reflector.html and https://discourse.threejs.org/t/how-to-handle-many-reflectors/16520 | light shafts: https://threejs.org/docs/pages/module-GodRaysShader.html
