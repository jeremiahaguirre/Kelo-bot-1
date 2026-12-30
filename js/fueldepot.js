// The fuel depot by the North Yard (Jeremiah, 2026-12-14: "a 30000L tanks near the north yard, one for desiel
// and one for gas, that kelo can refuel machines with but still has to ask for those to be refilled").
//
// Two 30,000 L above-ground tanks, part of the world (he did not build them): each ~3.0 m across and 4.4 m long
// (double-walled horizontal steel, est. from catalogue sizes), on saddles inside one concrete bund 12 x 8 m with
// 0.6 m walls, and a dispenser (pump cabinet, hose on a reel, meter) for each on the north apron. The spot,
// centre (-7, -138), was checked on the map (footprint and apron sampled every 0.8 u, edges included): clear of
// buildings (the North Yard's west building is 2.8 u east of the bund), roads, the rail corridor, the runway
// reserve, the plants, quarry and helipad; flat to 0.4 u; the road is 15 u from the apron.
//
// Road vehicles are driven to their pump. Tracked machines are never driven there (they go on a low-loader):
// he fills the towed 1,000 L fuel trailer (bowser) at the diesel pump, tows it out behind the pickup or the dump
// truck and pumps it into the machine; with nothing to tow it he carries 20 L jerry cans, one trip at a time.
// Every litre comes out of a tank. When a tank is down to 6,000 L (20 %) he asks for a tanker load through the
// Post Office like any other supply, and the delivery fills the tank. Fuel is free, as it always was.

const FUEL_DEPOT = {
  x: -7, z: -138,
  bund: { hw: 9.6, hd: 6.4, wallM: 0.6 },              // 12 x 8 m, 0.6 m walls
  capacityL: 30000, refillAtL: 6000, tankerL: 25000,
  pumpLpm: 40,                                          // a site dispenser's flow, est.
  bowserL: 1000,                                        // the towed fuel trailer
  canL: 20,                                             // a jerry can
  tank: { rM: 1.5, lenM: 4.4 },
  tanks: { diesel: { x: -11, z: -138, color: 0xfacc15, label: 'DIESEL' }, gasoline: { x: -3, z: -138, color: 0xdc2626, label: 'GASOLINE' } },
  pumps: { diesel: { x: -11, z: -145.6 }, gasoline: { x: -3, z: -145.6 } },
  bowserPark: { x: -15.5, z: -149.5 }   // by the diesel pump: the bowser is filled where it stands (its hose reaches)
};
const FUEL_DEPOT_FUELS = ['diesel', 'gasoline'];

// Levels are saved; a game from before the depot starts with both tanks full
function fuelDepotState() {
      if (!state.fuelDepot || typeof state.fuelDepot !== 'object') state.fuelDepot = { diesel: FUEL_DEPOT.capacityL, gasoline: FUEL_DEPOT.capacityL, bowserL: 0 };
      const D = state.fuelDepot;
      FUEL_DEPOT_FUELS.forEach(f => { if (!Number.isFinite(D[f])) D[f] = FUEL_DEPOT.capacityL; });
      if (!Number.isFinite(D.bowserL)) D.bowserL = 0;
      return D;
    }
function fuelDepotLevel(fuel) { return FUEL_DEPOT_FUELS.includes(fuel) ? fuelDepotState()[fuel] : 0; }
// Litres out of a tank: never more than it holds. Returns what really came out.
function fuelDepotDraw(fuel, litres) {
      if (!FUEL_DEPOT_FUELS.includes(fuel) || !(litres > 0)) return 0;
      const D = fuelDepotState(), got = Math.min(D[fuel], litres);
      D[fuel] = Math.round((D[fuel] - got) * 10) / 10;
      fuelDepotShow();
      fuelDepotCheck();
      return got;
    }
// A delivery into a tank: never past its 30,000 L. Returns what went in.
function fuelDepotFill(fuel, litres) {
      if (!FUEL_DEPOT_FUELS.includes(fuel) || !(litres > 0)) return 0;
      const D = fuelDepotState(), put = Math.min(FUEL_DEPOT.capacityL - D[fuel], litres);
      D[fuel] = Math.round((D[fuel] + put) * 10) / 10;
      fuelDepotShow();
      return put;
    }
function fuelDepotTankerAsk(fuel) { return `A tanker load of ${fuel} (${FUEL_DEPOT.tankerL.toLocaleString('en-US')} L)`; }
// Low tank: he asks for a tanker load, once (the request stays open until it is delivered)
function fuelDepotCheck() {
      FUEL_DEPOT_FUELS.forEach(fuel => {
        if (fuelDepotLevel(fuel) > FUEL_DEPOT.refillAtL) return;
        const ask = fuelDepotTankerAsk(fuel);
        if ((state.requestsToUser || []).some(r => !r.fulfilled && r.requestedGear === ask) || (state.mailbox || []).some(m => m.name === ask)) return;
        const why = `The ${fuel} tank at the North Yard depot is down to ${Math.round(fuelDepotLevel(fuel)).toLocaleString('en-US')} L of ${FUEL_DEPOT.capacityL.toLocaleString('en-US')}.`;
        if (typeof addItemRequest === 'function' && addItemRequest(ask, 'fuel', why, 'Fuel') && typeof showToast === 'function') showToast(`⛽ Kelo-1 asked for ${ask.toLowerCase()}`);
      });
    }

// --- The depot in the world ------------------------------------------------------------------------
let fuelDepotGroup = null, fuelDepotBowser = null;
const fuelDepotDials = {};
function fuelDepotLabel(text, sub, color) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256;
      const x = c.getContext('2d'); x.scale(2, 2);   // (drawn in 256 x 128, twice as fine)
      x.fillStyle = '#0b1220'; x.fillRect(0, 0, 256, 128);
      x.fillStyle = color; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.fillText(text, 128, 50);
      x.fillStyle = '#e2e8f0'; x.font = '28px monospace'; x.fillText(sub, 128, 100);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
      return { canvas: c, tex: t };
    }
function fuelDepotShow() {
      FUEL_DEPOT_FUELS.forEach(fuel => {
        const d = fuelDepotDials[fuel]; if (!d) return;
        const T = FUEL_DEPOT.tanks[fuel], x = d.canvas.getContext('2d');
        x.fillStyle = '#0b1220'; x.fillRect(0, 0, 256, 128);
        x.fillStyle = '#' + T.color.toString(16).padStart(6, '0'); x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.fillText(T.label, 128, 50);
        x.fillStyle = '#e2e8f0'; x.font = '28px monospace'; x.fillText(`${Math.round(fuelDepotLevel(fuel)).toLocaleString('en-US')} L`, 128, 100);
        d.tex.needsUpdate = true;
      });
      if (fuelDepotBowser && fuelDepotBowser.userData.dial) {
        const d = fuelDepotBowser.userData.dial, x = d.canvas.getContext('2d');
        x.fillStyle = '#0b1220'; x.fillRect(0, 0, 256, 128);
        x.fillStyle = '#facc15'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.fillText('DIESEL', 128, 48);
        x.fillStyle = '#e2e8f0'; x.font = '26px monospace'; x.fillText(`${Math.round(fuelDepotState().bowserL)} L`, 128, 98);
        d.tex.needsUpdate = true;
      }
    }
// Both are Blender models (tools/blender/buildings/fuel_depot.py, fuel_bowser.py; CC0) in metres, shown at 1.6
// units a metre; the drawn ones stand in until a file has loaded (and stay if it fails)
const FUEL_DEPOT_FILE = 'fuel-depot.glb', FUEL_BOWSER_FILE = 'fuel-bowser.glb';
function fuelDepotUseModel(g, drawn, file, parts) {
      if (typeof buildingModelFile !== 'function') return;
      buildingModelFile(file).then(tmpl => {
        if (!tmpl || !g.parent) return;
        const holder = new THREE.Group(); holder.scale.setScalar(1.6); holder.userData.buildingModel = file;
        for (const part of parts) { const n = tmpl.getObjectByName(part); if (n) { const c = n.clone(); holder.add(c); } }
        if (!holder.children.length) return;
        holder.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        drawn.visible = false;
        g.add(holder);
        g.userData.model = holder;
        // (its flat apron gives way to the one laid on the ground, fuelDepotApron)
        if (g === fuelDepotGroup) holder.traverse(o => { if (o.isMesh && /apron/i.test(o.name)) o.visible = false; });
      });
    }
// The depot's colliders: the model's own footprint (js/buildingfootprints.js, from the Blender pieces: the bund's
// walls, the tanks on their saddles, the dispensers, the pipes), each a box with its bounding radius (js/scene.js
// obstacleBox: the walk grid, pathBlockedGrid, scans o.r + his radius round each obstacle; the first collider, a
// bund box without r, marked only a 1.5 u patch at its middle and the walk to a pump ran into the bund's wall:
// live 2026-12-21, 'stuck' at (-8.2, -131.0)). With no footprint list, the whole bund as one box.
function fuelDepotObstacles() {
      const F = FUEL_DEPOT, boxes = typeof BUILDING_FOOTPRINTS !== 'undefined' ? BUILDING_FOOTPRINTS[FUEL_DEPOT_FILE] : null, k = 1.6;
      const mk = (x, z, hw, hd) => ({ x, z, hw, hd, rot: 0, r: Math.hypot(hw, hd), building: true, fuelDepot: true });
      if (boxes && boxes.length) return boxes.map(([x0, z0, x1, z1]) => mk(F.x + (x0 + x1) / 2 * k, F.z + (z0 + z1) / 2 * k, (x1 - x0) / 2 * k, (z1 - z0) / 2 * k));
      return [mk(F.x, F.z, F.bund.hw, F.bund.hd), ...FUEL_DEPOT_FUELS.map(f => ({ x: F.pumps[f].x, z: F.pumps[f].z, r: 0.9, fuelDepot: true }))];
    }
// A box with writing on its front (+z): the five plain sides are one piece for the graphics card, the front the other. (With a
// material for each side it was drawn in six pieces, in the picture and in the shadows)
function fuelDepotFaceBox(w, h, d) {
      const geo = new THREE.BoxGeometry(w, h, d), i = Array.from(geo.index.array);
      geo.setIndex([...i.slice(0, 24), ...i.slice(30, 36), ...i.slice(24, 30)]);
      geo.clearGroups(); geo.addGroup(0, 30, 0); geo.addGroup(30, 6, 1);
      return geo;
    }
// The apron the trucks stand on, laid on the ground as it runs. (One flat slab at the height of the highest ground under the bund lay
// 0.4 u over the lane: wheels and his feet went through it.) Each pump gets a concrete foot down to it
function fuelDepotApron(g, y0) {
      const F = FUEL_DEPOT, w = F.bund.hw * 2, d = 12, geo = new THREE.PlaneGeometry(w, d, 24, 15).rotateX(-Math.PI / 2), P = geo.attributes.position, z0 = -F.bund.hd - 6;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i) + z0; P.setY(i, getIslandGroundHeight(F.x + x, F.z + z) - y0 + 0.03); }
      geo.computeVertexNormals();
      const a = new THREE.Mesh(geo, floorMaterial('concrete', { color: 0x8f8a82, snow: true })); a.position.set(0, 0, z0); a.receiveShadow = true; a.name = 'depot_ground_slab'; a.userData.solidPass = 'the ground itself'; g.add(a);
      FUEL_DEPOT_FUELS.forEach(f => { const q = F.pumps[f], low = getIslandGroundHeight(q.x, q.z) - y0, h = Math.max(0.05, 0.02 - low + 0.1); const o = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 1.3), floorMaterial('concrete', { color: 0xaaa69d })); o.position.set(q.x - F.x, 0.02 - h / 2, q.z - F.z); o.receiveShadow = true; o.name = 'pump_foot'; g.add(o); });
    }
