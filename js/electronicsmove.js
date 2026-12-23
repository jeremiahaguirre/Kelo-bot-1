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
// Who moves it along that way and from which of its sides (front: its own +z), in turn: the tug with him behind its tiller, or he
// alone with his hands where the tug has no room. [who, side, units off that side's middle, up to where: leg and part of it].
// Worked out against the same boxes, 2 cm to spare, and that he and the tug get from one side to the next round the machine.
const LINE_PUSH = {
  reflow: [['tug', 'back', -0.64, 1.375], ['tug', 'right', -0.8, 2.204], ['tug', 'left', -0.4, 5]],
  pnp: [['tug', 'left', 0, 0.333], ['he', 'left', -1.13, 0.711], ['tug', 'back', 0.88, 3.975], ['tug', 'front', -0.44, 6]],
  paste: [['tug', 'back', -0.66, 1.287], ['tug', 'right', -0.88, 2.212], ['tug', 'front', 0, 4]],
  aoi: [['he', 'right', 0, 2.08], ['tug', 'front', 0, 6]],
  pcbmill: [['tug', 'front', 0, 0.183], ['tug', 'right', 0, 2.511], ['tug', 'front', 0, 4]],
  laser: [['tug', 'front', 0, 0.188], ['tug', 'right', 0, 2.886], ['tug', 'front', 0, 6]]
};
const LINE_SIDES = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
// The tug coupled on, to his back: units across and from the machine out; and he alone at it
const LINE_ROOM = { tug: { w: 0.493 * 1.6, l: 1.41 * 1.6 }, he: { w: 0.5 * 1.6, l: 0.55 * 1.6 } };
// Where the machine is at `s` of its way (whole legs and part of the next), and who is at it there
function lineAt(key, s) {
      const way = lineWay(key), n = way.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(s))), t = Math.max(0, Math.min(1, s - i)), p = way[i], q = way[i + 1];
      return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, ry: p.ry + (q.ry - p.ry) * t };
    }
// The point `out` units off the side he or the tug is on, and the way it looks out from there (local)
function linePushSpot(key, at, push, out) {
      const [, side, off] = push, s = smtSize(key), a = at.ry + LINE_SIDES[side], d = (side === 'front' || side === 'back' ? s.d : s.w) / 2 + out;
      return { x: at.x + Math.sin(a) * d + Math.cos(a) * off, z: at.z + Math.cos(a) * d - Math.sin(a) * off, ry: a };
    }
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

// A machine that is not in yet is not there: not built on floor 2, nothing to walk round, not in the shop visit. (Without a
// record, so in every game up to now, both of these answer as they always did.)
if (typeof workshopMachinesOn === 'function') {
  const baseMachinesOnLine = workshopMachinesOn;
  workshopMachinesOn = function (floor) {
    const list = baseMachinesOnLine(floor);
    return floor === 2 && lineRecord() ? list.filter(d => linePlaced(d.key)) : list;
  };
}
// (whoever asks for its model before that gets none: asked for by name it was built and stood there in the way of the one before it)
if (typeof wsBuildModel === 'function') {
  const baseBuildModelLine = wsBuildModel;
  wsBuildModel = function (def) { return def && LINE_MACHINES[def.key] && lineRecord() && !linePlaced(def.key) ? null : baseBuildModelLine(def); };
}
// And a job that needs it waits for it
if (typeof machineReady === 'function') {
  const baseMachineReadyLine = machineReady;
  machineReady = function (key, job = {}, opts = {}) {
    const missing = lineRecord() ? lineMissingFor(key) : [];
    if (!missing.length) return baseMachineReadyLine(key, job, opts);
    if (!opts.quiet) {
      state.speechBubble = `The ${WORKSHOP_MACHINES[missing[0]].name} isn't in its place on floor 2 yet. That job waits.`;
      renderAllUI();
    }
    return false;
  };
}
