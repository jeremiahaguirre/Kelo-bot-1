// Kelo-bot-1 — js/jobtools.js
// Loaded after pushroute.js. The hand tools of his outdoor jobs (BUG-111): a shovel, a rake, a post driver never
// comes out of bare ground. What he puts down on a job stays lying there (js/kelo-handoff.js hands it over to
// jobLaid) until he takes it again; what is not lying there he gets from the Storehouse and brings along; and what
// still lies about when the job is over he fetches from where it lies and puts back, one at a time (putAwayItems).
// A wheeled tool he takes where it stands (js/pushtools.js).

const jobLaid = [];                         // { name, obj }: lying in the world where he put them

function jobToolName(re) {
      return ownedItemNames().find(n => re.test(n) && !(typeof vehicleTypeFor === 'function' && vehicleTypeFor(n))
        && !(typeof keptOnItsWheels === 'function' && keptOnItsWheels(n))) || null;
    }
const jobSameName = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
function jobToolInHand() { return typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.itemName || null; }
// --- Two long tools in one go (BUG-134) ----------------------------------------------------------------------
// A shovel and a float for the same job: he takes both out of the Storehouse in one visit and carries them together,
// their handles crossing in his fists, their heads spread as wide as they are. The second one hangs on the first
// (userData.rider); laid down on the job they lie crossed on the ground, each a tool of its own again.
const JOB_BUNDLE_GRIP = 1.3;                // units above their low ends: where the handles cross
function jobBundleFits(name) { const o = { userData: { itemName: name } }, k = keloLongKind(o); return Boolean(k && k !== 'jack' && k !== 'skis' && k !== 'rod'); }
function jobBundle(main, rider) {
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

// js/kelo-handoff.js: something was just set down. True: it is a job's tool and lies there now.
function jobToolSetDown(obj) {
      if (!obj.userData.jobTool) return false;
      jobLaid.push({ name: obj.userData.itemName, obj });
      for (const r of jobRiders(obj)) {
        scene.attach(r);
        Object.assign(r.userData, { rider: false, jobTool: true, hoYaw: obj.userData.hoYaw, hoStand: obj.userData.hoStand });
        jobLaid.push({ name: r.userData.itemName, obj: r, on: obj });
      }
      return true;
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
// Walk up to one that lies there and take it. True once it is in his hands.
async function jobToolPick(laid) {
      const box = new THREE.Box3().setFromObject(laid.obj), c = box.getCenter(new THREE.Vector3()), yaw = laid.obj.userData.hoYaw || 0;
      // (from where he stood to put it down, so it lies across in front of him the way his hands want it)
      const at = laid.obj.userData.hoStand || { x: c.x - Math.sin(yaw) * 0.6, z: c.z - Math.cos(yaw) * 0.6 };
      state.microPose = 'normal';
      if (!(await choreStand(at.x, at.z, yaw, 0.2)) || !laid.obj.parent) return false;
      await sleep(150);
      jobLaid.splice(jobLaid.indexOf(laid), 1);
      setCarriedObject(laid.obj, 0, { lies: true });
      await keloHandoffSettled();
      jobLaid.filter(l => l.on === laid.obj).forEach(jobRiderSettle);
      return true;
    }
// Out of the Storehouse and back to where he was. (One taken out before and not lying anywhere, after a reload say, or
// one never shelved, is on its shelf as far as anyone can see: he takes it from there.)
async function jobToolFetch(name, also = null) {
      if (typeof fetchFromStorehouse !== 'function' || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return false;
      const was = { x: state.botPos.x, z: state.botPos.z }, said = {};
      for (const k of ['currentLocKey', 'customPlaceName', 'moodEmoji', 'moodTitle', 'speechBubble']) said[k] = state[k];
      await jobToolDown();
      const loose = state.unstoredItems.find(n => jobSameName(n, name));
      if (loose && !storedItems().some(i => jobSameName(i.name, name))) storePlaceNewCopy(loose);
      const out = storeCopiesOut().find(c => jobSameName(c.name, name));
      if (out) { out.out = false; invalidateStoreCache(); }
      const got = await fetchFromStorehouse(name, { also });
      Object.assign(state, said);
      renderAllUI();
      if (!got || !jobSameName(jobToolInHand(), name)) return false;
      carriedObject.userData.jobTool = true;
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
      if (held && re.test(held) && !opts.here) { carriedObject.userData.jobTool = true; state.microPose = pose; return held; }
      const name = jobToolName(re);
      if (!name) { setCarriedObject(null); state.microPose = pose; return null; }
      if (opts.here) setCarriedObject(buildItemModel3D(name, { label: false }), 0, opts.from ? { from: opts.from } : null);
      else {
        state.microPose = 'normal';
        const laid = jobLaidFind(name);
        if (held && laid) await jobToolDown();
        if (!(laid && await jobToolPick(laid)) && !(await jobToolFetch(name))) return null;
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
      const both = a && b && !jobSameName(a, b) && jobBundleFits(a) && jobBundleFits(b);
      if (!(await jobToolFetch(both ? b : name, both ? a : null))) return;
      const far = Math.hypot(x - state.botPos.x, z - state.botPos.z);
      await choreGo(x, z, 0.4, 60000 + far * 1000);
      await jobToolDown();
    }
// Along a road: what he holds (unless it is what the next step wants) is laid down beside it, not in the way of the next step (the barrow stands on the other side)
async function jobToolAside(e, next = null) {
      if (!jobToolInHand() || (next && next.test(jobToolInHand())) || (typeof pushHeld !== 'undefined' && pushHeld)) return;
      const dx = e.toX - e.x, dz = e.toZ - e.z, len = Math.hypot(dx, dz) || 1, off = 2.1 + jobLaid.length * 0.4;
      const [x, z] = [[-1, 1], [1, 1], [-1, 1.6]].map(([side, k]) => [e.toX - dz / len * off * k * side, e.toZ + dx / len * off * k * side]).find(p => !pointBlocked(p[0], p[1], { x: 999, z: 999 })) || [e.toX, e.toZ];
      state.microPose = 'normal';
      await choreGo(x, z, 0.35, 30000);
      await jobToolDown();
    }
if (typeof perfEvery === 'function') perfEvery(5000, () => {
  // (gone from his things while it lay there: used up, given away)
  for (let i = jobLaid.length - 1; i >= 0; i--) if (!jobLaid[i].obj.parent || !ownedItemNames().some(n => jobSameName(n, jobLaid[i].name))) keloHandoffDispose(jobLaid.splice(i, 1)[0].obj);
});