// (no grass through its concrete: the apron and the floor inside the bund's walls, BUG-464)
if (typeof grassFloorRects === 'function') {
  const fuelDepotBaseGrass = grassFloorRects;
  grassFloorRects = function () {
      const F = FUEL_DEPOT, list = fuelDepotBaseGrass();
      return fuelDepotGroup ? list.concat({ minX: F.x - F.bund.hw, maxX: F.x + F.bund.hw, minZ: F.z - F.bund.hd - 12, maxZ: F.z + F.bund.hd }) : list;
    };
}
function buildFuelDepot3D() {
      if (fuelDepotGroup || typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return fuelDepotGroup;
      const U = 1.6, F = FUEL_DEPOT, g = new THREE.Group();
      g.name = 'fuel-depot';
      // the slab sits level at the highest ground under it (the spot is flat to 0.32 u)
      let y0 = -Infinity;
      for (let dx = -F.bund.hw; dx <= F.bund.hw; dx += 2) for (let dz = -F.bund.hd - 12; dz <= F.bund.hd; dz += 2) y0 = Math.max(y0, getIslandGroundHeight(F.x + dx, F.z + dz));
      g.position.set(F.x, y0, F.z);
      const conc = floorMaterial('concrete', { color: 0xaaa69d });
      const steel = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45, metalness: 0.55 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6, metalness: 0.4 });
      const hoseM = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
      const drawn = new THREE.Group(); drawn.name = 'fuel-depot-drawn'; g.add(drawn);
      const box = (w, h, d, m, x, y, z, parent = drawn) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
      // bund: floor slab, four 0.6 m walls 0.25 m thick; the apron north of it for the trucks
      box(F.bund.hw * 2, 0.25, F.bund.hd * 2, conc, 0, 0.12, 0);
      const wh = F.bund.wallM * U, wt = 0.25 * U;
      box(F.bund.hw * 2, wh, wt, conc, 0, wh / 2, -F.bund.hd + wt / 2); box(F.bund.hw * 2, wh, wt, conc, 0, wh / 2, F.bund.hd - wt / 2);
      box(wt, wh, F.bund.hd * 2, conc, -F.bund.hw + wt / 2, wh / 2, 0); box(wt, wh, F.bund.hd * 2, conc, F.bund.hw - wt / 2, wh / 2, 0);
      fuelDepotApron(g, y0);
      FUEL_DEPOT_FUELS.forEach(fuel => {
        const T = F.tanks[fuel], P = F.pumps[fuel], tx = T.x - F.x, tz = T.z - F.z, r = F.tank.rM * U, len = F.tank.lenM * U, cy = 0.25 + 0.5 * U + r;
        // saddles, the double-walled shell (outer skin), dished ends, a colour band, manway and vent
        [-len * 0.3, len * 0.3].forEach(o => box(r * 1.6, 0.5 * U, 0.3 * U, dark, tx, 0.25 + 0.25 * U, tz + o));
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 28), steel);
        shell.rotation.x = Math.PI / 2; shell.position.set(tx, cy, tz); shell.castShadow = true; drawn.add(shell);
        [-1, 1].forEach(s => { const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), steel); cap.scale.y = 0.22; cap.rotation.x = s * Math.PI / 2; cap.position.set(tx, cy, tz + s * len / 2); drawn.add(cap); });
        const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.5 * U, 28, 1, true), new THREE.MeshStandardMaterial({ color: T.color, roughness: 0.5 }));
        band.rotation.x = Math.PI / 2; band.position.set(tx, cy, tz); drawn.add(band);
        box(0.6 * U, 0.25 * U, 0.6 * U, dark, tx, cy + r + 0.1 * U, tz + len * 0.2);
        box(0.08 * U, 1.2 * U, 0.08 * U, dark, tx + 0.4 * U, cy + r + 0.6 * U, tz - len * 0.25);
        const lbl = fuelDepotLabel(T.label, '30,000 L', '#' + T.color.toString(16).padStart(6, '0'));
        // (a plate on the tank's end, its box as deep as the end is round; a screen in its frame on the pump)
        const plate = new THREE.Mesh(fuelDepotFaceBox(1.6 * U, 0.8 * U, r * 0.25), [dark, new THREE.MeshStandardMaterial({ map: lbl.tex, roughness: 0.5 })]);
        plate.position.set(tx, cy, tz - len / 2 - r * 0.125); plate.rotation.y = Math.PI; g.add(plate);
        // the dispenser on the apron: cabinet, meter (the tank's level), hose reel and nozzle, the pipe over the wall
        const px = P.x - F.x, pz = P.z - F.z, cab = box(0.9 * U, 1.9 * U, 0.5 * U, new THREE.MeshStandardMaterial({ color: T.color, roughness: 0.55 }), px, 0.95 * U, pz);
        const dial = fuelDepotLabel(T.label, '', '#ffffff');
        fuelDepotDials[fuel] = dial;
        const screen = new THREE.Mesh(fuelDepotFaceBox(0.7 * U, 0.35 * U, 0.03 * U), [dark, new THREE.MeshBasicMaterial({ map: dial.tex })]);
        screen.position.set(px, 1.45 * U, pz - 0.25 * U); screen.rotation.y = Math.PI; g.add(screen);
        const reel = new THREE.Mesh(new THREE.TorusGeometry(0.3 * U, 0.07 * U, 8, 20), hoseM);
        reel.position.set(px + 0.5 * U, 1.0 * U, pz); reel.rotation.y = Math.PI / 2; drawn.add(reel);
        box(0.06 * U, 0.06 * U, 0.3 * U, dark, px + 0.55 * U, 0.7 * U, pz - 0.3 * U);
        box(0.1 * U, 0.1 * U, Math.abs(tz - pz) - F.tank.lenM * U / 2, dark, px, 0.4 * U, (pz + tz - len / 2) / 2);
        cab.name = 'fuel-pump-' + fuel;
        // the nozzle on its hook on the pump's front, the hose from the reel (js/fuelhose.js)
        if (typeof fuelRig === 'function') fuelRig(fuel, g, new THREE.Vector3(px + 0.5 * U, 0.72 * U, pz - 0.08 * U), new THREE.Vector3(px + 0.3 * U, 1.02 * U, pz - 0.3 * U), new THREE.Vector3(0, 0, -1), fuel === 'diesel' ? 0x15803d : 0xb91c1c);
      });
      g.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = true; });
      scene.add(g);
      fuelDepotGroup = g;
      fuelDepotUseModel(g, drawn, FUEL_DEPOT_FILE, ['depot']);
      // what he walks round: the bund, and each pump
      if (typeof worldObstacles !== 'undefined') worldObstacles.push(...fuelDepotObstacles());
      buildFuelBowser3D();
      fuelDepotShow();
      return g;
    }
// The 1,000 L towed fuel trailer: parked by the depot, or behind whatever is towing it
let fuelBowserTow = null;
function buildFuelBowser3D() {
      if (fuelDepotBowser) return fuelDepotBowser;
      const U = 1.6, b = new THREE.Group(), drawn = new THREE.Group();
      b.name = 'fuel-bowser'; drawn.name = 'fuel-bowser-drawn'; b.add(drawn);
      // (drawn at the model's size, FUEL_BOWSER: origin between the axles, the coupling 1.975 m ahead)
      const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.4 });
      const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x * U, y * U, z * U); o.castShadow = true; drawn.add(o); return o; };
      add(new THREE.BoxGeometry(1.75 * U, 0.98 * U, 1.3 * U), yellow, -0.325, 0.97, 0);
      add(new THREE.BoxGeometry(2.6 * U, 0.1 * U, 1.0 * U), dark, 0.0, 0.43, 0);
      add(new THREE.BoxGeometry(0.7 * U, 0.08 * U, 0.08 * U), dark, 1.625, 0.43, 0);
      [-0.36, 0.36].forEach(x => [-1, 1].forEach(s => { const w = add(new THREE.CylinderGeometry(0.265 * U, 0.265 * U, 0.155 * U, 16), dark, x, 0.265, s * 0.7425); w.rotation.x = Math.PI / 2; }));
      const dial = fuelDepotLabel('DIESEL', '0 L', '#facc15');
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * U, 0.3 * U), new THREE.MeshBasicMaterial({ map: dial.tex }));
      scr.position.set(-1.235 * U, 1.1 * U, 0); scr.rotation.y = -Math.PI / 2; b.add(scr);
      b.userData.dial = dial;
      const P = FUEL_DEPOT.bowserPark;
      b.position.set(P.x, (typeof wheelFloorAt === 'function' ? wheelFloorAt : getIslandGroundHeight)(P.x, P.z), P.z);
      scene.add(b);
      fuelDepotBowser = b;
      // (its own nozzle, on the back by the pump cabinet, the hose from the reel in the lid: js/fuelhose.js)
      if (typeof fuelRig === 'function') fuelRig('bowser', b, new THREE.Vector3(-1.2 * U, 1.3 * U, -0.42 * U), new THREE.Vector3(-1.29 * U, 1.12 * U, -0.52 * U), new THREE.Vector3(-1, 0, 0), 0x15803d);
      fuelDepotUseModel(b, drawn, FUEL_BOWSER_FILE, ['bowser', 'jockey']);
      if (typeof keloEveryFrame === 'function') keloEveryFrame(fuelBowserFollow);
      return b;
    }
// The towed bowser's size, metres (1,000 L twin-axle site/road-tow bowser; a dealer listing's figures for one,
// 3,175 x 1,760 x 1,568 mm, approximate: not from a manufacturer's sheet). Its origin is between its axles, on the
// ground; the coupling at the drawbar's tip is hitchM ahead of it. hoseM: how far from it its hose reaches (at 6 m it was too short by a metre for the jaw crusher).
const FUEL_BOWSER = { lenM: 3.175, wM: 1.76, hM: 1.568, hitchM: 1.975, hoseM: 8 };
// Hitched or not: what stands round the truck, kept for a few steps by js/vehiclesolid.js, is looked at anew. (The trailer just hitched was still a stranger
// in it: the truck, setting off, was held by its own trailer)
function fuelTows(id) { fuelBowserTow = id; fuelDepotBowser.userData.solidMover = true;   // (and it is solid to him like any vehicle, just rolled up or not, js/solid.js)
      if (typeof vsNearNow !== 'undefined') vsNearNow.W = null; }
// The tow vehicle's hitch: the back of its body (js/machinepark.js parkBody), as [x, z]; its forward is (cos r, -sin r)
function fuelTowHitch(t, m) {
      const pb = typeof parkBody === 'function' ? parkBody(t, m) : null, back = pb ? pb.cx - pb.len / 2 : -3.0;
      const r = m.rotation.y;
      return [m.position.x + Math.cos(r) * back, m.position.z - Math.sin(r) * back];
    }
// Towed: the coupling rides on the hitch and the bowser trails it (its axles dragged toward the hitch, as a
// trailer's are), so it never jumps: it was rolled onto the hitch before this starts
function fuelBowserFollow() {
      if (!fuelBowserTow || !fuelDepotBowser || typeof vehicleMeshes === 'undefined') return;
      const m = vehicleMeshes[fuelBowserTow], t = (state.vehicles || []).find(v => v.id === fuelBowserTow);
      if (!m || !t) return;
      const [hx, hz] = fuelTowHitch(t, m), b = fuelDepotBowser.position, L = FUEL_BOWSER.hitchM * 1.6;
      let dx = hx - b.x, dz = hz - b.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
      const x = hx - dx * L, z = hz - dz * L;
      fuelDepotBowser.position.set(x, (typeof wheelFloorAt === 'function' ? wheelFloorAt : getIslandGroundHeight)(x, z), z);
      fuelDepotBowser.rotation.y = Math.atan2(-dz, dx);
    }
