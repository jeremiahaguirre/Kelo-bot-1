// Kelo-bot-1 — js/snowwork.js
// Loaded after reading.js. He clears the snow (Jeremiah, 2026-12-21: "All of them"): the walk-behind battery snow
// blower (js/chores.js CHORE_TOOLS.blower, a real-size EGO SNT2110) down Main Street and round by the two lanes and
// the Shore Promenade, and an 18 in shovel for the path at his front door, where the blower is too big.
//
// Snow lies on the streets and paths in winter as a white sheet about 6 cm deep, on a grid of 0.4 unit cells. What
// he clears is cleared cell by cell, under the machine as it goes; on a cleared cell he walks normally (inSnow is
// wrapped here). After SNOW_BACK_DAYS game days it has snowed over again, and the winter's end takes it all away.
//
// state.chores.snow: { at: when he cleared last, bits: the cleared cells (hex, 2 KB) }

const SNOW_CELL = 0.4;
const SNOW_GRID = { x0: -24.4, z0: -22.4, nx: 110, nz: 76 };            // cells: x -24.4 .. 19.6, z -22.4 .. 8
const SNOW_DEEP = 0.10;                     // units: 6 cm
const SNOW_BACK_DAYS = 3;
const SNOW_BLOW_HALF = 0.533 * CHORE_U / 2; // half the blower's clearing width (21 in)
const SNOW_SHOVEL = { name: 'A snow shovel', re: /\bsnow ?shovel\b/i, half: 0.457 * CHORE_U / 2, len: 1.262 * CHORE_U };
// Where snow lies on a street or path: [x0, z0, x1, z1] (js/roads.js: Main Street, Shore Promenade, the two lanes)
const SNOW_STREETS = [
  [-24, MAIN_STREET.z - MAIN_STREET.w / 2 - 0.45, MAIN_STREET.x1, MAIN_STREET.z + MAIN_STREET.w / 2 + 0.45],
  [-24, 5.05, 19, 7.95], [-14.6, -5.2, -12.2, 5.3], [3.25, -5.2, 6.05, 5.3]
];                                          // (0.4 past their edges, so the sheet meets the white grass)
// The grass he crosses with the blower, and his front path: cleared, the wet ground shows
const SNOW_GROUND = [[-0.8, -22.2, 5.4, -10], [-11.2, -10.8, -7.8, -10]];
// Always clear: the ground inside the yard shelter and in its lee
const SNOW_LEE = [2.7, -21.4, 5.1, -14.9];
// The blower's way, after the battery is in: round the shelter to the street, three times along it, down Garden
// Lane (its east side: the garden's west bed leaves too little room beside it), along the promenade, up NetNode Lane (both lanes are too narrow to turn in) and home
const SNOW_WAY = [[4.1, -21.6], [0.4, -21.4], [0.3, -10.4], [-2, -7.4], [-21, -7.4], [-21.6, -8.2], [-20, -8.6], [11, -8.6],
  [12, -7.4], [11, -6.2], [-11, -6.2], [-12.65, -4.6], [-12.65, 5], [-11.5, 6.5], [3.2, 6.5], [4.65, 5.2], [4.65, -5.6], [4.1, -8.2]];
const SNOW_DOOR = { z: [-9.4, -8.75], x0: -12.3, x1: -8.4 };            // the foot of his front steps: two pushes along the house

let snowBits = null, snowSheet = null, snowVerts = null, snowPlume = null, snowShovelMesh = null, snowUnder = null;
const snowPush = { held: false, blade: 0, k: 1, ran: null, ms: 0, from: new THREE.Vector3(), fromQ: new THREE.Quaternion(), lift: 0 };
const snowV = new THREE.Vector3(), snowQ = new THREE.Quaternion(), snowE = new THREE.Euler(), snowV2 = new THREE.Vector3();

