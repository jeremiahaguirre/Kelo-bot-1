// Kelo-bot-1 — js/picturestandins.js
// Loaded before shaderwarm.js, whose TextureLoader uses it. A picture still on its way is black to three.js, and so are its relief
// and its roughness: the surface was a black mirror of the sky, flat blue (BUG-741; LA's walls on a slow line). Until the file is
// there, or for good when it never comes, each has one point of its own average instead: the surface shows its plain colour, even
// and as rough as it is, and no shader is made anew when the picture arrives.

// The pictures' own averages (made by scripts/picture-means.py; the see-through ones are not in it: nothing until they are there)
const PICTURE_MEANS = {
  'blender/arabescato_diff_1k.webp': 0xdfdfdf,
  'blender/cast_concrete_diff_1k.webp': 0xa09e9a,
  'blender/cast_concrete_nor_gl_1k.webp': 0x8080fd,
  'blender/cast_concrete_rough_1k.webp': 0xacacac,
  'blender/precast_panel_diff_1k.webp': 0x9c9894,
  'blender/precast_panel_nor_gl_1k.webp': 0x8080fd,
  'blender/precast_panel_rough_1k.webp': 0xadadad,
  'blender/sedum_diff_1k.webp': 0x5f6634,
  'blender/sedum_nor_gl_1k.webp': 0x7f7fda,
  'blender/travertine_diff_1k.webp': 0xd0c2ab,
  'blender/travertine_nor_gl_1k.webp': 0x807ffe,
  'blender/venetian_diff_1k.webp': 0xe9e4da,
  'blender/venetian_nor_gl_1k.webp': 0x7f7ffe,
  'blender/viola_diff_1k.webp': 0xe6e2df,
  'cc0/beige_wall_002_diff_1k.webp': 0x836f56,
  'cc0/beige_wall_002_nor_gl_1k.webp': 0x8080f9,
  'cc0/brown_leather_diff_1k.webp': 0xcac8bd,
  'cc0/brown_leather_nor_gl_1k.webp': 0x7e7dfa,
  'cc0/brown_leather_rough_1k.webp': 0xa9a9a9,
  'cc0/brushed_concrete_diff_1k.webp': 0x64625f,
  'cc0/brushed_concrete_nor_gl_512.webp': 0x8080fc,
  'cc0/carpet_loop_diff_512.webp': 0x878787,
  'cc0/carpet_loop_nor_gl_512.webp': 0x7f80e4,
  'cc0/concrete_floor_worn_001_diff_1k.webp': 0x565754,
  'cc0/concrete_floor_worn_001_nor_gl_1k.webp': 0x8080fb,
  'cc0/concrete_floor_worn_001_rough_1k.webp': 0x8a8a8a,
  'cc0/concrete_wall_003_diff_1k.webp': 0xceb89d,
  'cc0/concrete_wall_003_nor_gl_1k.webp': 0x8080fa,
  'cc0/concrete_wall_003_rough_1k.webp': 0x9e9e9e,
  'cc0/corrugated_iron_diff_1k.webp': 0xaab3ae,
  'cc0/corrugated_iron_nor_gl_1k.webp': 0x7e7ff2,
  'cc0/corrugated_iron_rough_1k.webp': 0xb3b3b3,
  'cc0/cotton_jersey_diff_512.webp': 0xcccccc,
  'cc0/cotton_jersey_nor_gl_512.webp': 0x7f81fc,
  'cc0/denim_fabric_04_diff_512.webp': 0xcacaca,
  'cc0/denim_fabric_04_nor_gl_512.webp': 0x7f80f9,
  'cc0/gravel_embedded_concrete_diff_1k.webp': 0x958f83,
  'cc0/gravel_embedded_concrete_nor_gl_1k.webp': 0x7f80e6,
  'cc0/gravel_embedded_concrete_rough_1k.webp': 0xbbbbbb,
  'cc0/gravel_floor_diff_1k.webp': 0xa28664,
  'cc0/gravel_floor_nor_gl_512.webp': 0x7e7edc,
  'cc0/ground_sand_diff_512.webp': 0xccba99,
  'cc0/hessian_230_diff_512.webp': 0xc6c7c5,
  'cc0/hessian_230_nor_gl_512.webp': 0x8080f7,
  'cc0/knitted_fleece_diff_512.webp': 0xc8c8c8,
  'cc0/knitted_fleece_nor_gl_512.webp': 0x8080f6,
  'cc0/marble_slab_diff_1k.webp': 0xe3e3e5,
  'cc0/oak_veneer_02_diff_1k.webp': 0xcbcbcb,
  'cc0/oak_veneer_02_nor_gl_1k.webp': 0x7f7efe,
  'cc0/plastered_wall_diff_1k.webp': 0xb0a99c,
  'cc0/plastered_wall_nor_gl_1k.webp': 0x7f80f6,
  'cc0/plastered_wall_rough_1k.webp': 0xe9e9e9,
  'cc0/plywood_diff_1k.webp': 0xcac9c6,
  'cc0/plywood_nor_gl_1k.webp': 0x7680fd,
  'cc0/poly_wool_herringbone_diff_512.webp': 0xcacaca,
  'cc0/poly_wool_herringbone_nor_gl_512.webp': 0x7f80f7,
  'cc0/red_brick_03_diff_1k.webp': 0x6a544b,
  'cc0/red_brick_03_nor_gl_1k.webp': 0x7778f3,
  'cc0/red_brick_03_rough_1k.webp': 0x888888,
  'cc0/red_brick_diff_1k.webp': 0x8e6750,
  'cc0/red_brick_nor_gl_1k.webp': 0x8181f7,
  'cc0/red_brick_rough_1k.webp': 0xececec,
  'cc0/rock_face_03_diff_1k.webp': 0x836950,
  'cc0/rock_face_03_nor_gl_1k.webp': 0x827ff3,
  'cc0/rock_face_03_rough_1k.webp': 0xd1d1d1,
  'cc0/roof_slates_03_diff_1k.webp': 0x716f68,
  'cc0/roof_slates_03_nor_gl_1k.webp': 0x7072fb,
  'cc0/roof_slates_03_rough_1k.webp': 0xffffff,
  'cc0/rough_linen_diff_512.webp': 0xcbcbcb,
  'cc0/rough_linen_nor_gl_512.webp': 0x7f80f9,
  'cc0/scuba_suede_diff_512.webp': 0xcbcbcb,
  'cc0/scuba_suede_nor_gl_512.webp': 0x8080fa,
  'cc0/terrazzo_fine_diff_1k.webp': 0xc9c8c5,
  'cc0/terry_cloth_diff_512.webp': 0xcbcbcb,
  'cc0/terry_cloth_nor_gl_512.webp': 0x8080f6,
  'cc0/white_maple_veneer_diff_512.webp': 0xcbcccb,
  'cc0/white_maple_veneer_nor_gl_512.webp': 0x7f7efe,
  'cc0/wood_table_worn_diff_1k.webp': 0x532f15,
  'cc0/wood_table_worn_nor_gl_1k.webp': 0x7f7ffc,
  'cc0/wood_table_worn_rough_1k.webp': 0xb9b9b9,
  'cc0/worn_asphalt_diff_1k.webp': 0x3c3a37,
  'cc0/worn_asphalt_nor_gl_512.webp': 0x8080e3,
  'farm/crop_bean.webp': 0x6d0245,
  'farm/crop_canola_flower.webp': 0xafabae,
  'farm/crop_canola_leafy.webp': 0xbe03ba,
  'farm/crop_canola_pod.webp': 0x777972,
  'farm/crop_carrot.webp': 0x74075b,
  'farm/crop_corn_leafy.webp': 0x910577,
  'farm/crop_corn_top.webp': 0xc309b7,
  'farm/crop_ground.webp': 0xb7deb3,
  'farm/crop_hay.webp': 0xb5049d,
  'farm/crop_potato.webp': 0x9d0c7f,
  'farm/crop_squash.webp': 0xaf08a4,
  'farm/crop_wheat_ear.webp': 0x7d7986,
  'farm/crop_wheat_leafy.webp': 0x96066d,
  'scans/arabescato_c.webp': 0xe6e5e1,
  'scans/arabescato_n.webp': 0x7f804d,
  'scans/bookcloth_c.webp': 0xb9b6b7,
  'scans/bookcloth_n.webp': 0x7c7fb2,
  'scans/books_c.webp': 0x926c4b,
  'scans/books_n.webp': 0x7f7fa0,
  'scans/boucle_c.webp': 0xe0d6c4,
  'scans/boucle_n.webp': 0x8080f0,
  'scans/cognac_c.webp': 0x8c512e,
  'scans/cognac_n.webp': 0x808075,
  'scans/linen_c.webp': 0xe2dacb,
  'scans/linen_n.webp': 0x8080eb,
  'scans/oak_c.webp': 0xaf8a5b,
  'scans/oak_n.webp': 0x7f7f7b,
  'scans/oakboards_c.webp': 0xa1794c,
  'scans/oakboards_n.webp': 0x7f7f66,
  'scans/plaster_c.webp': 0xefe9e0,
  'scans/plaster_n.webp': 0x8080b7,
  'scans/props_c.webp': 0x626749,
  'scans/props_n.webp': 0x7f7f86,
  'scans/velvet_c.webp': 0xc8c8c8,
  'scans/velvet_n.webp': 0x8080c7,
  'scans/viola_c.webp': 0xe1dad3,
  'scans/viola_n.webp': 0x80801d,
  'scans/walnut_c.webp': 0x7b5338,
  'scans/walnut_n.webp': 0x807f6b,
  'terrain/crushed.jpg': 0x7c7c78,
  'terrain/dirt.jpg': 0x6c543e,
  'terrain/grass.jpg': 0x465725,
  'terrain/ground_n.webp': 0x7f7fc9,
  'terrain/litter.jpg': 0x513c26,
  'terrain/rock.jpg': 0x726d64,
  'terrain/sand.jpg': 0xcdba99,
  'terrain/sand_n.webp': 0x8080f1,
  'terrain/snow.jpg': 0xe9ecf3,
  'waternormals.jpg': 0x7f7ffa
};
const pictureStandIns = new WeakSet(), pictureComing = new WeakSet(), pictureLost = new WeakSet(), pictureDots = new Map();
// Is there a picture, and is it the real one?
const pictureIsHere = t => Boolean(t && t.image) && !pictureStandIns.has(t);
// Still to come? (not one whose file failed: that one keeps its plain colour)
const pictureOnItsWay = t => pictureComing.has(t) && !pictureLost.has(t);
function pictureStandIn(texture, url) {
      const at = url.indexOf('assets/textures/'); if (at < 0) return;
      pictureComing.add(texture);
      const mean = PICTURE_MEANS[url.slice(at + 16)];
      if (mean === undefined || typeof document === 'undefined') return;
      let dot = pictureDots.get(mean);
      if (!dot) {
        dot = document.createElement('canvas'); dot.width = dot.height = 1;
        const g = dot.getContext && dot.getContext('2d'); if (!g) return;
        g.fillStyle = '#' + mean.toString(16).padStart(6, '0'); g.fillRect(0, 0, 1, 1);
        pictureDots.set(mean, dot);
      }
      pictureStandIns.add(texture);
      texture.image = dot; texture.needsUpdate = true;
    }
// Ask for a file; when it fails, again after a pause, a few times (one lost download left LA's concrete without its picture until the
// page was loaded anew). After the second failure nobody waits for it any more, but it is still asked for.
const PICTURE_AGAIN_MS = [1500, 6000, 20000, 60000];
function pictureAsk(texture, load, onError, tried = 0) {
      load(e => {
        if (tried) pictureLost.add(texture);
        if (tried < PICTURE_AGAIN_MS.length && pictureComing.has(texture)) setTimeout(() => pictureAsk(texture, load, onError, tried + 1), PICTURE_AGAIN_MS[tried]);
        else if (onError) onError(e);
      });
    }
// The real one is here. (its place on the graphics card was made for one point: that goes first)
function pictureArrived(texture) { pictureComing.delete(texture); if (pictureStandIns.delete(texture)) texture.dispose(); }
// Those a material still waits for, its own and what its dressing added (known once its shader is made), into `into`
function picturesOnTheirWay(m, into) {
      const look = t => { if (t && t.isTexture && pictureOnItsWay(t)) into.add(t); };
      for (const k in m) look(m[k]);
      const u = renderer.properties.get(m).uniforms; for (const k in u) if (u[k]) look(u[k].value);
    }