// Where the bowser's coupling is now, [x, z]
function fuelBowserCoupling() {
      const b = fuelDepotBowser, r = b.rotation.y, L = FUEL_BOWSER.hitchM * 1.6;
      return [b.position.x + Math.cos(r) * L, b.position.z - Math.sin(r) * L];
    }
// Where he stands to roll the bowser onto the hitch: beside its drawbar, within reach of the coupling (2.4 u,
// 1.5 m), clear of every box (the backed-up truck's own parked box) and of the bowser's body. (Live: the spot 1.4 u
// to the side of the coupling was inside the truck's box, the walk's goal became the box's edge where he already
// stood, the walk "arrived" at once 8.5 u away and the hitch gave up, twice in 1 s.)
// How far he walks to there from where he is, or Infinity when there is no way
function fuelWalkLength(x, z) {
      if (typeof findPath !== 'function' || state.riding) return 0;
      const was = currentPathPartial, r = findPath({ x: state.botPos.x, z: state.botPos.z }, { x, z }), ok = !currentPathPartial && Array.isArray(r);
      currentPathPartial = was;
      let L = ok ? 0 : Infinity, a = state.botPos;
      if (ok) for (const q of r) { L += Math.hypot(q.x - a.x, q.z - a.z); a = q; }
      return L;
    }
function fuelDrawbarSpot(cx, cz, r) {
      const ux = Math.cos(r), uz = -Math.sin(r), nx = Math.sin(r), nz = Math.cos(r), U = 1.6;
      const bx = cx - ux * FUEL_BOWSER.hitchM * U, bz = cz - uz * FUEL_BOWSER.hitchM * U;   // the bowser's origin
      const pad = (typeof KELO_RADIUS === 'number' ? KELO_RADIUS : 0.55) + 0.1;
      const offBowser = (x, z) => {
        const dx = x - bx, dz = z - bz, a = dx * ux + dz * uz, b = dx * nx + dz * nz;
        const ea = Math.max(0, Math.abs(a) - FUEL_BOWSER.lenM * U / 2), eb = Math.max(0, Math.abs(b) - FUEL_BOWSER.wM * U / 2);
        return Math.hypot(ea, eb) >= pad;
      };
      const clear = (x, z) => offBowser(x, z)
        && !(typeof worldObstacles !== 'undefined' && typeof obstacleProbe === 'function' && worldObstacles.some(o => o.hw !== undefined && obstacleProbe(o, x, z).d < pad))
        && !(typeof pointBlocked === 'function' && pointBlocked(x, z, { x, z }));
      let best = null;
      for (const s of [0.3, 0.7, 1.1]) for (const l of [1.0, 1.4, 1.8, 2.2]) for (const side of [1, -1]) {
        const x = cx - ux * s + nx * l * side, z = cz - uz * s + nz * l * side, d = Math.hypot(x - cx, z - cz);
        // (and on the side he is on: over the drawbar, between truck and trailer, there is no way through)
        if (d > 2.4 || !clear(x, z)) continue;
        const w = d + fuelWalkLength(x, z);
        if (!best || w < best.w) best = { x, z, w };
      }
      return best ? { x: best.x, z: best.z } : { x: cx + nx * 1.4, z: cz + nz * 1.4 };
    }
// Hitching up: the truck backs up in line with the bowser, its hitch just short of the coupling (a posed stop);
// then he rolls the bowser the last bit on its jockey wheel onto the hitch (a walking pace, never a jump). False if
// the truck could not line up within reach of the jockey wheel (1.2 u, 0.2 rad).
const FUEL_HITCH_OUT = 32;   // units
// From ahead of the trailer, facing away from it: one curve in reverse that ends dead on the spot (js/manoeuvre.js drvLineUpPath). For driveVehicle's opts.planned; null:
// no room for it, the turn is searched for. (From 32 u ahead and 2 u aside the search found nothing in 70,000 looks, and no trailer was hitched)
function fuelBackLine(tow, goal, r) {
      if (typeof drvLineUpPath !== 'function' || typeof manPoseHits !== 'function') return null;
      return async from => {
        if (Math.cos(from.h - r - Math.PI / 2) < 0.7) return null;
        const me = drvSize(tow, vehicleMeshes[tow.id]), hard = manHardGrid(goal, from, me), others = drvOtherVehicles(me), fp = manFootprint(me), start = manPoseHits(from.x, from.z, from.h, me, hard, others, fp);
        const path = drvLineUpPath(from, from.h, goal, r + Math.PI / 2, me.turnR * 1.1, q => q[0].rev && q.every((o, i) => i % 2 || manPoseHits(o.x, o.z, o.h, me, hard, others, fp) <= start));
        return path ? { goal: { ...goal }, path } : null;
      };
    }
async function fuelHitchUp(tow) {
      const b = fuelDepotBowser, r = b.rotation.y, m = vehicleMeshes[tow.id];
      if (!m) return false;
      const pb = typeof parkBody === 'function' ? parkBody(tow, m) : null, back = pb ? pb.cx - pb.len / 2 : -3.0;
      const [cx, cz] = fuelBowserCoupling(), gap = 0.3;
      const goal = { x: cx - Math.cos(r) * (back - gap), z: cz + Math.sin(r) * (back - gap) };
      const lined = () => {
        const [hx, hz] = fuelTowHitch(tow, m), e = Math.atan2(Math.sin(m.rotation.y - r), Math.cos(m.rotation.y - r));
        return { d: Math.hypot(hx - cx, hz - cz), e: Math.abs(e), hx, hz };
      };
      for (let tryN = 0; tryN < 2; tryN++) {
        // (facing the wrong way between the depot and the parked machines there is no room for the dump truck to turn: the second time it goes
        // out to the open ground ahead of the trailer first, stands in line there and comes back in reverse)
        if (tryN) { const out = { x: goal.x + Math.cos(r) * FUEL_HITCH_OUT, z: goal.z - Math.sin(r) * FUEL_HITCH_OUT }; await driveVehicle(tow, out, `Turning the ${fuelPlain(tow)} round for the fuel trailer`, { rotY: r }); }
        if ((await driveVehicle(tow, goal, `Backing the ${fuelPlain(tow)} up to the fuel trailer`, { rotY: r, planned: fuelBackLine(tow, goal, r) })) === false) { if (tryN) return false; continue; }
        const L = lined();
        if (L.d <= 1.2 && L.e <= 0.2) {
          // he walks to the drawbar and rolls it onto the hitch
          if (!(await fuelWalkTo(fuelDrawbarSpot(cx, cz, r), 0.8, 30000, 2))) return false;
          fuelSay('Hitching up the fuel trailer', 'Rolling it onto the hitch on the jockey wheel.');
          const sx = b.position.x, sz = b.position.z, dx = L.hx - cx, dz = L.hz - cz, ms = Math.max(800, L.d / 0.8 * 1000);
          // (rolled by hand onto the hitch, 1.2 u at the most: the truck itself is what it meets, js/scriptmoves.js)
          const roll = t => { const k = Math.min(1, t / ms); return { x: sx + dx * k, z: sz + dz * k, rotY: r }; };
          const ran = typeof smClock === 'function' ? smClock({ id: 'bowser', name: 'the fuel trailer' }, roll, ['kelo', tow.id]) : keloClock();
          for (;;) {
            if (ran.over && ran.over()) return false;
            const k = Math.min(1, ran() / ms), x = sx + dx * k, z = sz + dz * k;
            b.position.set(x, (typeof wheelFloorAt === 'function' ? wheelFloorAt : getIslandGroundHeight)(x, z), z);
            if (k >= 1) break;
            await fuelPause(16);
          }
          fuelTows(tow.id);
          fuelSay('Hitching up the fuel trailer', 'Pin in, safety chain on. The fuel trailer is hitched.');
          await fuelPause(1500);
          return true;
        }
      }
      fuelSay(null, `I couldn't line the ${fuelPlain(tow)} up with the fuel trailer.`);
      return false;
    }
// Where the truck stops beside a machine: the bowser behind it within its hose of where he stands to fuel it, on
// clear ground, and not on that spot (live: the truck stopped over his boarding spot and the walk there gave up)
// (off the runway and its taxiway: a drive there is sent elsewhere, js/agent.js runwayKeepOff, and the truck stood 19 u from the paver)
function fuelMayStop(x, z) { return typeof llOffRunway !== 'function' || llOffRunway(x, z); }   // (js/lowloader.js)
function fuelTowStopBeside(v) {
      const s = boardingSpot(v), ax = s.x - v.x, az = s.z - v.z, a0 = Math.atan2(az, ax);
      for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, Math.PI]) {
        const a = a0 + da, p = { x: s.x + Math.cos(a) * 9, z: s.z + Math.sin(a) * 9 };
        if (fuelMayStop(p.x, p.z) && (typeof obstacleClearAt !== 'function' || obstacleClearAt(p.x, p.z, 3.5))) return p;
      }
      return { x: s.x + Math.cos(a0) * 9, z: s.z + Math.sin(a0) * 9 };
    }
// On foot beside a machine with the fuel trailer there (BUG-473: the truck stopped in the gap by the excavator, he got out into it and there was no
// way round to the nozzle on the trailer's back: eight seconds without a step, and the trip was given up)
function fuelAt(p, r, o) { const c = Math.cos(r), s = Math.sin(r); return { x: p.x + c * o.x + s * o.z, z: p.z - s * o.x + c * o.z }; }
// What is drawn of a vehicle at the height of his body, as obstacles, standing at (x, z) heading r
function fuelDrawnBoxes(id, m, x, z, r) {
      if (typeof vsBoxes !== 'function' || typeof vsPlace !== 'function' || !m || !m.isObject3D) return [];
      return vsPlace(vsBoxes(id, m).out, x, 0, z, r).filter(b => b.y0 < 1.62 && b.y1 > 0.36).map(b => ({ x: b.x, z: b.z, hw: b.hl, hd: b.hw, rot: Math.atan2(-b.uz, b.ux) }));
    }
// What stands about but for the truck and the trailer where they are now (they will stand somewhere else)
function fuelWithoutRig(tow) {
      if (typeof worldObstacles === 'undefined') return [];
      const m = vehicleMeshes[tow.id], b = fuelDepotBowser, theirs = [...fuelDrawnBoxes(tow.id, m, m.position.x, m.position.z, m.rotation.y), ...fuelDrawnBoxes('bowser', b, b.position.x, b.position.z, b.rotation.y)];
      return worldObstacles.filter(o => o.parkedMachine !== tow.id && !o.fuelRig && !(o.drawn && theirs.some(q => obstacleProbe(q, o.x, o.z).d < 0.3)));
    }
// And all that stands round v, itself among it
function fuelRound(v, tow) {
      const boxes = (id, m) => (m ? fuelDrawnBoxes(id, m, m.position.x, m.position.z, m.rotation.y) : []), mesh = id => vehicleMeshes[id];
      const list = fuelWithoutRig(tow).filter(o => Math.hypot(o.x - v.x, o.z - v.z) < 60 + (o.hw === undefined ? Math.max(0, o.r || 0) : Math.hypot(o.hw, o.hd)));
      // (a vehicle with no box of its own is only known to his planner once he is near it, js/solid.js solidYardFrame)
      const boxed = new Set(list.map(o => o.parkedMachine));
      for (const q of state.vehicles || []) if (q.id !== tow.id && !boxed.has(q.id) && Math.hypot(q.x - v.x, q.z - v.z) < 40) list.push(...boxes(q.id, mesh(q.id)));
      return list;
    }