function snowIn(r, x, z) { return x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]; }
function snowCell(x, z) {
      const i = Math.floor((x - SNOW_GRID.x0) / SNOW_CELL), j = Math.floor((z - SNOW_GRID.z0) / SNOW_CELL);
      return i < 0 || j < 0 || i >= SNOW_GRID.nx || j >= SNOW_GRID.nz ? -1 : j * SNOW_GRID.nx + i;
    }
function snowKind(x, z) { return SNOW_STREETS.some(r => snowIn(r, x, z)) ? 'street' : SNOW_GROUND.some(r => snowIn(r, x, z)) ? 'ground' : null; }
function snowLoad() {
      const n = Math.ceil(SNOW_GRID.nx * SNOW_GRID.nz / 8), S = choreState().snow;
      snowBits = new Uint8Array(n);
      if (!S || typeof S !== 'object' || typeof S.bits !== 'string') return;
      if (S.bits.length !== n * 2 || !/^[0-9a-f]+$/.test(S.bits)) return;       // (a broken save: nothing is cleared)
      for (let i = 0; i < n; i++) snowBits[i] = parseInt(S.bits.substr(i * 2, 2), 16);
    }
function snowStore() {
      let s = '';
      for (const b of snowBits) s += (b < 16 ? '0' : '') + b.toString(16);
      choreState().snow = { at: Date.now(), bits: s };
    }
// Has it snowed over since, or is the winter over?
function snowGone() {
      const S = choreState().snow;
      return currentSeason() !== 'Winter' || !S || !Number.isFinite(S.at) || Date.now() - S.at > SNOW_BACK_DAYS * WORLD_DAY_MS;
    }
function snowClearedAt(p) {
      if (!snowBits || !p) return false;
      // no snow under the shelter's roof or indoors at home
      if (snowIn(SNOW_LEE, p.x, p.z)) return true;
      if (Math.abs(p.x - HOUSE.x) < HOUSE.w / 2 && Math.abs(p.z - HOUSE.z) < HOUSE.d / 2) return true;
      const c = snowCell(p.x, p.z);
      return c >= 0 && (snowBits[c >> 3] >> (c & 7) & 1) === 1;
    }
// How much of the snow on the streets is still there, 0..1
function snowLeft() {
      let all = 0, clear = 0;
      for (const [x, z] of SNOW_WAY.slice(4, 17).concat([-10, -9, -8].map(x => [x, SNOW_DOOR.z[0]]))) { all++; if (snowClearedAt({ x, z })) clear++; }
      return 1 - clear / all;
    }

// The sheet's look: crystals and shallow dents like the snow beside it (js/realism.js, js/look.js), and where he has
// cleared it a crumbled edge instead of the cells' straight ones, the last crumbs thin over the ground
function snowSheetShader(sh) {
      sh.uniforms.snowSpots = { value: floorSpots() }; sh.uniforms.snowGrain = { value: TERRAIN_TEXTURES.snow }; sh.uniforms.snowDents = typeof LOOK_GROUND_U !== 'undefined' ? LOOK_GROUND_U.keloSandN : { value: null };
      sh.vertexShader = 'varying vec2 vSnow;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvSnow = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
      sh.fragmentShader = 'varying vec2 vSnow;\nuniform sampler2D snowSpots; uniform sampler2D snowGrain; uniform sampler2D snowDents;\nfloat snowEdge;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
	{
		float a = diffuseColor.a, n = texture2D( snowSpots, vSnow * 0.21 ).r * 0.5 + texture2D( snowSpots, vSnow.yx * 0.83 ).b * 0.3 + texture2D( snowSpots, vSnow * 2.9 ).g * 0.2;
		float e = a + ( n - 0.5 ) * 0.62 * smoothstep( 0.0, 0.12, a ) * smoothstep( 1.0, 0.88, a );
		snowEdge = smoothstep( 0.40, 0.56, e );
		diffuseColor.a = max( snowEdge, 0.42 * smoothstep( 0.14, 0.46, e ) * smoothstep( 0.5, 0.62, texture2D( snowSpots, vSnow * 3.7 ).b ) );
		if ( diffuseColor.r > 0.4 ) diffuseColor.rgb *= ( texture2D( snowGrain, vSnow * 0.3125 ).rgb / vec3( 0.915, 0.927, 0.954 ) ) * mix( 0.88, 1.0, smoothstep( 0.42, 0.75, e ) );
	}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	#ifdef SNOW_DENTS
	{ vec2 ns = texture2D( snowDents, vSnow * 0.195 ).xy * 2.0 - 1.0; normal = normalize( normal + mat3( viewMatrix ) * vec3( ns.x, 0.0, ns.y ) * 0.19 ); }
	#endif`);
    }

