// His own side of a machine (BUG-666): a cab has its steps and the door he works on one side only. With no room there he got in and out on
// the other side, where it has none: his trunk went 14 to 27 cm through frame, tyres and tank at 19 of the 20 cabs. Now, with his own side
// shut: a place a little along it from where he still reaches his steps; else, about to get out, he rolls on or back until it is free.
const OWN_SIDE = { near: 1.2, roll: 6, step: 0.4, speed: 1.1, acc: 0.9 };   // units: how far along he still goes to his steps; how far he rolls; units a second (and a second)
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
async function ownSideRoll(v) {
      if (!v || state.riding !== v.id || typeof manPoseHits !== 'function' || !vehFramesRunning()) return false;
      const m = vehicleMeshes[v.id], here = { ...v, x: state.botPos.x, z: state.botPos.z, rotY: state.botRotY - Math.PI / 2 }, own = m && ownSideOf(here), P = own && ownSidePlaces(here, own); if (!own || ownSideGood(here, P)) return false;
      const me = drvSize(v, m), h = state.botRotY, fx = Math.sin(h), fz = Math.cos(h), at = d => ({ ...here, x: here.x + fx * d, z: here.z + fz * d });
      // (the planner's squares are 0.7 u: what stands beside him lay in one with the machine's own side. The ground, the town and what is drawn by
      // those, what is in the lists by its own outline)
      const grid = manHardGrid(here, here, me), hard = Uint8Array.from(drvTerrain()), others = drvOtherVehicles(me), fp = manFootprint(me); hard.near = grid.near; hard.need = grid.need;
      const listed = worldObstacles.filter(o => (o.hw !== undefined || o.r > 0) && !o.parkedMachine && Math.hypot(o.x - here.x, o.z - here.z) < me.len + OWN_SIDE.roll + Math.hypot(o.hw || o.r, o.hd || 0));
      // (one it stands against already: no nearer)
      const was = new Map(); let first = true; const hits = d => { const q = at(d); let n = manPoseHits(q.x, q.z, h, me, hard, others, fp); for (const [a, b] of fp) if (inTownNoVehicles(q.x + fx * a + fz * b, q.z + fz * a - fx * b, 0)) n++;
        // (its whole side against each of them: between two points of it a bollard was not seen)
        const body = { x: q.x + fx * (me.cx || 0), z: q.z + fz * (me.cx || 0), ux: fx, uz: fz, hl: me.len / 2, hw: me.half }; for (const o of listed) { const r = o.rot || 0, d = vsInto(body, { x: o.x, z: o.z, ux: Math.cos(r), uz: -Math.sin(r), hl: o.hw || o.r, hw: o.hd || o.r }, 0.05); if (d > (was.get(o) || 0) + 0.02) n += 1000; if (first) was.set(o, d); } return n; }, h0 = hits(0) % 1000; first = false;
      // (with something behind it only on: straight back it would fold)
      const towed = me.artic || (typeof vsTogether === 'function' && vsTogether(v.id).length > 1) || (typeof farmToolOn === 'function' && farmToolOn(v.id)), ways = [], open = { 1: true, '-1': !towed };
      for (let r = OWN_SIDE.step; r <= OWN_SIDE.roll + 1e-6; r += OWN_SIDE.step) for (const s of [1, -1]) {
        if (!open[s]) continue; if (hits(s * r) > h0) { open[s] = false; continue; }
        if (!ways.some(d => d * s > 0) && (P.out[0].hand ? P.out.slice(0, 1) : P.out).some(q => ownSideFree(at(s * r), P, q))) ways.push(s * r);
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
