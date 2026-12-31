// Kelo-bot-1 — js/jobtools.js
// Loaded after pushroute.js. The hand tools of his outdoor jobs (BUG-111): a shovel, a rake, a post driver never
// comes out of bare ground. What he puts down on a job stays lying there (js/kelo-handoff.js hands it over to
// jobLaid) until he takes it again; what is not lying there he gets from the Storehouse and brings along; and what
// still lies about when the job is over he fetches from where it lies and puts back, two in one walk when he can carry
// them together (putAwayItems).
// A wheeled tool he takes where it stands (js/pushtools.js).

const jobLaid = [];                         // { name, obj }: lying in the world where he put them

// (a job that asks for "a shovel" means one to dig with: he oiled a form and dug earth with the snow shovel in his hands, BUG-689)
// (nor the toy one from the beach shop: he dug his holes at home with the sand bucket and spade, BUG-749)
const jobSnowTool = (re, n) => /\bsnow (shovel|scoop|pusher)\b|\btoy\b|\b(sand|beach) (bucket|pail|spade|shovel)\b|\b(bucket|pail) and (an? )?(spade|shovel)\b/i.test(n) && re.test('A shovel');
function jobToolName(re) {
      return ownedItemNames().find(n => re.test(n) && !jobSnowTool(re, n) && !(typeof vehicleTypeFor === 'function' && vehicleTypeFor(n))
        && !(typeof keptOnItsWheels === 'function' && keptOnItsWheels(n))) || null;
    }
const jobSameName = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
function jobToolInHand() { return typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.itemName || null; }
// --- Two long tools in one go (BUG-134) ----------------------------------------------------------------------
// A shovel and a float for the same job: he takes both out of the Storehouse in one visit and carries them together,
// their handles crossing in his fists, their heads spread as wide as they are. The second one hangs on the first
// (userData.rider); laid down on the job they lie crossed on the ground, each a tool of its own again.
const JOB_BUNDLE_GRIP = 1.3;                // units above their low ends: where the handles cross
function jobBundleFits(name) { const o = { userData: { itemName: name } }, k = keloLongKind(o); return Boolean(k && k !== 'jack' && k !== 'skis' && k !== 'rod' && k !== 'bar'); }
// A long tool and the watering can go together too: the can hangs from the fist that holds the handle (BUG-153)
const JOB_CAN_RE = /\bwatering can\b/i;
function jobPair(a, b) {
      if (!a || !b || jobSameName(a, b)) return null;
      if (jobBundleFits(a) && jobBundleFits(b)) return [a, b];
      if (jobBundleFits(a) && JOB_CAN_RE.test(b)) return [a, b];
      return jobBundleFits(b) && JOB_CAN_RE.test(a) ? [b, a] : null;
    }
function jobHangCan(main, can) {
      const A = keloLongShape(main);
      if (!A) return main;
      const sa = main.scale.x, sc = can.scale.x, la = A.len * sa, up = keloLongHeadUp(main), h = Math.min(JOB_BUNDLE_GRIP, la * 0.8);
      can.position.set(0, 0, 0); can.quaternion.identity();
      const box = new THREE.Box3().setFromObject(can, true), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      // in the tool's own frame: its handle upright (head up or down), the can level beside it, on the side away from him
      const back = A.toFrame.clone().invert(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), up ? 0 : Math.PI), yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), size.z > size.x ? Math.PI / 2 : 0);
      const q = back.clone().multiply(turn).multiply(yaw), off = new THREE.Vector3(-c.x, -box.max.y, -c.z).applyQuaternion(yaw).add(new THREE.Vector3(0, 0.03, Math.min(size.x, size.z) / 2 + A.thick * sa / 2 + 0.01)).applyQuaternion(turn).applyQuaternion(back);
      const at = A.pt((up ? h : la - h) / sa).clone().multiplyScalar(sa).add(off);
      can.userData.rider = true;
      can.position.copy(at).divideScalar(sa); can.quaternion.copy(q); can.scale.setScalar(sc / sa);
      main.add(can);
      return main;
    }
