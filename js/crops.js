// Kelo-bot-1 — js/crops.js
// Loaded after naturefarm.js. How a sown field looks. Three things, one draw call each:
//   the stand   one raised cover over the whole field with the crop seen from above on it (assets/textures/farm/
//               crop_*.webp, tools/blender/nature/crops.py). It is what closes the field: no soil shows through a
//               full crop at any distance and any graphics level. Near the camera it lies low, further off it
//               rises to the crop's own height.
//   the plants  patches of real stems, leaves and ears (assets/models/nature/crops.glb) that stand out of the cover
//               near the camera and sink into it with distance: nothing ends at a line, nothing pops up. Close by a
//               second set stands between them.
//   the stubble where the combine, the mower or the digger has been, with the straw it threw out.
//   the edge    where a crop ends (at the field's border, beside a cut strip, before the knife) it is seen from the side
//               and down to the ground: there the cover stands back and lies low, and a row of whole stalks stands
//               before it, thick, ragged at the top, some leaning out (cropEdgeFill).
// The cut is where the knife is: the cover's edge and the plants follow it every frame (cropCutFrame), and what is
// left standing of a strip is kept in the field's own record (f.op.cut), so a half cut strip is one after a reload too.
// The plants sway with the trees' wind (js/realism.js), and the wind runs over the cover as a slow light wave.
const CROP_PATCH_X = 1.52 * FARM_U, CROP_PATCH_Z = 0.76 * FARM_U, CROP_TILE = 3.04 * FARM_U;
// How far the plants stand out (units), and the second set between them
const CROP_REACH = { high: [36, 11.8], balanced: [31, 10.5], fast: [26, 8] };
// Each crop's heights by look (metres, as the models), its picture from above, and what shows between the rows
const CROP_STANDS = {
  wheat: { tall: { sprout: 0.1, leafy: 0.35, head: 0.85, turning: 0.88, ripe: 0.87 }, tile: { sprout: 'wheat_leafy', leafy: 'wheat_leafy', any: 'wheat_ear' }, second: 'head' },
  canola: { tall: { sprout: 0.08, leafy: 0.3, flower: 1.2, turning: 1.3, ripe: 1.25 }, tile: { sprout: 'canola_leafy', leafy: 'canola_leafy', flower: 'canola_flower', any: 'canola_pod' }, second: { flower: 'flower', any: 'pod' } },
  corn: { tall: { sprout: 0.2, leafy: 0.9, head: 2.4, turning: 2.5, ripe: 2.5 }, tile: { sprout: 'corn_leafy', leafy: 'corn_leafy', any: 'corn_top' }, second: 'tassel' },
  potato: { tall: { sprout: 0.12, leafy: 0.4, flower: 0.55, turning: 0.4, ripe: 0.16 }, tile: { any: 'potato' }, second: { flower: 'flower' }, rows: 1 },
  carrot: { tall: { sprout: 0.06, leafy: 0.2, head: 0.38, ripe: 0.42 }, tile: { any: 'carrot' }, second: {}, rows: 1 },
  squash: { tall: { sprout: 0.07, leafy: 0.36, flower: 0.48, turning: 0.5, ripe: 0.36 }, tile: { any: 'squash' }, second: { flower: 'flower' }, rows: 1 },
  bean: { tall: { sprout: 0.08, leafy: 0.3, flower: 0.4, ripe: 0.45 }, tile: { any: 'bean' }, second: {}, rows: 1 },
  hay: { tall: { sprout: 0.15, leafy: 0.4, head: 0.65, ripe: 0.75 }, tile: { any: 'hay' }, second: {} }
};
// The pictures' own mean light, evened out so the cover is as light as the plants that stand in it
const CROP_LIGHT = { wheat_leafy: 1.05, wheat_ear: 1.05, canola_leafy: 0.72, canola_flower: 1.05, canola_pod: 1.4, corn_leafy: 0.85, corn_top: 0.74, potato: 0.68, carrot: 0.8, squash: 0.7, bean: 0.85, hay: 0.78 };
// How high in its picture a crop is where only its rows' crowns show (a third of the ground): what a young one is drawn from
const CROP_CROWN = { wheat_leafy: 0.5, canola_leafy: 0.85, corn_leafy: 0.57, potato: 0.77, carrot: 0.43, squash: 0.85, bean: 0.63, hay: 0.71 };
const CROP_CUTS = { harvest: 1, mow: 1, dig: 1 };   // the passes that take the crop off
const CROP_EDGED = { wheat: 1, canola: 1, corn: 1, hay: 1 };
// The edge: how far back the cover stands there, how high it still is, over how long a way it rises, and how far before the knife that begins (units)
const CROP_EDGE = { back: 0.95, low: 0, rise: 2.4, ahead: 1.2 };
const cropOf = (t, look) => (typeof t === 'string' ? t : t[look] || t.any);
let cropParts = null;          // the models' parts, once loaded
const cropGeos = {}, cropTiles = {}, cropFoot = new THREE.Color(), cropShade = new THREE.Color();

// A crop's height now, in metres: it grows on from one look into the next
function cropHeight(crop, g) {
      const C = FARM_CROPS[crop], T = CROP_STANDS[crop].tall;
      let was = 0, h = 0;
      C.stages.forEach((s, i) => {
        if (g < s[0] || !T[s[2]]) return;
        const next = C.stages[i + 1] ? C.stages[i + 1][0] : s[0] + 0.05, t = Math.min(1, (g - s[0]) / ((next - s[0]) * 0.6));
        h = was + (T[s[2]] - was) * (was ? t : 0.5 + 0.5 * t);
        was = T[s[2]];
      });
      return h;
    }
// How much of the ground a crop covers now: 1 is a closed stand (between the rows of a plot some earth always shows)
function cropCover(crop, g, look) {
      const S = CROP_STANDS[crop], full = S.rows ? 0.84 : 1;
      if (look === 'sprout') return 0.3 * full;
      if (look === 'leafy') { const s = FARM_CROPS[crop].stages, i = s.findIndex(q => q[2] === 'leafy'), t = Math.min(1, (g - s[i][0]) / (s[i + 1][0] - s[i][0])); return (0.55 + 0.45 * t) * full; }
      return S.rows && look === 'ripe' && crop === 'potato' ? 0.5 : full;
    }
function cropTile(name) {
      if (!cropTiles[name]) {
        const t = cropTiles[name] = new THREE.TextureLoader().load(`assets/textures/farm/crop_${name}.webp`);
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 2;
      }
      return cropTiles[name];
    }
// One patch of a crop at a look, all its parts in one geometry: place, colour, and how far it sways
function cropPatchGeometry(crop, look, extra) { return cropGeometry((extra ? 'cropx_' : 'crop_') + (look === 'stubble' && crop !== 'corn' ? 'any' : crop) + '_' + look, crop, look); }
// (its edge: a canola in flower has its own, else a crop has one, coloured as the crop is today; none for a young one or the plots)
function cropEdgeGeometry(crop, look) {
      if (look === 'sprout' || look === 'leafy' || !CROP_EDGED[crop]) return null;
      const part = `crope_${crop}_${look === 'flower' ? 'flower' : 'any'}`;
      return cropGeometry(part, crop, look, part + '_' + look);
    }
