// Planned airplane flights checked against a full ray test (every mesh except vehicles, Kelo and the far
// terrain), independent of flyTopAt's index
module.exports = async (page, h) => {
  await h.wait(7000);
  console.log(await h.ev(() => {
    const site = { ...workshopAssemblyBay(1), inWorkshop: true }, start = hangarExitFor(site), u = planeRunwayDir(site);
    const all = []; scene.traverse(o => { if (o.isMesh && o.visible && !flyIsMover(o) && !/outerLands|farLands|sky|cloud|water|lake|fog|grass|tuft|flower|shadow|contact|mist|air|smoke|pollen/i.test(o.name || '') && !(o.material && o.material.transparent && o.material.opacity < 0.35)) all.push(o); });
    const rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), out = [];
    for (let i = 0; i < +(window.NPLANS || 3); i++) {
      const p = planeCircuitFor(start, u); let min = Infinity, at = null, n = 0;
      for (let s = 0; s <= p.sEnd; s += 3) {
        const P = planePoseAt(p, s); if (P.alt < 1.5) continue;
        const Q = planePoseAt(p, Math.min(p.sEnd, s + 0.5)), hx = Q.x - P.x, hz = Q.z - P.z, L = Math.hypot(hx, hz) || 1;
        for (const o of [0, p.half, -p.half]) { const x = P.x - hz / L * o, z = P.z + hx / L * o; rc.set(new THREE.Vector3(x, 400, z), down); rc.far = 800; const hit = rc.intersectObjects(all, false).find(q => !flyIsMover(q.object)); const top = Math.max(hit ? hit.point.y : -1e9, getAnalyticalGroundHeight(x, z), WATER_LEVEL), c = P.y - top; n++; if (c < min) { min = c; at = [Math.round(x), Math.round(z), +P.y.toFixed(1), +top.toFixed(1), hit ? (hit.object.name || hit.object.geometry.type) : 'ground']; } }
      }
      out.push({ tour: p.tour.map(t => t.name), len: Math.round(p.sEnd), checks: n, minClearFullRay: +min.toFixed(2), at });
    }
    return JSON.stringify(out);
  }));
};
