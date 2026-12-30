// (put before a scene for --do of play-check, after .claude/handoffs/la-check/lib.js) LA drawn part by part (js/homeaway.js laRest) while he lives a day there. play-check draws its pictures only;
// this lets every frame of the game's clock go through laRest and three.js's round of places as in play, only the drawing itself left out, and then asks, worked out apart from it all:
//   TOUCH: is anything in a part that is left out in the picture, or in the sun's box? (its own box where it truly stands now)     STALE: does anything that is drawn stand elsewhere than its numbers say?
// every third frame, and every 20 s, and when a building comes in, the whole list sent to be drawn with laRest and without (LIST). REST_MUST = 1: the check breaks something itself and has to see it.
// REST { n: frames asked, asked: things of parts left out, touch, stale, lists, other, came: parts that came into the picture by kind }: in the notes at the end of every game minute it changed badly, and window.__rest
const REST = window.__rest = { n: 0, out: 0, asked: 0, touch: 0, stale: 0, drawn: 0, lists: 0, other: 0, self: 0, came: {}, max: 0, ms: 0, seen: new Map(), firsts: [] };
{
  const G0 = renderer.getContext(), quiet = { on: false }; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const f = G0[m]; G0[m] = function (...a) { if (!quiet.on) return f.apply(this, a); }; }
  { const x = G0.getExtension('WEBGL_multi_draw'); if (x) for (const m of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) { const f = x[m]; try { Object.defineProperty(x, m, { value: function (...a) { if (!quiet.on) return f.apply(x, a); }, configurable: true }); } catch (e) { N('ERR multi', e); } } }
  const STOP = { stop: true }, drawn0 = renderWorld, inLa = () => typeof laWorld !== 'undefined' && laWorld && laWorld.group && laWorld.group.parent && homeAwayNow(scene, camera);
  const eye = new THREE.Frustum(), sun = new THREE.Frustum(), M = new THREE.Matrix4(), T = [], box = new THREE.Box3(), loc = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3();
  for (let i = 0; i < 40; i++) T.push(new THREE.Matrix4());
  const cut = (f, c) => f.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth);
  const path = o => { const t = []; for (let q = o; q && q !== laWorld.group; q = q.parent) t.push(q.name || q.type); return t.slice(-4).reverse().join('/'); };
  const say = (k, o, extra) => { const key = k + path(o), n = REST.seen.get(key) || 0; REST.seen.set(key, n + 1); if (n < 3) N(k, path(o), extra, '| lens', camera.position.toArray().map(x => x.toFixed(1)).join(','), '| turn', laRest.n); };
  // goes down a part with the places worked out here: f(thing, its true matrix)
  const down = (o, up, d, f) => { if (!o.visible) return; const m = T[d]; if (o.matrixAutoUpdate) m.multiplyMatrices(up, loc.compose(o.position, o.quaternion, o.scale)); else m.multiplyMatrices(up, o.matrix); f(o, m); for (const c of o.children) if (d < 38) down(c, m, d + 1, f); };
  const far = (a, b) => { const x = a.elements, y = b.elements; let h = 0; for (let i = 0; i < 16; i++) h = Math.max(h, Math.abs(x[i] - y[i])); return h; };
  const ask = () => {
    const t0 = window.__clock.real(), shade = renderer.shadowMap.enabled && sunLight.castShadow; cut(eye, camera); if (shade) cut(sun, sunLight.shadow.camera); const G = laWorld.group, in0 = REST.in || new Set(), now = new Set(); REST.n++;
    for (const o of G.children) {
      if (laRest.out.has(o)) { REST.out++; let bones = null; down(o, G.matrixWorld, 0, (q, m) => {
        if (q.isBone) { v.setFromMatrixPosition(m); (bones || (bones = new THREE.Box3())).expandByPoint(v); return; } if (!q.isMesh || q.isSkinnedMesh) return; REST.asked++;
        if (q.isInstancedMesh) { if (!q.boundingBox) q.computeBoundingBox(); box.copy(q.boundingBox); } else { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); box.copy(q.geometry.boundingBox); } if (box.isEmpty()) return; box.applyMatrix4(m);
        const e = eye.intersectsBox(box), s = shade && q.castShadow && sun.intersectsBox(box); if (e || s) { REST.touch++; say('TOUCH ' + (e ? 'picture ' : 'shadow '), q, box.getCenter(one).toArray().map(x => x.toFixed(1)).join(',')); } });
        if (bones) { REST.asked++; bones.expandByScalar(0.25); if (eye.intersectsBox(bones) || shade && sun.intersectsBox(bones)) { REST.touch++; say('TOUCH somebody ', o, bones.getCenter(one).toArray().map(x => x.toFixed(1)).join(',')); } }
      } else { now.add(o); const kind = (o.name || 'somebody or a car').replace(/-\d+$/, ''); if (REST.in && !in0.has(o)) { REST.came[kind] = (REST.came[kind] || 0) + 1; if (o.name) REST.want = true; }
        if (laRest.of.get(o) && !laRest.of.get(o).no) down(o, G.matrixWorld, 0, (q, m) => { if (!q.isMesh && !q.isBone) return; REST.drawn++; if (q.matrixWorldAutoUpdate === false) return; const h = far(q.matrixWorld, m); if (h > 0.004) { REST.stale++; REST.max = Math.max(REST.max, h); say('STALE ', q, h.toFixed(3)); } }); }
    }
    REST.in = now; REST.ms += window.__clock.real() - t0;
  };
  const P = renderer.renderBufferDirect; let list = null; const num = m => { let h = 0; const a = m.elements; for (let i = 0; i < 16; i++) h = (h * 31 + Math.round(a[i] * 1e4)) | 0; return h; };
  renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { if (list) list.push([cam.isOrthographicCamera ? 's' : 'p', o.id, mat.id, num(o.matrixWorld), geo.drawRange.start, geo.drawRange.count, o.isInstancedMesh ? o.count : o.isBatchedMesh ? o._multiDrawCount : ''].join(' ')); return P.apply(this, arguments); };
  const shot = off => { const was = window.KELO_LA_REST_OFF; window.KELO_LA_REST_OFF = off; quiet.on = true; list = []; if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; try { (postComposer ? postComposer.render() : renderer.render(scene, camera)); return new Set(list); } finally { list = null; quiet.on = false; window.KELO_LA_REST_OFF = was; } };
  const less = (a, b) => [...a].filter(x => !b.has(x));
  // (three.js goes by a ball round each thing, which reaches into the picture where the thing itself does not: so of what is missing only what TOUCH would count)
  const lists = () => { const a = shot(false), b = shot(true), c = shot(true); REST.lists++; REST.self += less(b, c).length + less(c, b).length; const own = new Set([...less(b, c), ...less(c, b)].map(x => x.split(' ')[1])); scene.traverse(q => { if (q.name === 'twinBatch') own.add(String(q.id)); });   /* (the copies of js/twins.js: how many there are is asked thing by thing, TOUCH) */ for (const x of less(a, b)) { const o = scene.getObjectById(+x.split(' ')[1]); if (own.has(x.split(' ')[1]) || !o) continue; REST.other++; say('LIST only with it ', o, x); }
    for (const x of less(b, a)) { const [k, id] = x.split(' '), o = scene.getObjectById(+id); if (own.has(id) || !o || o.isSkinnedMesh) continue; if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); box.copy(o.boundingBox); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox); } box.applyMatrix4(o.matrixWorld); if ((k === 'p' ? eye : sun).intersectsBox(box)) { REST.other++; say('LIST missing ', o, x); } } };
  let f = 0, lastList = 0; renderWorld = () => {
    if (window.__pic || !inLa()) return drawn0(); f++; renderer.info.render.frame++;
    const was = scene.onBeforeRender; scene.onBeforeRender = () => { throw STOP; }; try { renderer.render(scene, camera); } catch (e) { if (e !== STOP) throw e; } finally { scene.onBeforeRender = was; }
    if (f % 3 === 0) ask(); const t = window.__clock.now; if (f % 3 === 0 && (t - lastList > 20000 || REST.want && t - lastList > 1500)) { REST.want = false; lastList = t; lists(); }
  };
  if (typeof REST_MUST !== 'undefined') setInterval(() => { if (!laRest.out.size || !inLa()) return; const a = REST.touch, b = REST.stale; REST.must = REST.must || [0, 0, 0, 0]; const k = laWorld.group.children.find(q => !laRest.out.has(q) && laRest.of.get(q) && !laRest.of.get(q).no && q.children.length && REST.in && REST.in.has(q)); if (!k) return; let m = null; k.traverseVisible(q => { if (!m && q.isMesh && !q.isSkinnedMesh) m = q; }); if (!m) return;
    REST.must[0]++; m.matrixWorld.elements[12] += 0.5; ask(); if (REST.stale > b) REST.must[1]++; m.matrixWorld.elements[12] -= 0.5; REST.must[2]++; const S = new Set(laRest.out); for (const q of laWorld.group.children) if (laRest.of.get(q) && !laRest.of.get(q).no) laRest.out.add(q); ask(); if (REST.touch > a) REST.must[3]++; laRest.out.clear(); S.forEach(q => laRest.out.add(q)); }, 30000);
  let last = ''; setInterval(() => { const s = `frames ${REST.n} parts left out ${(REST.out / Math.max(1, REST.n)).toFixed(0)} of ${laWorld ? laWorld.group.children.length : 0}, asked ${REST.asked} TOUCH ${REST.touch}, drawn ${REST.drawn} STALE ${REST.stale} (most ${REST.max.toFixed(2)}), lists ${REST.lists} OTHER ${REST.other} self ${REST.self}, must ${REST.must || '-'}, came ${JSON.stringify(REST.came)}, ${(REST.ms / 1000).toFixed(0)} s`; if (REST.n && s !== last) N('REST', s); last = s; }, 300000);
}