function jobBundle(main, rider) {
      if (JOB_CAN_RE.test(rider.userData.itemName || '')) return jobHangCan(main, rider);
      const A = keloLongShape(main), B = keloLongShape(rider);
      if (!A || !B) return main;
      const sa = main.scale.x, sb = rider.scale.x, la = A.len * sa, lb = B.len * sb, upA = keloLongHeadUp(main), upB = keloLongHeadUp(rider), h = Math.min(JOB_BUNDLE_GRIP, la * 0.8, lb * 0.8);
      const wide = (S, k, head) => (head ? S.headW : S.thick) * k / 2, gap = 0.03;
      const low = wide(A, sa, !upA) + wide(B, sb, !upB) + gap, top = wide(A, sa, upA) + wide(B, sb, upB) + gap;
      const turn = Math.min(0.5, Math.max(Math.asin(Math.min(0.9, low / h)), Math.asin(Math.min(0.9, top / Math.max(0.35, Math.min(la, lb) - h)))));
      // in the first one's own frame: its head along +y, its top facing +z; the second one's low end off to -x
      const down = upA ? -1 : 1, dir = new THREE.Vector3(-Math.sin(turn), Math.cos(turn) * down, 0), head = upB ? dir.clone().negate() : dir.clone(), n = new THREE.Vector3(0, 0, 1);
      const back = A.toFrame.clone().invert(), q = back.clone().multiply(keloLongTurn(head, n.clone(), B, new THREE.Quaternion()));
      const hb = Math.min(lb * 0.9, h / Math.cos(turn) - 0.01), at = A.pt((upA ? la - h : h) / sa).clone().multiplyScalar(sa).add(n.set(0, 0, (A.thick * sa + B.thick * sb) / 2 + 0.008).applyQuaternion(back));
      at.sub(B.pt((upB ? lb - hb : hb) / sb).clone().multiplyScalar(sb).applyQuaternion(q));
      rider.userData.rider = true;
      rider.position.copy(at).divideScalar(sa); rider.quaternion.copy(q); rider.scale.setScalar(sb / sa);
      main.add(rider);
      return main;
    }
function jobRiders(obj) { return obj ? obj.children.filter(c => c.userData.rider) : []; }
// What he needs next is in the bundle in his hands: both down first, then the one he wants
function jobBundleHas(re) { return typeof carriedObject !== 'undefined' && carriedObject && jobRiders(carriedObject).length > 0 && [carriedObject, ...jobRiders(carriedObject)].some(o => re.test(o.userData.itemName || '')); }
// The one that lay on top comes to rest on the ground once the other is taken from under it
function jobRiderSettle(l) {
      const o = l.obj, box = new THREE.Box3().setFromObject(o, true), c = box.getCenter(new THREE.Vector3()), y0 = o.position.y, fall = keloFloorAt(c.x, c.z) - box.min.y;
      l.on = null;
      if (Math.abs(fall) < 0.3) keloTween(250, k => { if (o.parent === scene) o.position.y = y0 + fall * k; });
    }

