// Kelo-bot-1 — js/naturefarm.js
// Loaded after farm2view.js. The farm's plants modelled in Blender (assets/models/nature/, js/naturemodels.js
// loads them): the orchard tree. The farm code still builds its own geometry first and draws it until the file
// has loaded; then the orchard is redrawn from the Blender tree. Nothing else changes: the trees are the same
// instanced meshes and materials (one draw call per part), placed, grown with age (scale), leafed, coloured by
// crop and season (instance colours), in bloom and in fruit exactly as before (js/farm2view.js decides).

// Each part's colour (the farm's own: js/farm2models.js); white parts are tinted per tree by the instance colour
const NATURE_ORCHARD_COLOURS = { bark: 0x5a4330, stake: 0xb8a27a, canopy: 0xffffff, fruit: 0xffffff, blossom: 0xffffff };
let natureOrchardGeos = null;

// A Blender part in the farm's form: metres to units, flat colour, non-indexed (as farmJoinGeos wants)
function natureFarmPart(parts, name, hex, scale) {
      const src = parts.get(name);
      if (!src) return null;
      const g = (src.index ? src.toNonIndexed() : src.clone());
      g.scale(scale, scale, scale);
      if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      ['uv', 'keloSway'].forEach(k => { if (g.attributes[k]) g.deleteAttribute(k); });
      return g;
    }

function natureOrchardFrom(parts) {
      const U = typeof FARM_U === 'number' ? FARM_U : NATURE_UPM;
      const P = {};
      for (const k of Object.keys(NATURE_ORCHARD_COLOURS)) {
        P[k] = natureFarmPart(parts, 'orchard_' + k, NATURE_ORCHARD_COLOURS[k], U);
        if (!P[k]) return null;
      }
      const out = { trunk: farmJoinGeos([P.bark, P.stake]), canopy: P.canopy, fruit: P.fruit, blossom: P.blossom };
      Object.values(out).forEach(g => { g.computeBoundingSphere(); g.userData.natureModel = 'orchard'; });
      return out;
    }

(function natureHookOrchard() {
      if (typeof farm2TreeGeometries !== 'function' || typeof natureWhenLoaded !== 'function') return;
      const drawnTrees = farm2TreeGeometries;
      farm2TreeGeometries = function () {
        if (natureOrchardGeos) return natureOrchardGeos;
        natureWhenLoaded('orchard', parts => {
          if (natureOrchardGeos) return;
          natureOrchardGeos = natureOrchardFrom(parts);
          // redrawn on the farm's next refresh (its signature no longer matches)
          if (natureOrchardGeos && typeof farm2V !== 'undefined') farm2V.orchardSig = '';
        });
        return drawnTrees.apply(this, arguments);
      };
    })();

// --- The crops' colours -----------------------------------------------------------------------------------------------
// Each part of a crop's model (js/crops.js, tools/blender/nature/crops.py) by its role, from FARM_CROPS.
function natureCropRoleHex(crop, look, role) {
      const C = FARM_CROPS[crop] || FARM_CROPS.wheat, green = C.colour.green, ripe = C.colour.ripe;
      if (look === 'stubble') return C.use && C.use !== 'grain' ? 0x9a8a5e : 0xb89b5e;
      const plant = {
        wheat: look === 'ripe' ? ripe : look === 'turning' ? 0xb7b45a : green,
        canola: look === 'ripe' ? ripe : look === 'turning' ? 0x8f8a45 : green,
        corn: look === 'ripe' ? 0xc4a46a : look === 'turning' ? 0xa7a253 : green,
        potato: look === 'turning' ? 0x8a8a45 : look === 'ripe' ? 0x7a6a45 : green,
        squash: look === 'ripe' ? 0x7f8a45 : green,
        hay: look === 'ripe' ? 0x6a9a45 : green
      }[crop];
      switch (role) {
        case 'plant': return plant !== undefined ? plant : green;
        case 'head': return look === 'head' ? 0x8fa54a : look === 'turning' ? 0xc9b86a : 0xd8b55a;
        case 'tassel': return look === 'head' ? 0xc8b86a : 0x9c8456;
        case 'ear': return look === 'ripe' ? 0xb39060 : 0x8fae4a;
        case 'flower': return { canola: 0xf2d21b, potato: 0xf3f0f5, squash: 0xf2b31b, bean: 0xf7f2e8, hay: 0x8a5bb8 }[crop] || 0xffffff;
        case 'pod': return crop === 'canola' ? (look === 'ripe' ? ripe : 0x8f8a45) : 0x5aa83a;
        case 'fruit': return look === 'ripe' ? 0xd9a03a : 0x9aa94a;
        case 'root': return 0xe07a1f;
        case 'leaf': return 0x4f8a35;
        default: return green;
      }
    }
