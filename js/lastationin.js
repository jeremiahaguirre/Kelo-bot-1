// Kelo-bot-1 — js/lastationin.js
// The inside of LA Station's hall: terrazzo between brass strips, travertine walls, oak and bronze, the ticket counter and the benches, with the light of the
// sky and of the three chandeliers worked out beforehand (tools/blender/la-station/inside.py; how: js/labaked.js). All of it is one mesh with one material:
// its four scanned pictures lie in a stack and each corner says which is its own, so the whole room is one drawing (ten small materials took longer than it does).
// what: [place in the stack or -1, metres its picture fills, colour, roughness (without a picture), metal]; the same as W in inside.py
const LA_STATION_IN = {
  dir: 'assets/models/la-station/', order: ['terrazzo', 'dark', 'travertine', 'oak', 'bronze', 'brass', 'black', 'lamp', 'steel', 'plaster', 'paving', 'tactile', 'joint', 'oakside', 'board', 'seat'],
  look: { terrazzo: [0, 0.75, 0xffffff, 0.3, 0], dark: [1, 0.75, 0xffffff, 0.3, 0], travertine: [2, 2.0, 0xffffff, 0.42, 0], oak: [3, 1.2, 0xffffff, 0.5, 0], bronze: [4, 1.1, 0xa88c68, 0.36, 0.5], brass: [-1, 1, 0xcfa45c, 0.28, 0.55], black: [-1, 1, 0x1d1b1a, 0.5, 0], lamp: [-1, 1, 0x9c7a55, 0.5, 0],
    steel: [4, 1.1, 0xa6a8aa, 0.36, 0.4], plaster: [-1, 1, 0xe9e4da, 0.85, 0], paving: [5, 2.4, 0xffffff, 0.62, 0], tactile: [6, 0.6, 0xffffff, 0.6, 0], joint: [2, 2.0, 0xb8b0a6, 0.6, 0], oakside: [3, 1.2, 0x6e6860, 0.6, 0], board: [3, 1.2, 0xf4ece0, 0.55, 0], seat: [3, 1.2, 0xbcb2a8, 0.5, 0] },   // (joint, oakside: the narrow sides of stones and slats)
  matt: ['travertine', 'oak', 'black', 'lamp', 'plaster', 'paving', 'tactile', 'joint', 'oakside', 'board', 'seat'], open: ['paving', 'tactile', 'board'],   // (matt: no picture in them; open: out on the platforms, where the sun comes through no glass)
  // how much of the two light pictures shines: by day (less as the sun goes), the lamps by day and after dark; sun: what the tinted glass lets through; tone: js/labaked.js
  light: { day: 1.05, lamps: 0.45, night: 2.5, sun: 0.75, tone: [0.8, 1.45, 0.95], gold: 0.8, warm: [1.06, 1.0, 0.76], hall: [1.3, 2.0], plat: [0.9, 1.2] }   // (hall, plat: what posts and beams get of it by day and after dark)
};
const laStationIn = { list: null, note: null, geo: null };
// (called with the station's other models, js/lastation.js laStationModels)
function laStationInLoad(L) {
      return new Promise(done => L.load(LA_STATION_IN.dir + 'inside.glb', g => {
        const k = g.scene.userData && g.scene.userData.kelo, list = []; g.scene.updateMatrixWorld(true);
        g.scene.traverse(o => { if (o.isMesh) list.push({ what: String(o.material.name).replace(/^st:/, '').replace(/\.\d+$/, ''), geo: o.geometry, m: o.matrixWorld.clone() }); });
        if (k && list.length && list.every(q => LA_STATION_IN.look[q.what] && q.geo.attributes.uv1)) { laStationIn.note = typeof k === 'string' ? JSON.parse(k) : k; laStationIn.list = list; }
        done();
      }, undefined, () => done()));
    }
