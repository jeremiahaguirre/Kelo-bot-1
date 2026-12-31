// Kelo-bot-1 — js/labaked.js
// Rooms of LA whose light was worked out beforehand (Blender, Cycles with bounces: tools/blender/bake/roombake.py; how: .claude/plans/la-realism.md).
// Their models bring two sets of texture places: the first in metres on the piece, along its grain, for the surface's own scanned picture; the
// second in the room's light pictures, one by day and one with its lamps. Here those pictures take the place of all even light (sky, hemisphere,
// room lamp); the sun with its shadows stays live on top. What is polished mirrors the room itself, from a picture taken in its middle and set
// right for where one stands. The same at every graphics level.

// The pictures of such rooms (scans and light) are fetched when somebody comes near them, not with the town: js/lapenthousebaked.js says when. Until then
// each has one even point in its place: the middle colour of a room, a flat surface
const laPictures = { on: false, waiting: [], left: 0, ready: null };
function laPictureWhenNear(url, take) {
      const go = () => { laPictures.left++; const end = () => { if (!--laPictures.left && laPictures.done) laPictures.done(); }; new THREE.ImageLoader().load(url, img => { const on = () => { take(img); end(); }; if (img.decode) img.decode().then(on, on); else on(); }, undefined, end); };   // (unpacked beside the game, not in the frame that first draws it)
      if (laPictures.on) go(); else laPictures.waiting.push(go);
    }
function laPicturesOn() {
      if (!laPictures.on) { laPictures.on = true; laPictures.ready = new Promise(done => { laPictures.done = done; }); const all = laPictures.waiting.splice(0); if (!all.length) laPictures.done(); for (const go of all) go(); }
      return laPictures.ready;
    }
function laEvenLight() { const t = new THREE.DataTexture(new Uint8Array([200, 196, 188, 255]), 1, 1); t.needsUpdate = true; return t; }
function laOnePoint(r, g, b) { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, 1, 1); return new THREE.CanvasTexture(c).source; }
// R: { id, dir, day, night (how bright 1.0 of each picture is), box: [min, max] world corners of the room, eye: world place of the mirror pictures }
function laBakedRoom(W, R) {
      const tex = n => { const t = new THREE.Texture(); laPictureWhenNear(R.dir + n, img => { t.image = img; t.needsUpdate = true; }); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };   // (soft everywhere: no smaller copies, which would run into each other)
      const V = a => ({ value: new THREE.Vector3(...a) });
      const U = { lbDay: { value: tex(R.id + '-day.webp') }, lbNight: { value: tex(R.id + '-night.webp') }, lbDayK: V([0, 0, 0]), lbNightK: V([0, 0, 0]), lbNow: { value: laEvenLight() }, lbNowK: { value: 1 }, lbMin: V(R.box[0]), lbMax: V(R.box[1]), lbEye: V(R.eye), lbSun: { value: 1 }, lbHim: { value: [0, 1, 2].map(() => new THREE.Vector4(0, -1e4, 0, 1)) }, lbTone: { value: new THREE.Vector3(...(R.tone || [1, 1, 1])) }, lbTint: { value: new THREE.Vector3(1, 1, 1) } };
      const room = { ...R, U, mats: new Map(), env: [null, null], now: -1 };
// (by day the lamps that burn then are in it too, as bright beside the daylight as in the light pictures: a lobby without a window mirrored black)
      const L = R.look || {}, both = L.lamps > 0 ? L.lamps * L.night / L.day : 0, day = laBakedSeen(R.dir + R.id + '-round-day.webp'), night = laBakedSeen(R.dir + R.id + '-round-night.webp'), set = (i, t) => { room.env[i] = t; room.now = -1; };
      Promise.all([day, both ? night : null]).then(([d, n]) => set(0, laBakedRound([[d, R.round[0]], ...(n ? [[n, R.round[1] * both]] : [])], both ? d.w / 4 : 0))); night.then(n => set(1, laBakedRound([[n, R.round[1]]], both ? n.w / 4 : 0)));
      return room;
    }
