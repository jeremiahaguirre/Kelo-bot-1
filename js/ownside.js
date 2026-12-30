// His own side of a machine (BUG-666): a cab has its steps and the door he works on one side only. With no room there he got in and out on
// the other side, where it has none: his trunk went 14 to 27 cm through frame, tyres and tank at 19 of the 20 cabs. Now, with his own side
// shut: a place a little along it from where he still reaches his steps; else, about to get out, he rolls on or back until it is free.
const OWN_SIDE = { near: 1.2, roll: 6, far: 10, step: 0.4, speed: 1.1, acc: 0.9 };   // units: how far along he still goes to his steps; how far he rolls; units a second (and a second)
// Which side his steps or his door are on, across the machine (1 its +z side, -1 the other; 0: none, or he swings a leg over it: either side will do)
function ownSideOf(v) {
      const m = v && vehicleMeshes[v.id], T = m && vehicleTypeFor(v.name), C = T && T.mode === 'land' && typeof keloCabOf === 'function' ? keloCabOf(m) : null;
      if (!C || C.straddle || C.basket || STEP_OVER[T.kind] || !(C.steps.length || keloDoorOf(m))) return 0;
      return C.steps.length ? C.side : -1;
    }
const ownSideAt = (v, x, z) => { const a = v.rotY || 0; return { x: v.x + Math.cos(a) * x + Math.sin(a) * z, z: v.z - Math.sin(a) * x + Math.cos(a) * z }; };
function ownSideAcross(v, p) { const a = v.rotY || 0; return Math.sin(a) * (p.x - v.x) + Math.cos(a) * (p.z - v.z); }
// The places on his own side to get on and off from, in the machine's frame, the best first, and the foot of his steps (what lies between has to be free too)
function ownSidePlaces(v, own) {
      const m = vehicleMeshes[v.id], d = drvSize(v, m), seat = m.userData.seat || { x: 0, z: 0 }, x = m.userData.boardX === undefined ? seat.x : m.userData.boardX;
      const z = own * Math.max(d.half + 0.9, own * seat.z + 1.9), out = [], K = keloDoorOf(m);
      if (K && !K.perch) {
        // (where he stands to take the handle, as the machine stands now)
        const q = keloDoorStand(m, K.way[0][1], K.way[0][2], new THREE.Vector3()), a = m.rotation.y, dx = q.x - m.position.x, dz = q.z - m.position.z, at = { x: Math.cos(a) * dx - Math.sin(a) * dz, z: Math.sin(a) * dx + Math.cos(a) * dz };
        if (Math.hypot(at.x - x, at.z - z) < 1.5 * 1.6) out.push(Object.assign(at, { hand: true }));
      }
      out.push({ x, z });
      const near = [];
      for (let i = -4; i <= 4; i++) for (const o of [0, -0.25, 0.3]) if (i || o) near.push({ x: x + i * OWN_SIDE.near / 4, z: z + own * o, d: Math.hypot(i * OWN_SIDE.near / 4, o) });
      return { out, near: near.sort((p, q) => p.d - q.d), foot: { x, z: own * Math.min(own * z, d.half + 0.35) } };
    }
// (what is drawn there and in no list of buildings, js/solid.js, holds his walk as well: rolled clear beside the fuel depot he could not get back in)
const ownSideDrawn = p => worldObstacles.some(o => o.drawn && obstacleProbe(o, p.x, p.z).d < KELO_RADIUS);
function ownSideFree(v, P, q) {
      const a = ownSideAt(v, q.x, q.z); if (ownSideDrawn(a)) return false; if (q.hand) return !boardingSpotInside(a);   // (from there the door's own way leads him)
      const b = ownSideAt(v, P.foot.x, P.foot.z);
      for (const k of [0, 0.35]) if (boardingSpotInside({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k })) return false;
      return true;
    }
// Can he get out there as he should? With a door he works by hand only from where he stands to work it (further along it opened and shut by
// itself, 20 cm through his legs); else from any place he reaches his steps from
function ownSideGood(v, P) {
      const K = P.out[0].hand && P.out[0]; if (K) return ownSideFree(v, P, K);
      return P.out.some(q => ownSideFree(v, P, q)) || P.near.some(q => ownSideFree(v, P, q));
    }
