// Kelo-bot-1 — js/lashops.js
// Shopping in LA: the shops' shared building kit, and how Kelo-1 buys something. Shops sell EXTRAS
// only (looks, gadgets, decor, souvenirs, beach gear, treats, vehicles): his workshop and farm supplies
// still come only from the owner, through the Post Office.
//
// A shop (W.shops[id]) = { id, name, place, frame (its group: front centre on the street side, +z out
// of the door, x across), entryIn (just inside the door, shop-local), counter { x, z, faceY },
// browse: [{ x, z, faceY, reach: { x, y, z }, items: [catalog ids] }], catalog: [...] }
// A catalog item = { id, name, price, kind: 'wear'|'thing'|'toy'|'decor'|'food'|'vehicle'|'rental', wear?, ... }
//
// Buying: he walks in, looks at a display or two (reaching out to it), picks something he can afford
// and hasn't got, carries it to the counter, pays from his balance (walletSpend), and walks out with it
// in his hands. It goes in his bag (state.la.bag) and comes home with him on the train (laUnpackBag,
// js/latrip.js), where it is put with his other things (laDeliverPurchase).

// --- The building kit ---------------------------------------------------------------------------------
// A shop shell: floor, side and back walls, a roof (hidden while he is inside), the front left to the
// shop's own facade code. Frame: origin at the middle of the front wall on the ground, the shop runs
// back to z = -D, x from -Wd/2 to Wd/2.
function laShopShell(W, opts) {
      const M = laMaterials(), g = new THREE.Group();
      const { Wd, D, H = 6.4, wall = M.stucco, floor = M.concrete, x, z, ry = 0, name } = opts;
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      g.name = 'la-shop-' + (opts.id || name);
      const F = LA_CURB + 0.05;
      laBox(g, Wd, F, D, floor, 0, F / 2, -D / 2, { shadow: false });
      const inMat = opts.inner || M.white;
      // side and back walls (outside colour outside, a lighter lining in)
      [-1, 1].forEach(sd => { laBox(g, 0.3, H, D, wall, sd * (Wd / 2 - 0.15), H / 2, -D / 2); laBox(g, 0.02, H - 0.4, D - 0.4, inMat, sd * (Wd / 2 - 0.31), H / 2, -D / 2, { shadow: false }); });
      laBox(g, Wd, H, 0.3, wall, 0, H / 2, -D + 0.15);
      laBox(g, Wd - 0.6, H - 0.4, 0.02, inMat, 0, H / 2, -D + 0.31, { shadow: false });
      // the ceiling and the roof above it
      const roof = new THREE.Group();
      roof.userData.laKeep = true;
      roof.userData.laRoof = true;
      laBox(roof, Wd + 0.4, 0.35, D + 0.4, opts.roof || M.roof, 0, H + 0.18, -D / 2);
      laBox(roof, Wd + 0.56, 0.14, D + 0.56, opts.coping || M.concreteDark, 0, H + 0.38, -D / 2, { shadow: false });
      laBox(roof, Wd - 0.6, 0.05, D - 0.6, opts.ceiling || M.white, 0, H - 0.05, -D / 2, { shadow: false });
      g.add(roof);
      // light panels in the ceiling (glow all the time: shops are lit)
      const lit = laShopLampMat();
      for (let lx = -Wd / 2 + 3; lx < Wd / 2 - 2; lx += 4.5) for (let lz = -2.5; lz > -D + 2; lz -= 4.5) laBox(roof, 1.4, 0.06, 1.4, lit, lx, H - 0.1, lz, { shadow: false });
      // walkable floor proxy
      const fp = new THREE.Mesh(new THREE.BoxGeometry(Wd - 0.6, 0.1, D - 0.6), laMaterials().proxy);
      fp.position.set(0, F - 0.05, -D / 2);
      fp.userData.laKeep = true;
      g.add(fp);
      W.group.add(g);
      W.roofs = W.roofs || [];
      W.roofs.push({ roof, group: g, Wd, D, frontExtra: opts.frontExtra || null });
      return { g, roof, F, H, Wd, D };
    }
