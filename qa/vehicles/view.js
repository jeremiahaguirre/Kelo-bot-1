module.exports = async (page, h) => {
  const cams = JSON.parse(process.env.CAMS || '[[0,22,6]]');
  const info = await h.ev(() => { state.isPracticing = true; trySetHour(12.5); const e = state.worldEdits.find(x => x.grade); { const E = window.__qaClear = window.__qaClear || (r => { const L = Math.hypot(r.toX - r.x, r.toZ - r.z), dx = (r.toX - r.x) / L, dz = (r.toZ - r.z) / L; valleyTrees.filter(t => !t.removed).forEach(t => { const s = (t.x - r.x) * dx + (t.z - r.z) * dz, o = (t.x - r.x) * dz - (t.z - r.z) * dx; if (s > -2 && s < L + 2 && Math.abs(o) < RW_LANE_UNITS / 2 + 2.2) removeValleyTree(t.id, t.x, t.z); }); }); }  if (e) { window.__qaClear({ x: e.x, z: e.z, toX: e.toX, toZ: e.toZ }); setGraphicsLevel('balanced', true); rwRender(e); } return e ? { x: (e.x + e.toX) / 2, z: (e.z + e.toZ) / 2, lvl: graphicsLevel, wm: !!(editMeshes[e.id] && editMeshes[e.id].getObjectByName('windrow')), kids: editMeshes[e.id] ? editMeshes[e.id].children.length : -1 } : null; });
  console.log(JSON.stringify(info));
  if (!info) return;
  for (let i = 0; i < cams.length; i++) {
    const c = cams[i];
    await h.ev(([m, c]) => { state.cameraMode = 'none'; const y = getAnalyticalGroundHeight(m.x + (c[3] || 0), m.z + (c[4] || 0)); camera.position.set(m.x + c[0], y + c[1], m.z + c[2]); controls.target.set(m.x + (c[3] || 0), y, m.z + (c[4] || 0)); controls.update(); }, [info, c]);
    await h.wait(2000); await h.shot((process.env.NAME || 'view') + i);
  }
};
