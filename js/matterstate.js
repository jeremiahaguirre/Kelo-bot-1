// Kelo-bot-1 — js/matterstate.js
// Loaded last of the world files. The state things are in, seen on the things themselves:
//   - WET: whatever stands in the rain darkens (cloth, wood, brick and soil a lot, paint and metal hardly) and shines
//     more, most on top and less on its sides, and dries again slowly after; under a roof, a porch, an awning or a parasol it stays dry (matterUnderRoof), and no drops or flakes are drawn there. One shared
//     number (the weather's own wetShown, js/weather.js) in the shader of every lit material; nothing is worked out per
//     thing, and while it is dry the shader skips it. Low has none of it (as before).
//   - HOT: hotThing(mesh, { heat, secs }) glows by its temperature (yellow, orange, dull red) and cools to its own look.
//   - HUNG: craneSwayAdd(rig, ...) lets a crane's hook swing on its rope as it starts and stops; clothSway(material, ...) lets cloth hang and stir a little in the wind, on the graphics card.
const MATTER = { darken: 0.5, shine: 0.55, soaked: 0.22, epsilon: 0.004 };   // (shine: how much smoother rain makes paint, metal, polished floors; soaked: asphalt, earth, brick, cloth, which only darken)

// --- Wet ------------------------------------------------------------------------------------------------------
// Shared by every material: three.js copies a uniform's value by reference when it is a typed array
const matterWet = new Float32Array([0, 0, 0, 0]); // x: how wet it is, 0..1
// Under a roof: [x0, x1, z0, z1, roof height] in world units, just inside the outer faces of the walls
function matterDryBoxes() {
      const B = [], add = (x, z, w, d, h, y = 0) => B.push([x - w / 2 + 0.1, x + w / 2 - 0.1, z - d / 2 + 0.1, z + d / 2 - 0.1, y + h]);
      if (typeof HOUSE !== 'undefined') add(HOUSE.x, HOUSE.z, HOUSE.w, HOUSE.d, HOUSE.floorY + HOUSE.wallH);
      if (typeof STOREHOUSE !== 'undefined') add(STOREHOUSE.x, STOREHOUSE.z, STOREHOUSE.w, STOREHOUSE.d, STOREHOUSE.wallH);
      if (typeof WORKSHOP_SITE !== 'undefined') add(WORKSHOP_SITE.x, WORKSHOP_SITE.z, WORKSHOP_SITE.w, WORKSHOP_SITE.d, typeof WS_EAVE === 'number' ? WS_EAVE : 18);
      // (the Workshop's north wing, where his benches and the welding studio are: it was left out, and it snowed on him in there, BUG-193)
      if (typeof WS_WING !== 'undefined' && typeof WORKSHOP_SITE !== 'undefined') add(WORKSHOP_SITE.x + WS_WING.x, WORKSHOP_SITE.z + WS_WING.z, WS_WING.w, WS_WING.d, WS_WING.h, typeof WORKSHOP_PAD_Y === 'number' ? WORKSHOP_PAD_Y : 0);
      if (typeof WORKSHOP_HANGAR !== 'undefined') add(WORKSHOP_HANGAR.x, WORKSHOP_HANGAR.z, WORKSHOP_HANGAR.w, WORKSHOP_HANGAR.d, WORKSHOP_HANGAR.h);
      if (typeof NORTH_BUILDING !== 'undefined') add(NORTH_BUILDING.x, NORTH_BUILDING.z, NORTH_BUILDING.w, NORTH_BUILDING.d, NORTH_BUILDING.h);
      // (the VS-3's bay at its back, a building of its own height: it snowed into it, BUG-207; 0.3 into the building, so no strip stays open between them)
      if (typeof NORTH_BUILDING !== 'undefined' && NORTH_BUILDING.bay) { const N = NORTH_BUILDING, Y = N.bay; add(N.x + (Y.x0 + Y.x1) / 2, N.z + (Y.z0 + Y.z1 + 0.3) / 2, Y.x1 - Y.x0, Y.z1 - Y.z0 + 0.3, Y.h); }
      if (typeof NORTH_HANGAR !== 'undefined') add(NORTH_HANGAR.x, NORTH_HANGAR.z, NORTH_HANGAR.w, NORTH_HANGAR.d, NORTH_HANGAR.h);
      if (typeof GARAGE_HALL !== 'undefined') add(GARAGE_HALL.x, GARAGE_HALL.z, GARAGE_HALL.w, GARAGE_HALL.d, GARAGE_HALL.h);
      if (typeof TOWN_BUILDINGS !== 'undefined') ['post_office', 'cafe', 'cyber'].forEach(k => { const b = TOWN_BUILDINGS[k]; if (b) add(b.x, b.z, b.w, b.d, 5.2); });
      if (typeof SITE !== 'undefined' && SITE.layout && SITE.layout.museum) add(SITE.layout.museum.x, SITE.layout.museum.z, 12.6, 7, 5.6);
      // Porches, awnings and canopies: [x0, x1, z0, z1] from the building's middle, up to the underside
      const open = (o, x0, x1, z0, z1, y) => B.push([o.x + x0, o.x + x1, o.z + z0, o.z + z1, y, 1]); // (1: open sides, the wet comes in softly)
      if (typeof HOUSE !== 'undefined') open(HOUSE, -2.2, 2.2, HOUSE.d / 2 - 0.5, HOUSE.d / 2 + 1.72, HOUSE.floorY + HOUSE.wallH - 0.1); // (his porch, js/house.js: under the glass on its slats)
      if (typeof TOWN_BUILDINGS !== 'undefined') { // (tools/blender/buildings/cafe.py and post_office.py: the awning over the window, the slab over the door)
        const c = TOWN_BUILDINGS.cafe, p = TOWN_BUILDINGS.post_office, gy = b => (typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(b.x, b.z) : 0);
        if (c) open(c, -1.89 * c.scale, 1.89 * c.scale, 1.1 * c.scale, 2.17 * c.scale, gy(c) + 1.78 * c.scale);
        if (p) open(p, -1.05 * p.scale, 1.05 * p.scale, 1.35 * p.scale, 2.39 * p.scale, gy(p) + 1.945 * p.scale);
      }
      if (typeof CHORE_SHELTER !== 'undefined') open(CHORE_SHELTER, -1.52, 1.52, -1.6, 1.6, (typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(CHORE_SHELTER.x, CHORE_SHELTER.z) : 0) + 3.4); // (the yard shelter, tools/blender/buildings/chore_tools.py)
      return B.filter(b => b.every(Number.isFinite));
    }