// (the dents only where the graphics level has relief: not on Low)
function snowSheetLevel(m) {
      const on = typeof graphics !== 'function' || graphics().normalDetail !== false;
      if (Boolean(m.defines && 'SNOW_DENTS' in m.defines) === on) return;
      m.defines = { ...m.defines }; if (on) m.defines.SNOW_DENTS = ''; else delete m.defines.SNOW_DENTS; m.needsUpdate = true;
    }

// --- Drawn: one mesh over the streets, the lanes and the ground he crosses ------------------------------
function buildSnowSheet() {
      const pos = [], col = [], idx = [], at = new Int32Array(SNOW_GRID.nx * SNOW_GRID.nz).fill(-1);
      snowVerts = [];
      for (let j = 0; j < SNOW_GRID.nz; j++) for (let i = 0; i < SNOW_GRID.nx; i++) {
        const x = SNOW_GRID.x0 + (i + 0.5) * SNOW_CELL, z = SNOW_GRID.z0 + (j + 0.5) * SNOW_CELL, kind = snowKind(x, z);
        if (!kind) continue;
        const c = j * SNOW_GRID.nx + i, y0 = terrainMeshHeightAt(x, z), r0 = typeof roadSurfaceTopAt === 'function' ? roadSurfaceTopAt(x, z) : null, y = y0 === null && r0 === null ? getAnalyticalGroundHeight(x, z) : Math.max(y0 === null ? -Infinity : y0, r0 === null ? -Infinity : r0);   // (on a road's top; the drawn ground lies under it: js/roads.js)
        at[c] = snowVerts.length;
        snowVerts.push({ c, x, z, y, street: kind === 'street', deep: SNOW_DEEP * (0.8 + 0.4 * Math.abs(Math.sin(i * 1.7 + j * 2.3))) });
        pos.push(x, y, z); col.push(1, 1, 1, 0);
      }
      for (let j = 0; j + 1 < SNOW_GRID.nz; j++) for (let i = 0; i + 1 < SNOW_GRID.nx; i++) {
        const c = j * SNOW_GRID.nx + i, a = at[c], b = at[c + 1], d = at[c + SNOW_GRID.nx], e = at[c + SNOW_GRID.nx + 1];
        if (a >= 0 && b >= 0 && d >= 0 && e >= 0) idx.push(a, d, b, b, d, e);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = snowSheet = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      snowSheetLevel(m.material); m.material.onBeforeCompile = snowSheetShader; m.material.customProgramCacheKey = () => 'snowSheet'; Object.assign(m.material.userData, { finish: 'snow', keepLook: true, lookWear: true, lookWeather: 'none (snow)' });
      m.name = 'snowSheet';
      m.receiveShadow = true;
      m.userData.castLocked = m.userData.noShadow = true;
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      scene.add(m);
    }
function snowPaintVert(k) {
      const v = snowVerts[k], P = snowSheet.geometry.attributes.position, C = snowSheet.geometry.attributes.color;
      const clear = (snowBits[v.c >> 3] >> (v.c & 7) & 1) === 1 || snowIn(SNOW_LEE, v.x, v.z);
      if (v.street) { P.setY(k, v.y + (clear ? 0.015 : v.deep)); C.setXYZW(k, 0.86, 0.89, 0.93, clear ? 0 : 1); }
      else { P.setY(k, v.y + 0.02); C.setXYZW(k, 0.12, 0.10, 0.06, clear ? 0.8 : 0); }
    }
function snowRefresh() {
      if (!snowSheet) return;
      const winter = currentSeason() === 'Winter';
      if (snowGone() && !choreRunning && snowBits.some(b => b)) { snowBits.fill(0); delete choreState().snow; }
      snowSheet.visible = winter;
      if (!winter) return;
      snowSheetLevel(snowSheet.material);
      for (let k = 0; k < snowVerts.length; k++) snowPaintVert(k);
      snowSheet.geometry.attributes.position.needsUpdate = snowSheet.geometry.attributes.color.needsUpdate = true;
      snowSheet.geometry.computeVertexNormals();
    }
// Clear the cells under a blade: `half` wide each side of (x, z), across the way he faces, and `back` behind it
// (as he turns, the machine and his own feet cut the corner: that snow is pressed and pushed aside too)
function snowClear(x, z, ry, half, back = 0.36) {
      const s = Math.sin(ry), c = Math.cos(ry);
      let any = 0;
      for (let k = 0; k < snowVerts.length; k++) {
        const v = snowVerts[k], dx = v.x - x, dz = v.z - z;
        if (Math.abs(dx) > 2.4 || Math.abs(dz) > 2.4) continue;
        const along = dx * s + dz * c;
        if (Math.abs(dx * c - dz * s) > half + 0.12 || along > 0.36 || along < -back) continue;
        if (snowBits[v.c >> 3] >> (v.c & 7) & 1) continue;
        snowBits[v.c >> 3] |= 1 << (v.c & 7);
        snowPaintVert(k);
        any++;
      }
      if (any) snowSheet.geometry.attributes.position.needsUpdate = snowSheet.geometry.attributes.color.needsUpdate = true;
      return any;
    }

// --- The thrown snow ---------------------------------------------------------------------------------------
const SNOW_BITS = 220;
function buildSnowPlume() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SNOW_BITS * 3).fill(-999), 3));
      const cv = document.createElement('canvas');      // a soft round fleck
      cv.width = cv.height = 32;
      const cx = cv.getContext('2d'), gr = cx.createRadialGradient(16, 16, 1, 16, 16, 15);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
      snowPlume = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8edf3, map: new THREE.CanvasTexture(cv), size: 0.13, transparent: true, opacity: 0.8, depthWrite: false }));
      snowPlume.frustumCulled = false; snowPlume.visible = false;
      snowPlume.userData.v = new Float32Array(SNOW_BITS * 3); snowPlume.userData.n = 0;
      scene.add(snowPlume);
    }