function cropGeometry(part, crop, look, key = part) {
      if (cropGeos[key] !== undefined) return cropGeos[key];
      const list = [];
      cropParts.forEach((g, name) => { if (name.startsWith(part + '_')) list.push([g, new THREE.Color(natureCropRoleHex(crop, look, name.slice(part.length + 1)))]); });
      if (!list.length) return (cropGeos[key] = null);
      let n = 0, m = 0, top = 0.01;
      list.forEach(([g]) => { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), col = new Float32Array(n * 3), sway = new Float32Array(n), idx = new (n > 65535 ? Uint32Array : Uint16Array)(m);
      list.forEach(([g]) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) top = Math.max(top, P.getY(i)); });
      const low = look === 'stubble' ? 0.7 : 0.5;     // darker down in the stand
      let o = 0, q = 0;
      list.forEach(([g, c]) => {
        const P = g.attributes.position;
        for (let i = 0; i < (g.index ? g.index.count : P.count); i++) idx[q++] = o + (g.index ? g.index.getX(i) : i);
        for (let i = 0; i < P.count; i++, o++) {
          const y = P.getY(i), t = Math.max(0, Math.min(1, y / top)), k = low + (1 - low) * t;
          pos[o * 3] = P.getX(i) * FARM_U; pos[o * 3 + 1] = y * FARM_U; pos[o * 3 + 2] = P.getZ(i) * FARM_U; nor[o * 3 + 1] = 127;
          col[o * 3] = c.r * k; col[o * 3 + 1] = c.g * k; col[o * 3 + 2] = c.b * k;
          sway[o] = look === 'stubble' ? 0 : t * t * Math.min(1, top) * 0.7;
        }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('keloSway', new THREE.BufferAttribute(sway, 1));
      geo.setAttribute('cropAt', new THREE.BufferAttribute(cropRoots(pos, idx), 2));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      geo.userData.natureModel = 'crop';
      return (cropGeos[key] = geo);
    }

// Where the plant each corner belongs to stands (x, z): the knife takes a plant whole. What is joined is one piece; a piece
// that does not reach the ground (a leaf, an ear) belongs to the stem it is nearest to
function cropRoots(pos, idx) {
      const n = pos.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(), out = new Float32Array(n * 2);
      for (let i = 0; i < idx.length; i += 3) { up[top(idx[i + 1])] = top(idx[i]); up[top(idx[i + 2])] = top(idx[i]); }
      for (let i = 0; i < n; i++) { const t = top(i); if (!at.has(t)) at.set(t, []); at.get(t).push(i); }
      const P = [...at.values()].map(v => { let l = v[0], h = v[0]; for (const i of v) { if (pos[i * 3 + 1] < pos[l * 3 + 1]) l = i; if (pos[i * 3 + 1] > pos[h * 3 + 1]) h = i; } return { v, x: pos[l * 3], y: pos[l * 3 + 1], z: pos[l * 3 + 2], dx: pos[h * 3] - pos[l * 3], dy: pos[h * 3 + 1] - pos[l * 3 + 1], dz: pos[h * 3 + 2] - pos[l * 3 + 2] }; });
      const stems = P.filter(p => p.y < 0.03 && p.dy > 0.02);
      for (const p of P) {
        let own = p;
        if (p.y >= 0.03 && stems.length) {
          let best = Infinity;
          for (const s of stems) for (const i of p.v) { const t = Math.max(0, Math.min(1.15, (pos[i * 3 + 1] - s.y) / s.dy)), a = pos[i * 3] - s.x - s.dx * t, b = pos[i * 3 + 2] - s.z - s.dz * t, d = a * a + b * b; if (d < best) { best = d; own = s; } }
        }
        for (const i of p.v) { out[i * 2] = own.x; out[i * 2 + 1] = own.z; }
      }
      return out;
    }

// --- The materials: one of each per field, all with the same programs ----------------------------------------------
// The stand and the plants are lit alike (all of it faces up, as a field does from any side), so where the one goes
// over into the other shows in no light.
// All of it is dull: straw and leaves have no shine at a flat angle (it lay as a grey veil over a field), and a material
// without it is lighter to draw.
const CROP_WAVE = `float cropWave( vec2 p ) { float a = dot( p, keloWindDir ) * 0.11 - keloWindTime * 0.9, b = dot( p, vec2( - keloWindDir.y, keloWindDir.x ) ) * 0.05;
	return 1.0 + ( sin( a + 1.7 * sin( b ) ) + 0.5 * sin( a * 2.3 + b * 3.1 ) ) * 0.05 * cropBlow; }`;
// Winter: the snow of the land past the town (js/realism.js SEASON_SNOW, 0 to 1) lies on the fields too. It buries what is
// low, so of a drilled crop only the tips show in their rows, and a meadow and an empty field are white (cropBury: how
// much of the crop's own height goes under).
const CROP_SNOW = 'vec3( 0.855, 0.879, 0.913 )';
function cropPlantMaterial(U, stub) {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      m.onBeforeCompile = shader => {
        foliageSwayShader(shader);
        Object.assign(shader.uniforms, U, { cropWinter: SEASON_SNOW });
        shader.vertexShader = `attribute vec2 cropAt; uniform float cropWinter; uniform float cropBury; uniform float cropGrow; uniform vec2 cropReach; uniform float cropSink; uniform vec4 cropCut; uniform float cropBlow;
${shader.vertexShader.replace('void main() {', CROP_WAVE + '\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
	{
		// (the fields' group stands at nought: a patch's own place is its place in the world)
		vec2 cropRoot = instanceMatrix[3].xz;
		float cropX = cropRoot.x + instanceMatrix[0].x * cropAt.x + instanceMatrix[2].x * cropAt.y;
		transformed.y *= cropGrow * mix( 1.0, cropSink, smoothstep( cropReach.x, cropReach.y, distance( cropRoot, cameraPosition.xz ) ) );
		transformed.y = transformed.y * ( 1.0 - cropWinter * cropBury );
		// the strip under the knife (z from, z to, standing from x, to x)
		if ( cropRoot.y > cropCut.x && cropRoot.y < cropCut.y ) { if ( ( cropX > cropCut.z && cropX < cropCut.w ) == ${stub ? 'true' : 'false'} ) transformed.y = -0.2; }
	}`).replace('#include <color_vertex>', '#include <color_vertex>\n\tvColor.rgb *= cropWave( instanceMatrix[3].xz );\n\tvColor.rgb = mix( vColor.rgb, ' + CROP_SNOW + ', cropWinter * 0.12 );')}`;
        shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
      };
      m.customProgramCacheKey = () => 'cropPlants' + (stub ? 'Stub' : '');
      return m;
    }
// The weeds': sways and is lit as the crop, nothing more (js/farm.js farmFillWeeds)
let cropWeedMat = null;
function cropWeedMaterial() {
      if (cropWeedMat) return cropWeedMat;
      cropWeedMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      cropWeedMat.onBeforeCompile = shader => { foliageSwayShader(shader); shader.uniforms.cropWinter = SEASON_SNOW; shader.vertexShader = 'uniform float cropWinter;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\ttransformed *= 1.0 - cropWinter;'); shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); };
      cropWeedMat.customProgramCacheKey = () => 'cropWeeds';
      return cropWeedMat;
    }
function cropStandMaterial(U) {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 });
      m.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, U, FOLIAGE_WIND, { cropWinter: SEASON_SNOW, cropGroundTile: { value: cropTile('ground') } });
        shader.vertexShader = `uniform float cropWinter; uniform float cropBury; attribute vec2 cropUp; attribute vec3 cropEarth; varying vec3 vCropEarth; uniform float cropH; uniform vec2 cropLift; uniform vec2 cropReach; uniform float keloWindTime; uniform vec2 keloWindDir; uniform float cropBlow; varying vec4 vCrop; varying vec3 vCropFar;
${shader.vertexShader.replace('void main() {', CROP_WAVE + '\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
	{
		float cropD = distance( transformed.xz, cameraPosition.xz );
		float cropRough = sin( transformed.x * 1.31 + transformed.z * 0.37 ) * sin( transformed.z * 0.83 - transformed.x * 0.21 );
		float cropRise = smoothstep( cropReach.x * 0.3, cropReach.y, cropD );
		transformed.y += cropUp.x * cropH * ( 1.0 - cropWinter * cropBury ) * mix( cropLift.x, cropLift.y, cropRise ) * ( 1.0 + 0.05 * cropRough );
		vCrop = vec4( transformed.x, transformed.z, cropUp ); vCropEarth = keloToLinear( cropEarth );
		vCropFar = vec3( smoothstep( 25.0, 110.0, cropD ), cropWave( transformed.xz ) * ( 1.0 + 0.06 * cropRough ), cropRise );
	}`)}`;
        shader.fragmentShader = `uniform float cropWinter; uniform sampler2D cropTile; uniform sampler2D cropGroundTile; varying vec3 vCropEarth; uniform vec3 cropPlant; uniform vec3 cropSecond; uniform vec3 cropCovers; uniform float cropDeep; uniform vec3 cropSide; varying vec4 vCrop; varying vec3 vCropFar;
${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	{
		// from the side the picture is drawn out downward: stems
		float cropDown = 1.0 - vCrop.z;
		vec2 cropUv = vCrop.w > 1.5 ? vec2( vCrop.x, cropDown ) * cropSide.xy + vec2( 0.0, 0.12 ) : vCrop.w > 0.5 ? vec2( vCrop.y, cropDown ) * cropSide.xy + vec2( 0.0, 0.12 ) : vec2( vCrop.x, - vCrop.y );
		vec3 cropT = texture2D( cropTile, cropUv / ${CROP_TILE.toFixed(4)} ).rgb;
		cropT.r = mix( cropT.r, 0.62, vCropFar.z * 0.6 );   // (smoother where the plants end; a lookup in a smaller picture cost twice the whole cover)
		float cropC = mix( smoothstep( cropCovers.x, cropCovers.x + 0.14, cropT.b ), cropCovers.y, vCropFar.x );
		vec3 cropOn = mix( cropPlant, cropSecond, cropT.g ) * cropT.r * cropCovers.z * vCropFar.y * mix( cropDeep, 1.0, vCropFar.z );
		if ( vCrop.w > 0.5 ) cropOn = mix( cropPlant * 0.7, cropOn, cropSide.z );
		cropOn *= mix( mix( 0.42, 1.0, vCrop.z ), 1.0, vCropFar.z * 0.7 );   // (where it lies low, at an edge, one looks deep into the stand)
		diffuseColor.rgb = mix( diffuseColor.rgb * cropOn, ${CROP_SNOW} * ( 0.93 + 0.07 * cropT.b ), cropWinter * ( vCrop.w > 0.5 ? 0.55 : 0.96 ) );
		#ifdef CROP_OPEN
			// (a young crop, the plots: the earth between the rows, as cropGroundMaterial has it, in the same go: under it nothing is painted)
			float cropG = texture2D( cropGroundTile, vec2( vCrop.x, - vCrop.y ) / ${CROP_TILE.toFixed(4)} ).g * 1.15;
			diffuseColor.rgb = mix( mix( vCropEarth * cropG * cropG, ${CROP_SNOW} * ( 0.9 + 0.1 * cropG ), cropWinter * 0.97 ), diffuseColor.rgb, vCrop.w > 0.5 ? 0.0 : cropC );
		#endif
	}`)}`;
      };
      m.customProgramCacheKey = () => 'cropStand';
      return m;
    }

// --- A field's stand ---------------------------------------------------------------------------------------------------
// The pass that takes this field's crop off, and in how many strips (the cover is made strip by strip, js/farm.js farmStrips)
function cropPassOf(f) { return f.op && CROP_CUTS[f.op.key] ? f.op.key : f.crop === 'hay' ? 'mow' : CROP_STANDS[f.crop] && CROP_STANDS[f.crop].rows ? 'dig' : 'harvest'; }
function cropStandMesh(f, n, mat) {
      const w = f.x1 - f.x0, h = (f.z1 - f.z0) / n, nx = Math.max(2, Math.ceil(w / 3)), nz = Math.max(2, Math.ceil(h / 2.2));
      // each strip: its top, then the walls at its two long sides and at its two ends
      const perStrip = (nx + 1) * (nz + 1) + (nx + 1) * 4 + (nz + 1) * 4, N = perStrip * n;
      const pos = new Float32Array(N * 3), up = new Float32Array(N * 2), nor = new Int8Array(N * 3), col = new Float32Array(N * 3).fill(1), earth = new Float32Array(N * 3), idx = [];
      let o = 0;
      const put = (x, z, top, side, nx1, nz1) => { pos[o * 3] = x; pos[o * 3 + 1] = getAnalyticalGroundHeight(x, z) + (top ? 0.05 : 0); pos[o * 3 + 2] = z; up[o * 2] = top; up[o * 2 + 1] = side; nor[o * 3] = nx1 * 60; nor[o * 3 + 1] = 112; nor[o * 3 + 2] = nz1 * 60; return o++; };
      const X = i => f.x0 + w * i / nx;
      for (let s = 0; s < n; s++) {
        const z1 = f.z1 - s * h, z0 = z1 - h, Z = k => z0 + (z1 - z0) * k / nz, t0 = o;
        for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) put(X(i), Z(k), 1, 0, 0, 0);
        for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = t0 + i * (nz + 1) + k, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
        for (const [z, d] of [[z0, -1], [z1, 1]]) {
          const q = o;
          for (let i = 0; i <= nx; i++) { put(X(i), z, 1, 2, 0, d); put(X(i), z, 0, 2, 0, d); }
          for (let i = 0; i < nx; i++) { const a = q + i * 2, b = a + 2; if (d > 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
        }
        for (const [x, d] of [[f.x0, -1], [f.x1, 1]]) {
          const q = o;
          for (let k = 0; k <= nz; k++) { put(x, Z(k), 1, 1, d, 0); put(x, Z(k), 0, 1, d, 0); }
          for (let k = 0; k < nz; k++) { const a = q + k * 2, b = a + 2; if (d < 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('cropEarth', new THREE.BufferAttribute(earth, 3));
      geo.setAttribute('cropUp', new THREE.BufferAttribute(up, 2));
      geo.setIndex(N > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      geo.computeBoundingSphere(); geo.boundingSphere.radius += 5;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = 'farmCropStand:' + f.id; mesh.receiveShadow = true; mesh.raycast = () => {};
      mesh.userData.solidPass = 'soft plants bend aside';
      mesh.userData.strips = { n, perStrip, z1: f.z1, h, base: pos.slice(), up: up.slice(), was: Array.from({ length: n }, () => '') };
      if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(mesh);
      return mesh;
    }
// Strip s stands from x = lo to hi (lo >= hi: it is all cut). Whatever lies beyond is drawn in onto the cut's edge.
// open: its long sides, [toward z0, toward z1], each the stretch the strip next to it still stands on (null: nothing stands
// there, the crop ends). Where it ends, at a side or at the cut, the cover stands back and is low: the stalks are the edge.
function cropStripStands(mesh, s, lo, hi, open = [[-Infinity, Infinity], [-Infinity, Infinity]], back = CROP_EDGE.back) {
      const S = mesh.userData.strips;
      if (s >= S.n) return;
      const key = lo + '|' + hi + '|' + open.join('|') + '|' + back;
      if (S.was[s] === key) return;
      S.was[s] = key;
      const A = mesh.geometry.attributes, a = A.position.array, u = A.cropUp.array, B = S.base, i0 = s * S.perStrip, gone = hi <= lo, E = CROP_EDGE, on = new Map(), f32 = Math.fround, G = S.gone || (S.gone = {}), was = G[s];
      G[s] = gone;
      const in0 = gone ? lo : Math.min(lo + back, (lo + hi) / 2), in1 = gone ? lo : Math.max(hi - back, (lo + hi) / 2), z0 = S.z1 - (s + 1) * S.h, z1 = z0 + S.h;
      // how open a side is at x: wholly where nothing stands beside it, and that begins a little before the knife beside it
      // (a strip beside it that begins or ends where this one does opens nothing)
      const some = d => Math.max(0, Math.min(1, d / 2)), openAt = (q, x) => (q === null ? 1 : Math.max(0, Math.min(1, Math.max(some(q[0] - lo) * Math.min(1, 1 + (q[0] - x) / E.ahead), some(hi - q[1]) * Math.min(1, 1 + (x - q[1]) / E.ahead)))));
      const ramp = d => E.low + (1 - E.low) * Math.max(0, Math.min(1, d / E.rise));
      for (let i = i0; i < i0 + S.perStrip; i++) {
        const x = B[i * 3], z = B[i * 3 + 2], c = Math.max(in0, Math.min(in1, x)), n0 = openAt(open[0], c), n1 = openAt(open[1], c), zc = gone ? z : Math.max(z0 + back * n0, Math.min(z1 - back * n1, z));
        const same = a[i * 3] === f32(c) && a[i * 3 + 2] === f32(zc) && !gone && !was;
        a[i * 3] = c; a[i * 3 + 2] = zc;
        if (same) { /* (it lies where it lay: so does the ground) */ } else if (c === x && zc === z && !gone) a[i * 3 + 1] = B[i * 3 + 1];
        else {
          const held = c === in0 ? zc : c === in1 ? zc + 1e6 : null; let y = held === null ? undefined : on.get(held);
          if (y === undefined) { y = getAnalyticalGroundHeight(c, zc); if (held !== null) on.set(held, y); }
          a[i * 3 + 1] = y + (S.up[i * 2] && !gone ? 0.05 : 0);   // (of a strip that is gone nothing is left standing on end)
        }
        if (S.up[i * 2]) u[i * 2] = gone ? 0 : Math.min(ramp(c - in0), ramp(in1 - c), 1 + (ramp(zc - z0 - back * n0) - 1) * n0, 1 + (ramp(z1 - back * n1 - zc) - 1) * n1);
      }
      A.position.addUpdateRange(i0 * 3, S.perStrip * 3); A.position.needsUpdate = true;
      A.cropUp.addUpdateRange(i0 * 2, S.perStrip * 2); A.cropUp.needsUpdate = true;
    }
// What still stands of strip i: [from x, to x], or null when nothing does
function cropStanding(f, i) {
      const op = f.op;
      if (!op || !CROP_CUTS[op.key]) return [f.x0, f.x1];
      if (op.done[i]) return null;
      const c = op.cut && op.cut[i];
      if (c) return c[0] < c[1] ? c : null;
      if (op.cur === i && op.prog > 0) { const x = f.x0 + (f.x1 - f.x0) * (op.dir > 0 ? op.prog : 1 - op.prog); return op.dir > 0 ? [x, f.x1] : [f.x0, x]; }   // (a save from before f.op.cut)
      return [f.x0, f.x1];
    }
function cropStripAt(f, n, z) { return Math.max(0, Math.min(n - 1, Math.floor((f.z1 - z) / ((f.z1 - f.z0) / n)))); }

// --- The plants near the camera ----------------------------------------------------------------------------------------
function cropSpots(f) {
      const nx = Math.max(1, Math.round((f.x1 - f.x0) / CROP_PATCH_X)), nz = Math.max(1, Math.round((f.z1 - f.z0) / CROP_PATCH_Z)), dx = (f.x1 - f.x0) / nx, dz = (f.z1 - f.z0) / nz;
      const at = new Float32Array(nx * nz);
      for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) at[k * nx + i] = getAnalyticalGroundHeight(f.x0 + (i + 0.5) * dx, f.z0 + (k + 0.5) * dz);
      return { nx, nz, dx, dz, y: at };
    }
function cropInstanced(f, name, geo, mat, max) {
      const im = new THREE.InstancedMesh(geo, mat, max);
      im.name = 'farmCrop' + name + ':' + f.id; im.castShadow = false; im.receiveShadow = true; im.count = 0; im.visible = false; im.raycast = () => {};
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(im);
      farmGroup.add(im);
      return im;
    }
// Pests brown a patch of the field
function cropPests(f, x, z) { return f.p > 0 ? Math.max(0, f.p * 1.4 - Math.abs(Math.sin(x * 0.05 + z * 0.04))) : 0; }
// Only what the camera looks at is planted, with 15 degrees to spare on each side: planted anew once he has gone 3 units or
// looked 8 degrees round, in the same frame, so it is never seen missing. (Looking steeply down, all round.)
const cropSee = { x: 0, z: 1, cos: -1, at: new THREE.Vector3() }, CROP_TURN = Math.cos(8 * Math.PI / 180);
function cropLookWhere() {
      const v = camera.getWorldDirection(cropSee.at), l = Math.hypot(v.x, v.z);
      if (l < 0.75) { cropSee.cos = -1; cropSee.x = 0; cropSee.z = 1; return; }
      const half = Math.atan(Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1) * Math.hypot(1, camera.aspect));   // (to the picture's corner)
      cropSee.x = v.x / l; cropSee.z = v.z / l; cropSee.cos = Math.cos(Math.min(Math.PI, half + 0.26));
    }
// Fill a set with the patches within `reach` of the camera that `want(strip, x)` lets stand (swath: only those along the middle of a strip)
function cropFill(f, K, im, reach, want, swath) {
      const S = K.spots, cx = camera.position.x, cz = camera.position.z, a = im.instanceMatrix.array, c = im.instanceColor.array, n = K.n, max = im.instanceMatrix.count, h = (f.z1 - f.z0) / n;
      const i0 = Math.max(0, Math.floor((cx - reach - f.x0) / S.dx)), i1 = Math.min(S.nx - 1, Math.floor((cx + reach - f.x0) / S.dx)), k0 = Math.max(0, Math.floor((cz - reach - f.z0) / S.dz)), k1 = Math.min(S.nz - 1, Math.floor((cz + reach - f.z0) / S.dz));
      let o = 0, lo = Infinity, hi = -Infinity;
      const L = [];
      for (let k = k0; k <= k1; k++) {
        const z = f.z0 + (k + 0.5) * S.dz, s = cropStripAt(f, n, z);
        if (swath && Math.abs(z - (f.z1 - (s + 0.5) * h)) > S.dz * 0.5) continue;
        for (let i = i0; i <= i1; i++) {
          const x = f.x0 + (i + 0.5) * S.dx, d = (x - cx) * (x - cx) + (z - cz) * (z - cz);
          if (d > reach * reach || (d > 10 && (x - cx) * cropSee.x + (z - cz) * cropSee.z < cropSee.cos * Math.sqrt(d)) || !want(s, x, z)) continue;
          L.push({ d, k, i, e: 0 });
          // (the field's edge is seen from the side, down to the ground: more of them there: four times as many of a young grain crop; the plots stand in rows to their very border)
          if (im === K.plants && !K.edge && (k === 0 || i === 0 || k === S.nz - 1 || i === S.nx - 1)) for (let e = 1; e < K.again; e++) L.push({ d, k, i, e });
        }
      }
      // the nearest first: what stands behind them is then not painted for nothing
      L.sort((p, q) => p.d - q.d);
      for (const { k, i, e: again } of L) {
          if (o >= max) break;
          const along = k === 0 || k === S.nz - 1, x = f.x0 + (i + 0.5) * S.dx + (along ? [0, 0.27, -0.21, 0.12][again] * S.dx : 0), z = f.z0 + (k + 0.5) * S.dz + (along ? [0, 0.12, -0.1, 0.05][again] : [0, 0.33, -0.3, 0.15][again]) * S.dz, j = Math.abs(Math.sin(i * 12.9898 + k * 78.233 + again * 3.7) * 43758.5453) % 1, t = j < 0.5 ? 1 : -1, y = S.y[k * S.nx + i], q = o * 16;
          // turned end for end every other one; sideways never, or the rows would break
          a.fill(0, q, q + 16); a[q] = t * S.dx / CROP_PATCH_X; a[q + 5] = 0.93 + 0.14 * ((j * 13) % 1); a[q + 10] = t * S.dz / CROP_PATCH_Z; a[q + 12] = x; a[q + 13] = y; a[q + 14] = z; a[q + 15] = 1;
          const b = 0.9 + 0.2 * ((j * 7) % 1), e = cropPests(f, x, z);
          c[o * 3] = b * (1 - e * 0.25); c[o * 3 + 1] = b * (1 - e * 0.45); c[o * 3 + 2] = b * (1 - e * 0.6);
          if (y < lo) lo = y;
          if (y > hi) hi = y;
          o++;
      }
      cropShow(im, o, lo, hi, reach);
    }
function cropShow(im, o, lo, hi, reach) {
      im.count = o; im.visible = o > 0;
      if (!o) return;
      im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, o * 16); im.instanceMatrix.needsUpdate = true;
      im.instanceColor.clearUpdateRanges(); im.instanceColor.addUpdateRange(0, o * 3); im.instanceColor.needsUpdate = true;
      im.boundingSphere = im.boundingSphere || new THREE.Sphere(); im.boundingSphere.center.set(camera.position.x, (lo + hi) / 2, camera.position.z); im.boundingSphere.radius = reach + (hi - lo) / 2 + 5;
    }

// The crop's edge: patches of whole stalks along every side where it ends. Their places are the field's own (they do not move
// with the knife: it cuts them, cropPlantMaterial), planted a little before the knife gets there, while the crop still stands round them.
function cropEdgeFill(f, K, reach, rows) {
      const S = K.spots, V = camera.position, h = (f.z1 - f.z0) / K.n, L = [], AHEAD = 5, rnd = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
      const add = (x, z, turn, a, b, border) => {
        const dx = x - V.x, dz = z - V.z, d = dx * dx + dz * dz;
        if (d < reach * reach && (d < 10 || dx * cropSee.x + dz * cropSee.z > cropSee.cos * Math.sqrt(d))) L.push({ d, x, z, turn, j: rnd(a, b), border });
      };
      const dx = S.dx, i0 = Math.max(0, Math.floor((V.x - reach - f.x0) / dx)), i1 = Math.min(S.nx - 1, Math.floor((V.x + reach - f.x0) / dx));
      for (let s = 0; s < K.n; s++) {
        const q = rows[s], z1 = f.z1 - s * h, z0 = z1 - h, knife = s === K.cutting;
        if (!q || z0 > V.z + reach || z1 < V.z - reach) continue;
        // its long sides
        for (const [z, side, next, border] of [[z1, 1, rows[s - 1], s === 0], [z0, -1, rows[s + 1], s === K.n - 1]]) for (let i = i0; i <= i1; i++) {
          const x = f.x0 + (i + 0.5) * dx, over = knife ? dx : 0;
          if (x > q[0] - over && x < q[1] + over && !(next && (next[0] <= q[0] || x > next[0] + AHEAD) && (next[1] >= q[1] || x < next[1] - AHEAD))) add(x, z - side * 0.5, side > 0 ? 0 : 2, i, s * 2 + (side > 0 ? 1 : 0), border);
        }
        // its ends: the field's border, or before the knife (some rows deep, for it to go through)
        const nz = Math.max(1, Math.round(h / dx)), dz = h / nz, RANK = 0.95;
        for (const [x, side] of [[q[0], -1], [q[1], 1]]) {
          const border = x <= f.x0 || x >= f.x1, deep = knife && !border ? 4 : 1, first = deep > 1 ? f.x0 + Math.round((x - f.x0) / RANK) * RANK : x;
          for (let k = 0; k < nz; k++) for (let e = 0; e < deep; e++) { const at = first - side * (0.5 + e * RANK); if (at > f.x0 && at < f.x1) add(at, z0 + (k + 0.5) * dz, side > 0 ? 1 : 3, Math.round(at * 10), s * 31 + k, border); }
        }
      }
      L.sort((p, q) => p.d - q.d);
      const im = K.edge, a = im.instanceMatrix.array, c = im.instanceColor.array, max = im.instanceMatrix.count, Y = K.edgeY || (K.edgeY = new Map());
      let o = 0, lo = Infinity, hi = -Infinity;
      for (const { x, z, turn, j, border } of L) {
        if (o >= max) break;
        // (a sown border is never drawn with a ruler)
        const cs = [1, 0, -1, 0][turn], sn = [0, 1, 0, -1][turn], off = border ? (j + 0.3) * 0.5 : ((j * 3) % 1 - 0.5) * 0.16, X = x + sn * off, Z = z + cs * off, key = X.toFixed(2) + '|' + Z.toFixed(2), w = o * 16;
        let y = Y.get(key);
        if (y === undefined) { if (Y.size > 4000) Y.clear(); Y.set(key, y = getAnalyticalGroundHeight(X, Z)); }
        const l = dx / CROP_PATCH_X * 1.06 * ((j * 17) % 1 < 0.5 ? -1 : 1), deep = 0.9 + 0.3 * ((j * 7) % 1), b = 0.92 + 0.18 * ((j * 5) % 1), e = cropPests(f, X, Z);
        a.fill(0, w, w + 16); a[w] = cs * l; a[w + 2] = -sn * l; a[w + 5] = 0.9 + 0.16 * ((j * 13) % 1); a[w + 8] = sn * deep; a[w + 10] = cs * deep; a[w + 12] = X; a[w + 13] = y; a[w + 14] = Z; a[w + 15] = 1;
        c[o * 3] = b * (1 - e * 0.25); c[o * 3 + 1] = b * (1 - e * 0.45); c[o * 3 + 2] = b * (1 - e * 0.6);
        lo = Math.min(lo, y); hi = Math.max(hi, y); o++;
      }
      cropShow(im, o, lo, hi, reach);
    }
// The grass that grows over the field's border, tuft by tuft: the ploughed ground does not end at a line
function cropVergeFill(f, K, reach) {
      const V = camera.position, L = [], step = CROP_PATCH_X * 0.55, Y = K.vergeY || (K.vergeY = new Map());
      for (const [side, len] of [[0, f.x1 - f.x0], [1, f.z1 - f.z0], [2, f.x1 - f.x0], [3, f.z1 - f.z0]]) {
        const flat = side % 2 === 0, c = flat ? V.x - f.x0 : V.z - f.z0, n = Math.round(len / step), w = len / n;
        for (let i = Math.max(0, Math.floor((c - reach) / w)); i <= Math.min(n - 1, Math.floor((c + reach) / w)); i++) {
          const j = Math.abs(Math.sin(i * 12.9898 + side * 41.3) * 43758.5453) % 1, t = (i + 0.5) * w, o = (j - 0.55) * 0.8, x = flat ? f.x0 + t : side === 1 ? f.x1 + o : f.x0 - o, z = flat ? (side === 0 ? f.z1 + o : f.z0 - o) : f.z0 + t, dx = x - V.x, dz = z - V.z, d = dx * dx + dz * dz;
          if (d < reach * reach && (d < 10 || dx * cropSee.x + dz * cropSee.z > cropSee.cos * Math.sqrt(d))) L.push({ d, x, z, flat, j, k: side * 10000 + i });
        }
      }
      L.sort((p, q) => p.d - q.d);
      const im = K.verge, a = im.instanceMatrix.array, c = im.instanceColor.array, max = im.instanceMatrix.count;
      let o = 0, lo = Infinity, hi = -Infinity;
      for (const { x, z, flat, j, k } of L) {
        if (o >= max) break;
        let y = Y.get(k); if (y === undefined) Y.set(k, y = getAnalyticalGroundHeight(x, z));
        const w = o * 16, m = (j * 17) % 1 < 0.5 ? -1 : 1, b = 0.85 + 0.3 * ((j * 5) % 1);
        a.fill(0, w, w + 16); if (flat) { a[w] = m; a[w + 10] = 1; } else { a[w + 2] = m; a[w + 8] = 1; } a[w + 5] = 1 + 0.8 * ((j * 13) % 1); a[w + 12] = x; a[w + 13] = y; a[w + 14] = z; a[w + 15] = 1;
        c[o * 3] = b * 1.75; c[o * 3 + 1] = b * 1.5; c[o * 3 + 2] = b * 1.3;
        lo = Math.min(lo, y); hi = Math.max(hi, y); o++;
      }
      cropShow(im, o, lo, hi, reach);
    }
// The knife's place in steps of two units: the edge is planted anew when it has gone one on
function cropKnifeStep(f, K) { const q = K.cutting === null ? null : cropStanding(f, K.cutting); return q ? Math.round(q[0] / 2) + '|' + Math.round(q[1] / 2) : ''; }

// --- All of it for one field (js/farm.js calls it when the field changes, and every frame) --------------------------------
function cropDrop(K) {
      ['stand', 'plants', 'extra', 'edge', 'stub', 'straw'].forEach(k => { const o = K[k]; K[k] = null; if (!o) return; farmGroup.remove(o); if (o.isInstancedMesh) o.dispose(); else o.geometry.dispose(); });
    }
function cropKit(f, M) {
      if (M.crop) return M.crop;
      const v = value => ({ value }), cut = v(new THREE.Vector4(1, -1, 0, 0)), blow = v(1);
      const U = { cropH: v(1), cropLift: v(new THREE.Vector2()), cropReach: v(new THREE.Vector2(20, 30)), cropTile: v(null), cropPlant: v(new THREE.Color()), cropSecond: v(new THREE.Color()), cropCovers: v(new THREE.Vector3()), cropDeep: v(0.6), cropBury: v(0), cropSide: v(new THREE.Vector3()), cropBlow: blow };
      const P = { cropGrow: v(1), cropReach: U.cropReach, cropSink: v(0.5), cropBury: U.cropBury, cropCut: cut, cropBlow: blow }, E = { ...P, cropReach: v(new THREE.Vector2()) };
      const B = { cropGrow: v(1), cropReach: v(new THREE.Vector2()), cropSink: v(0.1), cropBury: v(0.6), cropCut: cut, cropBlow: v(0) };
      const G = { cropGrow: v(1), cropReach: v(new THREE.Vector2()), cropSink: v(0), cropBury: v(1), cropCut: v(new THREE.Vector4(1, -1, 0, 0)), cropBlow: v(1) };
      return (M.crop = { U, P, E, B, G, cut, spots: cropSpots(f), n: 1, look: null, kind: '', key: '', x: 1e9, z: 1e9, dx: 0, dz: 0, cos: 9, cutting: null, mat: { stand: cropStandMaterial(U), plants: cropPlantMaterial(P), extra: cropPlantMaterial(E), stub: cropPlantMaterial(B, true), verge: cropPlantMaterial(G) } });
    }
function farmFillCrop(f, force = false) {
      const M = farmFieldMeshes[f.id];
      if (!M || !camera) return;
      const K = cropKit(f, M);
      const buried = SEASON_SNOW.value > 0.5;
      if (M.weeds) M.weeds.visible = !buried;   // (under the snow)
      if (!cropParts && !K.asked) { K.asked = true; natureWhenLoaded('crops', parts => { cropParts = parts; }); }
      const st = CROP_STANDS[f.crop] ? farmCropStage(f) : null, look = st && st.look !== 'bare' ? st.look : null, cutting = Boolean(f.op && CROP_CUTS[f.op.key]);
      const corn = (f.crop || f.lastCrop) === 'corn', stub = f.soil === 'stubble' || (cutting && f.op.key === 'harvest') ? (corn ? 'corn' : 'any') : cutting && f.op.key === 'mow' ? 'hay' : '';
      const level = typeof graphicsLevel === 'string' && CROP_REACH[graphicsLevel] ? graphicsLevel : 'balanced', plot = CROP_STANDS[f.crop] && CROP_STANDS[f.crop].rows, near = CROP_REACH[level][1] * (plot ? 0.85 : 1), reach = CROP_REACH[level][0] * (plot ? (level === 'balanced' ? 0.76 : 0.88) : 1);   // (the plots' low plants are lost in their cover sooner)
      K.again = plot ? 1 : 4;
      const kind = (look ? f.crop + ':' + look : '') + '|' + stub + '|' + (cutting ? f.op.key : '') + '|' + (cropParts ? 1 : 0);
      if (K.kind !== kind) { cropRemake(f, M, K, kind, look, stub); force = true; }
      if (force || K.level !== level) { K.level = level; cropLook(f, M, K, look, stub, reach, near); force = true; }
      if (cutting) cropCutFrame(f, K); else if (K.cutting !== null) { K.cutting = null; K.cut.value.set(1, -1, 0, 0); }
      if (K.buried !== buried) { K.buried = buried; force = true; }
      cropLookWhere();
      const step = cropKnifeStep(f, K);
      if (!force && K.key === K.cutting && K.step === step && K.cos === cropSee.cos && K.dx * cropSee.x + K.dz * cropSee.z > CROP_TURN && Math.abs(camera.position.x - K.x) + Math.abs(camera.position.z - K.z) < 3) return;
      K.dx = cropSee.x; K.dz = cropSee.z; K.cos = cropSee.cos; K.key = K.cutting; K.step = step; K.x = camera.position.x; K.z = camera.position.z;
      const rows = Array.from({ length: K.n }, (_, i) => (look ? cropStanding(f, i) : null));
      // (in the strip under the knife both stand; the cut itself is drawn: cropPlantMaterial)
      const stands = (s, x) => s === K.cutting || (rows[s] !== null && x > rows[s][0] && x < rows[s][1]), cut = (s, x, z) => (f.soil === 'stubble' ? farmStripLook(f, x, z) === 'stubble' : s === K.cutting || !(rows[s] !== null && x > rows[s][0] && x < rows[s][1]));   // (and none where the plough has been)
      if (K.plants) cropFill(f, K, K.plants, reach + 3, stands);
      if (K.extra) cropFill(f, K, K.extra, near + 3, stands);
      if (K.edge) cropEdgeFill(f, K, reach + 3, rows);
      if (K.verge && !buried) cropVergeFill(f, K, reach * 0.8 + 3); else if (K.verge) K.verge.visible = false;
      // (a meadow lies wholly under it: its plants are not drawn at all, or the shading of corners would still see them)
      if (buried && f.crop === 'hay') ['plants', 'extra', 'edge', 'stub'].forEach(k => { if (K[k]) K[k].visible = false; });
      if (K.stub && !(buried && stub === 'hay')) cropFill(f, K, K.stub, reach * 0.7 + 3, cut);
      if (K.straw) cropFill(f, K, K.straw, reach * 0.7 + 3, cut, true);
    }
function cropRemake(f, M, K, kind, look, stub) {
      cropDrop(K); K.kind = kind; K.n = farmStrips(f, look ? cropPassOf(f) : 'harvest'); K.look = look; K.cutting = null;
      if (cropParts && !K.verge) { const g = cropGeometry('crope_any_verge', 'hay', 'verge'); if (g) K.verge = cropInstanced(f, 'Verge', g, K.mat.verge, 240); }   // (it stays, whatever is done to the field)
      const S = K.spots, R = CROP_REACH.high, set = r => Math.min(S.nx * S.nz * 4, Math.ceil(Math.PI * (r + 6) * (r + 6) / (S.dx * S.dz)) + 400), add = (k, name, geo, mat, r) => { if (geo) K[k] = cropInstanced(f, name, geo, mat, set(r)); };
      if (look) { K.stand = cropStandMesh(f, K.n, K.mat.stand); farmGroup.add(K.stand); }
      if (!cropParts) return;
      if (look) { add('plants', '', cropPatchGeometry(f.crop, look), K.mat.plants, R[0]); add('extra', 'Near', cropPatchGeometry(f.crop, look, true), K.mat.extra, R[1]); const g = cropEdgeGeometry(f.crop, look); if (g) K.edge = cropInstanced(f, 'Edge', g, K.mat.plants, 260); }
      if (stub === 'hay') add('stub', 'Stubble', cropPatchGeometry('hay', 'sprout'), K.mat.stub, R[0] * 0.7);
      else if (stub) { add('stub', 'Stubble', cropPatchGeometry(stub, 'stubble'), K.mat.stub, R[0] * 0.7); add('straw', 'Straw', cropPatchGeometry(stub, 'stubble', true), K.mat.stub, R[0] * 0.7); }
    }
// (thin stems against the dark come out deeper in colour than a flat face of the same: the cover is given that depth)
function cropDeepen(c) { const m = Math.max(c.r, c.g, c.b) || 1, k = 0.5; return c.setRGB(c.r * Math.pow(c.r / m, k), c.g * Math.pow(c.g / m, k), c.b * Math.pow(c.b / m, k)); }
// Height, cover, colours and light for the crop as it is today
function cropLook(f, M, K, look, stub, reach, near) {
      const U = K.U;
      K.B.cropReach.value.set(reach * 0.35, reach * 0.7); K.B.cropGrow.value = stub === 'hay' ? 0.55 : 1;
      K.G.cropReach.value.set(reach * 0.4, reach * 0.8);
      if (!look) { M.soil.renderOrder = 0; cropSoilShown(f, M, false); return; }
      const S = CROP_STANDS[f.crop], H = cropHeight(f.crop, f.g), cover = cropCover(f.crop, f.g, look), tile = cropOf(S.tile, look), closed = cover > 0.97;
      U.cropH.value = H * FARM_U;
      U.cropLift.value.set(closed ? (H > 1.6 ? 0.3 : 0.58) : 0.06, closed ? 0.86 : 0.45); U.cropDeep.value = closed ? (H > 1.6 ? 0.55 : 0.76) : 0.85;   // (deep down between the plants it is darker)
      U.cropReach.value.set(reach * 0.55, reach); K.E.cropReach.value.set(near * 0.5, near);
      K.P.cropGrow.value = H / S.tall[look]; K.P.cropSink.value = closed ? 0.5 : 0.05;   // (the near set shares both)
      U.cropBlow.value = Math.min(1, H / 0.5) * (S.rows ? 0.3 : 1);
      if (H > 1.6) U.cropSide.value.set(1.0, 1.0, 0.95); else U.cropSide.value.set(1.7, 0.07, 0.6);   // (corn shows its leaves from the side, the others their stems)
      U.cropBury.value = f.crop === 'hay' ? 0.97 : Math.max(0.12, 0.4 - 0.4 * H);
      U.cropTile.value = cropTile(tile);
      cropDeepen(U.cropPlant.value.setHex(natureCropRoleHex(f.crop, look, 'plant'))); cropDeepen(U.cropSecond.value.setHex(natureCropRoleHex(f.crop, look, cropOf(S.second, look) || 'plant')));
      // (a young crop lies over its field's earth, a closed one hides it)
      const m = K.mat.stand;
      K.closed = closed;
      if (Boolean(m.defines && m.defines.CROP_OPEN) === closed) { m.defines = closed ? {} : { CROP_OPEN: '' }; m.needsUpdate = true; }
      K.stand.renderOrder = 1; M.soil.renderOrder = 2;   // (after all that stands in it, and the ground after it: nothing is painted twice)
      // (from which height in the picture on it is plant, how much of it is on average, and how light)
      U.cropCovers.value.set(closed ? -0.2 : 0.03 + (CROP_CROWN[tile] - 0.03) * Math.min(1, (1 - cover / (S.rows ? 0.84 : 1)) / 0.7), cover, CROP_LIGHT[tile]);
      // the field's own unevenness, and what the pests have browned
      const c = K.stand.geometry.attributes.color, earth = K.stand.geometry.attributes.cropEarth, base = K.stand.userData.strips.base;
      for (let i = 0; i < c.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2], e = cropPests(f, x, z), k = 0.95 + 0.08 * Math.sin(x * 0.061 + 1.3 * Math.sin(z * 0.047)) + 0.05 * Math.sin(z * 0.13 + x * 0.027);
        c.setXYZ(i, k * (1 - e * 0.25), k * (1 - e * 0.45), k * (1 - e * 0.6));
        if (!closed) { cropSown(f, x, z); earth.setXYZ(i, cropFoot.r, cropFoot.g, cropFoot.b); }
      }
      c.needsUpdate = true; earth.needsUpdate = true;
      cropSoilShown(f, M, !f.op);
      cropStandCut(f, K);
    }
// The sown ground's colour at a place, into cropFoot (whatever pass is at work: this is where the crop still stands)
function cropSown(f, x, z) { const op = f.op; f.op = null; try { farmSoilColourAt(cropFoot, f, x, z); } finally { f.op = op; } }
// Under a stand nobody sees the earth: only its outermost ring is drawn, where the plants stand before the cover
function cropSoilShown(f, M, ringOnly) {
      const g = M.soil.geometry, all = M.soilAll || (M.soilAll = g.index);
      if (ringOnly && !M.soilRing) {
        const P = g.attributes.position, keep = [];
        for (let i = 0; i < all.count; i += 3) { const v = [0, 1, 2].map(k => all.getX(i + k)); if (v.some(q => P.getX(q) <= f.x0 + 0.01 || P.getX(q) >= f.x1 - 0.01 || P.getZ(q) <= f.z0 + 0.01 || P.getZ(q) >= f.z1 - 0.01)) keep.push(...v); }
        M.soilRing = new THREE.BufferAttribute(new all.array.constructor(keep), 1);
      }
      const want = ringOnly ? M.soilRing : all;
      if (g.index !== want) g.setIndex(want);
    }
function cropStandCut(f, K) {
      const Q = Array.from({ length: K.n }, (_, s) => cropStanding(f, s));
      Q.forEach((q, s) => cropStripStands(K.stand, s, q ? q[0] : f.x0, q ? q[1] : f.x0, [Q[s + 1] || null, Q[s - 1] || null], K.closed ? CROP_EDGE.back : 0.3));
    }

// --- The cut -----------------------------------------------------------------------------------------------------------
// Where the knife (or the digger's share) is now: the tool itself, and for the combine's header the knife behind its
// foremost point (measured once along the way it points)
const cropKnives = new WeakMap(), CROP_KNIFE = { header: 0.8 };
function cropKnifeAt(impl) {
      const m = farmImplMeshes[impl];
      if (!m || state.riding == null) return null;
      m.updateWorldMatrix(true, false);
      const e = m.matrixWorld.elements;
      if (CROP_KNIFE[impl] === undefined) return e[12];
      const h = state.botRotY || 0;
      let reach = cropKnives.get(m);
      if (reach === undefined) {
        m.updateWorldMatrix(false, true);
        const turn = new THREE.Matrix4().makeRotationY(-h), b = new THREE.Box3(), v = new THREE.Vector3(); reach = 0;
        m.traverse(o => {
          if (!o.isMesh || !o.visible) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          b.copy(o.geometry.boundingBox);
          for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld); v.x -= e[12]; v.z -= e[14]; reach = Math.max(reach, v.applyMatrix4(turn).z); }
        });
        cropKnives.set(m, reach -= CROP_KNIFE[impl]);
      }
      return e[12] + Math.sin(h) * reach;
    }
function cropCutFrame(f, K) {
      const op = f.op, i = op.cur != null && !op.done[op.cur] ? op.cur : null, h = Math.sin(state.botRotY || 0);
      if (i !== null && farmImplState.working === FARM_OPS[op.key].impl && Math.abs(h) > 0.9) {
        const x = cropKnifeAt(farmImplState.working);
        if (x !== null) { const c = (op.cut = op.cut || {})[i] || (op.cut[i] = [f.x0, f.x1]); if (h > 0) c[0] = Math.max(c[0], Math.min(f.x1, x)); else c[1] = Math.min(c[1], Math.max(f.x0, x)); }
      }
      if (op.cut) for (const q in op.cut) if (op.done[q]) delete op.cut[q];
      K.cutting = i;
      if (i === null) K.cut.value.set(1, -1, 0, 0);
      else { const q = cropStanding(f, i), d = (f.z1 - f.z0) / K.n; K.cut.value.set(f.z1 - (i + 1) * d, f.z1 - i * d, q ? q[0] : f.x0, q ? q[1] : f.x0); }
      if (K.stand) cropStandCut(f, K);
    }

// --- The ground: furrows, worked earth, straw --------------------------------------------------------------------------
// The field's soil (js/farm.js) keeps its colours; this gives it what lies in it, close by and far (one picture, three uses)
let cropGroundMat = null;
function cropGroundMaterial() {
      if (cropGroundMat) return cropGroundMat;
      const m = cropGroundMat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 });
      m.onBeforeCompile = shader => {
        shader.uniforms.cropTile = { value: cropTile('ground') }; shader.uniforms.cropWinter = SEASON_SNOW;
        shader.vertexShader = 'attribute vec3 cropGround; varying vec3 vCropGround; varying vec2 vCropXZ;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCropGround = cropGround; vCropXZ = transformed.xz;');
        shader.fragmentShader = 'uniform float cropWinter; uniform sampler2D cropTile; varying vec3 vCropGround; varying vec2 vCropXZ;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	{ vec3 cropG = texture2D( cropTile, vec2( vCropXZ.x, - vCropXZ.y ) / ${CROP_TILE.toFixed(4)} ).rgb * vec3( 1.39, 1.15, 1.43 );
	diffuseColor.rgb *= mix( 1.0, dot( cropG * cropG, vCropGround ), min( 1.0, vCropGround.x + vCropGround.y + vCropGround.z ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, ${CROP_SNOW} * ( 0.9 + 0.1 * dot( cropG, vCropGround ) ), cropWinter * 0.97 ); }`);
      };
      m.customProgramCacheKey = () => 'cropGround';
      return m;
    }
