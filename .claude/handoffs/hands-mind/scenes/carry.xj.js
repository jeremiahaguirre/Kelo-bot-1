// What he carries, against his own body: taken up from the ground, held, walked with, laid down, each thing by its name:
// XJ=<this file> node scripts/all-jobs.cjs --site _site --tools 1 --group 1 --jobs 2 --cap 300 --cap2 300 --out <dir>; node scripts/tool-table.cjs <dir> --all
const run = L => ({ run: `(async () => { const L = ${JSON.stringify(L)}; state.isPracticing = true; let n = 0; try { for (const q of L) { const at = [100, -22], card = s => { state.moodTitle = q + ': ' + s; };
  __put(at[0], at[1]); await wait(400); card('taking it'); const o = buildItemModel3D(q, { label: false }); for (let i = 0; i < 40 && o.userData.realModelPending; i++) await wait(100); setCarriedObject(o, 0, {}); await keloHandoffSettled(); await wait(600); card('standing'); await wait(2000);
  card('walking'); await walkThere({ x: at[0] + 7, z: at[1] + 1 }, 'over there'); await walkThere({ x: at[0] + 1, z: at[1] + 1 }, 'back'); card('laying it down'); setCarriedObject(null); await keloHandoffSettled(); await wait(2200); n++; } } finally { state.isPracticing = false; } return 'true ' + n; })()` });
module.exports = { 'ca:1 wood': run(['Pine planks', 'A stack of maple lumber', 'A cedar board', 'A sheet of plywood', 'A stack of firewood logs', 'A sheet of acrylic', 'An aluminum bar', 'A steel pipe']),
  'ca:2 long': run(['A pair of skis', 'A surfboard', 'A fishing rod', 'A wooden ladder', 'A rolled rug', 'A canoe paddle', 'A curtain rod', 'A floor lamp', 'A cello']),
  'ca:3 wide': run(['An easel', 'A stretched canvas', 'A guitar', 'A bicycle wheel', 'A handmade oak bench', 'A folding chair', 'A big mirror', 'A solar panel', 'A keyboard piano']),
  'ca:4 tools': run(['A shovel', 'A snow shovel', 'A rake', 'An axe', 'A pickaxe', 'A broom', 'A sledgehammer', 'A hoe', 'A pitchfork']) };
