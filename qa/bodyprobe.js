module.exports = async (page, h) => {
  await page.waitForTimeout(4000);
  console.log(await h.ev(() => {
    ['A dump truck', 'An excavator', 'A bulldozer', 'A road grader'].forEach(n => { state.toolInventory.push(n); registerVehicle(n); });
    renderVehicles3D(); parkObsKey = ''; parkObstaclesFrame();
    return JSON.stringify(state.vehicles.filter(v => PARK_HEAVY.has(v.kind)).map(v => { const m = vehicleMeshes[v.id], d = drvSize(v, m), b = parkBody(v, m); return { k: v.kind, at: [v.x, v.z, +(v.rotY||0).toFixed(2)], full: [+d.len.toFixed(2), +d.cx.toFixed(2)], body: [+b.len.toFixed(2), +b.cx.toFixed(2), +b.half.toFixed(2)], clear: b.clear && +b.clear.toFixed(2), bucket: b.bucket && [+b.bucket.lx.toFixed(2), +b.bucket.r.toFixed(2), +b.bucket.low.toFixed(2)] }; })) + ' obs ' + worldObstacles.filter(o => o.parkedMachine).length;
  }));
};