let laShopLamp = null;
function laShopLampMat() {
      return laShopLamp || (laShopLamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 1.3 }));
    }

// Shop-local to LA-local
function laShopToLocal(shop, x, z) {
      const g = shop.g || shop.frame, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y);
      return { x: g.position.x + x * c + z * s, z: g.position.z - x * s + z * c };
    }
function laShopYaw(shop, faceY) { return (shop.g || shop.frame).rotation.y + faceY; }

// A sign plane on a canvas (text, colours, font)
function laSignPlane(text, w, h, opts = {}) {
      const px = Math.max(256, Math.min(1024, Math.round(512 * w / Math.max(h, 0.1) / 4) * 4));
      const tex = laSignTexture(text, { bg: opts.bg === undefined ? '#111827' : opts.bg, fg: opts.fg || '#ffffff', w: px, h: Math.round(px * h / w), font: opts.font || `bold ${Math.round(px * h / w * 0.6)}px ${opts.family || 'Inter, Arial, sans-serif'}` });
      const mat = opts.glow ? new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opts.glow, transparent: opts.bg === null, roughness: 0.4 })
        : new THREE.MeshStandardMaterial({ map: tex, transparent: opts.bg === null, roughness: 0.6 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.userData.laKeep = true;
      return m;
    }

// Shelves of small product boxes (instanced): along a run from (x0,z0) to (x1,z1) facing faceY
function laProducts(parent, x0, z0, x1, z1, y0, rows, colors, size = [0.3, 0.36, 0.22], step = 0.42) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(len / step));
      const geo = new THREE.BoxGeometry(...size);
      // (one instanced mesh per shelf run, each item its own colour: one draw call, not one per colour)
      const pts = [];
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * (i + 0.5) / n, y0 + r * 0.62, z0 + (z1 - z0) * (i + 0.5) / n, colors[(i + r * 3) % colors.length]]);
      const im = new THREE.InstancedMesh(geo, laProductMat(), pts.length), m4 = new THREE.Matrix4(), c = new THREE.Color();
      pts.forEach(([x, y, z, col], i) => { m4.makeTranslation(x, y + size[1] / 2, z); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(col)); });
      im.castShadow = false; im.receiveShadow = true;
      im.userData.laKeep = true;
      parent.add(im);
    }
// The goods' shared material (white: each item's colour is its instance colour); made afresh for each LA build
let laProductMatCache = null;
function laProductMat() {
      if (!laProductMatCache || laProductMatCache.userData.disposed) {
        laProductMatCache = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
        laProductMatCache.addEventListener('dispose', () => { laProductMatCache.userData.disposed = true; });
      }
      return laProductMatCache;
    }

// A simple dress form / mannequin (torso on a stand), coloured clothes
function laMannequin(parent, x, z, ry, cloth, y = 0) {
      const g = new THREE.Group(), M = laMaterials();
      g.position.set(x, y, z); g.rotation.y = ry;
      const skin = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.5 });
      laCyl(g, 0.03, 0.03, 1.2, M.steel, 0, 0.6, 0, 6);
      laCyl(g, 0.18, 0.2, 0.04, M.steel, 0, 0.02, 0, 12);
      const body = laCyl(g, 0.2, 0.17, 0.8, cloth, 0, 1.5, 0, 12);
      body.scale.z = 0.7;
      laCyl(g, 0.24, 0.2, 0.75, cloth, 0, 0.95, 0, 12).scale.z = 0.75;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin);
      head.position.y = 2.05; head.castShadow = true; g.add(head);
      laCyl(g, 0.05, 0.05, 0.12, skin, 0, 1.93, 0, 8);
      parent.add(g);
      return g;
    }

// A shop counter with a till
function laCounter(parent, x, z, w, d, ry, mat, top) {
      const g = new THREE.Group(), M = laMaterials();
      g.position.set(x, LA_CURB + 0.05, z); g.rotation.y = ry;
      laBox(g, w, 1.0, d, mat, 0, 0.5, 0);
      laBox(g, w + 0.1, 0.06, d + 0.1, top || M.white, 0, 1.03, 0);
      laBox(g, 0.36, 0.26, 0.3, M.dark, w / 2 - 0.4, 1.19, 0);
      const scr = laBox(g, 0.32, 0.22, 0.02, new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x38bdf8, emissiveIntensity: 0.5 }), w / 2 - 0.4, 1.45, 0.02, { rx: -0.3 });
      laBox(g, 0.16, 0.1, 0.22, M.dark, w / 2 - 0.85, 1.11, 0.15, { shadow: false });
      parent.add(g);
      return g;
    }

