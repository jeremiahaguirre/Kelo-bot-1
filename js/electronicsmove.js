// Kelo-bot-1 — js/electronicsmove.js
// Loaded after electronics.js. How floor 2's board line comes in, in a new game: each machine asked for by a Post Office
// request, one after the other (the oven has to pass before the Juki stands, the Juki before the DEK, then the side row),
// from the Post Office to the hangar, up on the freight elevator and on machinery skates to its place.
//
// A save WITHOUT state.workshop.line owns the whole line: nothing is asked, nothing is paid (every save made before this).
// NOT SWITCHED ON: nothing sets state.workshop.line yet (lineNewGame is not called), so every game has the line. The trips
// themselves (forklift, skates, tugger) are not written; .claude/handoffs/fix-factory-line2.md has what is left.
//
// Weights: the sources at the head of tools/blender/workshop/smt_line.py and fix-electronics-floor2-plan.md.
// fork: the side the forks go in under (metres along the forks). The truck's own rating (js/forklift.js flRatedKgAt) at half
// of that: oven 0.70 m 1,429 kg, DEK 0.75 m 1,333 kg. The Juki's 1,700 kg is over it either way round (0.75 m 1,333,
// 0.905 m 1,105), so it rolls all the way; the freight elevator's sign says 4,500 kg.
const LINE_MACHINES = {
  reflow: { ask: 'A Heller reflow oven', kg: 1300, fork: 1.40 },
  pnp: { ask: 'A Juki pick-and-place machine', kg: 1700, fork: 1.50, rolls: true },
  paste: { ask: 'A DEK solder paste printer', kg: 800, fork: 1.50 },
  aoi: { ask: 'A Mirtec AOI inspection machine', kg: 160, fork: 1.20 },
  pcbmill: { ask: 'An LPKF PCB milling machine', kg: 95, fork: 0.80 },
  laser: { ask: 'A Trotec laser cutter', kg: 100, fork: 0.765 }
};
const LINE_ORDER = ['reflow', 'pnp', 'paste', 'aoi', 'pcbmill', 'laser'];
const LINE_LIFT_KG = 4500;
// Where a machine has got to, in the save: state.workshop.line[key] = { at: one of these }
const LINE_STEPS = ['want', 'asked', 'post', 'hangar', 'lift', 'up', 'placed'];
// Each one's way on skates from the lift to its place, those before it standing: [x, z, turned (degrees)] of its middle,
// local, moved in a straight line from one to the next while it turns, the last few cm straight in (smtAt). Worked out on a
// 5 cm grid against every bench, wall, column, mast and railing; tests/line-ways.test.js drives them again.
const LINE_WAYS = {
  reflow: [[5.86, 3.93, 0], [5.54, 4.41, 0], [0.5, 4.33, 0], [0.5, -3.51, 0], [5.46, -4.55, 0]],
  pnp: [[5.86, 3.93, 0], [5.38, 4.41, 90], [0.9, 4.41, 90], [0.9, 2.49, 0], [0.98, -3.75, 0], [2.18, -4.87, 0]],
  paste: [[5.86, 3.93, 0], [5.62, 4.41, 0], [-1.34, 4.41, 0], [-1.34, -4.63, 0]],
  aoi: [[5.86, 3.93, 0], [4.9, 4.01, 80], [4.9, 4.01, 90], [-1.98, 4.01, 90], [-1.98, 1.85, 90], [-2.78, -0.87, 90]],
  pcbmill: [[5.86, 3.93, 0], [-2.38, 3.77, 0], [-2.38, 1.93, 0], [-3.1, 0.57, 90]],
  laser: [[5.86, 3.93, 0], [-2.14, 3.77, 0], [-2.14, 2.01, 10], [-2.14, 2.01, 80], [-2.3, 1.85, 90], [-3.1, 1.85, 90]]
};
function lineWay(key) { const a = smtAt(key); return [...LINE_WAYS[key].map(([x, z, d]) => ({ x, z, ry: d * Math.PI / 180 })), { x: a.x, z: a.z, ry: a.ry }]; }

function lineRecord() { const w = state.workshop, l = w && w.line; return l && typeof l === 'object' && !Array.isArray(l) ? l : null; }
// (no record, or a step this version does not know: it stands in its place, never asked for a second time)
function lineStep(key) {
      const l = lineRecord();
      if (!l || !LINE_MACHINES[key]) return 'placed';
      const at = l[key] ? l[key].at : 'want';
      return LINE_STEPS.includes(at) ? at : 'placed';
    }
function linePlaced(key) { return lineStep(key) === 'placed'; }
// The one to see to now: the first in the order that is not in its place, or null
function lineNext() { return LINE_ORDER.find(k => !linePlaced(k)) || null; }
// One step on, never back and never twice: false when it is there already or past it
function lineAdvance(key, to) {
      const l = lineRecord();
      if (!l || !LINE_MACHINES[key] || LINE_STEPS.indexOf(to) <= LINE_STEPS.indexOf(lineStep(key))) return false;
      l[key] = { ...(l[key] || {}), at: to, since: Date.now() };
      savePersistentBrainState();
      return true;
    }
// What a new game starts with (nothing calls this yet)
function lineNewGame() { workshopState().line = {}; }
// The machines a job waits for
const LINE_JOBS = { pcbline: LINE_ORDER, pcbmill: ['pcbmill'], laser: ['laser'] };
function lineMissingFor(job) { return (LINE_JOBS[job] || []).filter(k => !linePlaced(k)); }
