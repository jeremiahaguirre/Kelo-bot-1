// Kelo-bot-1 — js/realplaces.js
// Loaded after jobtools.js. Every blank comes from its real place and every product goes to one (BUG-244). A job's product is
// in his hands when the job ends (or he takes it up from where he set it down) and goes home with him: to the Storehouse, the
// same thing all the way. It is never left at the machine to be gone later, and never comes into his hands out of the air.

const realPlace = { product: null };      // what the running job has just finished, standing where he set it down
function placeProduct(obj) { realPlace.product = obj || null; return obj; }

// The piece in his hands is the finished product of this name now (js/jobtools.js jobToolInHand, js/storehouse.js putAwayItems)
function placeMark(name) {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null;
      if (!o || !name) return false;
      Object.assign(o.userData, { itemName: name, madeItem: name, wshPiece: false, ownSize: true });
      return true;
    }
function placeInHands(name) {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null;
      return Boolean(o && name && o.userData.madeItem === name);
    }
// Something he worked on in this job is in his hands: a piece of a machine's (wshTake, garageTake), or one that is no owned thing
function placeHoldsPiece() {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null;
      return Boolean(o && !(typeof toteIs === 'function' && toteIs(o)) && (o.userData.wshPiece || o.userData.garagePart || o.userData.jobPiece));
    }
// The last stop of a visit, with the product taken along at its end. `skip`: it stays there (it goes down on a pallet, into a build)
function placeTakeAlong(stops, product, skip = false) {
      realPlace.product = null;
      if (skip || !product || !stops.length) return stops;
      const last = stops.length - 1;
      return stops.map((st, i) => (i !== last ? st : { ...st, act: async ctx => {
        const r = await st.act(ctx);
        if (r === false || (typeof wshLeaving === 'function' && wshLeaving())) return r;
        const p = realPlace.product;
        if (p && p.parent && p.visible && !(typeof carriedObject !== 'undefined' && carriedObject) && typeof wshCanCarry === 'function' && wshCanCarry()) {
          ctx.say(`Taking ${wsWhat(product)} along`);
          await garageStepTo(ctx, p, p);
          if (await wshTake(p) && p.parent) p.parent.remove(p);
        }
        realPlace.product = null;
        if (placeHoldsPiece()) placeMark(product);
        return r;
      } }));
    }
// A build's own part, or a work of art, does not go to the Storehouse (js/shopmaker.js addMadeThing)
function placeStays(product) {
      if (typeof makerJob !== 'undefined' && makerJob && makerJob.line) return true;
      const k = typeof itemKindOf === 'function' ? itemKindOf(product) : null;
      return Boolean(k && k.art);
    }
// The job is over and booked: what he made goes from his hands onto its shelf, this one first (js/storehouse.js putAwayItems)
async function placeProductHome(was, name) {
      if (!was || !placeInHands(was)) return false;
      const n = name && state.unstoredItems.includes(name) ? name : state.unstoredItems.includes(was) ? was : null;
      if (!n) return false;
      placeMark(n);
      return typeof putAwayItems === 'function' ? putAwayItems() : false;
    }

// --- Stock ----------------------------------------------------------------------------------------------------
// As many of a stack beside a machine as he has of that supply in the Workshop, up to the whole stack
function placeStackLeft(key, max) {
      const n = typeof supplyOwned === 'function' ? supplyOwned(key) : null;
      if (!n || !(keptInWorkshop(n) > 0)) return 0;
      const s = typeof supplyOf === 'function' ? supplyOf(n) : null, left = s ? s.cur + (s.copies - 1) * s.per : max;
      return Math.max(1, Math.min(max, Math.ceil(Number.isFinite(left) ? left : max)));
    }
// A stack (list: its pieces, bottom first) shows what he has. Set right only while he is not in there and nobody looks
const placeStacks = [];
function placeStackShow(S) { const n = placeStackLeft(S.key, S.list.length); S.list.forEach((o, i) => { o.visible = i < n; }); }
function placeStack(key, re, list) {
      const S = { key, re, list };
      placeStacks.push(S);
      placeStackShow(S);
      return S;
    }
function placeStackTop(S) { return S.list.filter(o => o.visible).pop() || null; }
let _plV = null;
if (typeof perfEvery === 'function') perfEvery(1500, () => {
  if (typeof indoorTrip !== 'undefined' && indoorTrip.active) return;
  for (let i = placeStacks.length - 1; i >= 0; i--) {
    let top = placeStacks[i].list[0];
    if (!top) { placeStacks.splice(i, 1); continue; }
    top.getWorldPosition(_plV || (_plV = new THREE.Vector3()));
    while (top.parent) top = top.parent;
    if (top !== scene) { placeStacks.splice(i, 1); continue; }   // (its machine was built again)
    if (typeof camera === 'undefined' || !camera || camera.position.distanceTo(_plV) > 12) placeStackShow(placeStacks[i]);
  }
});
// The top one, or null. None left there: the new pack he brought goes there first, out of the tote (stand: back to where he takes from it)
async function placeStackReady(ctx, S, say, stand) {
      if (!placeStackTop(S) && await placeTakeBrought(ctx, S.re)) {
        ctx.say(say);
        await stand();
        const to = S.list[0].getWorldPosition(new THREE.Vector3());
        setCarriedObject(null, 0, { to: { x: to.x, y: to.y, z: to.z }, placed: o => { keloHandoffDispose(o); placeStackShow(S); } });
        await keloHandoffSettled();
      }
      if (!placeStackTop(S)) { placeStackShow(S); if (!placeStackTop(S) && S.list[0]) S.list[0].visible = true; }
      return placeStackTop(S);
    }
// The supply he brought for this job, as it lies there: in the tote he set down, or on the floor by itself
function placeBrought(re) {
      const is = o => o && o.parent && re.test(o.userData.itemName || '');
      const tote = typeof toteAt !== 'undefined' ? (typeof toteInArms === 'function' && toteInArms() ? carriedObject : toteAt.down) : null;
      const inTote = tote && tote.children.find(o => o !== tote.userData.box && o.userData.done && is(o));
      if (inTote) return inTote;
      const g = typeof keloHand !== 'undefined' ? keloHand.ghosts.find(q => is(q.obj)) : null;
      return g ? g.obj : null;
    }
// That very thing up into his hands. False: it is not here (or his hands are full)
async function placeTakeBrought(ctx, re) {
      const o = placeBrought(re);
      if (!o || (typeof carriedObject !== 'undefined' && carriedObject) || !garageCanCarry()) return false;
      await garageStepTo(ctx, o, o);
      const up = await garageBendTo(o, o);
      try {
        const i = keloHand.ghosts.findIndex(q => q.obj === o);
        if (i >= 0) keloHand.ghosts.splice(i, 1);
        scene.attach(o);
        Object.assign(o.userData, { done: false, jobPiece: true });
        setCarriedObject(o, 0, { lies: true });
        await keloHandoffSettled();
      } finally { if (up) await up(); }
      return typeof carriedObject !== 'undefined' && carriedObject === o;
    }