// One shape of all its surfaces, in game units, in the hall's place: worked out once, kept between visits
function* laStationInShape(at) {
      if (laStationIn.geo) return laStationIn.geo;
      const L = laStationIn.list, wide = laStationIn.note.uv || 1 /* (metres the 16 bits of a place stand for: tools/blender/la-station/slim.mjs) */, n = L.reduce((t, q) => t + q.geo.attributes.position.count, 0), t = L.reduce((s, q) => s + q.geo.index.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 2), B = new Float32Array(n * 2), W_ = new Float32Array(n), I = new Uint32Array(t), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let k = 0, i = 0;
      for (const q of L) {
        const a = q.geo.attributes, m = a.position.count, w = LA_STATION_IN.order.indexOf(q.what); nm.getNormalMatrix(q.m);
        for (let j = 0; j < m; j++) { v.fromBufferAttribute(a.position, j).applyMatrix4(q.m).multiplyScalar(LA_U); P[(k + j) * 3] = v.x + at.x0; P[(k + j) * 3 + 1] = v.y; P[(k + j) * 3 + 2] = v.z + at.cz; v.fromBufferAttribute(a.normal, j).applyMatrix3(nm).normalize().toArray(N, (k + j) * 3); A[(k + j) * 2] = a.uv.getX(j) * wide; A[(k + j) * 2 + 1] = a.uv.getY(j) * wide; B[(k + j) * 2] = a.uv1.getX(j); B[(k + j) * 2 + 1] = a.uv1.getY(j); W_[k + j] = w; if (j % 9000 === 8999) yield; }
        for (let j = 0; j < q.geo.index.count; j++) I[i++] = k + q.geo.index.getX(j); k += m; q.geo.dispose(); yield;
      }
      const g = new THREE.BufferGeometry(); for (const [name, a, z] of [['position', P, 3], ['normal', N, 3], ['uv', A, 2], ['uv1', B, 2], ['lay', W_, 1]]) g.setAttribute(name, new THREE.BufferAttribute(a, z)); g.setIndex(new THREE.BufferAttribute(I, 1)); laStationIn.list = [];
      // (its loose pieces noted one by one, so that the Follow camera can see through a bench and not the whole room: js/fadelots.js)
      const root = new THREE.Group(); root.add(new THREE.Mesh(g)); if (typeof fcamLotsPieces === 'function') yield* fcamLotsPieces(root);
      return laStationIn.geo = root.children[0].geometry;
    }