// With truck and trailer standing so (stop: { x, z, rotY, bowser: { x, z, rotY } }), can he walk from where he gets out to the nozzle and on to a filler
// its hose reaches? That filler, or null. `from`: where he is, once he is out
function fuelFootWay(v, tow, stop, round, from = null) {
      const rig = typeof fuelRigs !== 'undefined' ? fuelRigs.bowser : null, m = vehicleMeshes[tow.id];
      if (!rig || typeof pathLegSearch !== 'function' || typeof fuelFillers !== 'function') return null;
      const b = stop.bowser, by = fuelPumpSpot(fuelAt(b, b.rotY, rig.hook), fuelAt({ x: 0, z: 0 }, b.rotY, rig.out)), reel = fuelAt(b, b.rotY, rig.reel);
      if (!from) { const s = boardingSpot(tow), r = tow.rotY || 0, dx = s.x - tow.x, dz = s.z - tow.z, c = Math.cos(r), n = Math.sin(r); from = fuelAt(stop, stop.rotY, { x: dx * c - dz * n, z: dx * n + dz * c }); }
      const was = worldObstacles, room = (p, most) => {
        for (let d = 0; d <= most; d += 0.15) for (let k = 0; k < (d ? 16 : 1); k++) { const q = { x: p.x + Math.cos(k * Math.PI / 8) * d, z: p.z + Math.sin(k * Math.PI / 8) * d }; if (!pointBlocked(q.x, q.z, q)) return q; }
        return null;
      }, way = (p, q) => segmentClear(p.x, p.z, q.x, q.z, q) || !pathLegSearch(p, q, 8, PATH_FINE, true).partial;
      const rigs = [...fuelDrawnBoxes(tow.id, m, stop.x, stop.z, stop.rotY), ...fuelDrawnBoxes('bowser', fuelDepotBowser, b.x, b.z, b.rotY)];
      worldObstacles = round.concat(rigs);
      try {
        // (he steps down beside the door, the last bit up to a machine he goes on his own feet, js/fuelhose.js fuelStandAt)
        const a = room(from, 1.2), p = room(by, 0.6);
        if (!a || !p || !way(a, p)) return null;
        for (const F of fuelFillers(v, by)) {
          const L = fuelHoseWay(reel, F.at, fuelRoundBox(v)); let len = 0; for (let i = 1; i < L.length; i++) len += Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z);
          // (before the filler: where his walk takes him, and room there for the last step in to it. Any free spot near by was taken for it, and between
          // truck and bulldozer, 1.2 u apart, he stood with the nozzle in his hand)
          const s = fuelBefore(F.stand, F.face);
          if (len <= FUEL_BOWSER.hoseM * 1.6 && s && !pointBlocked(s.x, s.z, s) && !rigs.some(o => obstacleProbe(o, F.stand.x, F.stand.z).d < 0.5) && way(p, s)) return F;
        }
        return null;
      } finally { worldObstacles = was; }
    }
// Truck and trailer on his map while he fuels (null: off it again). What has just stopped comes onto it by itself only after 8 s (js/solid.js SOLID_YARD.STILL), and
// for those he walked at the truck he had just got out of, and gave up
function fuelRigOnMap(tow) {
      if (typeof worldObstacles === 'undefined') return;
      const m = tow && vehicleMeshes[tow.id], b = fuelDepotBowser, on = m ? [...fuelDrawnBoxes(tow.id, m, m.position.x, m.position.z, m.rotation.y), ...fuelDrawnBoxes('bowser', b, b.position.x, b.position.z, b.rotation.y)] : [];
      if (on.length || worldObstacles.some(o => o.fuelRig)) worldObstacles = worldObstacles.filter(o => !o.fuelRig).concat(on.map(o => ({ ...o, fuelRig: true })));
    }
// The same where they really stand, and he with them
async function fuelFootWayNow(v, tow) {
      // (what is drawn round him is put on his planner's map a little at a time, js/solid.js: that first)
      if (typeof solidYard !== 'undefined') for (let i = 0; i < 30 && (!solidYard.from || solidYard.job); i++) await fuelPause(100);
      const m = vehicleMeshes[tow.id], b = fuelDepotBowser;
      return fuelFootWay(v, tow, { x: m.position.x, z: m.position.z, rotY: m.rotation.y, bowser: { x: b.position.x, z: b.position.z, rotY: b.rotation.y } }, fuelRound(v, tow), { ...state.botPos });
    }
// The tow out to a machine as a straight pull past it: the truck goes to a point `via` well behind, then straight
// along a line beside the machine's boarding spot, or beside one of its fillers, to `goal`, so the bowser, trailing its hitch (fuelBowserFollow),
// is pulled into line and stops just past the spot, within its hose. (Live: a stop 9 u from the spot left the
// bowser trailing the way the truck came in, 13.2 u off; the hose reaches 9.6.) Of those from which he can walk to the nozzle and on to the filler the
// best few, the best first: fuelTowWay looks which of them truck and trailer get to. `not`: bowser stops that did not do
async function fuelTowLines(v, tow, not = []) {
      const spot = boardingSpot(v), m = vehicleMeshes[tow.id], U = 1.6;
      const pb = m && typeof parkBody === 'function' ? parkBody(tow, m) : null, back = pb ? pb.cx - pb.len / 2 : -3.0;
      const trail = -back + FUEL_BOWSER.hitchM * U;                     // truck origin to the bowser's origin, in line
      const front = pb ? pb.cx + pb.len / 2 : 3.0;                      // truck origin to its front
      const round = fuelRound(v, tow);
      // (inside the world with room for the truck, out of the home town, on dry ground, nothing solid in the way.
      // Live: a line whose start lay 4.9 u past the world's south edge, z -172: the truck stopped 9 u short of it)
      // (east of the valley, where the plants and the quarry are, the land itself: no line was ever found beside the crusher there)
      const inWorld = (x, z) => typeof WORLD_MIN_X === 'undefined' || (x > WORLD_MIN_X + 3 && x < WORLD_MAX_X - 3 && z > WORLD_MIN_Z + 3 && z < WORLD_MAX_Z - 3)
        || (x > WORLD_MAX_X - 3 && typeof groundTooSteep === 'function' && !groundTooSteep(x, z, 0.35, 1.2));
      // (how much room there is, 0 for none: 2.4 u to each side, or where nothing has that a hand's breadth past the truck's own side)
      const tight = (m && typeof drvSize === 'function' ? drvSize(tow, m).half : 1.6) + 0.35, no = {}, out = why => { no[why] = (no[why] || 0) + 1; return 0; };
      const roomAt = (x, z) => {
        if (!inWorld(x, z)) return out('edge');
        if (typeof inTownNoVehicles === 'function' && inTownNoVehicles(x, z)) return out('town');
        if (typeof getAnalyticalGroundHeight === 'function' && typeof WATER_LEVEL === 'number' && getAnalyticalGroundHeight(x, z) < WATER_LEVEL + 0.2) return out('water');
        let d = 2.4; for (const o of round) { d = Math.min(d, obstacleProbe(o, x, z).d); if (d < tight) return out(o.parkedMachine ? 'machine' : o.drawn ? 'drawn' : 'solid'); }
        return d;
      };
      // (a few milliseconds a frame, no more)
      let t0 = performance.now(); const due = () => performance.now() - t0 > 6, breathe = async () => { await fuelPause(0); t0 = performance.now(); };
      const spots = [{ ...spot, nx: spot.x - v.x, nz: spot.z - v.z, more: 0 }];
      if (typeof fuelFillers === 'function') for (const F of fuelFillers(v, spot)) spots.push({ ...F.stand, nx: F.n.x, nz: F.n.z, more: 10 });
      const lines = [];
      const look = (s, at, run, tx, tz, more) => {
        const bx = at.x, bz = at.z;    // where the bowser stops
        if (Math.hypot(bx - s.x, bz - s.z) > FUEL_BOWSER.hoseM * U - 2 || not.some(q => Math.hypot(q.x - bx, q.z - bz) < 2)) return;
        const via = { x: bx - tx * run, z: bz - tz * run }, goal = { x: bx + tx * trail, z: bz + tz * trail };
        // (nothing stops on the runway's field: driveVehicle sends it to the yard beside it instead, js/agent.js runwayKeepOff. Told to stop at z -164 the truck
        // stood at -147, and turned about from there with the trailer on)
        if (!fuelMayStop(goal.x, goal.z) || !fuelMayStop(bx, bz)) { out('runway'); return; }
        let wide = 2.4;
        for (let k = 0, end = run + trail + front; wide; k = Math.min(end, k + 1.5)) { wide = Math.min(wide, roomAt(via.x + tx * k, via.z + tz * k)); if (k >= end) break; }
        if (!wide) return;
        const d = Math.hypot(via.x - tow.x, via.z - tow.z), along = d > 1 ? ((via.x - tow.x) * tx + (via.z - tow.z) * tz) / d : 1;
        lines.push({ via, goal, rotY: Math.atan2(-tz, tx), bowser: { x: bx, z: bz }, d, score: d + (18 - run) * 6 + more + (1 - along) * 10 + (2.4 - wide) * 12 });
      };
      // (beside the spot and square to it first; tilted up to 1 rad, a shorter straight run in, or the bowser
      // stopping a little before the spot, where the world's edge or something solid is in the way; a run in that
      // goes on the way the truck comes a little preferred)
      for (const s of spots) { const nl = Math.hypot(s.nx, s.nz) || 1, nx = s.nx / nl, nz = s.nz / nl;
        for (const run of [18, 12, 8]) for (const off of [2.5, 3.5, 4.5, 6]) for (const ang of [0, 0.5, -0.5, 1.0, -1.0]) for (const sh of [2, 0, -3, -6]) for (const sd of [1, -1]) {
          const c = Math.cos(ang), sn = Math.sin(ang), tx0 = -nz * sd, tz0 = nx * sd, tx = tx0 * c - tz0 * sn, tz = tx0 * sn + tz0 * c;
          look(s, { x: s.x + nx * off + tx * sh, z: s.z + nz * off + tz * sh }, run, tx, tz, Math.abs(ang) * 20 + (off - 2.5) * 4 + Math.abs(sh - 2) * 1.5 + s.more);
          if (due()) await breathe();
        } }
      // (nowhere beside it, a lane it fills itself: anywhere the hose comes from, whichever way the truck faces there)
      if (!lines.length) for (const s of spots) for (const run of [12, 6]) for (const off of [4, 6, 8, 10]) for (let k = 0; k < 16; k++) for (let j = 0; j < 16; j++) {
        look(s, { x: s.x + Math.cos(k * Math.PI / 8) * off, z: s.z + Math.sin(k * Math.PI / 8) * off }, run, Math.cos(j * Math.PI / 8), Math.sin(j * Math.PI / 8), 30 + off * 2 + s.more);
        if (due()) await breathe();
      }
      lines.sort((a, b) => a.score - b.score);
      const walks = typeof pathLegSearch === 'function' && typeof fuelRigs !== 'undefined' && fuelRigs.bowser, ways = [];
      for (const L of lines) {
        if (due()) await breathe();
        if (ways.length >= FUEL_TOW_TRIES) break;
        // (of those that lie close together and face the same way only the best)
        if (ways.some(q => Math.hypot(q.goal.x - L.goal.x, q.goal.z - L.goal.z) < 2.5 && Math.cos(q.rotY - L.rotY) > 0.95)) continue;
        if (!walks || fuelFootWay(v, tow, { ...L.goal, rotY: L.rotY, bowser: { ...L.bowser, rotY: L.rotY } }, round)) ways.push(L);
      }
      if (typeof drvNote === 'function') drvNote('fuel-lines', { lines: lines.length, foot: ways.length, no });
      return ways;
    }