// Is p, where he is to get on or off v, on the side without his steps?
function ownSideWrong(v, p) {
      const own = ownSideOf(v); return own && p && ownSideAcross(v, p) * own < 0 ? own : 0;
    }
let ownSideKept = {};
{
  const ownBaseSpot = boardingSpot;
  boardingSpot = function (v) {
      const p = ownBaseSpot(v), own = ownSideWrong(v, p); if (!own) return p;
      // (asked for every frame he walks up to it)
      const key = [v.id, v.x, v.z, v.rotY || 0, state.riding].join(), W = worldObstacles; if (ownSideKept.key === key && ownSideKept.of === W && ownSideKept.n === W.length) return ownSideKept.p ? { ...ownSideKept.p } : p;
      const P = ownSidePlaces(v, own), q = [...P.out, ...P.near].find(s => ownSideFree(v, P, s)); ownSideKept = { key, of: W, n: W.length, p: q ? ownSideAt(v, q.x, q.z) : null }; return q ? { ...ownSideKept.p } : p;
    };
}
// About to get out where his own side is shut: he rolls straight on or back, the shortest way that frees it, over ground the machine has room
// on. Nothing when it is free already, or no way is (then he gets out as he can). True when it rolled
async function ownSideRoll(v, fits = null) {   // (fits: another question than his own side, asked of every place it could roll to, js/findaway.js)
      if (!v || state.riding !== v.id || typeof manPoseHits !== 'function' || !vehFramesRunning()) return false;
      const m = vehicleMeshes[v.id], here = { ...v, x: state.botPos.x, z: state.botPos.z, rotY: state.botRotY - Math.PI / 2 }, own = m && ownSideOf(here), P = own && ownSidePlaces(here, own); if (!fits && (!own || ownSideGood(here, P))) return false;
      const me = drvSize(v, m), h = state.botRotY, fx = Math.sin(h), fz = Math.cos(h), at = d => ({ ...here, x: here.x + fx * d, z: here.z + fz * d });
      // (the planner's squares are 0.7 u: what stands beside him lay in one with the machine's own side. The ground, the town and what is drawn by
      // those, what is in the lists by its own outline)
      const grid = manHardGrid(here, here, me), hard = Uint8Array.from(drvTerrain()), others = drvOtherVehicles(me), fp = manFootprint(me); hard.near = grid.near; hard.need = grid.need;
      const listed = worldObstacles.filter(o => (o.hw !== undefined || o.r > 0) && !o.parkedMachine && Math.hypot(o.x - here.x, o.z - here.z) < me.len + (fits ? OWN_SIDE.far : OWN_SIDE.roll) + Math.hypot(o.hw || o.r, o.hd || 0));
      // (one it stands against already: no nearer. Another machine too: hemmed in by four, nose to side, it could not even roll away from the one before it)
      const was = new Map(); let first = true; const hits = d => { const q = at(d); let n = manPoseHits(q.x, q.z, h, me, hard, [], fp); for (const [a, b] of fp) if (inTownNoVehicles(q.x + fx * a + fz * b, q.z + fz * a - fx * b, 0)) n++;
        // (its whole side against each of them: between two points of it a bollard was not seen)
        const body = { x: q.x + fx * (me.cx || 0), z: q.z + fz * (me.cx || 0), ux: fx, uz: fz, hl: me.len / 2, hw: me.half }; for (const o of [...listed, ...others]) { const car = o.v !== undefined, r = (car ? o.a : o.rot) || 0, d = vsInto(body, { x: o.x, z: o.z, ux: Math.cos(r), uz: -Math.sin(r), hl: car ? o.hl : o.hw || o.r, hw: car ? o.hw : o.hd || o.r }, car ? MAN_VEH_PAD : 0.05); if (d > (was.get(o) || 0) + 0.02) n += 1000; if (first) was.set(o, d); } return n; }, h0 = hits(0) % 1000; first = false;
      // (with something behind it only on: straight back it would fold)
      const towed = me.artic || (typeof vsTogether === 'function' && vsTogether(v.id).length > 1) || (typeof farmToolOn === 'function' && farmToolOn(v.id)), ways = [], open = { 1: true, '-1': !towed };
      for (let r = OWN_SIDE.step; r <= (fits ? OWN_SIDE.far : OWN_SIDE.roll) + 1e-6; r += OWN_SIDE.step) for (const s of [1, -1]) {
        if (!open[s]) continue; if (hits(s * r) > h0) { open[s] = false; continue; }
        if (!ways.some(d => d * s > 0) && (fits ? fits(at(s * r)) : (P.out[0].hand ? P.out.slice(0, 1) : P.out).some(q => ownSideFree(at(s * r), P, q)))) ways.push(s * r);
      }
      for (const d of ways) {
        // (off and to a stand gently)
        const L = Math.abs(d), top = Math.min(OWN_SIDE.speed, Math.sqrt(L * OWN_SIDE.acc)), ta = top / OWN_SIDE.acc, all = 2 * ta + (L - top * ta) / top;
        const gone = t => (t < ta ? OWN_SIDE.acc * t * t / 2 : t > all - ta ? L - OWN_SIDE.acc * (all - t) * (all - t) / 2 : top * (t - ta / 2));
        if (typeof drvNote === 'function') drvNote('own-side', { roll: +d.toFixed(1) });
        const ok = await tripReverse(v, null, 1, [], { ms: all * 1000, at: p => { const g = Math.sign(d) * gone(p * all); return { x: here.x + fx * g, z: here.z + fz * g, h }; } });
        if (typeof currentPathKey !== 'undefined') currentPathKey = '';
        if (ok || state.riding !== v.id) return true;
        break;
      }
      return false;
    }
