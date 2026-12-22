// Kelo-bot-1 — js/matterstate.js
// Loaded last of the world files. The state things are in, seen on the things themselves:
//   - WET: whatever stands in the rain darkens (cloth, wood, brick and soil a lot, paint and metal hardly) and shines
//     more, most on top and less on its sides, and dries again slowly after; inside a building it stays dry. One shared
//     number (the weather's own wetShown, js/weather.js) in the shader of every lit material; nothing is worked out per
//     thing, and while it is dry the shader skips it. Low has none of it (as before).
//   - HOT: hotThing(mesh, { heat, secs }) glows by its temperature (yellow, orange, dull red) and cools to its own look.
//   - HUNG: clothSway(material, ...) lets cloth hang and stir a little in the wind, on the graphics card.
const MATTER = { darken: 0.5, shine: 0.55, epsilon: 0.004 };

// --- Wet ------------------------------------------------------------------------------------------------------
// Shared by every material: three.js copies a uniform's value by reference when it is a typed array
const matterWet = new Float32Array([0, 0, 0, 0]); // x: how wet it is, 0..1
// Under a roof: [x0, x1, z0, z1, roof height] in world units, just inside the outer faces of the walls
function matterDryBoxes() {
      const B = [], add = (x, z, w, d, h, y = 0) => B.push([x - w / 2 + 0.1, x + w / 2 - 0.1, z - d / 2 + 0.1, z + d / 2 - 0.1, y + h]);
      if (typeof HOUSE !== 'undefined') add(HOUSE.x, HOUSE.z, HOUSE.w, HOUSE.d, HOUSE.floorY + HOUSE.wallH);
      if (typeof STOREHOUSE !== 'undefined') add(STOREHOUSE.x, STOREHOUSE.z, STOREHOUSE.w, STOREHOUSE.d, STOREHOUSE.wallH);
      if (typeof WORKSHOP_SITE !== 'undefined') add(WORKSHOP_SITE.x, WORKSHOP_SITE.z, WORKSHOP_SITE.w, WORKSHOP_SITE.d, typeof WS_EAVE === 'number' ? WS_EAVE : 18);
      if (typeof WORKSHOP_HANGAR !== 'undefined') add(WORKSHOP_HANGAR.x, WORKSHOP_HANGAR.z, WORKSHOP_HANGAR.w, WORKSHOP_HANGAR.d, WORKSHOP_HANGAR.h);
      if (typeof NORTH_BUILDING !== 'undefined') add(NORTH_BUILDING.x, NORTH_BUILDING.z, NORTH_BUILDING.w, NORTH_BUILDING.d, NORTH_BUILDING.h);
      if (typeof NORTH_HANGAR !== 'undefined') add(NORTH_HANGAR.x, NORTH_HANGAR.z, NORTH_HANGAR.w, NORTH_HANGAR.d, NORTH_HANGAR.h);
      if (typeof GARAGE_HALL !== 'undefined') add(GARAGE_HALL.x, GARAGE_HALL.z, GARAGE_HALL.w, GARAGE_HALL.d, GARAGE_HALL.h);
      if (typeof TOWN_BUILDINGS !== 'undefined') ['post_office', 'cafe', 'cyber'].forEach(k => { const b = TOWN_BUILDINGS[k]; if (b) add(b.x, b.z, b.w, b.d, 5.2); });
      if (typeof SITE !== 'undefined' && SITE.layout && SITE.layout.museum) add(SITE.layout.museum.x, SITE.layout.museum.z, 12.6, 7, 5.6);
      return B.filter(b => b.every(Number.isFinite));
    }