// The room as seen from its middle all round (twice as wide as high, sqrt of the light): its picture's bytes; and one or two of them, each as bright as said, as light
function laBakedSeen(url) { return new Promise(done => laPictureWhenNear(url, img => { const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); done({ w, h, s: x.getImageData(0, 0, w, h).data }); })); }
// (turn: the penthouse's pictures have north in their middle, three.js looks for east there: a mirror showed the wall beside it)
function laBakedRound(L, turn = 0) {
      const { w, h } = L[0][0], d = new Uint16Array(w * h * 4), F = L.map(([, range]) => Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2 * range)), H = THREE.DataUtils.toHalfFloat, one = H(1), P = L.map(([p]) => p.s);
      const half = L.length < 2 ? Uint16Array.from(F[0], v => H(v)) : null; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const a = ((h - 1 - y) * w + (i + w - turn) % w) * 4, b = (y * w + i) * 4; for (let k = 0; k < 3; k++) d[a + k] = half ? half[P[0][b + k]] : H(F[0][P[0][b + k]] + F[1][P[1][b + k]]); d[a + 3] = one; }
      const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return t;
    }
// (R.tone: [power, middle, colour]: as an eye or a camera's film does it, what is darker than the middle is lifted and what is brighter held back, and it gets used to a coloured light; it costs nothing at the surfaces)
// Day and night mixed into one picture, made anew only when the hour has moved them (each surface then looks up one instead of two at every point)
function laBakedMix(room) {
      const U = room.U, a = U.lbDay.value.image, b = U.lbNight.value.image, d = U.lbDayK.value, n = U.lbNightK.value; if (!a || !b || !a.width || !b.width || typeof renderer === 'undefined' || !renderer) return;
      const key = [d.x, d.y, d.z, n.x, n.y, n.z, U.lbTone.value.z, U.lbTint.value.x, U.lbTint.value.z].map(v => Math.round(v * 40)).join(); if (key === room.mixed) return; room.mixed = key;
      if (!room.mix) {
        const t = room.mix = new THREE.WebGLRenderTarget(a.width, a.height, { depthBuffer: false, generateMipmaps: false }); t.texture.colorSpace = THREE.NoColorSpace; U.lbNow.value = t.texture;
        const m = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'varying vec2 at; uniform sampler2D lbDay; uniform sampler2D lbNight; uniform vec3 lbDayK; uniform vec3 lbNightK; uniform float lbNowK; uniform vec3 lbTone; uniform vec3 lbTint;\nvoid main() { vec3 a = texture2D( lbDay, at ).rgb, b = texture2D( lbNight, at ).rgb, c = a * a * lbDayK + b * b * lbNightK; float l = max( dot( c, vec3( 0.3, 0.6, 0.1 ) ), 1e-4 ); c = mix( vec3( l ), c, lbTone.z ) * lbTint * pow( l / lbTone.y, lbTone.x - 1.0 ); gl_FragColor = vec4( sqrt( c / lbNowK ), 1.0 ); }' });
        room.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); room.quad.frustumCulled = false; room.scene = new THREE.Scene(); room.scene.add(room.quad); room.lens = new THREE.Camera();
      }
      const top = Math.max(d.x + n.x, d.y + n.y, d.z + n.z, 0.01), T = U.lbTone.value; U.lbNowK.value = Math.max(U.lbTint.value.x, 1) * top * Math.max(1e-3, (top / T.y) ** (T.x - 1));
      const was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(room.mix); renderer.render(room.scene, room.lens); renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = auto;
    }
// How much of each picture shines now: day and night 0 to 1 and more, each [r, g, b]; sun: what the glass lets through of the live sun (0: it is not looked up at all)
function laBakedLight(room, day, night, sun = 1) {
      const U = room.U; U.lbSun.value = sun; U.lbDayK.value.set(...day).multiplyScalar(room.day * Math.PI); U.lbNightK.value.set(...night).multiplyScalar(room.night * Math.PI);
      laBakedMix(room); const a = Math.max(...day), b = Math.max(...night), i = b > a ? 1 : 0; if (i === room.now && room.k === (i ? b : a)) return; room.now = i; room.k = i ? b : a;
      if (room.env[i]) for (const m of room.mats.values()) { if (!m.isMeshStandardMaterial) continue; if (m.envMap !== room.env[i]) { m.envMap = room.env[i]; m.needsUpdate = m.userData.lbHad !== true; m.userData.lbHad = true; } m.envMapIntensity = room.k * (m.userData.lbShine ?? 1); }
    }