// The stack of pictures: one even point each until the file is there
function laStationInStack(k, points) {
      let u = null; const make = (d, w, h, n) => { const t = new THREE.DataArrayTexture(d, w, h, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = u ? u.value.anisotropy : 8; if (k === 'c') keloPictureTexture(t); else t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
      u = { value: make(new Uint8Array(points.flat()), 1, 1, points.length) };
      new THREE.ImageLoader().load(`assets/textures/scans/lastation_${k}.webp`, img => {
        const w = img.width, n = points.length, h = img.height / n, c = document.createElement('canvas'); c.width = w; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
        const was = u.value; u.value = make(new Uint8Array(x.getImageData(0, 0, w, img.height).data.buffer), w, h, n); was.dispose();
      });
      return u;
    }
const LA_STATION_IN_MAP = `int stK = int( stLay + 0.5 ); vec4 stL = stLook[ stK ]; float stOn = step( 0.0, stL.w ); vec3 stQ = vec3( stAt / stL.z, max( stL.w, 0.0 ) );
	
#ifdef ST_RELIEF
	vec3 stS = texture( stNor, stQ ).rgb;
#else
	vec3 stS = vec3( 0.5, 0.5, stL.x );
#endif
	 diffuseColor.rgb *= stTint[ stK ] * mix( vec3( 1.0 ), texture( stCol, stQ ).rgb, stOn );`;
const LA_STATION_IN_NORMAL = `
#ifdef ST_RELIEF
{ vec3 a = dFdx( - vViewPosition ), b = dFdy( - vViewPosition ); vec2 s = dFdx( stAt ), t = dFdy( stAt ); vec3 p = cross( b, normal ), q = cross( normal, a ), T = p * s.x + q * t.x, B = p * s.y + q * t.y;
	float d = max( dot( T, T ), dot( B, B ) ); vec2 n = ( stS.xy * 2.0 - 1.0 ) * stOn * ( stL.y > 0.0 ? 0.25 : 1.0 ); if ( d > 0.0 ) normal = normalize( ( T * n.x + B * n.y ) * inversesqrt( d ) + normal * sqrt( max( 0.0, 1.0 - dot( n, n ) ) ) ); }
#endif
`;
// (a lamp after dark, `stK == 7`: only what shines itself, warm; the light it borrows from the wall right beside it made it white)
// (brushed plate is all but flat: with the scan's full relief the line where it mirrors floor and wall fell apart into little blocks)
// (honed stone, wood, plaster and paving show no picture in them, only the light round them: that is there already, the round picture is not looked up)
function laStationInMatt(maps) { const a = '{ vec3 r = reflect(', i = maps.indexOf(a), e = maps.lastIndexOf('}\n#endif'); return i < 0 || e < 0 ? maps : maps.slice(0, i) + `if ( stMatt[ stK ] > 0.5 ) radiance += irradiance * RECIPROCAL_PI; else ` + maps.slice(i, e) + maps.slice(e); }
function laStationInMat(room) {
      const S = LA_STATION_IN, lin = h => { const c = new THREE.Color(h).convertSRGBToLinear(); return new THREE.Vector3(c.r, c.g, c.b); }, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.name = 'la-st-inside';
      const U = room.U; Object.assign(U, { stCol: laStationInStack('c', [[210, 200, 186, 255], [74, 68, 64, 255], [216, 201, 177, 255], [165, 130, 86, 255], [230, 230, 230, 255], [178, 172, 160, 255], [190, 146, 44, 255]]), stNor: laStationInStack('n', [[128, 128, 61, 255], [128, 128, 56, 255], [128, 128, 107, 255], [128, 128, 122, 255], [128, 128, 92, 255], [128, 128, 158, 255], [128, 128, 153, 255]]),
        stLook: { value: S.order.map(k => { const q = S.look[k]; return new THREE.Vector4(q[3], q[4], q[1], q[0]); }) }, stTint: { value: S.order.map(k => lin(S.look[k][2])) }, stMatt: { value: S.order.map(k => (S.matt.includes(k) ? 1 : 0)) }, stOpen: { value: S.order.map(k => (S.open.includes(k) ? 1 : 0)) }, stGlow: { value: 0 }, stWarm: { value: new THREE.Vector3(1, 1, 1) } });
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = 'varying vec2 lbAt; varying vec3 lbPos; varying vec2 stAt; varying float stLay; attribute float lay;\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n' + sh.vertexShader.replace('#include <project_vertex>', LA_BAKED_VERT + '\n\tstAt = uv; stLay = lay;');
        const begin = laBakedSun(THREE.ShaderChunk.lights_fragment_begin).replace('directLight.color *= lbSun;', 'directLight.color *= stOpen[ stK ] > 0.5 ? 1.0 : lbSun;').replace('( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '0').replace('( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', '0');
        sh.fragmentShader = LA_BAKED_HEAD + `${room.stPlain ? '' : '#define ST_RELIEF\n'}precision highp sampler2DArray; uniform sampler2DArray stCol; uniform sampler2DArray stNor; uniform vec4 stLook[ ${S.order.length} ]; uniform vec3 stTint[ ${S.order.length} ]; uniform float stMatt[ ${S.order.length} ]; uniform float stOpen[ ${S.order.length} ]; uniform float stGlow; uniform vec3 stWarm; varying vec2 stAt; varying float stLay;\n` + sh.fragmentShader
          .replace('#include <map_fragment>', LA_STATION_IN_MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( stL.x, stS.b, stOn );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = stL.y;')
          .replace('#include <normal_fragment_maps>', LA_STATION_IN_NORMAL).replace('#include <emissivemap_fragment>', 'if ( stK == 7 ) totalEmissiveRadiance += vec3( 1.0, 0.63, 0.3 ) * stGlow;')
          .replace('#include <lights_fragment_begin>', begin).replace('#include <lights_fragment_maps>', laStationInMatt(LA_BAKED_MAPS).replace('irradiance = a * a * lbNowK;', 'irradiance = a * a * lbNowK * stWarm; if ( stK == 7 ) irradiance *= max( 0.0, 1.0 - 1.15 * stGlow );'));
      };
      m.customProgramCacheKey = () => 'la-st-inside' + (room.stPlain ? '-plain' : ''); laStationInLevel(room, m); Object.assign(m.userData, { finish: 'painted', keepLook: true, laNoShare: true, lookWear: true, lookWeather: 'none (indoors)' });
      room.mats.set('all', m); return m;
    }
// Its depth first, by itself: a room in one mesh is drawn in the order it was put together, floor over wall over bench, and what stands behind it in LA before or after it by its
// material's number, so many points were worked out twice and more and then covered. With the nearest depth there already each is worked out once: the same picture, in the hall in
// little over half the time on Low (scripts/perf-drawn.cjs). Only its large triangles (over `least`, square units): a tenth of them hold 95 % of the surface.
// A lot the Follow camera has thinned out is left out of it (js/fadelots.js fcamLotDress)
let laFirstMat = null;
function* laDepthFirst(mesh, least) {
      const G = mesh.geometry; if (!laFirstMat) { laFirstMat = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: 0.5, polygonOffsetUnits: 1 }); laFirstMat.name = 'la-first'; Object.assign(laFirstMat.userData, { finish: 'painted', keepLook: true, laNoShare: true }); }
      if (!G.userData.large) {
        const P = G.attributes.position.array, I = []; for (let i = 0; i < P.length; i += 9) { const a = P[i + 3] - P[i], b = P[i + 4] - P[i + 1], c = P[i + 5] - P[i + 2], d = P[i + 6] - P[i], e = P[i + 7] - P[i + 1], f = P[i + 8] - P[i + 2]; if (Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d) > 2 * least) I.push(i / 3, i / 3 + 1, i / 3 + 2); if (i % 270000 === 269991) yield; }
        const d = G.userData.large = new THREE.BufferGeometry(); d.setAttribute('position', G.attributes.position); d.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); d.boundingSphere = G.boundingSphere; d.boundingBox = G.boundingBox;
      }
      const d = G.userData.large, I = d.index.array, q = new THREE.Mesh(d, laFirstMat); q.name = 'la-st-first'; q.renderOrder = -50; q.castShadow = q.receiveShadow = false; q.raycast = () => {}; q.position.copy(mesh.position); q.quaternion.copy(mesh.quaternion); q.scale.copy(mesh.scale);
      Object.assign(q.userData, { laKeep: true, castLocked: true, noShadow: true, sharedGeometry: true, realModel: true, solidPass: 'the depth of the mesh beside it, drawn first' });
      const from = c => { let a = 0, b = I.length; while (a < b) { const m = (a + b) >> 1; if (I[m] < c) a = m + 1; else b = m; } return a; };
      // (out: the ranges of the mesh's corners that are thinned out now, or none)
      mesh.userData.depthFirst = out => { d.clearGroups(); if (!out) { q.material = laFirstMat; return; } let n = 0; for (const r of out.slice().sort((a, b) => a.a - b.a)) { const a = from(r.a), e = from(r.e); if (a > n) d.addGroup(n, a - n, 0); n = Math.max(n, e); } if (n < I.length) d.addGroup(n, I.length - n, 0); q.material = [laFirstMat]; };
      mesh.parent.add(q); return q;
    }
