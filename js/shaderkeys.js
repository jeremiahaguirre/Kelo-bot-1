// Kelo-bot-1 — js/shaderkeys.js
// Loaded after shaderwarm.js. three.js keeps every shader it has made for a material, but only knows which one the material was last drawn with.
// Drawn with another one it works out the whole name of the shader anew (some 150 settings joined into a long word) to find the one it already
// has. That is asked for at every turn: a see-through material with two sides is drawn twice, its back and then its front, and is marked as
// changed before each; one material on single things and on many copies in one turns to and fro; so does the one material all shadows are drawn with.
// 35 names a frame in town, a fifth of all the garbage of a frame. Here what three.js itself wrote down about the material after a draw is kept
// for each way it is drawn, and put back before the next draw of that way. three.js looks it over as always (lamps, sky, fog, cuts, kind of
// thing) and works the name out anew if any of it is not so any more, or if the material was really changed. Same shader, same picture.
// window.KELO_SHADER_KEYS_OFF = true turns it off (for comparisons).

const shaderKeys = { of: new WeakMap(), drawn: null, two: false, version: 0, pass: 0, kept: 0, renderer: null };
// (all three.js writes down about a material but its shaders, its uniforms and its version: WebGLRenderer getProgram, getProgramVariant, updateCommonMaterialProperties)
function shaderKeysCopy(from, to) {
      to.environment = from.environment; to.fog = from.fog; to.envMap = from.envMap; to.envMapRotation = from.envMapRotation;
      to.needsLights = from.needsLights; to.lightsStateVersion = from.lightsStateVersion; to.numLightProbeGrids = from.numLightProbeGrids;
      to.currentProgram = from.currentProgram; to.uniformsList = from.uniformsList; to.outputColorSpace = from.outputColorSpace; to.toneMapping = from.toneMapping;
      to.batching = from.batching; to.batchingColor = from.batchingColor; to.instancing = from.instancing; to.instancingColor = from.instancingColor; to.instancingMorph = from.instancingMorph;
      to.skinning = from.skinning; to.morphTargets = from.morphTargets; to.morphNormals = from.morphNormals; to.morphColors = from.morphColors; to.morphTargetsCount = from.morphTargetsCount;
      to.numClippingPlanes = from.numClippingPlanes; to.numIntersection = from.numIntersection; to.vertexAlphas = from.vertexAlphas; to.vertexTangents = from.vertexTangents;
    }
// The way a thing asks for its shader, as a number (what setProgram compares, and the side)
function shaderKeysWay(material, object, geometry, pass) {
      const a = geometry.attributes, h = geometry.morphAttributes;
      let k = pass;
      if (object.isInstancedMesh) k |= 4 | (object.instanceColor !== null ? 8 : 0) | (object.morphTexture !== null ? 16 : 0);
      else if (object.isBatchedMesh) k |= 32 | (object._colorsTexture !== null ? 64 : 0);
      else if (object.isSkinnedMesh) k |= 128;
      if (material.vertexColors === true && a.color && a.color.itemSize === 4) k |= 256;
      if (a.tangent && (material.normalMap || material.anisotropy > 0)) k |= 512;
      if (h.position || h.normal || h.color) k |= (h.position ? 1024 : 0) | (h.normal ? 2048 : 0) | (h.color ? 4096 : 0) | (h.position || h.normal || h.color).length << 13;
      return k;
    }
// What else is in a shader's name and can be set without saying the material is changed: three.js saw it at once on a material drawn in two passes, so it has to be seen here too
function shaderKeysLook(m) {
      let k = 0;
      if (m.map) k |= 1; if (m.alphaMap) k |= 2; if (m.normalMap) k |= 4; if (m.bumpMap) k |= 8; if (m.emissiveMap) k |= 16; if (m.roughnessMap) k |= 32; if (m.metalnessMap) k |= 64; if (m.aoMap) k |= 128; if (m.lightMap) k |= 256; if (m.displacementMap) k |= 512;
      if (m.alphaTest > 0) k |= 1024; if (m.alphaHash) k |= 2048; if (m.alphaToCoverage) k |= 4096; if (m.flatShading) k |= 8192; if (m.dithering) k |= 16384; if (m.premultipliedAlpha) k |= 32768; if (m.vertexColors) k |= 65536; if (m.fog) k |= 131072; if (m.toneMapped) k |= 262144;
      if (m.isMeshPhysicalMaterial) k |= (m.transmission > 0 ? 524288 : 0) | (m.clearcoat > 0 ? 1048576 : 0) | (m.sheen > 0 ? 2097152 : 0) | (m.iridescence > 0 ? 4194304 : 0) | (m.dispersion > 0 ? 8388608 : 0) | (m.anisotropy > 0 ? 16777216 : 0);
      return k;
    }