// Under the cafe's two parasols (tools/blender/buildings/cafe_patio_set.py: 2.74 m across, their edge 2.0 m up): [x, z, r, height]
function matterDryDiscs() {
      const c = typeof TOWN_BUILDINGS !== 'undefined' && TOWN_BUILDINGS.cafe; if (!c) return [];
      return [-1.3, 1.6].map(k => { const x = c.x + k * c.scale, z = c.z + 2.2 * c.scale; return [x, z, 1.3 * 1.6, (typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(x, z) : 0) + 1.98 * 1.6]; });
    }
// The farm buildings he puts up himself come and go, and stand on the site he chose: their places from the site's corner
// are fixed, so the shader has them written in, and one shared value says where the farm is and which roofs are on:
// [corner x, corner z, its level, the roofs that are on as bits (minus: the mirrored west site)].
// Each: the middle, then [x0, x1, z0, z1] round it (z towards its front) and the underside of the roof (js/farmmodels.js, farm2models.js)
const matterFarm = new Float32Array([0, 0, 0, 0]);
function matterFarmRoofs() {
      if (typeof FARM_BUILDINGS === 'undefined' || typeof FARM_U === 'undefined') return [];
      const U = FARM_U, out = [], eaves = { farmhouse: 5.4, barn: 5, shed: 6, stand: 2.45, packshed: 3.6, hayshed: 5.2, coop: 2.2, milkhouse: 3.4, well: 2.4 };
      Object.keys(eaves).forEach((key, i) => {
        const B = FARM_BUILDINGS[key]; if (!B) return;
        const w = B.w * U / 2, d = B.d * U / 2, add = (x0, x1, z0, z1, h, soft) => out.push({ soft, key, bit: 1 << i, cx: B.at[0] * U, cz: -B.at[1] * U, x0, x1, z0, z1, h: 0.25 + h * U });
        const o = key === 'stand' || key === 'hayshed' ? 0.2 * U : 0; // (open sides: under the edge of the roof too)
        add(-w - o, w + o, -d - o, d + o, eaves[key], o > 0);
        if (key === 'farmhouse') add(-w * 0.82, w * 0.82, d - 0.5, d + 2.55 * U, 2.67, true); // its porch
      });
      return out;
    }