function fuelTowTurn(tow) { const m = vehicleMeshes[tow.id], me = m && typeof drvSize === 'function' ? drvSize(tow, m) : null; return { turnR: me ? me.turnR : 8, planWidth: me ? me.wid + 0.8 : 4.8 }; }

// The way there for the truck with the trailer behind it, both looked at, forward only (js/lowloader.js articWayJob): to the first of these
// lines ({ goal, rotY }) it can get to. For driveVehicle's opts.planned; null: none, then it goes as before
const FUEL_TOW_BENDS = [1, 1.5, 2.2], FUEL_TOW_LOOKS = 15000, FUEL_TOW_TRIES = 12;
function fuelTowWay(tow, lines, v = null) {
      const m = vehicleMeshes[tow.id];
      if (!m || !fuelDepotBowser || typeof articWayJob !== 'function' || typeof drvSize !== 'function' || typeof drvCell !== 'function') return null;
      return async from => {
        const me = drvSize(tow, m), pb = parkBody(tow, m), U = 1.6, round = Math.max(me.half, FUEL_BOWSER.wM * U / 2) + 0.15, b = fuelDepotBowser.position;
        const x0 = me.cx - me.len / 2 + round, x1 = me.cx + me.len / 2 - round, n = Math.max(1, Math.ceil((x1 - x0) / round)), T = FUEL_BOWSER.lenM * U / 2, L = FUEL_BOWSER.hitchM * U;
        const B = { kp: pb.cx - pb.len / 2, Lt: L, front: Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * i / n), back: [L - T / 2, L, L + T - round], bx: b.x, bz: b.z, bends: FUEL_TOW_BENDS };
        // (only where both have room as they stop there)
        const stands = q => { if (q.rotY === undefined) return true; const h = q.rotY + Math.PI / 2, s = Math.sin(h), c = Math.cos(h); return articOn(B, articRoom(tow, from, [q.goal], round), q.goal.x, q.goal.z, h, q.goal.x + s * (B.kp - L), q.goal.z + c * (B.kp - L)).room > 0; };
        let askew = null;
        for (const q of lines.filter(stands).slice(0, FUEL_TOW_TRIES)) {
          const room = articRoom(tow, from, [q.goal], round);
          const way = await articInSlices(articWayJob(tow, { turnR: me.turnR }, from, { x: q.goal.x, z: q.goal.z, h: q.rotY === undefined ? undefined : q.rotY + Math.PI / 2 }, [q.goal], room, B, FUEL_TOW_LOOKS));
          if (!way.length) continue;
          const found = { goal: { ...q.goal }, path: [{ ...from, rev: false }, ...way.dense.map(p => ({ x: p.x, z: p.z, h: p.h, rev: false }))] };
          if (!v || q.rotY === undefined) return found;
          // (with the trailer as this way leaves it, 1 rad askew behind a short run in, not in line as the stop was chosen: can he get to the filler with the
          // hose? By the excavator he could not, and it was all pulled round to another place, 28 s and 53 u. Such a one only where there is no other)
          let bx = b.x, bz = b.z; for (const p of way.dense) ({ bx, bz } = articOn(B, null, p.x, p.z, p.h, bx, bz, false));
          const e = way.dense[way.dense.length - 1], hx = e.x + Math.sin(e.h) * B.kp, hz = e.z + Math.cos(e.h) * B.kp;
          if (fuelFootWay(v, tow, { x: e.x, z: e.z, rotY: e.h - Math.PI / 2, bowser: { x: bx, z: bz, rotY: Math.atan2(-(hz - bz), hx - bx) } }, fuelRound(v, tow))) return found;
          askew = askew || found;
        }
        return askew;
      };
    }

// --- Filling up ------------------------------------------------------------------------------------
const FUEL_TRACKED_TOW_RE = /pickup|dump ?truck/i;
// Tracked machines (by know-how key): never driven to the depot, the fuel is brought to them
const FUEL_TRACKED_KEYS = ['excavator', 'crusher', 'screenplant', 'rw-dozer', 'rw-paver'];
function fuelIsTracked(v) { const r = v && typeof knowHowRule === 'function' ? knowHowRule(v.name) : null; return Boolean(r && FUEL_TRACKED_KEYS.includes(r.key)); }
// He walks there (a blocked walk is tried again, a few times): true only when he is really there. Nothing puts
// him anywhere he did not walk.
async function fuelWalkTo(p, near = 1.2, ms = 60000, tries = 3) {
      const at = () => Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) <= near;
      for (let i = 0; i < tries && !at(); i++) {
        state.targetPos = { x: p.x, z: p.z };
        await waitForArrival(ms);
      }
      return at();
    }
// Drive it there: a long drive is taken in legs while it keeps getting closer (a single drive stops after its
// time); true once it is within 4 u
async function fuelDriveTo(v, p, label, opts) {
      let prev = Infinity;
      for (let leg = 0; leg < 6; leg++) {
        if ((await driveVehicle(v, p, label, opts)) === false) return false;
        const d = Math.hypot(v.x - p.x, v.z - p.z);
        if (d <= 4) return true;
        if (d > prev - 1) return false;
        prev = d;
      }
      return Math.hypot(v.x - p.x, v.z - p.z) <= 4;
    }
// It did not get to the pump the plain way, though it is close by: with its nose to the pump and a step beside the line, as one planned manoeuvre. (The fuel trailer
// stands half a unit into the mixer's way, and whether a turn past it was found hung on where it stopped to look, to a hand's breadth, BUG-617)
// In a full yard the wrecker's own bay has its nose on the gasoline pump's place: the pickup tried it nose on for five minutes and never got
// its fuel. A place another vehicle stands on is not tried, and it draws up alongside the pump instead, the way it comes from first
const FUEL_BESIDE = [1, 2, -1];
function fuelLinePlaces(v, p, pump) {
      const m = vehicleMeshes[v.id], me = m && typeof drvSize === 'function' ? drvSize(v, m) : null, all = FUEL_BESIDE.map(dx => ({ x: p.x + dx, z: p.z, rotY: -Math.PI / 2 }));
      if (pump && me) { const z = pump.z - me.half - 2.6, west = v.x > pump.x; if (Math.abs(z - p.z) < 3.8) all.splice(2, 0, ...(west ? [Math.PI, 0] : [0, Math.PI]).map(rotY => ({ x: pump.x, z, rotY }))); }
      const mine = parkRoomOf(v.kind, v), taken = q => state.vehicles.some(o => o.id !== v.id && vsInto(parkRoomBox(mine, q.x, q.z, q.rotY), parkRoomBox(parkRoomOf(o.kind, o), o.x, o.z, o.rotY), 0.1) > 0);
      const free = all.filter(q => !taken(q));
      return free.length ? free : all;
    }
const FUEL_BY_PUMP = 40;
async function fuelLineUp(v, p, label, pump = null) {
      const at = fuelLinePlaces(v, p, pump);
      for (const q of at) {
        if (v.broken || state.riding || Math.hypot(v.x - p.x, v.z - p.z) > FUEL_BY_PUMP) return false;
        if ((await driveVehicle(v, { x: q.x, z: q.z }, label, { rotY: q.rotY, oneOf: q !== at[at.length - 1] })) !== false && Math.hypot(v.x - p.x, v.z - p.z) <= 4) return true;
      }
      return false;
    }
// To the pump: the plain way, and held up right by it the line-up comes next at once (the mixer pressed on for the plain place for three minutes, with its
// nose at the fuel trailer, before the line-up had its turn). Shut out further off there is no other place: there he keeps on (js/drivekeep.js)
// Does the pump's hose reach a filler of v where it stands, and has he room at the nozzle and a way on foot with it to that filler?
function fuelInReach(v, fuel, pump) {
      const rig = typeof fuelRigs !== 'undefined' ? fuelRigs[fuel] : null, m = vehicleMeshes[v.id];
      if (!rig || !m || !pump || Math.hypot(v.x - pump.x, v.z - pump.z) > 20 || typeof fuelFillers !== 'function' || typeof pathLegSearch !== 'function') return false;
      const h = rig.home.localToWorld(rig.hook.clone()), by = fuelPumpSpot(h, rig.out.clone().transformDirection(rig.home.matrixWorld)), walk = { x: pump.x + 1.4, z: pump.z - 1.3 }, was = worldObstacles;
      worldObstacles = was.concat(fuelDrawnBoxes(v.id, m, m.position.x, m.position.z, m.rotation.y));   // (just stopped, it is not on his map yet)
      try {
        if (pointBlocked(walk.x, walk.z, walk) || pointBlocked(by.x, by.z, by)) return false;
        return fuelFillers(v, by).slice(0, 1).some(F => {
          const L = fuelHoseWay(h, F.at, fuelRoundBox(v)), s = fuelBefore(F.stand, F.face); let len = 0; for (let i = 1; i < L.length; i++) len += Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z);
          return len <= FUEL_BOWSER.hoseM * 1.6 && s && !pointBlocked(s.x, s.z, s) && (segmentClear(by.x, by.z, s.x, s.z, s) || !pathLegSearch(by, s, 8, PATH_FINE, true).partial);
        });
      } finally { worldObstacles = was; }
    }
async function fuelToPump(v, bay, label, pump, fuel = null) {
      if (await fuelDriveTo(v, bay, label, { oneOf: true })) return true;
      // (short of its place, but by the pump all the same: he fills it there, as a driver does. The mixer stopped 7 u short, at the fuel trailer, and he got in
      // again and drove a loop of 90 u, a minute, to stand 3 u nearer)
      if (fuel && !v.broken && !state.riding && fuelInReach(v, fuel, pump)) return true;
      if (Math.hypot(v.x - bay.x, v.z - bay.z) > FUEL_BY_PUMP && !v.broken && !state.riding && (await fuelDriveTo(v, bay, label))) return true;
      return fuelLineUp(v, bay, label, pump);
    }
function fuelPlain(v) { return String(v.name).replace(/^(an?|the)\s+/i, '').replace(/ with .*$/, ''); }   // ("180 hp row-crop tractor", not all it comes with)
function fuelTankL(v) { const S = typeof vehicleFuelSpec === 'function' ? vehicleFuelSpec(v) : null; return S ? S.tankL : 100; }   // (js/vehicles.js VEHICLE_FUEL)
function fuelNeedL(v) { return Math.max(0, (100 - fuelLeft(v)) / 100 * fuelTankL(v)); }
function fuelPour(v, litres) { v.fuel = Math.min(100, Math.round((fuelLeft(v) + litres / fuelTankL(v) * 100) * 1000) / 1000); }
function fuelPause(ms) { return new Promise(r => setTimeout(r, ms)); }
// The pump runs: litres at the dispenser's rate (shortened for play, never instant)
async function fuelNozzle(key, v, pour, say, to) { if (typeof fuelByNozzle === 'function') return fuelByNozzle(fuelRigs[key], v, pour, say, to); await pour(); return true; }   // (js/fuelhose.js)
async function fuelPumpWait(litres) {
      await fuelPause(Math.max(2500, Math.min(12000, litres / FUEL_DEPOT.pumpLpm * 60000 / 25)));
    }
function fuelSay(title, speech) {
      state.moodEmoji = '⛽';
      if (title) state.moodTitle = String(title).slice(0, 80);
      if (speech) state.speechBubble = speech;
      if (typeof renderAllUI === 'function') renderAllUI();
    }
function fuelTowVehicle() {
      return (state.vehicles || []).find(t => FUEL_TRACKED_TOW_RE.test(t.name) && !(t.broken) && fuelLeft(t) > 10 && !fuelIsTracked(t));
    }