function snowThrow(from, ry, n, speed) {
      const a = snowPlume.geometry.attributes.position.array, v = snowPlume.userData.v;
      snowPlume.visible = true; snowPlume.userData.until = performance.now() + 1500;
      for (let q = 0; q < n; q++) {
        const o = (snowPlume.userData.n++ % SNOW_BITS) * 3, k = speed * (0.8 + Math.random() * 0.4), sp = ry + (Math.random() - 0.5) * 0.35;
        a[o] = from.x; a[o + 1] = from.y; a[o + 2] = from.z;
        v[o] = Math.sin(sp) * k; v[o + 1] = k * (0.7 + Math.random() * 0.3); v[o + 2] = Math.cos(sp) * k;
      }
    }
function snowPlumeStep(dt) {
      const a = snowPlume.geometry.attributes.position.array, v = snowPlume.userData.v;
      for (let o = 0; o < a.length; o += 3) {
        if (a[o + 1] < -900) continue;
        v[o + 1] -= 15.7 * dt;              // 9.81 m/s2
        a[o] += v[o] * dt; a[o + 1] += v[o + 1] * dt; a[o + 2] += v[o + 2] * dt;
        if (v[o + 1] < 0 && a[o + 1] < getAnalyticalGroundHeight(a[o], a[o + 2])) a[o + 1] = -999;
      }
      snowPlume.geometry.attributes.position.needsUpdate = true;
      if (performance.now() > snowPlume.userData.until) snowPlume.visible = false;
    }