if (typeof farmUnboard === 'function') { const ownBase = farmUnboard; farmUnboard = async function (v) { await ownSideRoll(v); return ownBase(v); }; }
if (typeof wnPark === 'function') { const ownBase = wnPark; wnPark = async function (v) { await ownSideRoll(v); return ownBase(v); }; }
if (typeof gradeGetOff === 'function') { const ownBase = gradeGetOff; gradeGetOff = async function (v) { await ownSideRoll(v); return ownBase(v); }; }

// --- A parked vehicle that shuts him in ------------------------------------------------------------------
// (the pickup against the corner of the house: he was let out through the house and the pickup.) First: he never leaves one so. About to get out he asks
// whether there is a way on from where he will stand; if not it rolls on or back a little, as for his own side (js/ownside.js). And if one shuts him in all
// the same (an old save, something put down later) he gets in, if he can reach its door, moves it a few metres and goes on with what he was doing
const WAY_MOVE = { ROOM: 0.32, FAR: 24, CELL: 0.3, MOST: 9000, NEAR: 16, GO_MS: 20000 };   // (ROOM: he opens a gap the planner takes him through, not one his body just fits: he rolled the pickup 0.4 u and stood shut in as before. FAR: past the far wall of his house; its front door is no way on)
// Open ground on foot from spot p, with v standing at q ({ x, z, rotY }; null: with v gone)? The ground is gone over outward, the farthest square first:
// in the open that is a line of them, in a pocket no more than the pocket
function wayOpenFrom(p, v, q, room = 0.03) {   // (room: how much more than his body is thick)
      const m = vehicleMeshes[v.id]; if (!m || typeof solidAround !== 'function' || solid.pass < 2) return true;
      const W = WAY_MOVE, y = keloFloorAt(p.x, p.z), R = SOLID.R + room, T = 4, tiles = new Map(), mine = o => { for (; o; o = o.parent) if (o === m) return true; return false; };
      const near = (x, z) => { const i = Math.floor(x / T), j = Math.floor(z / T), k = i + ',' + j; let l = tiles.get(k); if (!l) tiles.set(k, l = solidAround((i + 0.5) * T, (j + 0.5) * T, y, T / 2 + R + 0.1).filter(r => !solidDoor(r.o) && !mine(r.o))); return l; };
      const box = q ? vsPlace(vsBoxes(v.id, m).out.filter(b => b.y0 < SOLID.TOP && b.y1 > SOLID.FOOT), q.x, 0, q.z, q.rotY || 0) : [];
      const free = (x, z, room) => !box.some(b => { const dx = x - b.x, dz = z - b.z; return Math.hypot(Math.max(0, Math.abs(dx * b.ux + dz * b.uz) - b.hl), Math.max(0, Math.abs(-dx * b.uz + dz * b.ux) - b.hw)) < room; }) && solidRoom(near(x, z), x, z, y, R).d >= room && !solidWithin(near(x, z), x, z, y);
      const seen = new Set(['0,0']), rings = [[[0, 0]]]; let top = 0;
      for (let n = 0; n < W.MOST; n++) {
        while (top >= 0 && !(rings[top] && rings[top].length)) top--; if (top < 0) return false;
        const [i, j] = rings[top].pop();
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const I = i + a, J = j + b, k = I + ',' + J, d = Math.hypot(I, J) * W.CELL; if (seen.has(k)) continue; seen.add(k);
          if (!free(p.x + I * W.CELL, p.z + J * W.CELL, d < 0.4 + room ? 0.05 : R)) continue; if (d >= W.FAR) return true;
          const g = Math.floor(d); (rings[g] = rings[g] || []).push([I, J]); if (g > top) top = g;
        }
      }
      return true;   // (so much room is not shut in)
    }