const LA_BAKED_VERT = '#include <project_vertex>\n\tlbAt = uv1; lbPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;';
const LA_BAKED_HEAD = `varying vec2 lbAt; varying vec3 lbPos; uniform sampler2D lbNow; uniform float lbNowK; uniform vec3 lbMin; uniform vec3 lbMax; uniform vec3 lbEye; uniform float lbSun; uniform vec4 lbHim[ 3 ];
`;
// (the pictures know the flat surface only: weave, pile, grain and joints get their light and dark sides here, as if most light came from above and from the great window)
// (what is mirrored: the ray goes on to the room's wall, and there it is looked up from the picture's middle; dark corners mirror less, and what is mirrored takes on the colour of the light there: one picture from the middle would lay the blue of the sky on all the wood)
const LA_BAKED_MAPS = `{ vec3 a = texture2D( lbNow, lbAt ).rgb; irradiance = a * a * lbNowK; iblIrradiance = vec3( 0.0 );
#ifdef USE_NORMALMAP_TANGENTSPACE
	irradiance *= clamp( 1.0 + LB_WEAVE * dot( normal - nonPerturbedNormal, normalize( viewMatrix[ 1 ].xyz - 0.8 * viewMatrix[ 0 ].xyz ) ), 0.35, 1.7 );
#endif
#ifdef LB_UNDER
	{ float s = 0.0; for ( int i = 0; i < 3; i ++ ) { vec3 d = lbPos - lbHim[ i ].xyz; s += exp( - dot( d, d ) * lbHim[ i ].w ); } irradiance *= 1.0 - min( 0.7 * s, 0.75 ); }
#endif
	}
#ifdef LB_MATT
	irradiance *= 1.05;
#elif defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	{ vec3 r = reflect( - geometryViewDir, geometryNormal ); r = normalize( mix( r, geometryNormal, pow4( material.roughness ) ) ); r = transformDirectionByInverseViewMatrix( r, viewMatrix );
	vec3 t = max( ( lbMax - lbPos ) / ( r + vec3( 1e-6 ) ), ( lbMin - lbPos ) / ( r + vec3( 1e-6 ) ) ); r = lbPos + r * max( 0.0, min( t.x, min( t.y, t.z ) ) ) - lbEye;
	#ifdef LB_MIRROR
	radiance += textureLod( envMap, envMapRotation * normalize( r ), 0.0 ).rgb * envMapIntensity;
	#else
	float lum = dot( irradiance, vec3( 0.3, 0.6, 0.1 ) ), lit = lum * RECIPROCAL_PI; radiance += mix( vec3( 1.0 ), irradiance / max( lum, 1e-3 ), 0.8 ) * textureLod( envMap, envMapRotation * normalize( r ), roughnessToMip( material.roughness ) ).rgb * envMapIntensity * smoothstep( 0.0, 0.22, lit / max( envMapIntensity, 0.02 ) );
	#endif
	}
#endif`;
// A surface out of the scans (tools/blender/bake/scans.py). S: { scan: name of its pictures (<scan>_c.webp colour, <scan>_n.webp: leaning in red and green, roughness in
// blue), wide: metres they fill (or [across, along]), bump, finish } and what a MeshStandardMaterial takes. The same picture is loaded once and shared
const LA_SCANS = new Map();   // (each with its copies in lbCopies, not in userData: that is written out as text whenever a texture is copied, pictures and all: 15 s for the penthouse)
// (cloth, wool and plaster mirror nothing: the plain matt material does, at half the work for each point)
function laMattMat({ roughness, metalness, ...look }) { return new THREE.MeshLambertMaterial({ color: 0xffffff, ...look }); }
function laScanMat(name, S) {
      const { scan, matt, wide = 1, bump = 1, finish = 'painted', shine, blend, rough, tint, weave, under, mirror, ...look } = S, m = matt ? laMattMat(look) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, ...look }); m.name = 'scan:' + name;
      if (scan) {
        const w = Array.isArray(wide) ? wide : [wide, wide], one = (k, sRGB) => {
          const id = `${scan}_${k}`; let img = LA_SCANS.get(id); if (!img) { img = new THREE.Texture(); img.lbCopies = []; LA_SCANS.set(id, img); laPictureWhenNear(`assets/textures/scans/${id}.webp`, got => { img.image = got; for (const t of img.lbCopies) { t.dispose(); t.source = img.source; t.needsUpdate = true; } }); }
          const t = img.clone(); img.lbCopies.push(t); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 8; t.repeat.set(32 / w[0], 32 / w[1]); if (sRGB) keloPictureTexture(t); else t.colorSpace = THREE.NoColorSpace; if (img.image) t.needsUpdate = true; else t.source = k === 'c' ? laOnePoint(200, 190, 175) : laOnePoint(128, 128, 180), t.needsUpdate = true; return t;   // (places come as 16 bits over 32 m each way: tools/blender/penthouse/slim.mjs)
        };
        m.map = one('c', true); m.normalMap = one('n', false); m.normalScale.set(bump, bump);
        m.onBeforeCompile = laScanShader; m.customProgramCacheKey = () => 'scan';
      }
      Object.assign(m.userData, { finish, keepLook: true, laNoShare: true, lookWear: true, lookWeather: 'none (indoors)' });
      return m;
    }
