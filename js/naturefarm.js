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