// Which roofs are on, looked at twice a second
function matterFarmNow() {
      const S = typeof farmSite === 'function' && farmSite(), F = S && state.farm.buildings; let bits = 0;
      if (F) for (const r of MATTER_FARM_ROOFS) { const b = F[r.key]; if (b && (b.stage === 'done' || (b.stage === 'roof' && (b.prog || 0) >= 1))) bits |= r.bit; }
      const west = S && S.id === 'west';
      matterFarm[0] = S ? (west ? S.maxX : S.minX) : 0; matterFarm[1] = S ? S.maxZ : 0; matterFarm[2] = S ? farmSiteY() : 0; matterFarm[3] = west ? -bits : bits;
    }
const MATTER_DRY = matterDryBoxes(), MATTER_DISCS = matterDryDiscs(), MATTER_FARM_ROOFS = matterFarmRoofs();
// Is this spot (world units) under a roof, a porch, an awning or a parasol? The same places as in the shader below
function matterUnderRoof(x, y, z) {
      if (MATTER_DRY.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3] && y < b[4])) return true;
      if (MATTER_DISCS.some(d => y < d[3] && Math.hypot(x - d[0], z - d[1]) < d[2])) return true;
      matterFarmNow(); const s = matterFarm[3] < 0 ? -1 : 1, bits = Math.abs(matterFarm[3]); if (!bits) return false;
      const fx = (x - matterFarm[0]) * s, fz = z - matterFarm[1], fy = y - matterFarm[2];
      return MATTER_FARM_ROOFS.some(r => (bits & r.bit) && fx - r.cx > r.x0 && fx - r.cx < r.x1 && (fz - r.cz) * s > r.z0 && (fz - r.cz) * s < r.z1 && fy < r.h);
    }