const MATTER_WET_OK = (function matterPatchWet() {
      const C = typeof THREE !== 'undefined' && THREE.ShaderChunk, L = C && THREE.ShaderLib;
      if (!C || !L || !L.physical || !C.emissivemap_fragment || !C.fog_vertex || !C.fog_pars_vertex || !C.fog_pars_fragment) return false;
      const f = v => { const s = Number(v).toFixed(2); return s; }, B = matterDryBoxes();
      C.fog_pars_vertex += '\n#ifdef STANDARD\n\tvarying vec3 vKeloWorld;\n#endif';
      C.fog_vertex += '\n#ifdef STANDARD\n\tvKeloWorld = ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix );\n#endif';
      C.fog_pars_fragment += '\n#ifdef STANDARD\n\tvarying vec3 vKeloWorld;\n\tuniform vec4 keloWet;\n#endif';
      C.emissivemap_fragment += `
#ifdef STANDARD
	if ( keloWet.x > 0.0 ) { // (js/matterstate.js)
		vec3 kW = vKeloWorld; float kDry = 0.0;
${B.map(b => `\t\tif ( kW.x > ${f(b[0])} && kW.x < ${f(b[1])} && kW.z > ${f(b[2])} && kW.z < ${f(b[3])} && kW.y < ${f(b[4])} ) kDry = 1.0;`).join('\n')}
		float kUp = dot( normal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
		float kWet = keloWet.x * ( 1.0 - kDry ) * smoothstep( -0.55, 0.65, kUp );
		float kSoaks = smoothstep( 0.42, 0.85, roughnessFactor ) * ( 1.0 - metalnessFactor ); // (what soaks it up darkens)
		diffuseColor.rgb *= 1.0 - ${f(MATTER.darken)} * kWet * kSoaks;
		roughnessFactor = max( 0.04, roughnessFactor * ( 1.0 - ${f(MATTER.shine)} * kWet ) );
	}
#endif`;
      ['standard', 'physical'].forEach(k => { if (L[k]) L[k].uniforms.keloWet = { value: matterWet }; });
      return true;
    })();
function matterWetFrame() {
      const w = typeof wetShown === 'number' && typeof graphics === 'function' && graphics().normalDetail !== false ? wetShown : 0;
      matterWet[0] = w < MATTER.epsilon * 5 ? 0 : w;
    }

// --- Hot ------------------------------------------------------------------------------------------------------
// heat 1: white-yellow (about 1300 C) .. 0.4 dull red (600 C) .. 0 (no glow you can see)
const hotThings = new Map(); // mesh -> { mat, own, heat, tau }
function hotColour(T, out) {
      if (T < 0.18) return out.setRGB(0, 0, 0);
      const k = (T - 0.18) / 0.82; // red first, then orange, then yellow
      return out.setRGB(Math.min(1, k * 2.1), Math.min(1, Math.max(0, k - 0.16) * 1.25), Math.max(0, k - 0.62) * 1.5).multiplyScalar(0.5 + k * 1.6);
    }
function hotSet(mesh, T) {
      const H = hotThings.get(mesh); if (!H) return; H.heat = T; hotColour(T, H.mat.emissive); H.mat.emissiveIntensity = 1;
    }
// Make a thing (a mesh or a group of them) hot; it cools by itself, half its heat gone every `secs` seconds
// (secs 0: it stays as hot as hotSet or the next hotThing says)
function hotThing(obj, { heat = 1, secs = 8 } = {}) {
      if (!obj) return;
      obj.traverse(o => {
        if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.emissive) return;
        let H = hotThings.get(o);
        if (!H) { const own = o.material, mat = own.clone(); mat.color.multiplyScalar(0.45); mat.envMapIntensity *= 0.3; // (glowing metal is dull with scale)
          mat.userData = { ...own.userData }; mat.onBeforeCompile = own.onBeforeCompile; mat.customProgramCacheKey = own.customProgramCacheKey; o.material = mat; hotThings.set(o, H = { own, mat }); }
        H.half = secs; hotSet(o, heat);
      });
    }
