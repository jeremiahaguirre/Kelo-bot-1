(async () => { decideNextAction = async () => {}; const V = k => state.vehicles.find(v => v.kind === k), cr = V('crusher'), sp = V('screenplant'), ll = V('lowloader'), out = ['LA ' + laExpansionOn() + ' rig ' + [ll.x, ll.z]];
 for (let i = 0; i < 100 && !vsReady(); i++) await wait(100);
 for (const [v, to, L] of [[cr, { x: -184.04, z: -205 }, [[135,-95],[132,-122],[130,-125],[128,-122],[132,-126],[175,-75],[150,-75]]], [sp, { x: -175, z: -192 }, [[160,-115],[165,-118]]]]) for (const [x, z] of L) {
  const h = [v.x, v.z, v.rotY]; Object.assign(v, { x, z, rotY: Math.PI / 2 }); renderVehicles3D(); await wait(1200); const r = drvSize(v, vehicleMeshes[v.id]).len / 2;
  let bad = 0, ob = new Set(), dr = 0; for (let a = 0; a < 24; a++) for (const k of [0.3, 0.6, 0.85, 1]) { const px = x + Math.cos(a * Math.PI / 12) * r * k, pz = z + Math.sin(a * Math.PI / 12) * r * k; if (drvBadGround(px, pz)) bad++; for (const o of worldObstacles) if (o.parkedMachine !== v.id && !o.drawn && obstacleProbe(o, px, pz).d < 0.3) ob.add((o.prop || o.parkedMachine || o.kind || '?') + '@' + Math.round(o.x) + ',' + Math.round(o.z)); if (llDrawnNear(v, px, pz, 0.6, true)) dr++; }
  let g = []; for (const [a, b] of [[0, -r], [0, 0], [0, r], [-r, 0], [r, 0]]) g.push(+getAnalyticalGroundHeight(x + a, z + b).toFixed(2));
  const t0 = performance.now(), p = await llLoadPlace(v, ll, to), pl = p && (!p.move || Boolean(await drvPlanFor(v, p)));
  out.push(v.kind + ' ' + [x, z] + ' bad ' + bad + ' drawn ' + dr + ' ob ' + [...ob].slice(0, 4).join(' ') + ' ground ' + g + ' place ' + JSON.stringify(p, (k, q) => typeof q === 'number' ? +q.toFixed(1) : q) + ' own way ' + pl + ' ' + Math.round(performance.now() - t0) + ' ms'); Object.assign(v, { x: h[0], z: h[1], rotY: h[2] }); }
 return out.join('\n'); })()
