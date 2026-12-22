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
// js/kelo-handoff.js: something was just set down. True: it is a job's tool and lies there now.
function jobToolSetDown(obj) {
      if (!obj.userData.jobTool) return false;
      jobLaid.push({ name: obj.userData.itemName, obj });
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
      return true;
    }
// Out of the Storehouse and back to where he was. (One taken out before and not lying anywhere, after a reload say, or
// one never shelved, is on its shelf as far as anyone can see: he takes it from there.)
async function jobToolFetch(name) {
      if (typeof fetchFromStorehouse !== 'function' || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return false;
      const was = { x: state.botPos.x, z: state.botPos.z }, said = {};
      for (const k of ['currentLocKey', 'customPlaceName', 'moodEmoji', 'moodTitle', 'speechBubble']) said[k] = state[k];
      await jobToolDown();
      const loose = state.unstoredItems.find(n => jobSameName(n, name));
      if (loose && !storedItems().some(i => jobSameName(i.name, name))) storePlaceNewCopy(loose);
      const out = storeCopiesOut().find(c => jobSameName(c.name, name));
      if (out) { out.out = false; invalidateStoreCache(); }
      const got = await fetchFromStorehouse(name);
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
// Bring a tool for later out to (x, z) and lay it down there (nothing to do if it lies about already)
async function jobToolBring(re, x, z) {
      const name = jobToolName(re);
      if (!name || jobLaidFind(name) || (jobToolInHand() && re.test(jobToolInHand()))) return;
      if (!(await jobToolFetch(name))) return;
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