// --- An empty tank, known before he climbs in (BUG-297) ---
// He used to climb into an empty vehicle to drive it to the pump, sit there, climb out, and again. Now the way there is
// worked out first: without the fuel for it he fills a jerry can at the pump, carries it over and pours it in, and drives
// after that. What never drives to a pump (aircraft, the snowmobile, a tank of a can or two) is filled by the can.
function fuelReaches(v, p) { return fuelLeft(v) > (Math.hypot(v.x - p.x, v.z - p.z) * 2 + 60) * fuelPerUnit(v); }   // (roads go round: twice the straight line)
function fuelByHand(v) { const t = vehicleTypeFor(v.name); return Boolean(t && t.mode && t.mode !== 'land') || fuelTankL(v) <= FUEL_DEPOT.canL * 2; }
// The can that stands ready by each pump (and by the farm's diesel tank once that is there)
const fuelCans = {};
function fuelCanStands(key, x, z) {
      if (fuelCans[key] || typeof scene === 'undefined' || !scene || typeof buildItemModel3D !== 'function' || typeof lifeSize !== 'function') return fuelCans[key] || null;
      const c = buildItemModel3D('A jerry can of ' + (key === 'farm' ? 'diesel' : key), { label: false });
      lifeSize(c, Infinity);
      const y = key !== 'farm' && fuelDepotGroup && fuelDepotGroup.position ? fuelDepotGroup.position.y : getIslandGroundHeight(x, z);
      c.position.set(x, y, z); c.name = 'fuel-can-' + key;
      scene.add(c);
      return (fuelCans[key] = c);
    }
// Where cans are filled: the depot's pump, or the farm's own tank for a farm machine
function fuelFarmTank(v) {
      return typeof farmMachineSpec === 'function' && farmMachineSpec(v) && typeof farmState === 'function' && ((farmState().buildings || {}).fueltank || {}).stage === 'done' && farmStock('diesel') >= 40;
    }
function fuelCanSource(fuel, farm = false) {
      if (farm) {
        const r = farmBuildingRect('fueltank'), x = r.x + r.hw + 1.4, z = r.z + 1;
        return { spot: { x, z }, can: fuelCanStands('farm', x, z + 0.8), draw: l => farmUse('diesel', l), back: l => farmAdd('diesel', l) };
      }
      const P = FUEL_DEPOT.pumps[fuel];
      return { spot: { x: P.x + 1.4, z: P.z - 1.3 }, can: fuelCanStands(fuel, P.x + 1.4, P.z - 0.45), draw: l => fuelDepotDraw(fuel, l), back: l => fuelDepotFill(fuel, l) };
    }
async function fuelCanTake(src, fuel) {
      if (typeof setCarriedObject !== 'function' || typeof buildItemModel3D !== 'function') return;
      setCarriedObject(buildItemModel3D('A jerry can of ' + fuel, { label: false }), 0, src.can && src.can.visible ? { from: src.can } : { inHand: true });
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      if (src.can) src.can.visible = false;
    }
// The can back on its place by the pump: set down there when he stands there with it
async function fuelCanBack(src) {
      if (typeof setCarriedObject !== 'function') return;
      const c = src.can, there = Math.hypot(state.botPos.x - src.spot.x, state.botPos.z - src.spot.z) <= 1.5;
      setCarriedObject(null, 0, c && there ? { to: c.position.clone(), real: true, placed: () => { c.visible = true; } } : null);
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      if (c) c.visible = true;
    }
// Enough for the way to `p` by the can. True when it is in the tank; he has the empty can in his hand then, and
// takes it along in the cab (fuelCanRide).
async function fuelCanFirst(v, fuel, p, src) {
      fuelSay(`Fetching a can of ${fuel} for the ${fuelPlain(v)}`, `The ${fuelPlain(v)} hasn't got the ${fuel} to get to the pump. A can first.`);
      return fuelByCans(v, fuel, { src, until: () => fuelReaches(v, p), keep: true, trips: 3 });
    }
function fuelCanRide(v) {
      if (typeof setCarriedObject !== 'function') return () => {};
      const t = setInterval(() => { if (state.riding === v.id) { clearInterval(t); setCarriedObject(null, 0, { stow: true }); } }, 50);
      return () => clearInterval(t);
    }

// One vehicle, filled from the depot. True once it is full (or as full as the tank allows).
async function fuelDepotRefuel(v, originLabel = 'Filling Up at the Depot', opts = {}) {
      const fuel = fuelNeededBy(v);
      if (!v || !FUEL_DEPOT_FUELS.includes(fuel) || !fuelDepotGroup) return false;
      if (fuelNeedL(v) < 1) return true;
      if (!keloIsFree()) return false;
      const farm = fuel === 'diesel' && fuelFarmTank(v);
      if (!farm && fuelDepotLevel(fuel) < 1) { fuelDepotCheck(); fuelSay(null, `The ${fuel} tank at the depot is empty. I've asked for a tanker.`); return false; }
      const byHand = fuelByHand(v), rule = knowHowRule(v.name);
      // (he has to know how to drive it, to take it to a pump)
      if (!byHand && !fuelIsTracked(v) && rule && state.knowHow && !state.knowHow[rule.key]) { readyToOperate(v.name, v); return false; }
      state.isPracticing = true;
      state.currentLocKey = 'custom';
      state.customPlaceName = farm ? 'his farm' : 'the fuel depot';
      let src = null, canOut = false, ride = null;
      try {
        if (farm) { const ok = await farmFuelUp(v); await farmPark(v); return ok; }
        if (fuelIsTracked(v)) return await fuelBringToMachine(v, fuel, opts.trips);
        if (byHand) return await fuelByCans(v, fuel, { trips: opts.trips });
        // (its nose stops a step and a half short of the pump, however long it is: the dump truck's stood on the very spot he pumps from, and
        // now that it is solid to him he could not get to the nozzle)
        const size = typeof vehicleSizeOf === 'function' ? vehicleSizeOf(v) : null, P = FUEL_DEPOT.pumps[fuel], bay = { x: P.x, z: P.z - Math.max(4.5, size ? Math.max(size.x, size.z) / 2 + 2.9 : 0) };
        if (!fuelReaches(v, bay)) {
          src = fuelCanSource(fuel);
          if (!(await fuelCanFirst(v, fuel, bay, src))) return false;
          canOut = true; ride = fuelCanRide(v);
        }
        fuelSay(`Driving the ${fuelPlain(v)} to the ${fuel} pump`);
        if (!(await fuelToPump(v, bay, `Driving the ${fuelPlain(v)} to the ${fuel} pump`, P, fuel))) return false;
        if (canOut) await fuelCanTake(src, fuel);
        if (!(await fuelWalkTo({ x: P.x + 1.4, z: P.z - 1.3 }, 1.2, 30000, 3))) return false;
        if (canOut) { await fuelCanBack(src); canOut = false; }
        let got = 0;
        const pour = async () => {
          got = fuelDepotDraw(fuel, fuelNeedL(v));
          fuelSay(`Filling the ${fuelPlain(v)} with ${fuel}`, `Nozzle in: ${Math.round(got)} L of ${fuel} from the depot tank.`);
          await fuelPumpWait(got);
          fuelPour(v, got);
        };
        if (!(await fuelNozzle(fuel, v, pour, w => fuelSay(w === 'over' ? `Taking the hose over to the ${fuelPlain(v)}` : 'Hanging the nozzle back on the pump')))) {
          // (no way to its filler where it stands: by the can then, never by itself)
          return await fuelByCans(v, fuel, { trips: opts.trips });
        }
        fuelDepotNote(`Filled the ${fuelPlain(v)}: ${Math.round(got)} L of ${fuel}`, originLabel);
        return fuelNeedL(v) < 1;
      } finally {
        if (ride) ride();
        if (canOut) await fuelCanBack(src);
        state.isPracticing = false;
      }
    }
// A tracked machine stays where it works: the fuel goes to it, in the towed bowser or, with nothing to tow it, in
// 20 L jerry cans he carries over
async function fuelBringToMachine(v, fuel, trips) {
      const tow = fuelTowVehicle(), D = fuelDepotState();
      if (!tow) return fuelByCans(v, fuel, { trips });
      const P = FUEL_DEPOT.pumps[fuel], park = FUEL_DEPOT.bowserPark, U = 1.6;
      // the bowser filled at the pump (what the machine needs, up to its 1,000 L), its hose over from where it stands
      const atPump = () => { const b = fuelDepotBowser.position; return Math.hypot(b.x - P.x, b.z - P.z) <= FUEL_BOWSER.hoseM * U; };
      const fill = async () => {
        if (!(await fuelWalkTo({ x: P.x + 1.4, z: P.z - 1.3 }, 1.2, 60000, 3))) return false;
        return fuelNozzle(fuel, { kind: 'bowser', mesh: fuelDepotBowser }, async () => {
          const into = fuelDepotDraw(fuel, Math.min(FUEL_DEPOT.bowserL - D.bowserL, fuelNeedL(v) + 20));
          fuelSay('Filling the fuel trailer', `${Math.round(into)} L of ${fuel} into the fuel trailer.`);
          await fuelPumpWait(into);
          D.bowserL = Math.round((D.bowserL + into) * 10) / 10;
          fuelDepotShow();
        }, w => fuelSay(w === 'over' ? 'Taking the hose over to the fuel trailer' : 'Hanging the nozzle back on the pump'));
      };
      const enough = () => D.bowserL >= Math.min(FUEL_DEPOT.bowserL, fuelNeedL(v)) - 0.5;
      // at its place by the pump: filled before the truck comes for it
      if (!enough() && atPump() && !(await fill())) return false;
      // hitch up: the truck brought over, backed up in line with the bowser, and the bowser rolled onto its hitch
      { const b = fuelDepotBowser.position, r = fuelDepotBowser.rotation.y;
        if (!(await fuelDriveTo(tow, { x: b.x + Math.cos(r) * 12, z: b.z - Math.sin(r) * 12 }, `Bringing the ${fuelPlain(tow)} to the fuel trailer`))) return false; }
      if (!(await fuelHitchUp(tow))) return false;
      try {
        // (left out of the hose's reach last time: towed over to the pump first)
        if (!enough()) {
          if (!atPump() && !(await fuelDriveTo(tow, { x: P.x + 3, z: P.z - 6 }, `Towing the fuel trailer to the ${fuel} pump`))) return false;
          if (!atPump() || !(await fill())) return false;
        }
        // out to the machine, pump it in
        let filler = null;
        { const lbl = `Towing the fuel trailer out to the ${fuelPlain(v)}`, not = [];
          // (forward only, js/lowloader.js articRoute: round to the run's start already facing along it, then straight on;
          // the trailer would be pushed by a backing manoeuvre)
          const r1 = n => Math.round(n * 10) / 10, note = (w, e) => { if (typeof drvNote === 'function') drvNote(w, e); };
          for (let tryN = 0; tryN < 3 && !filler; tryN++) {
            const lines = await fuelTowLines(v, tow, not), line = lines[0];
            fuelRigOnMap(null);
            if (tryN && !line) { fuelRigOnMap(tow); break; }
            // (the best of them that has room for truck and trailer all the way, BUG-472; none: toward the best by whatever way it finds, and looked at anew from there)
            let there = false;
            if (line) {
              let goal = line.goal; const plan = fuelTowWay(tow, lines, v), planned = plan && (async from => { const w = await plan(from); if (w) goal = w.goal; note('fuel-way', { found: Boolean(w), goal: [r1(goal.x), r1(goal.z)] }); return w; });
              await driveVehicle(tow, line.goal, lbl, { rotY: line.rotY, via: line.via, towArtic: fuelTowTurn(tow), planned });
              there = Math.hypot(tow.x - goal.x, tow.z - goal.z) <= 4;
            }
            // (none, or it did not get there: to a stop beside the machine)
            if (!there) await fuelDriveTo(tow, fuelTowStopBeside(v), lbl);
            if (state.riding) return false;
            fuelRigOnMap(tow);
            // (where it stands now, and he beside it: with no way on foot from here it is pulled round to another place)
            filler = await fuelFootWayNow(v, tow);
            { const b = fuelDepotBowser, m = vehicleMeshes[tow.id]; note('fuel-stop', { foot: Boolean(filler), there, truck: [r1(m.position.x), r1(m.position.z), r1(m.rotation.y)], trailer: [r1(b.position.x), r1(b.position.z), r1(b.rotation.y)], he: [r1(state.botPos.x), r1(state.botPos.z)] }); }
            if (!filler) { const p = fuelDepotBowser.position; not.push({ x: p.x, z: p.z }); }
          } }
        // (the hose reaches from the bowser to where he fuels it)
        if (!filler) { const bp = fuelDepotBowser.position, s = boardingSpot(v); if (Math.hypot(bp.x - s.x, bp.z - s.z) > FUEL_BOWSER.hoseM * 1.6 + 2) { fuelSay(null, `The fuel trailer's hose doesn't reach the ${fuelPlain(v)} from there.`); return false; } }
        let give = 0;
        if (!(await fuelNozzle('bowser', v, async () => {
          give = Math.min(D.bowserL, fuelNeedL(v));
          fuelSay(`Fuelling the ${fuelPlain(v)} from the trailer`, `Hose over from the trailer: ${Math.round(give)} L of ${fuel}.`);
          await fuelPumpWait(give);
          D.bowserL = Math.round((D.bowserL - give) * 10) / 10;
          fuelPour(v, give);
          fuelDepotShow();
        }, w => fuelSay(w === 'over' ? `Taking the hose over to the ${fuelPlain(v)}` : 'Hanging the nozzle back on the trailer'), filler))) { fuelSay(null, `I can't get the hose to the ${fuelPlain(v)}'s filler from there.`); return false; }
        fuelRigOnMap(null);
        fuelDepotNote(`Fuelled the ${fuelPlain(v)} from the trailer: ${Math.round(give)} L`, 'Fuelling a Machine');
        // and the trailer back to its place by the pump, unhitched there: the truck comes in from the east and stops
        // where the bowser behind it is on its place (its hitch and drawbar behind the truck's back)
        { const m = vehicleMeshes[tow.id], pb = m && typeof parkBody === 'function' ? parkBody(tow, m) : null, back = pb ? pb.cx - pb.len / 2 : -3.0;
          // (in line, as it is to stand there; it was left 7 u off, askew)
          const home = { x: park.x - (FUEL_BOWSER.hitchM * U - back), z: park.z }, lbl = 'Taking the fuel trailer back to the depot', plan = fuelTowWay(tow, [{ goal: home, rotY: Math.PI }]);
          if (!plan || (await driveVehicle(tow, home, lbl, { planned: plan })) === false) await fuelDriveTo(tow, home, lbl); }
        return fuelNeedL(v) < 1;
      } finally {
        // unhitched where it stands, behind the truck (it never jumps back to its spot)
        fuelTows(null); fuelRigOnMap(null);
      }
    }
