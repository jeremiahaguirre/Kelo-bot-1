// Where a load W x D metres on the pallet truck gets to: from the pallet yard to each place, and from there home again (planned only, nothing driven).
// NODE_PATH=$(npm root -g) node scripts/item-probes/bring.cjs SITE PORT W D "front|light|pier" (or: all)
const { boot } = require('./boot.cjs');
const [, , ROOT, PORT, W, D, WHERE = 'all'] = process.argv;
(async () => {
  const g = await boot({ root: ROOT, port: +PORT, w: 160, h: 100 });
  const r = await g.page.evaluate(async ({ W, D, WHERE }) => {
    window.renderWorld = () => {}; window.keloNextFrame = async () => {};
    for (let i = 0; i < 100 && !pushTools.pallettruck; i++) await sleep(200);
    const to = { front: [53.5, 4.4], weld: [50.7, -23.1], hangar: [40, -40], store: [8.4, -10.5], pier: [11, 8], light: [-50, 3], boat: [-61, -2], obs: [-28, -27], bridge: [-134, -112] }, out = [];
    const P0 = HEAVY_PALLETS[0], H = { by: 'pallettruck', w: W, d: D, obstacles: [], rec: { ...P0 } }, T = heavyTool(H), at = P => heavyBehind(heavyDock(H, P), T.hold);
    for (const n of WHERE === 'all' ? Object.keys(to) : WHERE.split('|')) {
      Object.assign(H.rec, P0);
      const t = performance.now(), P = await heavyPlaceNear(H, ...to[n]), t1 = performance.now();
      let home = '';
      if (P) { const a = at(P), b = at(P0), gen = pushRoutePlan(T, { x: a.x, z: a.z, h: a.ry }, { x: b.x, z: b.z }, b); let s; do s = gen.next(); while (!s.done); home = s.value ? `home: ${s.value.length} pieces, ${Math.round(s.value.reduce((q, p) => q - Math.min(0, p.d || 0), 0))} u backwards` : 'NO WAY HOME'; }
      out.push(`${n}: ${P ? `${P.x.toFixed(1)}, ${P.z.toFixed(1)}, ${Math.hypot(P.x - to[n][0], P.z - to[n][1]).toFixed(1)} u off` : 'NONE'} (${Math.round(t1 - t)} ms) ${home} (${Math.round(performance.now() - t1)} ms)`);
    }
    return out.join('\n');
  }, { W: +W, D: +D, WHERE });
  console.log(`${W} x ${D}\n${r}\nerrors ${g.errors.length}`); await g.close();
})();