// (a gap with room for the planner first, else one he can squeeze through)
async function wayRoll(roll, v, here) {
      for (const room of [WAY_MOVE.ROOM, 0.03]) if (await roll(v, q => { const p = wayGetOffAt(v, here, q); return !boardingSpotInside(p) && wayOpenFrom(p, v, q, room); })) return true;
      return false;
    }
function wayGetOffAt(v, here, q) { const p = boardingSpot(here); return { x: p.x + q.x - here.x, z: p.z + q.z - here.z }; }   // (it rolls straight: the spot goes with it)
{
  const wayBaseRoll = ownSideRoll;
  ownSideRoll = async function (v, fits) {
      const did = await wayBaseRoll(v, fits); if (fits || !v || state.riding !== v.id || !vehicleTypeFor(v.name) || vehicleTypeFor(v.name).mode !== 'land') return did;
      const here = { ...v, x: state.botPos.x, z: state.botPos.z, rotY: state.botRotY - Math.PI / 2 }; if (wayOpenFrom(boardingSpot(here), v, here)) return did;
      return await wayRoll(wayBaseRoll, v, here) || did;
    };
}
let wayMover = null;   // the vehicle he is moving out of his way; whoever waits for him to arrive waits for this too (js/holds.js keloSeeingTo)
const wayMoved = new Map();   // (each once from where it stands: moved, or tried and no help)
function wayMoveOut(to) {
      if (wayMover) return true;
      if (state.riding || typeof ownSideRoll !== 'function' || (typeof carriedObject !== 'undefined' && carriedObject) || (typeof vehDriveRunning !== 'undefined' && vehDriveRunning)) return false;   // (his hands full: he waits, with the load)
      const p = state.botPos, off = v => { let d = 99; for (const b of vsPlace(vsBoxes(v.id, vehicleMeshes[v.id]).out, v.x, 0, v.z, v.rotY || 0)) { const dx = p.x - b.x, dz = p.z - b.z; d = Math.min(d, Math.hypot(Math.max(0, Math.abs(dx * b.ux + dz * b.uz) - b.hl), Math.max(0, Math.abs(-dx * b.uz + dz * b.ux) - b.hw))); } return d; };
      const sign = v => [v.x, v.z, v.rotY || 0].map(q => q.toFixed(1)).join(), list = (state.vehicles || []).filter(v => { const T = vehicleTypeFor(v.name); return vehicleMeshes[v.id] && T && T.mode === 'land' && !/^(trailer|scooter|bike)$/.test(T.kind || '') && !/^(trailer|scooter|bike|bicycle)$/.test(v.kind || '') && !v.broken && !(v.fuel <= 0) && Math.hypot(v.x - p.x, v.z - p.z) < 28 && wayMoved.get(v.id) !== sign(v); })
        .map(v => ({ v, d: off(v) })).filter(q => q.d < WAY_MOVE.NEAR).sort((a, b) => a.d - b.d).filter(q => wayOpenFrom(p, q.v, null)).slice(0, 1);   // (the one without which he is free)
      if (!list.length) return false;
      const v = list[0].v; wayMoved.set(v.id, sign(v)); wayMover = v;
      wayMoveGo(v, { x: to.x, z: to.z }).catch(e => console.warn('way: moving it', e)).finally(() => { wayMover = null; });
      return true;
    }
