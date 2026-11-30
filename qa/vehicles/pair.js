const fs = require('fs');
module.exports = async (page, h) => {
  const E = JSON.parse(fs.readFileSync(__dirname + '/grade-edit.json', 'utf8'));
  const cams = [[0, 20, 7, 0, 0], [-4, 5, 9, -6, 2], [8, 3.2, 7, -4, 1]];
  await h.ev(E => {
    state.isPracticing = true; trySetHour(12.5); setGraphicsLevel('balanced', true);
    const L = Math.hypot(E.toX - E.x, E.toZ - E.z), dx = (E.toX - E.x) / L, dz = (E.toZ - E.z) / L;
    valleyTrees.filter(t => !t.removed).forEach(t => { const s = (t.x - E.x) * dx + (t.z - E.z) * dz, o = (t.x - E.x) * dz - (t.z - E.z) * dx; if (s > -2 && s < L + 2 && Math.abs(o) < RW_LANE_UNITS / 2 + 2.2) removeValleyTree(t.id, t.x, t.z); });
    const e = { ...E, grade: undefined, stage: 'cleared', prev: null, prog: 1 }; delete e.grade;
    state.worldEdits.push(e); window.__e = e; window.__G = E.grade; rwRender(e);
  }, E);
  const shoot = async tag => { for (let i = 0; i < cams.length; i++) { await h.ev(([c]) => { const e = window.__e, m = { x: (e.x + e.toX) / 2, z: (e.z + e.toZ) / 2 }; state.cameraMode = 'none'; const y = getAnalyticalGroundHeight(m.x + c[3], m.z + c[4]); camera.position.set(m.x + c[0], y + c[1], m.z + c[2]); controls.target.set(m.x + c[3], y, m.z + c[4]); controls.update(); }, [cams[i]]); await h.wait(2500); await h.shot(`${tag}-${i}`); } };
  await shoot('before');
  const r = await h.ev(() => { const e = window.__e, p = rwAlong(e, 0.5), b = getIslandGroundHeight(p.x, p.z); e.grade = window.__G; e.stage = 'graded'; gradeDirty(); gradeRefreshRoad(e); rwRender(e); return [b, getIslandGroundHeight(p.x, p.z)]; });
  console.log('mid height before/after', JSON.stringify(r));
  await shoot('after');
};