// It has a place on a shelf that waits for it: a new thing not put away yet, or one he took out (js/storehouse.js putAwayItems). Whatever the
// job was that he let go of it in, it lies there until he fetches it (BUG-708: it was tidied away, and came into his hands again out of the air)
function jobOwed(name) {
      if (!name || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return false;
      return (state.unstoredItems || []).some(n => jobSameName(n, name)) || (typeof storeCopiesToPutBack === 'function' && storeCopiesToPutBack().some(c => jobSameName(c.name, name)));
    }
// About to fetch one of these that lies out there: what is in his hands and has no shelf waiting for it, the last letter of his mail, goes into his pocket first.
// (With the letter in his hand he did not fetch the drill by the table: a second one came into his hands out of the air, and the first lay there for good)
function jobPocketFor(names) {
      const has = jobToolInHand(); if (!has || jobOwed(has) || !names.some(n => jobLaidFind(n))) return false;
      setCarriedObject(null, 0, { stow: true }); return true;
    }
// js/kelo-handoff.js: something was just set down. True: it is a job's tool and lies there now.
function jobToolSetDown(obj) {
      if (jobOwed(obj.userData.itemName) && !jobLaidFind(obj.userData.itemName)) obj.userData.jobTool = true;
      // (and what he made in the Workshop and had to put down on the way home, js/realplaces.js)
      if (!obj.userData.jobTool && !(obj.userData.madeItem && !(typeof indoorTrip !== 'undefined' && indoorTrip.active))) return false;
      jobLaid.push({ name: obj.userData.itemName, obj });
      for (const r of jobRiders(obj)) {
        scene.attach(r);
        Object.assign(r.userData, { rider: false, jobTool: true, hoYaw: obj.userData.hoYaw, hoStand: obj.userData.hoStand });
        jobLaid.push({ name: r.userData.itemName, obj: r, on: obj });
        if (JOB_CAN_RE.test(r.userData.itemName || '')) jobCanStand(r, obj);
      }
      return true;
    }
// The can that hung from his hand comes to stand on its own bottom beside the tool
function jobCanStand(can, tool) {
      const p0 = can.position.clone(), q0 = can.quaternion.clone(), yaw = can.userData.hoYaw || 0, q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), c = new THREE.Box3().setFromObject(can, true).getCenter(new THREE.Vector3());
      can.quaternion.copy(q1); can.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(can, true), m = b.getCenter(new THREE.Vector3()), x = c.x + Math.sin(yaw) * 0.35, z = c.z + Math.cos(yaw) * 0.35, p1 = new THREE.Vector3(p0.x + x - m.x, p0.y + keloFloorAt(x, z) - b.min.y, p0.z + z - m.z);
      can.position.copy(p0); can.quaternion.copy(q0);
      jobLaid[jobLaid.length - 1].on = null;
      keloTween(450, k => { if (can.parent !== scene || carriedObject === can) return; const e = smoothstep(k); can.position.lerpVectors(p0, p1, e); can.quaternion.slerpQuaternions(q0, q1, e); });
    }
function jobLaidFind(name) { return jobLaid.find(l => l.obj.parent && jobSameName(l.name, name)) || null; }

// Stand still and lay down what he holds: it lies there until he takes it again
async function jobToolDown() {
      if (!jobToolInHand()) return;
      carriedObject.userData.jobTool = true;
      state.microPose = 'normal';
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      for (let i = 0; i < 20 && state.isWalking; i++) await sleep(50);
      await keloHandoffSettled();
      setCarriedObject(null);
      await keloHandoffSettled();
    }
// What he carries for a step of its own (userData.onFoot: both arms full of it, a new printer): in his arms only while that step runs
// (userData.underWay), or on the way straight to it. The step waited in the queue, other jobs went first and he had the printer with him
// for half an hour, on the bicycle too, or it was gone when he took up something else (BUG-699). userData.go: begins the step.
function jobKept() { const o = typeof carriedObject !== 'undefined' ? carriedObject : null; return o && o.userData.onFoot && o.userData.go && !o.userData.underWay ? o : null; }
// Its step now, before anything else begins; one that cannot begin or gives up: set down by hand, it lies there until it is asked for again
async function jobKeptGo() {
      const o = jobKept();
      if (!o || state.isBusy || state.isBuilding || state.isPracticing || state.isCollectingMail || state.isSleeping || state.riding) return false;
      let done = false;
      try { done = await o.userData.go(); } catch (e) { console.warn('kept in his arms', e); }
      if (jobKept() === o) await jobKeptDown();
      return done;
    }
async function jobKeptDown() {
      if (!jobKept() || state.isBusy || state.isBuilding || state.isPracticing || state.riding) return false;
      state.isPracticing = true;
      try {
        if (typeof interiorVisitOver === 'function') await interiorVisitOver();
        state.moodTitle = `Setting the ${String(jobToolInHand() || 'thing').replace(/^(an?|the)\s+/i, '')} down for now`.slice(0, 80);
        if (typeof renderAllUI === 'function') renderAllUI();
        await jobToolDown();
      } finally { state.isPracticing = false; }
      return true;
    }