async function wayMoveGo(v, to) {
      const title = wayTitle(), y = keloFloorAt(state.botPos.x, state.botPos.z), H = wayOut, spot = boardingSpot(v), name = v.name.replace(/^(an?|the)\s+/i, '').replace(/ with .*$/, ''); let at = keloAtVehicle(v);
      try {
        if (!at) {
          const from = { x: state.botPos.x, z: state.botPos.z }, S = solidWayOutSteps(from, y, [spot]); let r, t0 = performance.now(); do { r = S.next(); if (performance.now() - t0 > 2) { await keloNextFrame(); t0 = performance.now(); } } while (!r.done);
          const w = r.value && !r.value.through && r.value.way, end = w && w[w.length - 1]; if (!end || Math.hypot(end.x - spot.x, end.z - spot.z) > 0.6) return false;   // (its door is not in here with him)
          wayCardOff(H); wayLetGo(); state.targetPos = { ...spot };
          Object.assign(H, { x: spot.x, z: spot.z, since: performance.now(), last: performance.now(), n: 0, bare: true, on: false, body: { pts: [], to: { ...spot }, at: from, from: { ...end, via: w.slice(0, -1) }, end: true } }); currentPathKey = '';
          for (const t1 = performance.now(); !(at = keloAtVehicle(v)) && performance.now() - t1 < WAY_MOVE.GO_MS;) await keloNextFrame();
          if (!at) return false;
        }
        wayCardOff(H); wayLetGo(); state.moodTitle = `Moving the ${name} out of the way`; state.speechBubble = `The ${name} shuts me in here. I'll move it a little.`; if (typeof renderAllUI === 'function') renderAllUI();
        const T = vehicleTypeFor(v.name); state.targetPos = { ...state.botPos }; state.riding = v.id; if (typeof parkReleaseOnMount === 'function') parkReleaseOnMount(v);
        state.ridingSpeed = T.speed; state.ridingMode = T.mode; state.botRotY = (v.rotY || 0) + Math.PI / 2; vehClimbStart(v, 'in', state.botPos, { x: v.x, z: v.z }); await vehWaitClimb(); await vehWaitBoarded();
        const here = { ...v }, ok = await wayRoll(ownSideRoll, v, here);
        v.x = state.botPos.x; v.z = state.botPos.z; v.rotY = state.botRotY - Math.PI / 2; state.riding = null; state.ridingSpeed = 1; state.ridingMode = null; if (typeof renderVehicles3D === 'function') renderVehicles3D();
        vehClimbStart(v, 'out', state.botPos, boardingSpot(v)); await vehWaitClimb(); if (typeof solidYard !== 'undefined') { solidYard.from = null; solidYard.job = null; } return ok;
      } finally { wayLetGo(); state.targetPos = { ...to }; currentPathKey = ''; state.moodTitle = title; if (typeof renderAllUI === 'function') renderAllUI(); }
    }

// The vehicle yard's corner posts (js/vehicles.js draws them) in the list of obstacles as well: only what is drawn knew of them, and whoever asks the list alone,
// a place to get out, to roll on or to stop, had them as free ground (BUG-682). Found by what is drawn, once, so that a post that is moved is in the list where it stands
const yardPosts = { put: null, pass: 1 };
function yardPostsPut() {
      if (yardPosts.put || typeof solid === 'undefined' || solid.pass <= yardPosts.pass || solid.pass > 40 || typeof VEHICLE_YARD === 'undefined') return;
      yardPosts.pass = solid.pass; const Y = VEHICLE_YARD, out = [];   // (once a round over what is drawn, until they stand there)
      for (const [o, K] of solid.recs) { const g = o.geometry, p = g && g.type === 'CylinderGeometry' && g.parameters; if (!p || p.radiusTop !== 0.115 || p.height !== 0.14) continue;
        for (const r of K.list) { const x = (r.b[0] + r.b[3]) / 2, z = (r.b[2] + r.b[5]) / 2; if (x > Y.minX - 8 && x < Y.south.maxX + 8 && z > Y.minZ - 8 && z < Y.maxZ + 8) out.push({ x, z, r: 0.13, yardPost: true }); } }
      if (out.length) { yardPosts.put = out; worldObstacles.push(...out); }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(yardPostsPut);