function matterDryGLSL() {
      const f = v => Number(v).toFixed(2), R = MATTER_FARM_ROOFS, far = R.length ? { x: Math.max(...R.map(r => r.cx + r.x1)), z: Math.min(...R.map(r => r.cz + Math.min(r.z0, -r.z1))) } : null;
      const v4 = (x0, x1, z0, z1) => `vec4( ${f(x0)}, ${f(z0)}, ${f(x1)}, ${f(z1)} )`;
      return `
uniform vec4 keloFarm;
float keloSoft( vec2 p, vec4 b ) { vec2 k = smoothstep( b.xy - 0.2, b.xy + 0.2, p ) * smoothstep( -b.zw - 0.2, -b.zw + 0.2, -p ); return k.x * k.y; }
bool keloIn( vec2 p, vec4 b ) { return all( greaterThan( p, b.xy ) ) && all( lessThan( p, b.zw ) ); }
float keloDry( vec3 p ) { // 1 under a roof (js/matterstate.js)
	float k = 0.0;
${MATTER_DRY.map(b => `	if ( p.y < ${f(b[4])} ) ${b[5] ? `k = max( k, keloSoft( p.xz, ${v4(b[0], b[1], b[2], b[3])} ) );` : `if ( keloIn( p.xz, ${v4(b[0], b[1], b[2], b[3])} ) ) return 1.0;`}`).join('\n')}
${MATTER_DISCS.map(d => `	if ( p.y < ${f(d[3])} ) k = max( k, 1.0 - smoothstep( ${f(d[2] - 0.2)}, ${f(d[2] + 0.2)}, distance( p.xz, vec2( ${f(d[0])}, ${f(d[1])} ) ) ) );`).join('\n')}
${far ? `	if ( keloFarm.w != 0.0 ) {
		float s = sign( keloFarm.w ); int on = int( abs( keloFarm.w ) + 0.5 ); vec3 q = vec3( ( p.x - keloFarm.x ) * s, p.y - keloFarm.z, p.z - keloFarm.y ); vec2 c;
		if ( q.x > -9.0 && q.x < ${f(far.x + 1)} && q.z < 9.0 && q.z > ${f(far.z - 1)} ) {
${R.map(r => `			c = vec2( q.x - ( ${f(r.cx)} ), ( q.z - ( ${f(r.cz)} ) ) * s ); if ( ( on & ${r.bit} ) != 0 && q.y < ${f(r.h)} ) ${r.soft ? `k = max( k, keloSoft( c, ${v4(r.x0, r.x1, r.z0, r.z1)} ) );` : `if ( keloIn( c, ${v4(r.x0, r.x1, r.z0, r.z1)} ) ) return 1.0;`}`).join('\n')}
		}
	}` : ''}
	return k;
}`;
    }
const MATTER_WET_OK = (function matterPatchWet() {
      const C = typeof THREE !== 'undefined' && THREE.ShaderChunk, L = C && THREE.ShaderLib;
      if (!C || !L || !L.physical || !C.emissivemap_fragment || !C.fog_vertex || !C.fog_pars_vertex || !C.fog_pars_fragment) return false;
      const f = v => { const s = Number(v).toFixed(2); return s; };
      C.fog_pars_vertex += '\n#ifdef STANDARD\n\tvarying vec3 vKeloWorld;\n#endif';
      C.fog_vertex += '\n#ifdef STANDARD\n\tvKeloWorld = ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix );\n#endif';
      C.fog_pars_fragment += '\n#ifdef STANDARD\n\tvarying vec3 vKeloWorld;\n\tuniform vec4 keloWet;' + matterDryGLSL() + '\n#endif';
      C.emissivemap_fragment += `
#ifdef STANDARD
	if ( keloWet.x > 0.0 ) { // (js/matterstate.js)
		float kUp = dot( normal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
		float kWet = keloWet.x * ( 1.0 - keloDry( vKeloWorld ) ) * smoothstep( -0.55, 0.65, kUp );
		float kSoaks = smoothstep( 0.42, 0.85, roughnessFactor ) * ( 1.0 - metalnessFactor ); // (what soaks it up darkens)
		diffuseColor.rgb *= 1.0 - ${f(MATTER.darken)} * kWet * kSoaks;
		// (a mirror is only what the water stands on: puddles and smooth floors. Asphalt and earth at less than half their roughness threw the low sun back like glass, BUG-732)
		roughnessFactor = max( 0.04, roughnessFactor * ( 1.0 - mix( ${f(MATTER.shine)}, ${f(MATTER.soaked)}, kSoaks ) * kWet ) );
	}
#endif`;
      ['standard', 'physical'].forEach(k => { if (L[k]) { L[k].uniforms.keloWet = { value: matterWet }; L[k].uniforms.keloFarm = { value: matterFarm }; } });
      return true;
    })();
// Do the shaders wet things by themselves (not on Low)? Then nobody else makes a street smoother in the rain, or it is wetted twice
function matterWets() { return MATTER_WET_OK && typeof graphics === 'function' && graphics().normalDetail !== false; }
function matterWetFrame() {
      const w = typeof wetShown === 'number' && typeof graphics === 'function' && graphics().normalDetail !== false ? wetShown : 0;
      matterWet[0] = w < MATTER.epsilon * 5 ? 0 : w;
    }
