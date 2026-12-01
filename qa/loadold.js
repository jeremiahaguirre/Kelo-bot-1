module.exports = async (page, h) => {
  await h.wait(3000);
  console.log('loaded old save', JSON.stringify(await h.ev(() => ({ v: state.vehicles.map(v => v.kind), edits: state.worldEdits.map(e => e.id + ':' + (e.grade ? 'graded' : 'nograde')), diary: state.diaryEntries.some(d => /an old save/.test(d.text)), ground: +getAnalyticalGroundHeight(-52, -2).toFixed(3) }))));
  // ride the old-save grader so its cab is built, and check the dials and screen run
  await h.ev(() => { const v = state.vehicles.find(x => x.kind === 'grader'); state.riding = v.id; state.botPos = { x: v.x, z: v.z }; state.targetPos = { ...state.botPos }; state.isPracticing = true; });
  await h.wait(4000);
  console.log('cab', JSON.stringify(await h.ev(() => { const m = vehicleMeshes[state.riding], c = m.userData.cab; return { built: !!c, ctrls: c && c.ctrls.length, dials: c && c.dials.length, screen: !!(c && c.screen), grd: !!m.userData.grd }; })));
};