function cropGroundFill(f, mesh) {
      const P = mesh.geometry.attributes.position;
      let a = mesh.geometry.attributes.cropGround;
      if (!a) { a = new THREE.BufferAttribute(new Uint8Array(P.count * 3), 3, true); mesh.geometry.setAttribute('cropGround', a); }
      for (let i = 0; i < P.count; i++) {
        const s = f.op && f.op.key === 'harvest' ? 'stubble' : farmStripLook(f, P.getX(i), P.getZ(i));
        a.setXYZ(i, s === 'ploughed' ? 1 : 0, s === 'harrowed' || s === 'seeded' ? 1 : 0, s === 'stubble' ? 1 : 0);
      }
      a.needsUpdate = true;
    }
{
  const buildSoil = farmBuildSoil, recolourSoil = farmRecolourSoil, soilColour = farmSoilColourAt;
  farmBuildSoil = function (f) { const mesh = buildSoil(f); mesh.material = cropGroundMaterial(); cropGroundFill(f, mesh); return mesh; };
  farmRecolourSoil = function (f, mesh) { recolourSoil(f, mesh); cropGroundFill(f, mesh); };
  // under a crop being combined lies stubble already: it shows just where the knife has been. A mown meadow is short grass, not earth
  farmSoilColourAt = function (c, f, x, z) {
      soilColour(c, f, x, z);
      if (f.op && f.op.key === 'harvest') c.setHex(FARM_SOIL_COLOURS.stubble);
      else if (f.crop === 'hay' && f.soil === 'seeded' && ((f.op && f.op.key === 'mow') || (f.g > 0.05 && f.g < 0.4))) c.setHex(0x76874a);
      else if (f.crop && CROP_STANDS[f.crop] && f.soil === 'seeded') {   // a closed crop's foot: what shows of the ground at its border is fallen leaves and shade, not a brown band
        const st = farmCropStage(f), look = st && st.look !== 'bare' ? st.look : null;
        if (look && !CROP_STANDS[f.crop].rows) c.lerp(cropShade.setHex(natureCropRoleHex(f.crop, look, 'plant')).multiplyScalar(0.8), 0.85 * Math.max(0, Math.min(1, (cropCover(f.crop, f.g, look) - 0.6) / 0.4)));
      }
      return c;
    };
}