// --- The shovel: on his porch beside the door, or in both his hands ------------------------------------------
function ownsSnowShovel() { return ownedItemNames().some(n => SNOW_SHOVEL.re.test(n)); }
// Its origin is the blade's edge, the shaft runs up its y, the scoop faces its +z
function snowShovelPose(P, Q) {
      if (!snowPush.held) {
        P.set(HOUSE.x + 1.75, HOUSE.floorY + 0.01, HOUSE.z + HOUSE.d / 2 + 0.42);
        return Q.setFromEuler(snowE.set(-0.09, 0, 0));
      }
      // (a full lift also swings it a quarter round to his side)
      const e = snowPush.lift, y = keloGroup.rotation.y - 0.9 * Math.max(0, e - 0.5) * 2, k = keloGroup.scale.x || 1, S = SNOW_SHOVEL;
      const gy = (KELO_SHOULDER.y - 0.26) * k, gz = 0.30 * k;
      // the shaft's slope: the blade on the ground in front of him (lower than his feet from the steps), or lifted
      const gx = keloGroup.position.x + Math.sin(y) * 1.7, gzz = keloGroup.position.z + Math.cos(y) * 1.7;
      const drop = keloGroup.position.y + gy - choreFloor(gx, gzz);
      const down = Math.asin(Math.max(0.1, Math.min(0.95, drop / S.len))) * (1 - e) + 0.35 * e;
      const reach = gz + Math.cos(down) * S.len;
      P.set(keloGroup.position.x + Math.sin(y) * reach, keloGroup.position.y + gy - Math.sin(down) * S.len, keloGroup.position.z + Math.cos(y) * reach);
      // shaft (its y) from the blade back up to his hands; the scoop's hollow up and forward
      return Q.setFromEuler(snowE.set(0, y, 0)).multiply(snowQ2(-(Math.PI / 2 - down)));
    }
const snowTilt = new THREE.Quaternion(), snowTiltE = new THREE.Euler();
function snowQ2(rx) { return snowTilt.setFromEuler(snowTiltE.set(rx, 0, 0)); }
function snowShovelHands() {
      snowShovelMesh.updateMatrixWorld(true);
      snowShovelMesh.localToWorld(choreHands.r.set(0.03, 1.262, -0.05));
      snowShovelMesh.localToWorld(choreHands.l.set(-0.015, 1.262 - 0.19, -0.05));
      return choreHands;
    }
function snowShovelPlace(now) {
      const B = snowPush, m = snowShovelMesh;
      snowShovelPose(snowV, snowQ);
      if (B.k < 1) {
        B.k = Math.min(1, B.ran() / B.ms);
        const e = B.k * B.k * (3 - 2 * B.k);
        m.position.lerpVectors(B.from, snowV, e);
        m.quaternion.copy(B.fromQ).slerp(snowQ, e);
      } else { m.position.copy(snowV); m.quaternion.copy(snowQ); }
    }
async function snowShovelTake(held, ms = 900) {
      const B = snowPush;
      B.from.copy(snowShovelMesh.position); B.fromQ.copy(snowShovelMesh.quaternion);
      B.held = held; B.lift = held ? 0.5 : 0; B.ran = keloClock(); B.ms = ms; B.k = 0;
      while (B.k < 1) await sleep(40);
    }

async function snowShovelLift(to, ms) {
      const from = snowPush.lift, ran = keloClock();
      for (let k = 0; k < 1;) { k = Math.min(1, ran() / ms); snowPush.lift = from + (to - from) * k * k * (3 - 2 * k); await sleep(16); }
    }