function laScanShader(sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'vec4 lbN = texture2D( normalMap, vNormalMapUv ); float roughnessFactor = roughness * lbN.b;')
        .replace('#include <normal_fragment_maps>', (/roughnessmap_fragment/.test(sh.fragmentShader) ? '' : 'vec4 lbN = texture2D( normalMap, vNormalMapUv );\n') + '{ vec3 n = vec3( lbN.xy * 2.0 - 1.0, 0.0 ); n.z = sqrt( saturate( 1.0 - dot( n.xy, n.xy ) ) ); n.xy *= normalScale; normal = normalize( tbn * n ); }');
    }
// What the sun does not reach has no shadow of its own under him: he darkens the floor and the seat round his feet and hips, softly, as he takes the room's light away
function laBakedHim(room, here) {
      const H = room.U.lbHim.value, B = [keloLeftFoot, keloRightFoot, keloLeftLeg]; if (!here || !B.every(Boolean)) { H.forEach(v => { v.y = -1e4; }); return; }
      B.forEach((b, i) => { const e = b.matrixWorld.elements; H[i].set(e[12], e[13], e[14], i < 2 ? 9 : 1.1); }); const e = keloRightLeg.matrixWorld.elements; H[2].x = (H[2].x + e[12]) / 2; H[2].y = (H[2].y + e[13]) / 2; H[2].z = (H[2].z + e[14]) / 2;
    }
// The live sun, weaker by what the glass keeps out; where it cannot fall (turned away, or it is down) neither its shadow nor its light is worked out
function laBakedSun(begin) {
      const at = begin.indexOf('( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), a = 'getDirectionalLightInfo( directionalLight, directLight );', i = begin.indexOf(a, at), e = begin.indexOf('RE_Direct(', i), z = begin.indexOf(';', e) + 1; if (at < 0 || i < 0 || e < 0) return begin;
      return begin.slice(0, i + a.length) + '\n\t\tif ( lbSun > 0.0 && dot( geometryNormal, directLight.direction ) > 0.0 ) {\n\t\tdirectLight.color *= lbSun;' + begin.slice(i + a.length, z) + '\n\t\t}' + begin.slice(z);
    }
// A material of the room: a scanned or an even surface in the room's own light
function laBakedMat(W, room, what, S) {
      if (room.mats.has(what)) return room.mats.get(what);
      const m = laScanMat(room.id + ':' + what, S), scan = S.scan; m.userData.lbShine = S.shine ?? 1; if (S.matt) m.defines = { ...m.defines, LB_MATT: '' }; if (S.mirror) m.defines = { ...m.defines, LB_MIRROR: '' }; if (S.under) m.defines = { ...m.defines, LB_UNDER: '' }; if (scan) m.defines = { ...m.defines, LB_WEAVE: (S.weave ?? 0.8).toFixed(2) };   // (cloth and plaster: what they mirror is only the light round them)
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, room.U); if (scan) laScanShader(sh);
        sh.vertexShader = 'varying vec2 lbAt; varying vec3 lbPos;\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n' + sh.vertexShader.replace('#include <project_vertex>', LA_BAKED_VERT);
        // (only the sun shines live on it: the room's lamps are in the pictures)
        const begin = laBakedSun(THREE.ShaderChunk.lights_fragment_begin).replace('( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '0').replace('( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', '0');
        sh.fragmentShader = LA_BAKED_HEAD + sh.fragmentShader.replace('#include <lights_fragment_begin>', begin).replace('#include <lights_fragment_maps>', LA_BAKED_MAPS);
      };
      m.customProgramCacheKey = () => 'baked' + (scan ? 1 : 0) + (S.matt ? 'm' : '') + (S.under ? 'u' : '') + (S.mirror ? 's' : '');
      room.mats.set(what, m); room.now = -1; return m;
    }