// --- Shared visual polish helpers (laPol* prefix) -------------------------------------------------------
function laPolNightMat(W, opts = {}) {
      const mat = new THREE.MeshStandardMaterial({
        color: opts.color !== undefined ? opts.color : 0x1e293b,
        emissive: opts.emissive !== undefined ? opts.emissive : 0xffdf9e,
        emissiveIntensity: opts.day || 0,
        roughness: opts.roughness !== undefined ? opts.roughness : 0.4,
        metalness: opts.metalness !== undefined ? opts.metalness : 0.1
      });
      if (W) {
        W.nightMats = W.nightMats || [];
        W.nightMats.push({ mat, on: opts.on !== undefined ? opts.on : 1.4, day: opts.day || 0, prop: 'emissiveIntensity' });
      }
      return mat;
    }

function laPolSignNight(W, text, w, h, opts = {}) {
      const m = laSignPlane(text, w, h, { ...opts, glow: opts.day !== undefined ? opts.day : 0.15 });
      if (W && m.material && m.material.emissive) {
        W.nightMats = W.nightMats || [];
        W.nightMats.push({ mat: m.material, on: opts.on !== undefined ? opts.on : 1.6, day: opts.day !== undefined ? opts.day : 0.15, prop: 'emissiveIntensity' });
      }
      return m;
    }

function laPolRooftopUnits(parent, Wd, D, yTop, opts = {}) {
      const M = laMaterials();
      const hvacMat = opts.hvacMat || M.concrete;
      const grilleMat = M.dark;
      const cz = opts.cz !== undefined ? opts.cz : -D / 2;
      const cx = opts.cx || 0;
      const count = opts.count || (Wd > 16 ? 2 : 1);
      for (let i = 0; i < count; i++) {
        const ux = cx + (count === 1 ? 0 : (i - (count - 1) / 2) * Math.min(8, Wd * 0.35));
        const uz = cz + (i % 2 ? -1.4 : 1.4);
        const uw = opts.uw || 2.4, uh = opts.uh || 1.1, ud = opts.ud || 1.8;
        laBox(parent, uw, uh, ud, hvacMat, ux, yTop + uh / 2, uz);
        laBox(parent, uw * 0.72, 0.06, ud * 0.72, grilleMat, ux, yTop + uh + 0.03, uz, { shadow: false });
        laBox(parent, uw * 0.8, uh * 0.55, 0.06, grilleMat, ux, yTop + uh * 0.55, uz + ud / 2 + 0.02, { shadow: false });
        if (opts.ducts !== false) {
          laBox(parent, 0.45, 0.4, 2.2, M.steel, ux + uw * 0.25, yTop + 0.22, uz - ud / 2 - 1.0);
        }
      }
      if (opts.hatch) {
        laBox(parent, 1.3, 0.32, 1.3, M.concreteDark, cx - Wd * 0.28, yTop + 0.16, cz + D * 0.22);
        laBox(parent, 1.4, 0.08, 1.4, M.steel, cx - Wd * 0.28, yTop + 0.34, cz + D * 0.22);
      }
      if (opts.waterTank) {
        const tx = cx + Wd * 0.3, tz = cz - D * 0.22, ty = yTop;
        [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(([dx, dz]) => {
          laBox(parent, 0.14, 1.8, 0.14, M.steel, tx + dx, ty + 0.9, tz + dz);
        });
        laBox(parent, 1.8, 0.12, 1.8, M.steel, tx, ty + 1.82, tz);
        laCyl(parent, 1.0, 1.0, 2.2, M.boardwalk, tx, ty + 2.95, tz, 14);
        [2.3, 3.0, 3.6].forEach(hy => laCyl(parent, 1.03, 1.03, 0.06, M.steel, tx, ty + hy, tz, 14, { shadow: false }));
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.75, 14), M.concreteDark);
        cone.position.set(tx, ty + 4.4, tz); cone.castShadow = true; parent.add(cone);
      }
    }

