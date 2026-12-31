// Kelo-bot-1 — js/lastationin.js
// The inside of LA Station's hall: terrazzo between brass strips, travertine walls, oak and bronze, the ticket counter and the benches, with the light of the
// sky and of the three chandeliers worked out beforehand (tools/blender/la-station/inside.py; how: js/labaked.js). All of it is one mesh with one material:
// its four scanned pictures lie in a stack and each corner says which is its own, so the whole room is one drawing (ten small materials took longer than it does).
// what: [place in the stack or -1, metres its picture fills, colour, roughness (without a picture), metal]; the same as W in inside.py
const LA_STATION_IN = {
  dir: 'assets/models/la-station/', order: ['terrazzo', 'dark', 'travertine', 'oak', 'bronze', 'brass', 'black', 'lamp'],
  look: { terrazzo: [0, 0.75, 0xffffff, 0.3, 0], dark: [1, 0.75, 0xffffff, 0.3, 0], travertine: [2, 2.0, 0xffffff, 0.42, 0], oak: [3, 1.2, 0xffffff, 0.5, 0], bronze: [-1, 1, 0x9a7a52, 0.38, 0.5], brass: [-1, 1, 0xcfa45c, 0.28, 0.55], black: [-1, 1, 0x1d1b1a, 0.5, 0], lamp: [-1, 1, 0xffe2b8, 0.5, 0] },
  // how much of the two light pictures shines: by day (less as the sun goes), the lamps by day and after dark; sun: what the tinted glass lets through; tone: js/labaked.js
  light: { day: 0.72, lamps: 0.12, night: 1.7, sun: 0.55, tone: [0.75, 1.4, 0.95] }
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
      const L = laStationIn.list, n = L.reduce((t, q) => t + q.geo.attributes.position.count, 0), t = L.reduce((s, q) => s + q.geo.index.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 2), B = new Float32Array(n * 2), W_ = new Float32Array(n), I = new Uint32Array(t), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let k = 0, i = 0;
      for (const q of L) {
        const a = q.geo.attributes, m = a.position.count, w = LA_STATION_IN.order.indexOf(q.what); nm.getNormalMatrix(q.m);
        for (let j = 0; j < m; j++) { v.fromBufferAttribute(a.position, j).applyMatrix4(q.m).multiplyScalar(LA_U); P[(k + j) * 3] = v.x + at.x0; P[(k + j) * 3 + 1] = v.y; P[(k + j) * 3 + 2] = v.z + at.cz; v.fromBufferAttribute(a.normal, j).applyMatrix3(nm).normalize().toArray(N, (k + j) * 3); A[(k + j) * 2] = a.uv.getX(j); A[(k + j) * 2 + 1] = a.uv.getY(j); B[(k + j) * 2] = a.uv1.getX(j); B[(k + j) * 2 + 1] = a.uv1.getY(j); W_[k + j] = w; if (j % 9000 === 8999) yield; }
        for (let j = 0; j < q.geo.index.count; j++) I[i++] = k + q.geo.index.getX(j); k += m; q.geo.dispose(); yield;
      }
      const g = new THREE.BufferGeometry(); for (const [name, a, z] of [['position', P, 3], ['normal', N, 3], ['uv', A, 2], ['uv1', B, 2], ['lay', W_, 1]]) g.setAttribute(name, new THREE.BufferAttribute(a, z)); g.setIndex(new THREE.BufferAttribute(I, 1)); laStationIn.list = [];
      // (its loose pieces noted one by one, so that the Follow camera can see through a bench and not the whole room: js/fadelots.js)
      const root = new THREE.Group(); root.add(new THREE.Mesh(g)); if (typeof fcamLotsPieces === 'function') yield* fcamLotsPieces(root);
      return laStationIn.geo = root.children[0].geometry;
    }