// Jerry cans, one a trip, until the tank is full (or `until`, or `trips` cans). `keep`: the empty can stays in his hand.
async function fuelByCans(v, fuel, { src = null, until = null, keep = false, trips = 14 } = {}) {
      src = src || fuelCanSource(fuel);
      const done = until || (() => fuelNeedL(v) < 1);
      let inHand = false, kept = false;
      try {
        for (let trip = 0; trip < trips && !done(); trip++) {
          fuelSay(`Fetching a can of ${fuel} for the ${fuelPlain(v)}`, trip ? `Another can for the ${fuelPlain(v)}: number ${trip + 1}.` : null);
          if (!(await fuelWalkTo(src.spot, 1.2, 90000, 3))) return false;
          const got = src.draw(Math.min(FUEL_DEPOT.canL, fuelNeedL(v)));
          if (!(got > 0)) return false;
          fuelSay(`Filling a can with ${fuel}`);
          await fuelPumpWait(got);
          if (!inHand) { await fuelCanTake(src, fuel); inHand = true; }
          fuelSay(`Carrying a can of ${fuel} to the ${fuelPlain(v)}`);
          const F = await fuelCanFiller(v);
          // (right in front of its filler; no way there: where he gets in)
          if (!(F && await fuelCanStand(F.stand)) && !(await fuelWalkTo(boardingSpot(v), 1.5, 90000, 3))) { src.back(got); return false; }
          fuelSay(`Pouring ${fuel} into the ${fuelPlain(v)}`, `Glug, glug: ${Math.round(got)} L into the ${fuelPlain(v)}.`);
          if (!(await fuelCanPour(v, F))) await fuelPause(2200);
          fuelPour(v, got);
        }
        if (inHand) fuelDepotNote(`Fuelled the ${fuelPlain(v)} with a jerry can`, 'Fuelling a Machine');
        kept = keep && inHand && done();
        if (inHand && !kept) { fuelSay('Taking the can back'); await fuelWalkTo(src.spot, 1.2, 90000, 2); }
        return done();
      } finally {
        if (inHand && !kept) await fuelCanBack(src);
      }
    }
// --- The can at the filler (BUG-302: he stood with his back to the truck, the can upright) ---
const FUEL_CAN = { stand: 1.1, heights: [1.35, 1.2, 1.45, 1.05, 0.9, 0.75, 0.6, 0.45], along: [-0.3, -0.2, -0.38, 0.1, 0, 0.25], hold: 0.27, flat: 0.45 };   // units; hold: his hands over the can's foot, of its height
// Its filler: a point on its side as high as he pours, toward its back, and where he stands before it. Found once a trip,
// a look a frame; the neck and its cap stay on the machine.
async function fuelCanFiller(v) {
      const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      if (!m || !m.parent || typeof keloGroup === 'undefined' || !keloGroup || typeof vehicleSizeOf !== 'function') return null;
      m.updateMatrixWorld(true);
      // (the one the pump's hose goes to, where it has one, js/fuelhose.js: one filler, one cap)
      for (const F of typeof fuelFillers === 'function' ? fuelFillers(v, state.botPos) : []) {
        const n = new THREE.Vector3(-Math.sin(F.face), 0, -Math.cos(F.face)), stand = { x: F.at.x + n.x * FUEL_CAN.stand, z: F.at.z + n.z * FUEL_CAN.stand };
        if (typeof boardingSpotInside === 'function' && boardingSpotInside(stand)) continue;
        const R = 0.046 * 1.6, z0 = 0.036 * 1.6, cap = F.cap;   // (the cap swings up about its top edge)
        m.userData.fuelNeck = { hinge: { rotation: { set x(a) { cap.rotation.x = a; cap.position.set(0, R - R * Math.cos(a), z0 - R * Math.sin(a)); } } } };
        return { p: F.at.clone(), n, stand, ground: getIslandGroundHeight(F.at.x, F.at.z) };
      }
      const at = (p, n) => ({ p, n, stand: { x: p.x + n.x * FUEL_CAN.stand, z: p.z + n.z * FUEL_CAN.stand } }), known = m.userData.fuelCanAt, turn = new THREE.Quaternion();
      const free = F => !(typeof boardingSpotInside === 'function' && boardingSpotInside(F.stand)) && Math.abs(getIslandGroundHeight(F.stand.x, F.stand.z) - F.ground) < 0.3;
      if (known) { const F = at(m.localToWorld(known.p.clone()), known.n.clone().applyQuaternion(m.getWorldQuaternion(turn))); F.ground = getIslandGroundHeight(F.p.x, F.p.z); if (free(F)) return F; }
      const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null, size = vehicleSizeOf(v), ray = new THREE.Raycaster(), from = new THREE.Vector3(), dir = new THREE.Vector3();
      if (!size) return null;
      const long = Math.max(size.x, size.z), wide = Math.min(size.x, size.z), a = v.rotY || 0, ux = Math.cos(a), uz = -Math.sin(a), ahead = size.x >= size.z ? [ux, uz] : [-uz, ux], out = [-ahead[1], ahead[0]];
      const near = Math.sign((state.botPos.x - v.x) * out[0] + (state.botPos.z - v.z) * out[1]) || 1, tries = [];
      if (type && type.mode === 'water') { const b = boardingSpot(v), d = Math.hypot(v.x - b.x, v.z - b.z) || 1; tries.push({ x: b.x, z: b.z, d: [(v.x - b.x) / d, (v.z - b.z) / d], fixed: b }); }
      else for (const side of [near, -near]) for (const k of FUEL_CAN.along) tries.push({ x: v.x + ahead[0] * long * k + out[0] * side * (wide / 2 + 1.5), z: v.z + ahead[1] * long * k + out[1] * side * (wide / 2 + 1.5), d: [-out[0] * side, -out[1] * side] });
      for (const t of tries) {
        const ground = getIslandGroundHeight(t.x, t.z);
        for (const h of FUEL_CAN.heights) {
          await keloNextFrame();
          ray.set(from.set(t.x, ground + h, t.z), dir.set(t.d[0], 0, t.d[1])); ray.far = wide / 2 + 1.5;
          const hit = ray.intersectObject(m, true).find(q => q.object.isMesh && q.object.visible && q.face);
          if (!hit || /glass|window|wheel|tire|tyre|rubber|track|lamp|light/i.test(hit.object.name + ' ' + (hit.object.material.name || ''))) continue;
          // (its side stands up there, and faces him)
          const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
          if (Math.abs(n.x * t.d[0] + n.z * t.d[1]) < 0.7) continue;
          const F = at(hit.point.clone(), new THREE.Vector3(-t.d[0], 0, -t.d[1])); F.ground = ground;
          if (t.fixed) F.stand = { ...t.fixed }; else if (!free(F)) continue;
          m.userData.fuelCanAt = { p: m.worldToLocal(F.p.clone()), n: F.n.clone().applyQuaternion(m.getWorldQuaternion(turn).invert()) };
          if (!m.userData.fuelNeck) fuelNeck(m);
          return F;
        }
      }
      return null;
    }
function fuelNeck(m) {
      const g = new THREE.Group(), K = m.userData.fuelCanAt, U = 1.6 / (m.getWorldScale(new THREE.Vector3()).x || 1), mat = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.55, metalness: 0.2 });
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * U, 0.036 * U, 0.03 * U, 20, 1, true), mat), cap = new THREE.Mesh(new THREE.CylinderGeometry(0.038 * U, 0.038 * U, 0.018 * U, 20), mat), hinge = new THREE.Group();
      mat.side = THREE.DoubleSide; neck.position.y = 0.012 * U; hinge.position.set(0, 0.03 * U, -0.04 * U); cap.position.z = 0.04 * U; hinge.add(cap); g.add(neck, hinge); g.name = 'fuel-neck';
      g.position.copy(K.p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), K.n); m.add(g); m.userData.fuelNeck = { g, hinge };
    }
// Right there, not just near it, and he stands still (tried again from where he stopped)
async function fuelCanStand(p) {
      const off = () => Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z);
      for (let i = 0; i < 3 && off() > 0.25; i++) { state.targetPos = { x: p.x, z: p.z }; if ((await waitForArrival(90000)) === false && off() > 4) return false; }
      if (off() > 0.6) return false;
      state.targetPos = { ...state.botPos };
      return true;
    }