function hotCold(o) { const H = hotThings.get(o); if (!H) return; if (o.material === H.mat) o.material = H.own; H.mat.dispose(); hotThings.delete(o); }
let matterLast = 0;
function hotFrame(dt) {
      for (const [o, H] of hotThings) {
        if (H.half > 0) hotSet(o, H.heat * Math.pow(0.5, dt / H.half));
        let top = o; while (top.parent) top = top.parent;
        if (H.heat < 0.12 || !top.isScene) hotCold(o); // (cold, or taken away)
      }
    }
// The furnace (js/additive.js): the metal part inside comes up to heat, and glows as the door opens and it cools
if (typeof POST_ANIMS !== 'undefined' && POST_ANIMS.furnace) {
  const furnaceAnim = POST_ANIMS.furnace;
  POST_ANIMS.furnace = function (u, k, t, part) {
      furnaceAnim(u, k, t, part);
      if (part) hotThing(part, { heat: k < 0.8 ? Math.min(0.72, k * 1.2) : 0.72 * Math.pow(0.5, (k - 0.8) / 0.12), secs: 0 });
    };
}

// --- Hung -----------------------------------------------------------------------------------------------------
// Cloth held along one edge: `edge` 'x' (a flag's pole, at x0, the cloth reaching `len` to +x) or 'y' (hung from y0, the
// cloth reaching `len` down). How far it moves grows with the distance from there (`give`, units at its loose edge).
function clothSway(mat, { edge = 'y', at = 0, len = 1, give = 0.05 } = {}) {
      if (typeof FOLIAGE_WIND === 'undefined' || mat.userData.clothSway) return mat;
      mat.userData.clothSway = true; const n = v => Number(v).toFixed(4), flag = edge === 'x';
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, FOLIAGE_WIND);
        sh.vertexShader = 'uniform float keloWindTime; uniform float keloWindLean; uniform float keloWindSpeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
	{ // (js/matterstate.js)
		float kS = clamp( ( ${flag ? `position.x - ${n(at)}` : `${n(at)} - position.y`} ) / ${n(len)}, 0.0, 1.0 ), kWind = clamp( 0.3 + keloWindLean * 2.5, 0.3, 1.0 );
		float kPh = modelMatrix[ 3 ].x * 1.7 + modelMatrix[ 3 ].z * 2.3, kT = keloWindTime * ( 1.6 + keloWindSpeed );
		float kWave = sin( kS * 6.0 - kT + kPh ) + 0.5 * sin( kS * 11.0 - kT * 1.7 + ${flag ? 'position.y' : 'position.x'} * 5.0 );
		transformed${flag ? '.z' : ' += normal'} ${flag ? '+=' : '*'} kWave * ${n(give)} * kS * kWind;
		${flag ? `transformed.y -= kS * kS * ${n(len * 0.22)} * ( 1.0 - kWind );` : ''}
	}`);
      };
      mat.customProgramCacheKey = () => `clothSway${edge}${n(at)}${n(len)}${n(give)}`; mat.needsUpdate = true;
      return mat;
    }

// The canvas in a building's model (the cafe's parasols): its loose rim stirs
function clothOfModel(root) {
      root.traverse(o => {
        if (!o.isMesh || !o.material || !/_canvas_/.test(o.material.name || '')) return;
        const g = o.geometry; g.computeBoundingBox(); const b = g.boundingBox, m = o.material.clone(); m.name = o.material.name;
        o.material = clothSway(typeof surfaceDress === 'function' ? surfaceDress(m, 'canvas') : m, { edge: 'y', at: b.max.y, len: b.max.y - b.min.y, give: 0.025 });
        if (typeof surfaceUVs === 'function') { const q = surfaceUVs(g, 'canvas', { x: 1, y: 1, z: 1 }); if (q !== g) o.geometry = q; }
      });
      return root;
    }

function matterFrame(now) {
      const dt = matterLast ? Math.min(0.25, (now - matterLast) / 1000) : 0; matterLast = now;
      matterWetFrame(); if (hotThings.size) hotFrame(dt);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(matterFrame);