const shaderKeysMaps = ['map', 'alphaMap', 'normalMap', 'bumpMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap'];
// (the kind of a picture is in the name too: its colour space, its format, which of the thing's layouts it lies by. Asked only when it is another picture)
function shaderKeysSame(M, m) {
      const look = shaderKeysLook(m), own = m.customProgramCacheKey !== shaderKeys.plainKey ? m.customProgramCacheKey() : m.onBeforeCompile;
      let same = M.look === look && M.own === own && M.defines === m.defines && M.blending === m.blending && M.precision === m.precision && M.normalMapType === m.normalMapType;
      for (let i = 0; i < shaderKeysMaps.length; i++) { const t = m[shaderKeysMaps[i]] || null; if (M.maps[i] !== t) { M.maps[i] = t; same = false; } }
      if (!same) { M.look = look; M.own = own; M.defines = m.defines; M.blending = m.blending; M.precision = m.precision; M.normalMapType = m.normalMapType; }
      return same;
    }
function shaderKeysOn(r) {
      if (!r || shaderKeys.renderer === r || typeof r.renderBufferDirect !== 'function' || typeof THREE === 'undefined' || !THREE.Material || !r.properties) return false;
      const S = shaderKeys, draw = r.renderBufferDirect, proto = THREE.Material.prototype;
      S.renderer = r; S.plainKey = proto.customProgramCacheKey;
      if (!proto.keloSeen) {   // (three.js calls it right before it draws, while the material still has both its sides)
        proto.keloSeen = true;
        proto.onBeforeRender = function () { S.drawn = this; S.two = this.transparent === true && this.side === THREE.DoubleSide && this.forceSinglePass === false; S.version = this.version; S.pass = 0; };
      }
      r.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
        const two = S.two && S.drawn === material;
        if (window.KELO_SHADER_KEYS_OFF || material.isNodeMaterial) { const m = S.of.get(material); if (m) m.ways = null; draw(camera, scene, geometry, material, object, group); return; }
        const pass = two ? ++S.pass : 0, way = shaderKeysWay(material, object, geometry, pass);
        let M = S.of.get(material);
        if (!M) S.of.set(material, M = { way, version: material.version, ways: null, maps: [] });
        // Really changed since its last draw? (three.js's own marks, one before each pass, are none)
        if (pass < 2 && (two ? S.version : material.version) !== M.version) { M.version = two ? S.version : material.version; if (M.ways) M.ways.clear(); }
        if (pass === 1 && !shaderKeysSame(M, material) && M.ways) M.ways.clear();
        if (!M.ways) { if (M.way === way && !two) { draw(camera, scene, geometry, material, object, group); return; } M.ways = new Map(); }
        const P = r.properties.get(material), K = M.ways.get(way);
        // (put back only on the same footing: the same uniforms, wired to the same lamps)
        if (K && K.of === P && K.uniforms === P.uniforms && (!K.at.needsLights || K.at.lightsStateVersion === P.lightsStateVersion)) { if (M.way !== way || two) shaderKeysCopy(K.at, P); P.__version = material.version; S.kept++; }
        M.way = way;
        draw(camera, scene, geometry, material, object, group);
        const L = K || { of: null, uniforms: null, at: {} };
        L.of = P; L.uniforms = P.uniforms; shaderKeysCopy(P, L.at); if (!K) M.ways.set(way, L);
        if (pass === 2) { M.version = material.version; S.two = false; }
      };
      return true;
    }
// What three.js sent last for each number of a shader it keeps in a plain list. One list among them holds a yes or no, and from then on the browser keeps every number of
// every such list as a thing of its own: each lamp's place, in every shader, every frame, 170 kB of them. In a row made for numbers they are no garbage. Compared and sent as
// before (not single numbers: three.js may be handed "nothing" there, and says so by its empty list).
const UNIFORM_ROWS = { 0x8b50: 2, 0x8b51: 3, 0x8b52: 4, 0x8b5a: 4, 0x8b5b: 9, 0x8b5c: 16 };   // (WebGL's names for vec2 to vec4 and mat2 to mat4)
function uniformRows(list) {
      for (const u of list) {
        if (u.seq) uniformRows(u.seq);
        else if (Array.isArray(u.cache) && u.size === undefined && UNIFORM_ROWS[u.type]) { const row = new Float64Array(UNIFORM_ROWS[u.type]).fill(NaN); for (let i = 0; i < u.cache.length; i++) row[i] = u.cache[i]; u.cache = row; }
      }
    }
// (a new shader's list is only made when it is first asked for, and asking early would wait for its link: done as three.js itself asks)
function uniformRowsFrame() {
      if (window.KELO_SHADER_KEYS_OFF) return;
      for (const p of (renderer.info && renderer.info.programs) || []) {
        if (p.keloRows || typeof p.getUniforms !== 'function') continue;
        p.keloRows = true;
        const ask = p.getUniforms;
        p.getUniforms = function () { const U = ask.call(p); p.getUniforms = ask; if (U && U.seq) uniformRows(U.seq); return U; };
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => { if (shaderKeys.renderer !== renderer) shaderKeysOn(renderer); uniformRowsFrame(); });