// --- Every frame, only while he is at it -------------------------------------------------------------------------
const snowFrameAt = { t: 0, n: 0 };
function snowFrame() {
      const now = performance.now(), dt = Math.min(0.1, (now - (snowFrameAt.t || now)) / 1000), M = choreMachines.blower;
      snowFrameAt.t = now;
      if (snowPlume && snowPlume.visible) snowPlumeStep(dt);
      if (snowShovelMesh && (snowPush.held || snowPush.k < 1)) {
        snowShovelPlace(now);
        if (snowPush.blade && snowPush.k >= 1) snowClear(snowShovelMesh.position.x, snowShovelMesh.position.z, keloGroup.rotation.y, SNOW_SHOVEL.half);
      }
      if (!M || !M.held || !M.on || currentSeason() !== 'Winter') return;
      const w = M.tool.work * CHORE_U, x = M.x + Math.sin(M.ry) * w, z = M.z + Math.cos(M.ry) * w;
      const n = snowClear(x, z, M.ry, SNOW_BLOW_HALF, w + CHORE_HOLD + 0.2);
      if (n) snowFrameAt.n = now + 250;
      if (now < snowFrameAt.n) snowThrow(M.group.localToWorld(snowV2.set(0, 0.68, M.tool.work - 0.1)), M.ry + 0.9, 4, 4.2);
    }

// Why he can't, or null
function snowBlocked() {
      if (currentSeason() !== 'Winter') return 'no snow';
      if (!choreOwns('blower') && !ownsSnowShovel()) return 'no snow blower';
      if (!snowSheet || (choreOwns('blower') && (!choreMachines.blower || !choreBatteryMesh)) || (ownsSnowShovel() && !snowShovelMesh)) return 'not ready';
      if (snowLeft() < 0.15) return 'clear';
      return null;
    }