if (typeof perfEvery === 'function') perfEvery(500, () => { if (jobKept() && keloIsFree()) jobKeptGo(); });
// Anything else still in his arms when he is free: its job is over and no step waits for it. Before he begins something of his own it goes where it belongs,
// onto its shelf, or, when no shelf waits for it (a second one of a tool he has), down by hand. (A second 3D printer from the post was in his arms for 13
// minutes, in the balloon and at fetch with the dog: BUG-699's rule knew only the one that goes to the bench)
function handsLeft() {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null;
      if (!o || jobKept() || o.userData.underWay || state.riding || state.isSleeping || !keloIsFree() || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return null;
      if (typeof laTrip !== 'undefined' && laTrip.phase && laTrip.phase !== 'home') return null;
      return carriedUntil && carriedUntil - Date.now() < 6000 ? null : o;   // (a bite to eat, a letter read: its clock has it)
    }
async function handsLeftGo() {
      const o = handsLeft(), name = o && o.userData.itemName;
      if (!o) return false;
      if (jobOwed(name) && typeof putAwayItems === 'function') { o.userData.jobTool = true; carriedUntil = 0; const put = await putAwayItems(); if (!put && handsLeft() === o) await jobToolDown(); return put; }   // (no way there now: it lies where he is until there is one)
      state.isPracticing = true;
      try {
        const what = String(name || 'thing').replace(/^(an?|the)\s+/i, ''), again = Boolean(name) && ownedItemNames().some(n => jobSameName(n, name));
        state.moodTitle = `Setting the ${what} down`.slice(0, 80);
        state.speechBubble = again ? `I have a ${what} already. This one can stay here.` : `I'm done with the ${what}.`;
        if (typeof renderAllUI === 'function') renderAllUI();
        state.microPose = 'normal'; state.targetPos = { x: state.botPos.x, z: state.botPos.z };
        for (let i = 0; i < 20 && state.isWalking; i++) await sleep(50);
        carriedUntil = 0; await keloHandoffSettled();
        if (carriedObject === o) setCarriedObject(null);
        await keloHandoffSettled();
      } finally { state.isPracticing = false; }
      return true;
    }
let jobToolGoing = null;                    // the one he is on his way to pick up (js/solid.js solidOwn)
// Walk up to one that lies there and take it. True once it is in his hands.
async function jobToolPick(laid) {
      const box = new THREE.Box3().setFromObject(laid.obj), c = box.getCenter(new THREE.Vector3()), yaw = laid.obj.userData.hoYaw || 0;
      // (from where he stood to put it down, so it lies across in front of him the way his hands want it)
      const at = laid.obj.userData.hoStand || { x: c.x - Math.sin(yaw) * 0.6, z: c.z - Math.cos(yaw) * 0.6 };
      state.microPose = 'normal';
      // (what he bends down for does not stand in his way: he steps over it as he does on level ground. On the side of a hole it lay as high
      // as his body, he stopped 1.1 short of it down there, and at the fourth try it was in his hands from afar, BUG-530)
      jobToolGoing = laid.obj;
      try { if (!(await choreStand(at.x, at.z, yaw, 0.2)) || !laid.obj.parent) return false; } finally { jobToolGoing = null; }
      await sleep(150);
      jobLaid.splice(jobLaid.indexOf(laid), 1);
      setCarriedObject(laid.obj, 0, { lies: true });
      await keloHandoffSettled();
      jobLaid.filter(l => l.on === laid.obj).forEach(jobRiderSettle);
      return true;
    }
// Two that lie about, into his hands together: the nearer one carried over to the other, both gathered up. True once he has them.
async function jobToolPickTwo(a, b) {
      const pair = jobPair(a.name, b.name);
      if (!pair) return false;
      const mid = l => new THREE.Box3().setFromObject(l.obj).getCenter(new THREE.Vector3()), A = mid(a), B = mid(b);
      if (a.on !== b.obj && b.on !== a.obj && A.distanceTo(B) > 1.2) {
        const near = Math.hypot(A.x - state.botPos.x, A.z - state.botPos.z) <= Math.hypot(B.x - state.botPos.x, B.z - state.botPos.z) ? a : b, far = near === a ? b : a, at = far.obj.userData.hoStand, yaw = far.obj.userData.hoYaw || 0;
        if (!at || !(await jobToolPick(near)) || !(await choreGo(at.x, at.z, 0.35, 240000)) || !(await choreStand(at.x, at.z, yaw, 0.2))) return false;
        await jobToolDown();
      }
      const main = jobLaidFind(pair[0]), rider = jobLaidFind(pair[1]);
      if (!main || !rider) return false;
      const at = main.obj.userData.hoStand, o = main.obj, r = rider.obj;
      if (!at || !(await choreStand(at.x, at.z, o.userData.hoYaw || 0, 0.2)) || !o.parent || !r.parent) return false;
      await sleep(500);   // (the one laid down last has come to rest)
      // gathered: the second one drawn up to the first, the way he then holds them
      const p0 = o.worldToLocal(r.getWorldPosition(new THREE.Vector3())), q0 = o.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(r.getWorldQuaternion(new THREE.Quaternion()));
      scene.remove(r);
      jobBundle(o, r);
      const p1 = r.position.clone(), q1 = r.quaternion.clone();
      r.position.copy(p0); r.quaternion.copy(q0);
      choreReach(() => { const c = r.getWorldPosition(new THREE.Vector3()); return { l: c, r: c }; });
      await keloTween(Math.max(500, p0.distanceTo(p1) * o.scale.x * 600), k => { const e = smoothstep(k); r.position.lerpVectors(p0, p1, e); r.quaternion.slerpQuaternions(q0, q1, e); });
      choreLetGo();
      for (const l of [main, rider]) jobLaid.splice(jobLaid.indexOf(l), 1);
      setCarriedObject(o, 0, { lies: true });
      await keloHandoffSettled();
      return true;
    }
// Out of the Storehouse and back to where he was. (One taken out before and not lying anywhere, after a reload say, or
// one never shelved, is on its shelf as far as anyone can see: he takes it from there.)
// onward: the job is somewhere else and he goes there next, so not back first (an axe was carried 400 u to the lookout and then 470 u to the tree)
async function jobToolFetch(name, also = null, onward = false) {
      if (typeof interiorVisitOver === 'function') await interiorVisitOver();
      if (typeof fetchFromStorehouse !== 'function' || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return false;
      const was = { x: state.botPos.x, z: state.botPos.z }, said = {};
      for (const k of ['currentLocKey', 'customPlaceName', 'moodEmoji', 'moodTitle', 'speechBubble']) said[k] = state[k];
      await jobToolDown();
      const loose = state.unstoredItems.find(n => jobSameName(n, name));
      if (loose && !storedItems().some(i => jobSameName(i.name, name))) storePlaceNewCopy(loose);
      const out = jobLaidFind(name) ? null : storeCopiesOut().find(c => jobSameName(c.name, name));   // (never a second one of what lies out there, BUG-530)
      if (out) { out.out = false; invalidateStoreCache(); }
      const got = await fetchFromStorehouse(name, { also });
      Object.assign(state, said);
      renderAllUI();
      if (!got || !jobSameName(jobToolInHand(), name)) return false;
      carriedObject.userData.jobTool = true;
      if (onward) return true;
      const far = Math.hypot(was.x - state.botPos.x, was.z - state.botPos.z);
      return far < 0.6 || choreGo(was.x, was.z, 0.35, 60000 + far * 1000);
    }
// Put this tool in his hands for the next step: the one he holds, the one lying here, the wheeled one where it
// stands, or out of the Storehouse. `pose` 'digging' grips it like a shovel; anything else he carries. opts.here: it
// is right here for him to pick up (goods at the Post Office, a crate on the trailer); opts.from: a point to take it from.
async function holdJobTool(re, pose = 'digging', opts = {}) {
      const key = typeof pushToolKey === 'function' ? ownedItemNames().filter(n => re.test(n)).map(pushToolKey).find(Boolean) : null;
      if (key) {
        await jobToolDown();
        state.microPose = 'normal';
        return (await pushToolTake(key)) ? pushToolOwned(key) : null;
      }
      if (jobBundleHas(re)) await jobToolDown();
      const held = jobToolInHand();
      if (held && re.test(held) && !jobSnowTool(re, held) && !opts.here) { carriedObject.userData.jobTool = true; state.microPose = pose; return held; }
      const name = jobToolName(re);
      if (!name) { setCarriedObject(null); state.microPose = pose; return null; }
      if (opts.here) setCarriedObject(buildItemModel3D(name, { label: false }), 0, opts.from ? { from: opts.from } : null);
      else {
        state.microPose = 'normal';
        const laid = jobLaidFind(name), other = opts.also && !laid ? jobToolName(opts.also) : null, pair = other && !jobLaidFind(other) && jobPair(name, other);
        if (held && laid) await jobToolDown();
        // (opts.also: another one this job wants later comes along in the same visit)
        if (pair && pair[0] === name) { if (!(await jobToolFetch(name, other))) return null; }
        else if (!(laid && await jobToolPick(laid)) && !(await jobToolFetch(name, null, opts.onward))) return null;
      }
      state.microPose = pose;
      return name;
    }
// Bring a tool for later out to (x, z) and lay it down there (nothing to do if it lies about already). `also`: another
// one the same job wants; both come along in one go when they can be carried together.
async function jobToolBring(re, x, z, also = null) {
      const there = q => { const n = jobToolName(q); return !n || jobLaidFind(n) || (jobToolInHand() && q.test(jobToolInHand())) ? null : n; };
      const a = there(re), b = also && there(also), name = a || b;
      if (!name) return;
      const both = jobPair(b, a);
      if (!(await jobToolFetch(both ? both[0] : name, both ? both[1] : null))) return;
      const far = Math.hypot(x - state.botPos.x, z - state.botPos.z);
      await choreGo(x, z, 0.4, 60000 + far * 1000);
      await jobToolDown();
    }
// Along a road: what he holds (unless it is what the next step wants) is laid down beside it, not in the way of the next step (the barrow stands on the other side)
// (clear: machines come next, so it lies that far off the road's middle, out of their way: the dozer drove over the survey kit, BUG-572)
async function jobToolAside(e, next = null, clear = 0) {
      if (!jobToolInHand() || (next && next.test(jobToolInHand())) || (typeof pushHeld !== 'undefined' && pushHeld)) return;
      const dx = e.toX - e.x, dz = e.toZ - e.z, len = Math.hypot(dx, dz) || 1, off = (clear || 2.1) + jobLaid.length * 0.4;
      const [x, z] = [[-1, 1], [1, 1], [-1, 1.6], ...(clear ? [[1, 1.6], [-1, 0.6], [1, 0.6]] : [])].map(([side, k]) => [e.toX - dz / len * off * k * side, e.toZ + dx / len * off * k * side]).find(p => !pointBlocked(p[0], p[1], { x: 999, z: 999 })) || [e.toX, e.toZ];
      state.microPose = 'normal';
      await choreGo(x, z, 0.35, 30000 + clear * 1000);
      await jobToolDown();
    }
if (typeof perfEvery === 'function') perfEvery(5000, () => {
  // (gone from his things while it lay there: used up, given away)
  for (let i = jobLaid.length - 1; i >= 0; i--) if (!jobLaid[i].obj.parent || !ownedItemNames().some(n => jobSameName(n, jobLaid[i].name))) keloHandoffDispose(jobLaid.splice(i, 1)[0].obj);
});
// The game loaded again in the middle of a job: what he had taken out is in his hands from the start (the same one he puts back
// first, js/storehouse.js putAwayItems). It was nowhere until he set off with it, and then it was suddenly there.
function jobHeldAtLoad() {
      if (typeof printerLaidAtLoad === 'function') printerLaidAtLoad();
      const rest = storeCopiesToPutBack().slice().sort((a, b) => a.slot - b.slot);
      // (what else he had out, lying where nobody can see it any more, is on its shelf: it came into his hands out of the air when its turn came, BUG-530)
      const home = L => { L.forEach(c => { c.out = false; }); if (L.length) invalidateStoreCache(); };
      if (carriedObject || state.riding || state.isSleeping || (typeof pushHeld !== 'undefined' && pushHeld) || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) { home(rest.filter(c => !jobSameName(c.name, jobToolInHand()))); return false; }
      if (typeof trolleyToteAtLoad === 'function' && trolleyToteAtLoad()) { home(rest); return true; }
      const c = rest[0];
      home(rest.slice(1));
      if (!c) return false;
      setCarriedObject(buildItemModel3D(c.name, { label: false }), 0, { inHand: true });
      return true;
    }
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  try { if (typeof keloGroup !== 'undefined' && keloGroup) jobHeldAtLoad(); } catch (e) { console.warn('held at load', e); }
}, 1250));