// The stack of pictures: one even point each until the file is there
function laStationInStack(k, points) {
      const make = (d, w, h, n) => { const t = new THREE.DataArrayTexture(d, w, h, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (k === 'c') keloPictureTexture(t); else t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
      const u = { value: make(new Uint8Array(points.flat()), 1, 1, points.length) };
      new THREE.ImageLoader().load(`assets/textures/scans/lastation_${k}.webp`, img => {
        const w = img.width, n = points.length, h = img.height / n, c = document.createElement('canvas'); c.width = w; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
        const was = u.value; u.value = make(new Uint8Array(x.getImageData(0, 0, w, img.height).data.buffer), w, h, n); was.dispose();
      });
      return u;
    }
const LA_STATION_IN_MAP = `int stK = int( stLay + 0.5 ); vec4 stL = stLook[ stK ]; float stOn = step( 0.0, stL.w ); vec3 stQ = vec3( stAt / stL.z, max( stL.w, 0.0 ) );
	vec3 stS = texture( stNor, stQ ).rgb; diffuseColor.rgb *= stTint[ stK ] * mix( vec3( 1.0 ), texture( stCol, stQ ).rgb, stOn );`;
const LA_STATION_IN_NORMAL = `{ vec3 a = dFdx( - vViewPosition ), b = dFdy( - vViewPosition ); vec2 s = dFdx( stAt ), t = dFdy( stAt ); vec3 p = cross( b, normal ), q = cross( normal, a ), T = p * s.x + q * t.x, B = p * s.y + q * t.y;
	float d = max( dot( T, T ), dot( B, B ) ); vec2 n = ( stS.xy * 2.0 - 1.0 ) * stOn; if ( d > 0.0 ) normal = normalize( ( T * n.x + B * n.y ) * inversesqrt( d ) + normal * sqrt( max( 0.0, 1.0 - dot( n, n ) ) ) ); }`;
function laStationInMat(room) {
      const S = LA_STATION_IN, lin = h => { const c = new THREE.Color(h).convertSRGBToLinear(); return new THREE.Vector3(c.r, c.g, c.b); }, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.name = 'la-st-inside';
      const U = room.U; Object.assign(U, { stCol: laStationInStack('c', [[210, 200, 186, 255], [74, 68, 64, 255], [216, 201, 177, 255], [165, 130, 86, 255]]), stNor: laStationInStack('n', [[128, 128, 61, 255], [128, 128, 56, 255], [128, 128, 107, 255], [128, 128, 122, 255]]),
        stLook: { value: S.order.map(k => { const q = S.look[k]; return new THREE.Vector4(q[3], q[4], q[1], q[0]); }) }, stTint: { value: S.order.map(k => lin(S.look[k][2])) }, stGlow: { value: 0 } });
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = 'varying vec2 lbAt; varying vec3 lbPos; varying vec2 stAt; varying float stLay; attribute float lay;\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n' + sh.vertexShader.replace('#include <project_vertex>', LA_BAKED_VERT + '\n\tstAt = uv; stLay = lay;');
        const begin = laBakedSun(THREE.ShaderChunk.lights_fragment_begin).replace('( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '0').replace('( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', '0');
        sh.fragmentShader = LA_BAKED_HEAD + 'precision highp sampler2DArray; uniform sampler2DArray stCol; uniform sampler2DArray stNor; uniform vec4 stLook[ 8 ]; uniform vec3 stTint[ 8 ]; uniform float stGlow; varying vec2 stAt; varying float stLay;\n' + sh.fragmentShader
          .replace('#include <map_fragment>', LA_STATION_IN_MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( stL.x, stS.b, stOn );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = stL.y;')
          .replace('#include <normal_fragment_maps>', LA_STATION_IN_NORMAL).replace('#include <emissivemap_fragment>', 'if ( stK == 7 ) totalEmissiveRadiance += vec3( 1.0, 0.72, 0.42 ) * stGlow;')
          .replace('#include <lights_fragment_begin>', begin).replace('#include <lights_fragment_maps>', LA_BAKED_MAPS);
      };
      m.customProgramCacheKey = () => 'la-st-inside'; Object.assign(m.userData, { finish: 'painted', keepLook: true, laNoShare: true, lookWear: true, lookWeather: 'none (indoors)' });
      room.mats.set('all', m); return m;
    }
// The light of the hour: the sky's by day, warm as the sun goes; the chandeliers' as they come on (js/lashops.js laHallLightFrame, the same measure)
function laStationInHour(room) {
      const S = SKY_STATE, L = LA_STATION_IN.light, on = typeof skyDarkness === 'function' ? Math.max(0, Math.min(1, (skyDarkness() - 0.1) / 0.4)) : S.night, n = L.lamps + (L.night - L.lamps) * on, d = L.day * (0.03 + 0.97 * Math.min(1, S.day)) * (1 - 0.95 * S.night), k = S.dusk * (1 - S.night);
      room.U.stGlow.value = 0.25 + 0.75 * on; laBakedLight(room, [d * (1 + 0.1 * k), d * (1 - 0.1 * k), d * (1 - 0.28 * k)], [n, n, n], S.night > 0.98 ? 0 : L.sun);
    }
// Builds it; gives back its mesh, or null where the model is not there (js/lamap.js laHallInside then lays the plain floor and seats)
function* laStationInside(W, g, at) {
      const K = laStationIn.note; if (!K || !(laStationIn.geo || laStationIn.list.length)) return null;
      const O = LA_ORIGIN, oy = O.y || 0, geo = yield* laStationInShape(at), was = laPictures.on, B = LA_STATION_HALL.bow;
      laPictures.on = true;   // (fetched at once: here every visit begins; the penthouse's own wait until somebody is near)
      const room = W.stationRoom = laBakedRoom(W, { id: 'inside', dir: LA_STATION_IN.dir, day: K.day, night: K.night, round: K.round, tone: LA_STATION_IN.light.tone, box: [[at.x0 + O.x, LA_HALL_Y + oy, at.z0 + O.z], [at.x0 + B.cx + B.a + O.x, 17 + oy, at.cz + B.z + B.b + O.z]], eye: [at.x0 + K.eye[0] + O.x, K.eye[1] + oy, at.cz + K.eye[2] + O.z] });
      laPictures.on = was;
      const root = new THREE.Group(), m = new THREE.Mesh(geo, laStationInMat(room)); root.name = 'la-st-inside'; root.userData.laKeep = true; m.name = 'la-st-inside-all'; m.receiveShadow = true; m.castShadow = false; Object.assign(m.userData, { laKeep: true, castLocked: true, sharedGeometry: true }); root.add(m); g.add(root);
      if (typeof fcamLotsPieced === 'function') fcamLotsPieced(root);
      W.ticks.push(() => laStationInHour(room)); laStationInHour(room); yield; return m;
    }
