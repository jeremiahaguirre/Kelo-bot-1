# Asset licences

Every file in `assets/models/` comes from the Khronos glTF Sample Assets collection
(https://github.com/KhronosGroup/glTF-Sample-Assets). Each one's own folder there has its `LICENSE.md` and `metadata.json`.
CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) asks for credit, which is given here; CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/) needs none, but the authors are listed anyway.

All of them were changed for the game: animations, lights and variants removed, glass turned into see-through blending,
material extensions the game didn't draw when they were made with three.js r128 (sheen, specular, iridescence, volume...) folded into the base colour or dropped,
meshes simplified and quantized, and textures shrunk (at most 512 px, 256 px for the chess set) and saved as WebP.

| File | Size | Sample asset (source) | Author | Licence | Used for |
|---|---|---|---|---|---|
| `chess-set.glb` | 2836 KB | [ABeautifulGame](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ABeautifulGame) | Ed Mackey (glTF conversion); MaterialX Project (original model) | CC BY 4.0 | chess set |
| `avocado.glb` | 35 KB | [Avocado](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Avocado) | Microsoft | CC0 1.0 | avocado |
| `olive-dish.glb` | 620 KB | [IridescentDishWithOlives](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/IridescentDishWithOlives) | Eric Chadwick | CC BY 4.0 | olives |
| `fish.glb` | 179 KB | [BarramundiFish](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BarramundiFish) | Microsoft | CC0 1.0 | fish, salmon, trout, cod |
| `teacup.glb` | 546 KB | [DiffuseTransmissionTeacup](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/DiffuseTransmissionTeacup) | Polyhaven.com and Eric Chadwick | CC0 1.0 | teacup, cup of tea |
| `water-bottle.glb` | 117 KB | [WaterBottle](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/WaterBottle) | Microsoft | CC0 1.0 | water bottle, canteen |
| `boombox.glb` | 179 KB | [BoomBox](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BoomBox) | Microsoft | CC0 1.0 | boombox, radio, stereo |
| `antique-camera.glb` | 675 KB | [AntiqueCamera](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/AntiqueCamera) | Maximillan Kamps (the UX3D logo on it is a non-copyrightable trademark of UX3D) | CC0 1.0 | camera |
| `toy-car.glb` | 665 KB | [ToyCar](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ToyCar) | Eric Chadwick (scene); Guido Odendahl (car model) | CC0 1.0 | toy car, model car |
| `car.glb` | 2115 KB | [CarConcept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) | Eric Chadwick (the Khronos and 3D Commerce logos on it are non-copyrightable trademarks of Khronos) | CC BY 4.0 | car, sports car, sedan |
| `sunglasses.glb` | 214 KB | [SunglassesKhronos](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SunglassesKhronos) | Eric Chadwick (Khronos logos as above) | CC BY 4.0 | sunglasses |
| `armchair.glb` | 543 KB | [ChairDamaskPurplegold](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ChairDamaskPurplegold) | Eric Chadwick | CC BY 4.0 | armchair |
| `chair.glb` | 662 KB | [SheenChair](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenChair) | Eric Chadwick | CC0 1.0 | chair |
| `leather-sofa.glb` | 939 KB | [SheenWoodLeatherSofa](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenWoodLeatherSofa) | Eric Chadwick (improvements, CC BY 4.0); Fran Calvente (original, CC0 1.0) | CC BY 4.0 | leather sofa |
| `velvet-sofa.glb` | 165 KB | [GlamVelvetSofa](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/GlamVelvetSofa) | Eric Chadwick | CC BY 4.0 | sofa, couch |
| `pouf.glb` | 543 KB | [SpecularSilkPouf](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SpecularSilkPouf) | Eric Chadwick | CC BY 4.0 | pouf, ottoman, footstool |
| `stained-glass-lamp.glb` | 1628 KB | [StainedGlassLamp](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/StainedGlassLamp) | Eric Chadwick | CC BY 4.0 | stained-glass lamp |
| `barn-lamp.glb` | 308 KB | [AnisotropyBarnLamp](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/AnisotropyBarnLamp) | Eric Chadwick | CC BY 4.0 | barn lamp, pendant lamp |
| `table-lamp.glb` | 338 KB | [IridescenceLamp](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/IridescenceLamp) | Eric Chadwick | CC BY 4.0 | lamp, desk lamp, table lamp |
| `street-lantern.glb` | 224 KB | [Lantern](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Lantern) | sbtron; Frank Galligan | CC0 1.0 | lamp post, street lamp |
| `fridge.glb` | 1184 KB | [CommercialRefrigerator](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CommercialRefrigerator) | Eric Chadwick; based on "Commercial Fridge" by Sean Thomas (https://sketchfab.com/3d-models/commercial-fridge-2174e1e4f1f24f1a95aa110ee060f473) | CC BY 4.0 | fridge, refrigerator |
| `house-plant.glb` | 1671 KB | [DiffuseTransmissionPlant](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/DiffuseTransmissionPlant) | Eric Chadwick (materials, CC BY 4.0); Rico Cilliers (original, CC0 1.0) | CC BY 4.0 | house plant, potted plant, fern |
| `vase-of-flowers.glb` | 274 KB | [GlassVaseFlowers](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/GlassVaseFlowers) | Eric Chadwick (vase); Rico Cilliers (flowers) | CC0 1.0 | flowers, bouquet, vase |
| `candle-holder.glb` | 88 KB | [GlassHurricaneCandleHolder](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/GlassHurricaneCandleHolder) | Eric Chadwick (the Khronos and glTF logos on it are non-copyrightable trademarks of Khronos) | CC BY 4.0 | candle |
| `traffic-cone.glb` | 319 KB | [TrafficCone](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/TrafficCone) | hinndia (model and textures, CC BY 4.0); Rob Tuytel (asphalt, CC0 1.0; its ground plane was removed) | CC BY 4.0 | traffic cone |
| `sneaker.glb` | 484 KB | [MaterialsVariantsShoe](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe) | Shopify | CC BY 4.0 | sneakers, shoes |
| `skull.glb` | 308 KB | [ScatteringSkull](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ScatteringSkull) | Vladimir Petkovic | CC0 1.0 | skull |

Total: 18.3 MB.

## Code

`js/vendor/three/three-global.js` is three.js r187 (npm package `three@0.187.0`) with its `examples/jsm` add-ons
OrbitControls, GLTFLoader, HDRLoader, Sky, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass and the
shaders they use, joined unchanged into one script by `scripts/vendor-three.mjs` (comments and indentation trimmed).
MIT License, Copyright © 2010-2026 three.js authors (https://github.com/mrdoob/three.js/blob/dev/LICENSE).

## Sky, water and ground (js/realism.js)
| File | What it is | Source | Licence |
|---|---|---|---|
| `hdri/quarry_01_1k.hdr` | Daytime outdoor HDR photo (lighting by day) | Poly Haven "Quarry 01", via the three.js repo (`examples/textures/equirectangular`, tag r128) | CC0 1.0 |
| `hdri/venice_sunset_1k.hdr` | Sunset HDR photo (golden hour lighting) | Poly Haven "Venice Sunset", via the three.js repo (tag r128) | CC0 1.0 |
| `hdri/moonless_golf_1k.hdr` | Night HDR photo (starlight) | Poly Haven "Moonless Golf", via the three.js repo (`dev` branch) | CC0 1.0 |
| `textures/waternormals.jpg` | Tiling water ripple normal map | three.js repo, `examples/textures/waternormals.jpg` (tag r128) | MIT (three.js) |
| `textures/terrain/grass.jpg`, `dirt.jpg`, `rock.jpg`, `sand.jpg`, `snow.jpg` | Tiling ground textures | Generated for this project by `scripts/terrain-textures.py` | CC0 1.0 |

The sky, HDR loader and post-processing add-ons are part of `js/vendor/three/three-global.js` (see Code above).


## Sound effects (`assets/audio/sfx/`)

Generated on 2026-12-08 with ElevenLabs Sound Effects (model `eleven_text_to_sound_v3`, https://elevenlabs.io) from the text prompts below, on Jeremiah's ElevenLabs account (free plan at the time).
Sound effects generated with ElevenLabs. Credit: ElevenLabs (elevenlabs.io).

**Licence note (unverified):** the ElevenLabs terms for free-plan output (attribution, commercial use) could not be read from the build machine. Check https://elevenlabs.io/terms-of-use and the plan's licence before any commercial release; a paid plan may be needed.

Processing: leading and trailing silence trimmed, loudness normalised (EBU R128: beds -24 LUFS, one-shots -18 LUFS), point sources down-mixed to mono at 64 kbps, ambience beds kept stereo at 96 kbps, all MP3 at 44.1 kHz.

| File | Prompt |
|---|---|
| `cat_meow.mp3` | A house cat giving a single soft friendly meow indoors, close, short, no other sounds |
| `chickadee.mp3` | Black-capped chickadee calling "chick-a-dee-dee-dee" and its two-note fee-bee whistle, winter forest, close, clean, no other sounds |
| `coupe_engine.mp3` | Modern sports coupe with a turbocharged six-cylinder engine: start-up, smooth idle, then two light throttle blips, heard from just outside the car, about 8 seconds |
| `cow_moo.mp3` | A single dairy cow mooing once in a farm pasture, medium distance, outdoors, natural, no other animals |
| `coyotes.mp3` | Coyotes yipping and howling far away across hills at night, distant, echoing, natural, no other animals |
| `crickets_night.mp3` | Warm summer night ambience in a dry valley: field crickets chirping steadily, very faint distant frogs, continuous even bed, no wind, no birds, no people |
| `dawn_chorus.mp3` | Dawn chorus of North American songbirds (robins, chickadees, sparrows, finches) in a mixed pine and orchard valley, early morning, continuous natural ambience bed, no wind gusts, no people, no music |
| `deer_alarm.mp3` | Mule deer startled: a sharp alarm snort then hooves bounding away over dry grass and twigs, outdoors, close-medium distance, about 3 seconds |
| `dog_bark.mp3` | A friendly medium-sized dog giving two happy barks outdoors, close, short, no other sounds |
| `excavator.mp3` | Heavy diesel excavator engine running at working RPM with hydraulic whine and occasional hydraulic hiss, outdoors at a quarry, continuous loop, no digging impacts |
| `flock_takeoff.mp3` | A flock of small songbirds suddenly taking off from a tree, burst of fluttering wingbeats and a few chirps, outdoors, about 2 seconds |
| `forklift.mp3` | Electric warehouse forklift driving slowly inside a large hangar: soft electric motor whine, then reversing with the standard beep-beep-beep reverse alarm, room reverb, about 6 seconds |
| `grinder.mp3` | Angle grinder grinding a steel weld: motor spin-up, steady high-pitched grinding with metal scraping, spin-down, indoors in a workshop, about 6 seconds |
| `hawk.mp3` | Red-tailed hawk scream, a single raspy descending "kee-eeer" cry from high in the sky, distant outdoors, short, no other sounds |
| `helicopter.mp3` | Light helicopter hovering steadily nearby, rhythmic rotor blade chop and turbine whine, continuous even loop |
| `hens.mp3` | A small flock of laying hens clucking contentedly and scratching in straw in a henhouse, close, natural, no rooster |
| `la_crowd.mp3` | Busy outdoor pedestrian plaza crowd murmur in a sunny city, many indistinct conversations and footsteps, no intelligible words, continuous even ambience bed, no music, no traffic |
| `la_gulls.mp3` | Western gulls calling and crying over a California pier and beach, several birds at medium distance, light surf far behind, about 10 seconds |
| `la_lightrail.mp3` | Electric light-rail train passing by at moderate speed on street-level tracks: approach, wheel-on-rail clatter over joints, electric motor hum, bell dinging twice, fading away, about 10 seconds |
| `la_surf.mp3` | Pacific ocean surf breaking on a wide sandy Southern California beach, rolling waves and foam washing up the sand, continuous natural ambience bed, no gulls, no people |
| `la_traffic.mp3` | Downtown Los Angeles street ambience from the sidewalk: steady moderate traffic passing on a wide boulevard, tyre hiss, distant engines, occasional faraway car horn, continuous even ambience bed, no sirens, no music, no clear voices |
| `lake_lap.mp3` | Gentle freshwater lake water lapping on a pebble shore, calm day, continuous even ambience bed, no birds, no wind gusts, no boats |
| `meadowlark.mp3` | Western meadowlark singing its flute-like song in open dry grassland in the Okanagan valley, spring morning, medium distance, light breeze, no other birds, no music |
| `outboard.mp3` | Small outboard motor boat cruising at steady speed on a lake, engine drone with water splashing against the hull, continuous even loop |
| `owl.mp3` | Great horned owl hooting at night, deep soft "hoo h-hoo hoo hoo" sequence, from a pine tree, medium distance, quiet night, no insects |
| `plasma_cut.mp3` | Handheld plasma cutter cutting through steel plate: air compressor hiss, sharp high-pitched plasma arc hiss and sparks, indoors in a workshop, about 6 seconds |
| `quarry_blast.mp3` | Open-pit quarry rock blast heard from about 300 metres away: sharp deep boom, rumble echoing off the hills, then rocks and gravel raining down, about 8 seconds |
| `rain_outdoor.mp3` | Steady moderate rain falling outdoors on grass, leaves and ground, continuous even ambience bed, no thunder, no roof |
| `rain_roof_indoor.mp3` | Steady moderate rain falling on a house roof and gutters heard from indoors, continuous even ambience bed, no thunder |
| `robin.mp3` | American robin song, a single bird singing from a tree branch, close-medium distance, clean, no other birds |
| `scooter_electric.mp3` | Electric kick scooter riding at steady speed on pavement, quiet high-pitched electric motor whine and tyre hum, continuous even loop, no wind |
| `steps_concrete.mp3` | Sequence of eight evenly spaced footsteps of a medium-weight robot with rubber-soled metal feet walking on a smooth concrete sidewalk outdoors, close, clean, about 4 seconds, no other sounds |
| `steps_grass.mp3` | Sequence of eight evenly spaced footsteps of a medium-weight robot with rubber-soled metal feet walking on short grass, close, clean, about 4 seconds, no other sounds |
| `steps_gravel.mp3` | Sequence of eight evenly spaced footsteps of a medium-weight robot with rubber-soled metal feet walking on loose gravel, crunching, close, clean, about 4 seconds, no other sounds |
| `steps_metal.mp3` | Sequence of eight evenly spaced footsteps of a medium-weight robot with rubber-soled metal feet walking on a steel mezzanine floor inside a large workshop, slight hollow ring and room reverb, about 4 seconds, no other sounds |
| `steps_snow.mp3` | Sequence of eight evenly spaced footsteps of a medium-weight robot with rubber-soled metal feet walking through fresh crunchy snow, close, clean, about 4 seconds, no other sounds |
| `steps_wood.mp3` | Sequence of eight evenly spaced footsteps of a medium-weight robot with rubber-soled metal feet walking on a hollow wooden porch deck, close, clean, about 4 seconds, no other sounds |
| `thunder_distant.mp3` | Distant rolling thunder rumbling across a mountain valley, single long rumble, no rain |
| `truck_idle.mp3` | Gasoline pickup truck V8 engine idling steadily, heard from outside near the front, continuous even loop, no revving, no doors |
| `weld_mig.mp3` | MIG welder laying a continuous bead on steel: steady frying bacon-like arc crackle and buzz, indoors in a workshop, continuous even loop, no grinding, no voices |
| `wind_pines.mp3` | Steady wind blowing through ponderosa pine trees on a hillside, soft whooshing needles, continuous even ambience bed, no birds, no people |