function laPolSconce(W, parent, x, y, z, ry = 0, opts = {}) {
      const M = laMaterials();
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = ry;
      laBox(g, 0.16, 0.28, 0.08, M.steel, 0, 0, 0.04, { shadow: false });
      const lamp = laPolNightMat(W, { color: 0xfff3d6, emissive: opts.emissive || 0xffcf7a, on: opts.on || 2.0, day: 0.1 });
      laBox(g, 0.18, 0.24, 0.14, lamp, 0, 0.02, 0.14, { shadow: false });
      parent.add(g);
      return g;
    }

// --- Buying -------------------------------------------------------------------------------------------
// What he might buy here: affordable, not already his (wearables and things), and not more than one
// of each kind of vehicle he's allowed
function laShopChoices(shop) {
      const L = laState();
      const crowded = typeof keloInventoryCrowded === 'function' && keloInventoryCrowded();
      return shop.catalog.filter(it => {
        if (!walletCanAfford(it.price)) return false;
        if (it.kind === 'food' || it.kind === 'rental') return true;
        if (crowded) return false;
        return !L.bought.some(b => b.id === it.id) && !L.bag.some(b => b.id === it.id);
      });
    }

// Buy one thing (a chosen id, or his own pick). Assumes he is at the shop's door.
async function laShopVisit(shopId, wantId = null) {
      const W = laWorld, shop = W && W.shops && W.shops[shopId];
      if (!shop) return false;
      const S = (x, z, y) => { const p = laShopToLocal(shop, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.05 }; };
      laShowRoomOf(shop, true);
      state.moodTitle = `In ${shop.name}`;
      // in through the door
      await laWalkLocal([S(shop.door.x, shop.door.z + 1.2, LA_CURB), S(shop.entryIn.x, shop.entryIn.z)]);
      // look at a display or two
      const picks = laShopChoices(shop);
      let item = wantId ? shop.catalog.find(c => c.id === wantId && walletCanAfford(c.price)) : null;
      if (!item && picks.length) item = picks[Math.floor(Math.random() * picks.length)];
      const spots = shop.browse.slice().sort(() => Math.random() - 0.5);
      const look = item ? [shop.browse.find(b => b.items.includes(item.id)) || spots[0]] : spots.slice(0, 2);
      if (item && spots[0] !== look[0] && Math.random() < 0.6) look.unshift(spots[0]);
      // (the way back out retraces the last way in: every way in is clear of the fixtures)
      let back = [];
      for (const b of look) {
        if (!b) continue;
        back = b.via ? b.via : laAisleWay(shop, b);
        await laWalkLocal([...back.map(v => S(v.x, v.z)), S(b.x, b.z)]);
        laFace(laShopYaw(shop, b.faceY));
        const rp = laShopToLocal(shop, b.reach.x, b.reach.z), reach = new THREE.Vector3(rp.x + LA_ORIGIN.x, b.reach.y, rp.z + LA_ORIGIN.z);
        const fn = () => reach;
        if (typeof setKeloFocus === 'function') setKeloFocus(fn);
        await laWait(1200);
        if (typeof setKeloReach === 'function') setKeloReach(() => ({ l: null, r: reach }));
        await laWait(1100);
        if (typeof clearKeloReach === 'function') clearKeloReach();
        if (typeof clearKeloFocus === 'function') clearKeloFocus(fn);
        if (item && b.items.includes(item.id)) {
          // the thing comes off the display into his hands
          if (typeof setCarriedObject === 'function') setCarriedObject(laItemModel(item), 0, { from: reach.clone() });
          state.speechBubble = `${item.name}. ${walletMoney(item.price)}… I can afford that.`;
          await laWait(900);
        }
      }
      let bought = null;
      if (item) {
        // to the counter, and pay
        const c = shop.counter;
        back = c.via ? c.via : laAisleWay(shop, c);
        await laWalkLocal([...back.map(v => S(v.x, v.z)), S(c.x, c.z)]);
        laFace(laShopYaw(shop, c.faceY));
        await laWait(800);
        if (walletSpend(item.price, `${item.name} (${shop.name})`, 'la-shop')) {
          bought = { id: item.id, name: item.name, kind: item.kind, price: item.price, shop: shop.name, at: Date.now(), wear: item.wear || null, category: item.category || null };
          const L = laState();
          if (item.kind === 'food') laEatTreat(item);
          else if (item.kind !== 'rental') { L.bag.push(bought); L.bought.unshift(bought); if (L.bought.length > 120) L.bought.length = 120; }
          state.speechBubble = item.kind === 'food' ? `Thank you! ${item.name}.` : `Thank you! ${item.name} — it's coming home with me.`;
          if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({ time: 'In LA', location: shop.name + ', Los Angeles', mood: '🛍️ Bought something',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, at ${shop.name} in LA I bought ${item.name} for ${walletMoney(item.price)} with money I earned myself. ${item.kind === 'food' ? 'I enjoyed it right there.' : 'It\'s in my bag for the train home.'}` });
          await laWait(900);
          if (item.kind === 'food' && typeof setCarriedObject === 'function') setCarriedObject(null, 0, { stow: true });
          if (item.kind === 'wear') laWearNow(bought);
        } else if (typeof setCarriedObject === 'function') setCarriedObject(null);
      } else {
        state.speechBubble = picks.length ? 'Just looking today.' : `Nothing I can afford here right now (${walletMoney(walletBalance())}).`;
        await laWait(1000);
      }
      // out again, his purchase in his hands (into his bag at the door), back along the aisle
      const hereL = laShopToLocalInv(shop, laHere());
      const out = back.length ? back.filter(v => !v.start).reverse() : [{ x: shop.entryIn.x, z: hereL.z }];
      await laWalkLocal([...out.map(v => S(v.x, v.z)), S(shop.entryIn.x, shop.entryIn.z), S(shop.door.x, shop.door.z + 1.2, LA_CURB)]);
      laShowRoomOf(shop, false);
      if (bought && bought.kind !== 'food' && typeof setCarriedObject === 'function' && carriedObject) setCarriedObject(null, 0, { stow: true });
      if (typeof renderAllUI === 'function') renderAllUI();
      return Boolean(bought);
    }

// From where he stands to a spot in the shop: back to the shop's middle aisle (the line through its door),
// along it, then straight across to the spot (the fixtures stand either side of the aisle)
function laAisleWay(shop, to) {
      const here = laShopToLocalInv(shop, laHere()), ax = (shop.aisleX !== undefined ? shop.aisleX : shop.entryIn.x);
      // (shops with fixtures across their depth have a cross aisle at crossZ to get round them)
      // (the first point depends on where he started: marked, so a way back out leaves it out and keeps to the aisle)
      if (shop.crossZ !== undefined) return [{ x: here.x, z: shop.crossZ, start: true }, { x: ax, z: shop.crossZ }, { x: ax, z: to.z }];
      return [{ x: ax, z: here.z, start: true }, { x: ax, z: to.z }];
    }
// A treat eaten on the spot (ice cream): fuller and happier
function laEatTreat(item) {
      state.fullness = Math.min(100, (state.fullness || 0) + (item.fill || 12));
      state.happiness = Math.min(100, (state.happiness || 0) + 5);
    }

// The roof of the building he is in is hidden so the camera sees him inside; back on as he leaves
function laShowRoomOf(shop, inside) {
      const r = (laWorld.roofs || []).find(x => x.group === (shop.g || shop.frame));
      if (r) { r.roof.visible = !inside; if (r.frontExtra) r.frontExtra.visible = !inside; }
      laWorld.inside = inside ? shop.id : null;
      // the follow view looks down into the room while he is in it, then hands back to the usual view
      laTrip.room = inside ? shop : null;
      if (!inside) { laTrip.camCur = null; if (typeof exploreSyncFromCamera === 'function' && typeof exploreCam !== 'undefined' && exploreCam.ready) try { exploreSyncFromCamera(); } catch (e) {} }
      if (typeof laInteriorLight === 'function') laInteriorLight(inside ? shop : null);
    }

// A model of something he bought (for his hands and, at home, the Storehouse): the game's own item
// models where it knows the thing, a small wrapped box otherwise
function laItemModel(item) {
      let m = null;
      try { if (typeof buildItemModel3D === 'function') m = buildItemModel3D(item.model || item.name, { label: false }); } catch (e) { m = null; }
      if (!m) {
        m = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.24), new THREE.MeshStandardMaterial({ color: item.color || 0xd97706, roughness: 0.6 }));
        box.castShadow = true;
        m.add(box);
      }
      return m;
    }

// --- Home with him --------------------------------------------------------------------------------------
// Bought things become his like anything else he owns: wearables, gadgets, decor and souvenirs go in his
// belongings and to the Storehouse to be put away; a vehicle is parked at home. A note in his diary.
function laDeliverPurchase(it) {
      const name = String(it.name || '').slice(0, 80);
      if (!name) return;
      const cat = it.category || (typeof categorizeItem === 'function' ? categorizeItem(name, it.kind === 'toy' ? 'toy' : 'other') : 'other');
      if (it.kind === 'vehicle') {
        if (!state.toolInventory.includes(name)) state.toolInventory.unshift(name);
        if (typeof registerVehicle === 'function') registerVehicle(name);
      } else if (it.kind === 'toy' || cat === 'toy') {
        state.toys.unshift({ name, emoji: '🎁', from: 'LA' });
        state.unstoredItems.push(name);
      } else {
        state.belongings.unshift({ name, category: cat, emoji: it.kind === 'wear' ? '🕶️' : '🛍️', from: `${it.shop || 'a shop'} in LA` });
        state.unstoredItems.push(name);
      }
      if (it.kind === 'wear') { const L = laState(); L.wardrobe = L.wardrobe || []; if (!L.wardrobe.some(w => w.id === it.id)) L.wardrobe.push({ id: it.id, name, wear: it.wear }); }
    }

// --- Wearables: hats, glasses and the like on his head, from the LA shops -------------------------------------
// state.la.wardrobe [{ id, name, wear: { slot, kind, color } }], state.la.wearing { slot: id }
function laWearNow(it) {
      const L = laState();
      L.wardrobe = L.wardrobe || [];
      if (!L.wardrobe.some(w => w.id === it.id)) L.wardrobe.push({ id: it.id, name: it.name, wear: it.wear });
      L.wearing = L.wearing || {};
      if (it.wear) L.wearing[it.wear.slot] = it.id;
      laDressKelo();
    }
let laDressed = { group: null, sig: '' }, laStageCostume = null;
function laSetStageCostume(wearList) {
      laStageCostume = Array.isArray(wearList) && wearList.length ? wearList : null;
      laDressKelo();
    }
function laDressKelo() {
      if (typeof keloHead === 'undefined' || !keloHead) return;
      // (with the expansion off, nothing of it is on him)
      if (!laUnlocked()) { if (laDressed.group && laDressed.group.parent) laDressed.group.parent.remove(laDressed.group); laDressed = { group: null, sig: '' }; return; }
      const L = laState(), wearing = L.wearing || {}, ward = L.wardrobe || [];
      const list = laStageCostume
        ? laStageCostume.map((w, i) => ({ id: 'stage:' + (w.kind || i) + ':' + (w.color || ''), wear: w }))
        : Object.values(wearing).map(id => ward.find(w => w.id === id)).filter(Boolean);
      const sig = list.map(w => w.id).join('|') + '|' + keloHead.uuid;
      if (sig === laDressed.sig && laDressed.group && laDressed.group.parent === keloHead) return;
      if (laDressed.group && laDressed.group.parent) laDressed.group.parent.remove(laDressed.group);
      const g = new THREE.Group();
      g.name = 'la-wearables';
      list.forEach(w => { const m = laWearableMesh(w.wear || {}); if (m) g.add(m); });
      keloHead.add(g);
      laDressed = { group: g, sig };
    }
// Simple, readable shapes sized to his head (head top about 0.62 above the neck joint, face +z)
function laWearableMesh(w) {
      const col = new THREE.MeshStandardMaterial({ color: w.color || 0x222222, roughness: 0.55, metalness: w.metal ? 0.6 : 0.05 });
      const g = new THREE.Group();
      if (w.kind === 'fedora' || w.kind === 'hat') {
        laCyl(g, 0.36, 0.36, 0.03, col, 0, 0.66, 0, 24);
        laCyl(g, 0.22, 0.25, 0.2, col, 0, 0.77, 0, 20);
        laCyl(g, 0.255, 0.255, 0.05, new THREE.MeshStandardMaterial({ color: w.band || 0x7a2335 }), 0, 0.69, 0, 20);
      } else if (w.kind === 'tophat') {
        laCyl(g, 0.36, 0.36, 0.03, col, 0, 0.66, 0, 24);
        laCyl(g, 0.22, 0.22, 0.34, col, 0, 0.84, 0, 20);
        laCyl(g, 0.228, 0.228, 0.06, new THREE.MeshStandardMaterial({ color: w.band || 0xe11d48 }), 0, 0.7, 0, 20);
      } else if (w.kind === 'cap') {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), col);
        dome.position.y = 0.6; g.add(dome);
        laBox(g, 0.34, 0.025, 0.22, col, 0, 0.6, 0.3);
      } else if (w.kind === 'sunglasses') {
        const lens = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.1, metalness: 0.5 });
        [-1, 1].forEach(s => laBox(g, 0.13, 0.08, 0.02, lens, s * 0.09, 0.34, 0.31));
        laBox(g, 0.36, 0.02, 0.02, col, 0, 0.37, 0.31);
      } else if (w.kind === 'visor') {
        const vmat = new THREE.MeshStandardMaterial({ color: w.color || 0x38bdf8, emissive: w.color || 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.6, transparent: true, opacity: 0.85 });
        laBox(g, 0.38, 0.1, 0.04, vmat, 0, 0.35, 0.31, { shadow: false });
      } else if (w.kind === 'bandana' || w.kind === 'scarf') {
        laCyl(g, 0.2, 0.22, 0.1, col, 0, 0.02, 0, 16);
      } else if (w.kind === 'bowtie') {
        laBox(g, 0.11, 0.07, 0.03, col, -0.07, 0.03, 0.22, { rz: 0.22 });
        laBox(g, 0.11, 0.07, 0.03, col, 0.07, 0.03, 0.22, { rz: -0.22 });
        laBox(g, 0.04, 0.05, 0.04, col, 0, 0.03, 0.23);
      } else if (w.kind === 'badge') {
        const bmat = new THREE.MeshStandardMaterial({ color: w.color || 0xfacc15, emissive: w.color || 0xfacc15, emissiveIntensity: 0.35, metalness: 0.8, roughness: 0.25 });
        laCyl(g, 0.055, 0.055, 0.02, bmat, 0.14, -0.1, 0.24, 6, { rx: Math.PI / 2, shadow: false });
      } else if (w.kind === 'blush') {
        const pmat = new THREE.MeshStandardMaterial({ color: w.color || 0xfb7185, roughness: 0.7, transparent: true, opacity: 0.85 });
        [-1, 1].forEach(s => laCyl(g, 0.045, 0.045, 0.012, pmat, s * 0.15, 0.24, 0.295, 10, { rx: Math.PI / 2, shadow: false }));
      } else if (w.kind === 'star') {
        const smat = new THREE.MeshStandardMaterial({ color: w.color || 0xfde047, emissive: w.color || 0xfde047, emissiveIntensity: 0.4, roughness: 0.3 });
        laBox(g, 0.06, 0.06, 0.015, smat, 0.16, 0.25, 0.295, { rz: Math.PI / 4, shadow: false });
      } else if (w.kind === 'headphones') {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20, Math.PI), col);
        band.position.y = 0.32; g.add(band);
        [-1, 1].forEach(s => laCyl(g, 0.08, 0.08, 0.06, col, s * 0.3, 0.3, 0, 12, { rz: Math.PI / 2 }));
      } else return null;
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.layers.enable(LA_LAYER); } });
      return g;
    }

// A shopping trip as an LA activity, for each shop
function laShopActivity(id, weight = 1) {
      if (LA_ACTIVITIES.some(a => a.key === 'shop:' + id)) return;
      LA_ACTIVITIES.push({
        key: 'shop:' + id, place: id,
        weight: W => (W.shops && W.shops[id] && laShopChoices(W.shops[id]).length && !(typeof keloInventoryCrowded === 'function' && keloInventoryCrowded()) ? weight : weight * 0.25),
        async run(W) { await laGoTo(id, W); await laShopVisit(id); }
      });
    }

laOnReady(() => setTimeout(() => {
      // he wears what he chose in LA at home too
      try { if (state.la && state.la.wearing && Object.keys(state.la.wearing).length) laDressKelo(); } catch (e) {}
      setInterval(() => { try { if ((state.la && state.la.wearing && Object.keys(state.la.wearing).length) || laDressed.group) laDressKelo(); } catch (e) {} }, 3000);
    }, 2000));

// One warm light that goes into whichever room he is in (rooms are lit from their ceilings): always in
// the LA world so the count of lights never changes (no shader rebuilds), off while he is outdoors
function laInteriorLight(shop) {
      const W = laWorld;
      if (!W) return;
      if (!W.roomLight) {
        W.roomLight = new THREE.PointLight(0xfff1dc, 0, 46, 1.1);
        W.roomLight.layers.enable(LA_LAYER);
        W.group.add(W.roomLight);
      }
      const L = W.roomLight;
      if (!shop) { L.intensity = 0; return; }
      const r = (W.roofs || []).find(x => x.group === (shop.g || shop.frame));
      const D = r && r.D ? r.D : 14, H = shop.H || (r && r.H) || 6;
      const c = laShopToLocal(shop, 0, -D / 2);
      L.position.set(c.x, Math.max(3.5, H - 1.2), c.z);
      L.intensity = 90;
    }
LA_BUILDERS.push(function laRoomLight(W) { W.roomLight = new THREE.PointLight(0xfff1dc, 0, 46, 1.1); W.group.add(W.roomLight); });

// A building's inside (fixtures, stock): kept out of the building's own merge, merged by itself after
// LA is built, and only drawn while the camera is near (or he is inside): far away it is just the shell
let laInteriorList = [];
function laInteriorGroup(parent, floorY) {
      const g = new THREE.Group();
      g.position.y = floorY;
      g.userData.laKeep = true;
      g.userData.laInterior = true;
      parent.add(g);
      laInteriorList.push(g);
      return g;
    }
function laFinishInteriors(W) {
      // (called after all the buildings are built: their interiors are merged now, then shown by distance)
      W.interiors = laInteriorList.splice(0);
      // (under a roof: the sun never reaches in, so interiors cast no shadows; only the shop light lights them)
      W.interiors.forEach(g => { g.traverse(o => { if (o.isMesh) o.castShadow = false; }); try { laMergeStatic(g); } catch (e) {} g.userData.wp = g.getWorldPosition(new THREE.Vector3()); });
      // each roof (slab, ceiling, light panels) folded into a few meshes; it still hides as one when he goes in
      (W.roofs || []).forEach(r => { if (r.roof && !r.roof.userData.laMerged) { r.roof.userData.laMerged = true; try { laMergeStatic(r.roof); } catch (e) {} } });
      let next = 0;
      W.ticks.push(t => {
        if (t < next) return;
        next = t + 0.4;
        const c = camera.position, k = indoorTrip.pos;
        W.interiors.forEach(g => {
          const p = g.userData.wp, dc = Math.hypot(p.x - c.x, p.z - c.z), dk = k ? Math.hypot(p.x - k.x, p.z - k.z) : 1e9;
          g.visible = dc < 70 || dk < 30;
        });
      });
    }

// LA-local back into a shop's frame
function laShopToLocalInv(shop, p) {
      const g = shop.g || shop.frame, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), dx = p.x - g.position.x, dz = p.z - g.position.z;
      return { x: dx * c - dz * s, z: dx * s + dz * c };
    }