// Where the can's spout is and which way it lies along, in its own frame
function fuelCanShape(obj) {
      const u = obj.userData; if (u.fuelCanShape) return u.fuelCanShape;
      obj.updateMatrixWorld(true);
      const inv = obj.matrixWorld.clone().invert(), all = new THREE.Box3(), cap = new THREE.Box3(), p = new THREE.Vector3(), M = new THREE.Matrix4();
      obj.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position, isCap = /cap/i.test((o.material && o.material.name || '') + ' ' + o.name); M.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(M); all.expandByPoint(p); if (isCap) cap.expandByPoint(p); } });
      const c = all.getCenter(new THREE.Vector3()), s = all.getSize(new THREE.Vector3()), byX = s.x >= s.z, spout = cap.isEmpty() ? new THREE.Vector3(byX ? all.max.x : c.x, all.max.y, byX ? c.z : all.max.z) : cap.getCenter(new THREE.Vector3());
      const along = byX ? new THREE.Vector3(Math.sign(spout.x - c.x) || 1, 0, 0) : new THREE.Vector3(0, 0, Math.sign(spout.z - c.z) || 1), across = new THREE.Vector3(-along.z, 0, along.x), k = obj.scale.x;
      return (u.fuelCanShape = { spout: spout.clone(), along, hands: [1, -1].map(q => c.clone().setY(all.min.y + s.y * FUEL_CAN.hold).addScaledVector(across, q * ((byX ? s.z : s.x) / 2 + 0.02 / k))) });
    }
let fuelStream = null;
// He faces the filler, the can comes up in both hands, tips with its spout at the neck, empties and comes down again. False: nothing to pour with.
async function fuelCanPour(v, F) {
      const obj = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.parent === keloGroup ? carriedObject : null, m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      if (!F || !obj || !m || typeof setKeloReach !== 'function' || Math.hypot(state.botPos.x - F.stand.x, state.botPos.z - F.stand.z) > 0.8) return false;
      const face = Math.atan2(F.p.x - state.botPos.x, F.p.z - state.botPos.z), here = { ...state.botPos };
      state.botRotY = face; state.microPose = 'normal';
      for (let i = 0; i < 30 && Math.abs(Math.atan2(Math.sin(keloGroup.rotation.y - face), Math.cos(keloGroup.rotation.y - face))) > 0.1; i++) await fuelPause(100);
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      if (carriedObject !== obj || obj.parent !== keloGroup) return false;
      const S = fuelCanShape(obj), k = obj.scale.x, lead = new THREE.Vector3(Math.sin(face), 0, Math.cos(face)), tilt = new THREE.Vector3(lead.z, 0, -lead.x), neck = m.userData.fuelNeck;
      const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), G = new THREE.Quaternion(), l = new THREE.Vector3(), rr = new THREE.Vector3(), w = new THREE.Vector3();
      const level = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), face - Math.atan2(S.along.x, S.along.z)), hold = obj.userData.armHold = { p: p0.clone(), q: q0.clone() };
      // (up: 0 as he carried it, 1 at the filler; tip: how far over, radians)
      const J = { up: 0, tip: 0 }, mouth = F.p.clone().addScaledVector(F.n, 0.07).setY(F.p.y + 0.09);
      const set = () => {
        T.setFromAxisAngle(tilt, J.tip).multiply(level); P.copy(S.spout).multiplyScalar(k).applyQuaternion(T).negate().add(mouth);
        keloGroup.updateMatrixWorld(true); keloGroup.worldToLocal(P); Q.copy(keloGroup.getWorldQuaternion(G).invert()).multiply(T);
        hold.p.lerpVectors(p0, P, J.up); hold.p.y += 0.12 * Math.sin(Math.PI * J.up); hold.q.slerpQuaternions(q0, Q, J.up);
        obj.position.copy(hold.p); obj.quaternion.copy(hold.q); obj.updateMatrixWorld(true);
      };
      const hands = () => { if (carriedObject !== obj) return null; set(); return { l: obj.localToWorld(l.copy(S.hands[0])), r: obj.localToWorld(rr.copy(S.hands[1])) }; };
      const still = () => carriedObject === obj && Math.hypot(state.botPos.x - here.x, state.botPos.z - here.z) < 0.3, ease = q => q * q * (3 - 2 * q);
      if (!fuelStream) { fuelStream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.15, transparent: true, opacity: 0.85 })); fuelStream.name = 'fuel-stream'; }
      setKeloReach(hands, 60000, { held: true });
      try {
        await fuelPause(450);
        await keloTween(1200, q => { J.up = ease(q); J.tip = 0.9 * ease(q); if (neck) neck.hinge.rotation.x = -2.1 * ease(Math.min(1, q * 1.6)); });
        scene.add(fuelStream);
        await keloTween(2600, q => {
          J.tip = 0.9 + 0.85 * ease(Math.min(1, q * 1.4)); set(); obj.localToWorld(w.copy(S.spout));
          const on = J.tip > 1.3 && q < 0.96, y = F.p.y + 0.01, h = Math.max(0.02, w.y - y); fuelStream.visible = on && still(); fuelStream.scale.set(0.014, h, 0.014); fuelStream.position.set((w.x + F.p.x) / 2, y + h / 2, (w.z + F.p.z) / 2);
        });
        fuelStream.visible = false;
        await keloTween(1100, q => { J.up = 1 - ease(q); J.tip = 1.75 * (1 - ease(Math.min(1, q * 1.3))); if (neck) neck.hinge.rotation.x = -2.1 * (1 - ease(Math.max(0, q * 1.6 - 0.6))); });
      } finally {
        scene.remove(fuelStream); if (neck) neck.hinge.rotation.x = 0;
        clearKeloReach(hands); delete obj.userData.armHold;
      }
      return true;
    }
function fuelDepotNote(text, originLabel) {
      if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({ time: originLabel, location: 'the fuel depot', mood: '⛽ Fuelled up', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, ${text}.` });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
    }

// The old way asked for a can for every empty tank. Diesel and gasoline now come from the depot while it has
// some; the tanks themselves are what he asks to have refilled.
if (typeof requestFuel === 'function') {
  const fuelDepotBaseRequest = requestFuel;
  requestFuel = function (fuel, why, v = null) {
      if (!FUEL_DEPOT_FUELS.includes(fuel) || !fuelDepotGroup) return fuelDepotBaseRequest(fuel, why);
      if (fuelDepotLevel(fuel) < 1) { fuelDepotCheck(); return; }
      fuelDepotQueue(fuel, v);
    };
}
if (typeof receiveFuel === 'function') {
  const fuelDepotBaseReceive = receiveFuel;
  receiveFuel = function (item) {
      const fuel = typeof fuelTypeOf === 'function' ? fuelTypeOf(item) : null;
      if (fuel && FUEL_DEPOT_FUELS.includes(fuel) && /tanker load/i.test(String(item))) {
        const m = String(item).match(/\(([\d,]+) ?L\)/), litres = m ? Number(m[1].replace(/,/g, '')) : FUEL_DEPOT.tankerL;
        const put = fuelDepotFill(fuel, litres);
        if (typeof forgetItem === 'function') forgetItem(item);
        fuelSay(null, `The ${fuel} tanker came: ${Math.round(put).toLocaleString('en-US')} L into the depot tank, now ${Math.round(fuelDepotLevel(fuel)).toLocaleString('en-US')} L.`);
        fuelDepotNote(`a tanker filled the ${fuel} tank at the depot (${Math.round(put).toLocaleString('en-US')} L)`, 'Fuel Delivery');
        return;
      }
      return fuelDepotBaseReceive(item);
    };
}
// An empty tank stops a drive before he climbs in, whoever asked for it; what it needs is seen to
if (typeof driveVehicle === 'function') {
  const fuelDepotBaseDrive = driveVehicle;
  driveVehicle = async function (v, target, label, opts) {
      if (v && !v.broken && !(opts && opts.seated) && state.riding !== v.id && fuelNeededBy(v) && fuelLeft(v) <= 0) { readyToOperate(v.name, v); return false; }
      return fuelDepotBaseDrive(v, target, label, opts);
    };
}
// Anything on this fuel that is low gets its turn at the depot, when he is free: one, then something else for a while
// (a save with many empty tanks had him at it without end). One a job waits for goes first and does not wait for that;
// one that could not be filled is left alone for a while, whoever asks.
const FUEL_REST_MS = 6 * 60000, FUEL_AUTO_CANS = 3;
const fuelWanted = new Set();
let fuelRestUntil = 0;
function fuelCooling(v) { return typeof activityCoolingDown === 'function' && activityCoolingDown('depot:' + v.id); }
function fuelDepotNext(fuel) {
      const rank = v => (fuelWanted.has(v.id) ? 0 : 2) + (fuelIsTracked(v) ? 1 : 0);   // (what can tow the fuel trailer before what needs it)
      return (state.vehicles || []).filter(v => fuelNeededBy(v) === fuel && state.riding !== v.id && !v.broken && !fuelCooling(v) && fuelLeft(v) < (fuelWanted.has(v.id) ? 99 : 60))
        .sort((a, b) => rank(a) - rank(b) || fuelLeft(a) - fuelLeft(b))[0] || null;
    }
// What else stands where one is filled (not what has to be filled there itself, nor what cannot be driven home)
function fuelAtPump(fuel, next) {
      const P = FUEL_DEPOT.pumps[fuel];
      return (state.vehicles || []).find(q => q !== next && state.riding !== q.id && !q.broken && Math.abs(q.x - P.x) < 4 && q.z < P.z && q.z > P.z - 9 && homeBayFor(q) && Math.hypot(q.x - homeBayFor(q).x, q.z - homeBayFor(q).z) > 2.2) || null;
    }
function fuelDepotQueue(fuel, wanted = null) {
      if (typeof doWhenFree !== 'function') return;
      if (wanted) { if (fuelCooling(wanted)) return; fuelWanted.add(wanted.id); }
      else if (Date.now() < fuelRestUntil) return;
      if (!fuelDepotNext(fuel)) return;
      doWhenFree(async () => {
        const v = fuelDepotNext(fuel);
        // (one queued while he was at another: that one was enough for now)
        if (!v || (!fuelWanted.has(v.id) && Date.now() < fuelRestUntil)) return;
        // (one that was filled and still stands at the pump goes home first: a game loaded while he was driving it home left it there, and he
        // drove up behind it with the next one again and again, BUG-544)
        const there = fuelAtPump(fuel, v);
        if (there && !(await returnVehicleHome(there))) coolDownActivity('depot:' + v.id);
        if (fuelCooling(v)) return;
        fuelWanted.delete(v.id);
        const had = fuelLeft(v), ok = await fuelDepotRefuel(v, undefined, { trips: FUEL_AUTO_CANS });
        if (!ok && !(fuelLeft(v) >= 25 && fuelLeft(v) > had) && typeof coolDownActivity === 'function') coolDownActivity('depot:' + v.id);
        fuelRestUntil = Date.now() + FUEL_REST_MS;
      }, { key: 'depot:' + fuel });
    }
function fuelDepotTick() {
      if (!fuelDepotGroup) return;
      fuelDepotCheck();
      FUEL_DEPOT_FUELS.forEach(fuel => {
        const P = FUEL_DEPOT.pumps[fuel]; fuelCanStands(fuel, P.x + 1.4, P.z - 0.45);
        if (fuelDepotLevel(fuel) < 1) return;
        if ((state.vehicles || []).some(v => fuelNeededBy(v) === fuel && fuelLeft(v) < 25 && state.riding !== v.id && !fuelCooling(v))) fuelDepotQueue(fuel);
      });
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { fuelDepotState(); buildFuelDepot3D(); FUEL_DEPOT_FUELS.forEach(f => fuelCanSource(f)); } catch (e) { console.warn('fuel depot init', e); }
    if (typeof perfEvery === 'function') perfEvery(30000, fuelDepotTick); else setInterval(fuelDepotTick, 30000);
  }, 1100));
}