const SNOW_WHY = {
  'no snow': 'There\'s no snow to clear. I\'ll be ready when the winter comes.',
  'not ready': 'I can\'t get at the snow blower right now.',
  clear: 'The street and the paths are already clear.'
};
// Clear the snow. Returns { ok, reason }: ok only when every part he has the tool for is done and the tool is put away.
async function clearTheSnow(originLabel = 'Clearing the Snow') {
      if (choreRunning || !keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return { ok: false, reason: 'busy' };
      const no = snowBlocked();
      if (no) {
        if (no === 'no snow blower') choreAskForTool('blower', 'The snow lies over my feet on every street and lane, and it slows me down. A small electric snow blower would let me keep the way clear.');
        else choreSay(SNOW_WHY[no]);
        return { ok: false, reason: no };
      }
      const M = choreMachines.blower, blow = choreOwns('blower'), dig = ownsSnowShovel(), did = [];
      if (snowGone()) snowBits.fill(0);
      choreRunning = 'snow';
      state.isBusy = true;
      state.currentLocKey = 'custom';
      state.customPlaceName = 'the street';
      state.microPose = 'normal';
      try {
        if (dig) {
          const r = await snowByShovel();
          if (r) return { ok: false, reason: r };
          did.push('shovelled the path at my front door');
        }
        if (blow) {
          const r = await snowByBlower(M);
          if (r) return { ok: false, reason: r };
          did.push('cleared Main Street, both lanes and the promenade with the snow blower');
        }
        const C = choreState();
        C.last.snow = Date.now();
        C.counts.snow = (C.counts.snow || 0) + 1;
        state.happiness = Math.min(100, state.happiness + 5);
        choreSay(blow ? 'The street is clear, and so are the lanes. No more wading!' : 'My front path is clear.', 'Cleared the snow', '❄️');
        wishDiary(originLabel, '❄️ Cleared the snow', `Dear Diary, I ${did.join(', and ')}. Then I put everything back where it belongs.`, 'the street');
        savePersistentBrainState();
        return { ok: true, reason: '' };
      } finally {
        snowStore();
        snowPush.blade = 0;
        if (snowPush.held) { choreLetGo(); await snowShovelTake(false, 600); }
        if (M) choreTidyUp(M); else { choreLetGo(); choreRunning = null; state.isBusy = false; renderAllUI(); }
        savePersistentBrainState();
      }
    }
async function snowByBlower(M) {
      choreSay('Time to get the snow blower out.', 'Getting the snow blower out', '❄️');
      if (!(await choreGrab(M))) return 'cannot reach the snow blower';
      if (choreState().tools.blower.at === 'shelter' && !(await choreGo(M.x, CHORE_BAR_Z - 3.2, 0.35))) return 'way blocked';
      choreRelease(M);
      if (!(await choreBatteryTo('blower'))) return 'cannot fit the battery';
      if (!(await choreGrab(M))) return 'cannot reach the snow blower';
      choreSay('Here we go. The snow goes off to the side and the street comes back.', 'Clearing the snow', '❄️');
      M.on = true;
      for (const [x, z] of SNOW_WAY) if (!(await choreGo(x, z, 0.4))) return 'way blocked';
      // home up its own bay's way in, clearing as far as the shelter's lee
      if (!(await choreGo(CHORE_BAY.blower, -12.9, 0.35))) return 'way blocked';
      M.on = false;
      choreSay('All clear. Now the snow blower goes back.', 'Putting the snow blower away', '❄️');
      choreRelease(M);
      if (!(await choreBatteryTo('charger'))) return 'could not put the battery back';
      if (!(await choreGrab(M)) || !(await chorePark(M))) return 'could not put the snow blower away';
      return null;
    }
// Two pushes along the foot of his steps, each load lifted and thrown out on to the street (the blower takes it from there)
async function snowByShovel() {
      const D = SNOW_DOOR, at = { x: HOUSE.x + 1.45, z: HOUSE.z + HOUSE.d / 2 + 1.05 }, face = Math.atan2(0.3, -0.6);
      if (typeof gloveAtPlace === 'function') await gloveAtPlace('snow', true);
      choreSay('First the path at my door, with the shovel.', 'Getting the shovel', '❄️');
      if (!(await choreStand(at.x, at.z, face, 0.2))) return 'cannot reach the shovel';
      choreReach(snowShovelHands);
      await sleep(700);
      await snowShovelTake(true);
      choreSay('Push, lift, throw.', 'Shovelling the path', '❄️');
      state.ridingSpeed = CHORE_PACE;
      for (const z of D.z) {
        if (!(await choreStand(D.x0, z, Math.PI / 2, 0.25))) return 'way blocked';
        await snowShovelLift(0, 500);
        snowPush.blade = 1;
        if (!(await choreGo(D.x1, z, 0.25))) return 'way blocked';
        snowPush.blade = 0;
        await snowShovelLift(1, 800);
        snowThrow(snowShovelMesh.localToWorld(snowV2.set(0, 0.2, 0.05)), keloGroup.rotation.y - 0.9, 40, 2.6);
        await sleep(200);
        await snowShovelLift(0.5, 600);
      }
      snowStore();
      if (!(await choreStand(at.x, at.z, face, 0.2))) return 'could not put the shovel back';
      await snowShovelTake(false);
      choreLetGo();
      state.ridingSpeed = 1;
      if (typeof gloveAtPlace === 'function') await gloveAtPlace('snow', false);
      return null;
    }

function buildSnowWork() {
      if (snowSheet || typeof scene === 'undefined' || !scene || !terrainGroundMesh) return;
      snowLoad();
      buildSnowSheet();
      buildSnowPlume();
      const g = new THREE.Group();
      g.name = 'snowShovel';
      g.scale.setScalar(CHORE_U);
      g.visible = false;
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(g);
      scene.add(g);
      buildingModelFile('chore-snowshovel.glb').then(t => { if (!t) return; g.add(t.clone()); snowShovelMesh = g; snowShovelPlace(performance.now()); g.visible = ownsSnowShovel(); });
      // where he has cleared it, there is no snow to sink into (js/seasons.js)
      snowUnder = inSnow;
      inSnow = p => snowUnder(p) && !snowClearedAt(p);
      snowRefresh();
      keloEveryFrame(snowFrame);
      perfEvery(3000, () => {
        if (snowShovelMesh && !snowPush.held) snowShovelMesh.visible = ownsSnowShovel();
        if (snowSheet.visible !== (currentSeason() === 'Winter') || (!choreRunning && snowSheet.visible && snowGone() && choreState().snow)) snowRefresh();
      });
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { buildSnowWork(); } catch (e) { console.warn('snow init', e); }
  }, 970));
}