// The graphics level's own rule for surfaces (js/realism.js), as LA's ground keeps it: how sharp a picture stays at a slant, and on Low no relief. Looked at again when the level is changed
function laStationInLevel(room, m) {
      const G = typeof graphics === 'function' ? graphics() : { anisotropy: 8, normalDetail: true }, a = Math.max(2, Math.min(8, G.anisotropy || 1)), plain = !G.normalDetail; if (room.stSlant === a && room.stPlain === plain) return;
      room.stSlant = a; room.stPlain = plain; for (const k of ['stCol', 'stNor']) { const t = room.U[k].value; t.anisotropy = k === 'stNor' ? 2 : a; t.needsUpdate = true; }   // (the relief at a slant is flat to the eye long before the picture is) m.needsUpdate = true;
    }
// The light of the hour: the sky's by day, warm as the sun goes; the chandeliers' as they come on (js/lashops.js laHallLightFrame, the same measure)
function laStationInHour(room) {
      const S = SKY_STATE, L = LA_STATION_IN.light, on = typeof skyDarkness === 'function' ? Math.max(0, Math.min(1, (skyDarkness() - 0.1) / 0.4)) : S.night, n = L.lamps + (L.night - L.lamps) * on, d = L.day * (0.03 + 0.97 * Math.min(1, S.day)) * (1 - 0.95 * S.night), k = S.dusk * (1 - S.night);
      room.U.lbTone.value.z = L.tone[2] + (L.gold - L.tone[2]) * on;   // (after dark the lamps' own gold, as the bake has it: it is clean now that walls, ceilings and floors are baked in whole sheets)
      room.U.stWarm.value.set(...L.warm.map(v => 1 + (v - 1) * on));
      room.U.stGlow.value = 0.25 + 0.6 * on; const R = typeof laStationRoomLight !== 'undefined' && laStationRoomLight;
      if (R && R.stHall.value) for (const [q, [a, b]] of [[R.stHall.value, L.hall], [R.stPlat.value, L.plat]]) { const u = a * d / L.day, w = b * on; q.set(u + w, u * 0.96 + w * 0.74, u * 0.9 + w * 0.48); } laBakedLight(room, [d * (1.04 + 0.1 * k), d * (1 - 0.1 * k), d * (0.88 - 0.18 * k)], [n, n, n], S.night > 0.98 ? 0 : L.sun);
    }