// The drops and flakes themselves (js/weather.js, js/seasons.js): none are drawn under a roof
function matterFallStops(o) {
      if (!o || o.userData.keloFall) return; o.userData.keloFall = true;
      o.material.onBeforeCompile = sh => {
        sh.uniforms.keloFarm = { value: matterFarm };
        // (up under the big barn's own roof too, over its lofts: MATTER_FARM_ROOFS ends at the eaves, or the roof itself would never be wet)
        const barn = typeof snowDry !== 'undefined'; if (barn) { sh.uniforms.dryAt = snowDry.at; sh.uniforms.drySize = snowDry.size; }
        // (nor in the cabin he is looked at in, js/insidecam.js: half 0 while that view is off)
        const cab = typeof insideDry !== 'undefined'; if (cab) { sh.uniforms.cabinInv = insideDry.inv; sh.uniforms.cabinMid = insideDry.mid; sh.uniforms.cabinHalf = insideDry.half; }
        sh.vertexShader = 'varying vec3 vKeloFall;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvKeloFall = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
        sh.fragmentShader = 'varying vec3 vKeloFall;\n' + matterDryGLSL() + (barn ? '\nuniform vec3 dryAt; uniform vec3 drySize;\nbool barnDry( vec3 p ) { if ( drySize.x <= 0.0 ) return false; vec3 q = abs( p - dryAt ) / drySize; return q.x < 1.0 && q.z < 1.0 && p.y - dryAt.y < drySize.y * min( 1.0 - 0.2434 * q.x, 1.2253 - 0.6897 * q.x ); }' : '') + (cab ? '\nuniform mat4 cabinInv; uniform vec3 cabinMid; uniform vec3 cabinHalf;\nbool cabinDry( vec3 p ) { if ( cabinHalf.x <= 0.0 ) return false; vec3 q = abs( ( cabinInv * vec4( p, 1.0 ) ).xyz - cabinMid ); return all( lessThan( q, cabinHalf ) ); }' : '') + '\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', 'if ( keloDry( vKeloFall ) > 0.5' + (cab ? ' || cabinDry( vKeloFall )' : '') + (barn ? ' || barnDry( vKeloFall )' : '') + ' ) discard;\n\t#include <clipping_planes_fragment>');
      };
      o.material.customProgramCacheKey = () => 'keloFall'; o.material.needsUpdate = true;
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
// cloth reaching `len` down). How far it moves grows with the distance from there (`give`, units at its loose edge). It moves along its own faces, or all one way: `along` 'z'.
function clothSway(mat, { edge = 'y', at = 0, len = 1, give = 0.05, along = null } = {}) {
      if (typeof FOLIAGE_WIND === 'undefined' || mat.userData.clothSway) return mat;
      mat.userData.clothSway = true; const n = v => Number(v).toFixed(4), flag = edge === 'x';
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, FOLIAGE_WIND);
        sh.vertexShader = 'uniform float keloWindTime; uniform float keloWindLean; uniform float keloWindSpeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
	{ // (js/matterstate.js)
		float kS = clamp( ( ${flag ? `position.x - ${n(at)}` : `${n(at)} - position.y`} ) / ${n(len)}, 0.0, 1.0 ), kWind = clamp( 0.3 + keloWindLean * 2.5, 0.3, 1.0 );
		float kPh = modelMatrix[ 3 ].x * 1.7 + modelMatrix[ 3 ].z * 2.3, kT = keloWindTime * ( 1.6 + keloWindSpeed );
		float kWave = sin( kS * 6.0 - kT + kPh ) + 0.5 * sin( kS * 11.0 - kT * 1.7 + ${flag ? 'position.y' : 'position.x'} * 5.0 );
		transformed${flag || along ? '.z' : ' += normal'} ${flag || along ? '+=' : '*'} kWave * ${n(give)} * kS * kWind;
		${flag ? `transformed.y -= kS * kS * ${n(len * 0.22)} * ( 1.0 - kWind );` : ''}
	}`);
      };
      mat.customProgramCacheKey = () => `clothSway${edge}${n(at)}${n(len)}${n(give)}${along || ''}`; mat.needsUpdate = true;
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

// A crane's hook on its rope (BUG-93): a pendulum hung from the trolley. The trolley's changes of pace set it swinging, it
// dies away by itself, quicker while it goes up or down. A load is held by its tag line: it swings a quarter as far and is
// still within a second or two, so it is set down where it was sent. Worked out only while it swings or its trolley moves.
//   at(p, out): where the trolley hangs it from for pose p, world units, out = [x, z]; drop(p): the rope's length, the rig's
//   own units; u: world units in one of those; yaw(p): how far the arm is turned; hook, line: the block and its rope
//   (line's middle is its origin); hookY: the block's height in its own frame
const craneSways = new Map();
function craneSwayAdd(rig, o) { craneSways.set(rig, { ...o, x: 0, z: 0, vx: 0, vz: 0, px: NaN, pz: 0, wx: 0, wz: 0, d: 0, still: true }); }
const _swayAt = [0, 0];
function craneSwayFrame(dt) {
      if (!(dt > 0)) return;
      for (const [rig, s] of craneSways) {
        const p = rig.pose;
        s.at(p, _swayAt);
        const first = !Number.isFinite(s.px), vx = first ? 0 : (_swayAt[0] - s.px) / dt, vz = first ? 0 : (_swayAt[1] - s.pz) / dt;
        const d = s.drop(p), L = Math.max(0.3, d * s.u), hoist = Math.abs(d - s.d) > 1e-5, load = Boolean(rig.load), give = load ? 0.25 : 1;
        s.vx -= (vx - s.wx) * give / L; s.vz -= (vz - s.wz) * give / L;
        s.px = _swayAt[0]; s.pz = _swayAt[1]; s.wx = vx; s.wz = vz; s.d = d;
        if (Math.abs(s.x) + Math.abs(s.z) + Math.abs(s.vx) + Math.abs(s.vz) < 4e-4) {
          if (s.still) continue;
          s.x = s.z = s.vx = s.vz = 0; s.still = true;   // (hangs straight again)
        } else {
          s.still = false;
          const c = load ? 3 : hoist ? 1.5 : 0.35, n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
          for (let i = 0; i < n; i++) {
            s.vx += (-15.7 / L * s.x - c * s.vx) * h; s.vz += (-15.7 / L * s.z - c * s.vz) * h;   // (g: 9.8 m/s2, 1.6 units a metre)
            s.x += s.vx * h; s.z += s.vz * h;
          }
          s.x = Math.max(-0.15, Math.min(0.15, s.x)); s.z = Math.max(-0.15, Math.min(0.15, s.z));
        }
        const a = s.yaw ? s.yaw(p) : 0, tx = s.x * Math.cos(a) - s.z * Math.sin(a), tz = s.x * Math.sin(a) + s.z * Math.cos(a), y = s.hookY || 0, hook = s.hook(), line = s.line();
        hook.rotation.z = tx; hook.rotation.x = -tz;
        hook.position.x = tx * (d + y); hook.position.z = tz * (d + y);   // (its bowl at y in its frame stays on the rope's end)
        line.rotation.z = tx; line.rotation.x = -tz;
        line.position.x = tx * d / 2; line.position.z = tz * d / 2;
      }
    }
let matterFarmAt = 0;
function matterFrame(now) {
      const dt = matterLast ? Math.min(0.25, (now - matterLast) / 1000) : 0; matterLast = now;
      if (now - matterFarmAt > 500) { matterFarmAt = now; matterFarmNow(); if (typeof rainfall !== 'undefined') matterFallStops(rainfall); if (typeof snowfall !== 'undefined') matterFallStops(snowfall); }
      matterWetFrame(); if (hotThings.size) hotFrame(dt); if (craneSways.size) craneSwayFrame(dt);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(matterFrame);
