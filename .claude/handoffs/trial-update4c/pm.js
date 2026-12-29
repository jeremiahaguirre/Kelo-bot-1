// the jobs counted by the metre that the list has not: the pasture's fence, the orchard, from bare
const F = f => `(async () => { const X = farm2State(); ${f} })()`;
module.exports = {
 'probe:pasture': { prep: 'farm', run: F("X.pasture.fenced = 0; X.herd = []; farm2Refresh3D(true); let r; for (let i = 0; i < 9 && X.pasture.fenced < 1; i++) { r = await farm2Locked(() => farm2FencePasture()); await wait(500); } return r === true ? 'true' : JSON.stringify([r, X.pasture.fenced]);") },
 'probe:orchard': { prep: 'farm', day: 290, run: F("Object.assign(X.orchard, { planted: { apple: 0, cherry: 0 }, trellisRows: 0 }); farm2Refresh3D(true); const r = await farm2Locked(() => farm2PlantOrchard()); return r === true ? 'true' : JSON.stringify([r, X.orchard.planted]);") } };