// Builds it; gives back its mesh, or null where the model is not there (js/lamap.js laHallInside then lays the plain floor and seats)
function* laStationInside(W, g, at) {
      const K = laStationIn.note; if (!K || !(laStationIn.geo || laStationIn.list.length)) return null;
      const O = LA_ORIGIN, oy = O.y || 0, geo = yield* laStationInShape(at), was = laPictures.on, B = LA_STATION_HALL.bow;
      laPictures.on = true;   // (fetched at once: here every visit begins; the penthouse's own wait until somebody is near)
      const room = W.stationRoom = laBakedRoom(W, { id: 'inside', dir: LA_STATION_IN.dir, day: K.day, night: K.night, round: K.round, tone: LA_STATION_IN.light.tone, look: { day: LA_STATION_IN.light.day, lamps: LA_STATION_IN.light.lamps, night: 1 } /* (its round pictures: north in their middle, and by day the lamps in them: js/labaked.js) */, box: [[at.x0 + O.x, LA_HALL_Y + oy, at.z0 + O.z], [at.x0 + B.cx + B.a + O.x, 17 + oy, at.cz + B.z + B.b + O.z]], eye: [at.x0 + K.eye[0] + O.x, K.eye[1] + oy, at.cz + K.eye[2] + O.z] });
      laPictures.on = was;
      const root = new THREE.Group(), m = new THREE.Mesh(geo, laStationInMat(room)); root.name = 'la-st-inside'; root.userData.laKeep = true; m.name = 'la-st-inside-all'; m.receiveShadow = true; m.castShadow = false; Object.assign(m.userData, { laKeep: true, castLocked: true, sharedGeometry: true }); root.add(m); g.add(root); yield* laDepthFirst(m, 0.06);
      if (typeof fcamLotsPieced === 'function') fcamLotsPieced(root);
      W.ticks.push(() => { laStationInLevel(room, m.material); laStationInHour(room); }); laStationInHour(room); yield; return m;
    }
// A ticket machine's screen: what it sells, as the machine at the real station shows it (its body is baked with the hall: tools/blender/la-station/mezz.py)
let laStationScreenAt = null;
function laStationScreen(g, x, y, z) {
      if (!laStationScreenAt) {
        const c = document.createElement('canvas'); c.width = 384; c.height = 256; const q = c.getContext('2d'), t = (s, x, y, f, k = '#eef3f8') => { q.font = `${f}px Inter, Arial, sans-serif`; q.fillStyle = k; q.fillText(s, x, y); };
        q.fillStyle = '#2f6096'; q.fillRect(0, 0, 384, 256); q.fillStyle = '#1d4473'; q.fillRect(0, 0, 384, 46); t('Tickets', 16, 33, 'bold 26', '#ffffff'); t('LA Station', 268, 31, '18', '#b9cbe0');
        [['Valley', 'one way'], ['Valley', 'day return']].forEach(([a, b], i) => { const x0 = 16 + i * 180; q.fillStyle = '#f0cf8a'; q.fillRect(x0, 64, 168, 104); t(a, x0 + 14, 106, 'bold 30', '#1a1a1a'); t(b, x0 + 14, 140, '22', '#1a1a1a'); });
        q.fillStyle = '#1d4473'; q.fillRect(16, 186, 348, 52); t('Touch a ticket to begin', 74, 219, '22');
        const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; laStationScreenAt = new THREE.MeshBasicMaterial({ map: m });
      }
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), laStationScreenAt); s.position.set(x, y, z - 0.004); s.name = 'la-st-screen'; g.add(s); return s;
    }
