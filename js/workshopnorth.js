// Kelo-bot-1 — js/workshopnorth.js
// Loaded after plantmodels.js (task 7b). His Workshop's north yard, over the range behind the Workshop
// (the pass and the yard's levelled land are WORKSHOP_LAND.pass / eastRoad / yard, js/workshopbuilding.js),
// at the south end of the runway field (RUNWAY_FIELD, js/agent.js):
//   - the GARAGE HALL: four tall bays for his big vehicles (a straight drive-through bay for the pickup
//     and its trailer, a plain bay, a heavy-duty column lift and a wash bay), doors on the south face
//     and the drive-through's back door on the north face. Vehicles that don't fit door 1 and the car
//     elevator (the concrete mixer truck) and anything he takes there on purpose are serviced here.
//   - the BIG HANGAR: two full-size build bays and three parking bays, a 20 t bridge crane, and a
//     50-unit door facing north onto its apron and the reserved taxiway to the field.
// Both are built at real size (1.6 units a metre) with the Workshop's building kit (machinemodels.js mm*,
// the ws* wall and exterior helpers, materials.js dressBuilding). Their roofs fade with the cutaway
// switch, the wall facing the camera fades while he is inside, and nothing of them is drawn while the
// range hides them from the camera; their insides fill in only when the camera is near (perfWatchBuilding).

// Footprints (world units; x, z the centre). The hall's doors face south (local +z = world +z); the
// hangar is turned round (local +z = world -z), so its door faces north.
const GARAGE_HALL = { x: 90, z: -127, w: 32, d: 26, h: 9.6, rise: 1.3, door: { w: 7.0, h: 7.4 } };   // (4.4 x 4.6 m, a truck bay's: the combine is 6.4 wide and high, the grader 5.6 wide, the mixer 6.2 high)
// The hall's bays (hall-local x across, every bay runs the full depth, 7.4 units wide)
const GARAGE_HALL_BAYS = [
  { key: 'g1', kind: 'through', label: 'BAY 1  •  DRIVE-THROUGH AND WASH', x: -12, w: 7.4, back: true },
  { key: 'g2', kind: 'lift', label: 'BAY 2  •  HEAVY LIFT 4 x 7.5 T', x: -4, w: 7.4, back: true },
  { key: 'g3', kind: 'bay', label: 'BAY 3  •  GARAGE BAY', x: 4, w: 7.4 },
  { key: 'g4', kind: 'garage', label: 'BAY 4  •  TWO-POST AND FOUR-POST LIFTS', x: 12, w: 7.4 }
];
// (the big trucks come in by bay 2's back door, Jeremiah 2026-12-23: with LA open the rail bridge's ramp leaves 8.8 m before the front doors. So the
// column lifts work there, on their wheels, and the bench and the roll cabinets that stood before that wall are between the bays)
const HALL_LIFT_BAY = GARAGE_HALL_BAYS.find(b => b.kind === 'lift');
// The column lifts' control console: beside the lane, not in it (0.8 further in, the grader and the combine were held by it and never got onto
// the lifts, BUG-445)
const HALL_CONSOLE = { x: HALL_LIFT_BAY.x - 4, z: -5.2, r: 0.4 };
const HALL_BENCH = { x: 8, z: -3.5, ry: -Math.PI / 2 };
const HALL_CABINETS = [[8, -5.8, -Math.PI / 2, 'red'], [0, -7.2, Math.PI / 2, 'red'], [0, -12.1, 0, 'blue']];   // the roll cabinets (x, z, turned)
function hallBenchCircles() {
      const B = HALL_BENCH;
      return [...[-1.5, 0, 1.5].map(k => ({ x: B.x + Math.cos(B.ry) * k, z: B.z - Math.sin(B.ry) * k, r: 0.6 })), ...HALL_CABINETS.map(([x, z]) => ({ x, z, r: 0.55 }))];
    }
const NORTH_HANGAR = { x: 34, z: -128, w: 56, d: 32, h: 12.5, rise: 1.6, door: { w: 50, h: 10 }, backDoor: 4.4, craneY: 11 };
// The big hangar's floor (hangar-local, door at +z): build bays 3 and 4 (each 22 x 16, room for a
// 10 m span aircraft or a full-size boat), a lane between them to the parking along the back wall
const NORTH_HANGAR_BAYS = [
  { key: 'build3', kind: 'build', label: 'BUILD BAY 3', x: -14.5, z: 1, w: 22, d: 16 },
  { key: 'build4', kind: 'build', label: 'BUILD BAY 4', x: 14.5, z: 1, w: 22, d: 16 },
  { key: 'lane2', kind: 'lane', label: 'LANE', x: 0, z: 2.5, w: 6, d: 23 },
  { key: 'park3', kind: 'parking', label: 'PARKING 3', x: -17, z: -12.4, w: 12, d: 5.6 },
  { key: 'park4', kind: 'parking', label: 'PARKING 4', x: 0, z: -12.4, w: 12, d: 5.6 },
  { key: 'park5', kind: 'parking', label: 'PARKING 5', x: 17, z: -12.4, w: 12, d: 5.6 }
];

const NORTH_TRESTLE = { x: 7.6, z: -6.8 };   // the two trestles of a build bay, from its middle

// Hall-local / hangar-local to world
function hallToWorld(lx, lz) { return { x: GARAGE_HALL.x + lx, z: GARAGE_HALL.z + lz }; }
function northHangarToWorld(lx, lz) { return { x: NORTH_HANGAR.x - lx, z: NORTH_HANGAR.z - lz }; }

// The concrete behind the back doors of bays 1 and 2 (hall-local middle and width; js/seasons.js keeps the snow off it)
const HALL_BACK_APRON = (() => { const b = GARAGE_HALL_BAYS.filter(q => q.back).map(q => q.x); return { x: (Math.min(...b) + Math.max(...b)) / 2, w: Math.max(...b) - Math.min(...b) + GARAGE_HALL.door.w + 3 }; })();

// The hall's bays in world terms: { key, kind, label, x, z (centre), w, d, front (outside the door), back (outside the back door, bay 1) }
function garageHallBays(kind) {
      const G = GARAGE_HALL;
      return GARAGE_HALL_BAYS.filter(b => !kind || b.kind === kind).map(b => {
        const c = hallToWorld(b.x, 0);
        return { key: b.key, kind: b.kind, label: b.label, x: c.x, z: c.z, y: WORKSHOP_PAD_Y + 0.12, w: b.w, d: G.d - 2, rotY: Math.PI / 2,
          front: { x: c.x, z: G.z + G.d / 2 + 9 }, back: b.back ? { x: c.x, z: G.z - G.d / 2 - 9 } : null };
      });
    }

// The door a vehicle comes in by. A long one goes by bay 2's back door: it lines up on the North Apron with its nose away from the hall, backs in, so
// that it stands as one does that drove in at the front, and drives out forward. (Before the front doors a dump truck has no room to turn in with
// LA open, 8.8 m to the ramp's wall for its 8.0 m, BUG-317.) If it does not get there, the front door, as every shorter one.
const HALL_LONG = 10, HALL_BACK_GAP = 3;   // units: longer than this; its tail this far from the door
async function hallDriveUp(v, bay, title) {
      const m = vehicleMeshes[v.id], s = m && m.rotation ? vehicleSizeOf(v) : null, L = s ? Math.max(s.x, s.z) : 0, G = GARAGE_HALL, hz = G.d / 2, extra = Math.max(0, L / 2 - 4);
      const front = { x: bay.front.x, z: bay.front.z + extra }, ways = [];
      if (bay.back && L > HALL_LONG) ways.push({ back: true, at: { x: bay.x, z: G.z - hz - HALL_BACK_GAP - L / 2 }, door: { x: bay.x, z: G.z - hz - 1 } });
      ways.push({ back: false, at: front, door: { x: bay.x, z: G.z + hz + 1 } });
      for (const W of ways) {
        if ((await driveVehicle(v, W.at, title, W.back ? { rotY: Math.PI / 2, oneOf: true } : undefined)) === false || state.riding || Math.hypot(v.x - W.at.x, v.z - W.at.z) > 4) continue;
        // (askew it would turn on the spot before it backs in: round by the front then)
        if (W.back && Math.abs(Math.atan2(Math.sin(v.rotY - Math.PI / 2), Math.cos(v.rotY - Math.PI / 2))) > 0.2) continue;
        // (out of the cab he may come to stand a step or two from its door, with another machine close by: up to it again, while he is still outside. The wrecker's jobs all ended
        // there, 1.4 u from the door, before they had begun: a walk is not asked for any more once the hall's own steps are on, BUG-789)
        if (typeof keloWalkUpTo === 'function' && !keloAtVehicle(v) && !(await keloWalkUpTo(v, 20000))) continue;
        return W;
      }
      return null;
    }

// The big hangar's bays in world terms (w across world x, d along world z)
function northHangarBays(kind) {
      return NORTH_HANGAR_BAYS.filter(b => !kind || b.kind === kind).map(b => {
        const c = northHangarToWorld(b.x, b.z);
        return { key: b.key, kind: b.kind, label: b.label, x: c.x, y: WORKSHOP_PAD_Y + 0.12, z: c.z, w: b.w, d: b.d, rotY: 0, lane: b.kind === 'lane', north: true };
      });
    }

// --- The shed: walls, roof, trusses, lights, signs (the hangar's look, js/workshopbuilding.js) ---------
const wnBuilt = { hall: null, hangar: null, north: null };
const wnRoofs = [];            // their see-through roofs (in cutawayRoofMeshes too)
const wnFade = { hall: {}, hangar: {} };    // wall materials that fade while he is inside (by side)
let wnLightMat = null;

// The slope in a hangar's doorway, concrete as its floor: w wide about c, from the floor's edge at z (local) down to y1, s: which way is out
function hangarSill(g, mat, c, z, s, w, y1 = 0) {
      const L = HANGAR_SILL, d = HANGAR_FLOOR - y1, a = Math.atan2(d, L), T = 0.06, m = new THREE.Mesh(wsUV(new THREE.BoxGeometry(w, T, L / Math.cos(a)), 3.2), mat);
      m.position.set(c, (HANGAR_FLOOR + y1) / 2 - T / 2 * Math.cos(a), z + s * (L / 2 - T / 2 * Math.sin(a))); m.rotation.x = s * a; m.receiveShadow = true; g.add(m);
      if (typeof addWalkSurface === 'function') addWalkSurface(m, w, L, T / 2);
      return m;
    }
function wnShed(o) {
      const hx = o.w / 2, hz = o.d / 2, g = new THREE.Group();
      const rib = wsRibTexture(), slat = wsSlatTexture();
      const clad = new THREE.MeshStandardMaterial({ color: o.clad || 0xd3d8de, roughness: 0.5, metalness: 0.22, map: rib, bumpMap: rib, bumpScale: 0.03 });
      const band = new THREE.MeshStandardMaterial({ color: o.band || 0x3b4a5e, roughness: 0.5, metalness: 0.25, map: rib, bumpMap: rib, bumpScale: 0.03 });
      const plinth = new THREE.MeshStandardMaterial({ color: 0x8f8f8a, roughness: 0.92 });
      const floorMat = floorMaterial('shopfloor', { own: true, at: [o.x - hx, o.z - hz], fit: [o.w, o.d] });
      const doorMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45, metalness: 0.45, map: slat, bumpMap: slat, bumpScale: 0.02 });
      const navy = mmMat('navy'), yellow = mmMat('yellow');
      wsPanel(g, o.w + 0.6, 0.38, o.d + 0.6, plinth, 0, -0.3, 0, 3).castShadow = false;
      wsPanel(g, o.w - 0.2, 0.04, o.d - 0.2, floorMat, 0, 0.08, 0, 3.2).castShadow = false;
      const t = 0.16, wallH = o.h - 1.5, win = { h: 1.4, y0: wallH - 2.4 };
      // Each wall side has its own cladding and band material, so after the parts are joined per material
      // the wall facing the camera can still fade on its own (wnFade lists the materials by side)
      const sides = {}, mats = {};
      ['front', 'back', 'west', 'east'].forEach(sd => { mats[sd] = { clad: clad.clone(), band: band.clone() }; sides[sd] = [mats[sd].clad, mats[sd].band]; });
      const door = v => typeof v === 'number' ? { c: v, w: o.doorW, h: o.doorH } : v;
      const fronts = o.front.map(door), backs = (o.back || []).map(door);
      // Front and back (along x) with their doors; the sides with a band of high windows
      // (noFront: built against another building's wall, which is its front)
      const lone = !o.noFront;
      if (o.sills) { fronts.forEach(d => hangarSill(g, floorMat, d.c, hz, 1, d.w)); backs.filter(d => d.w > 2).forEach(d => hangarSill(g, floorMat, d.c, -hz, -1, d.w)); }
      if (lone) wsWallWithOpenings(g, 'x', hz, -hx, hx, wallH, t, mats.front.clad, fronts, 1.28);
      wsWallWithOpenings(g, 'x', -hz, -hx, hx, wallH, t, mats.back.clad, [...backs, ...(o.backWindows ? [{ c: o.backWindows.c, w: o.backWindows.w, ...win }] : [])], 1.28);
      // (side doors, c along local z, for a building entered from its sides as well; and more window bands
      // for a building of several storeys)
      const wests = (o.west || []).map(door), easts = (o.east || []).map(door), bands = (o.bands || []).map(y0 => ({ c: 0, w: o.d - 4, h: win.h, y0 }));
      wsWallWithOpenings(g, 'z', -hx, -hz, hz, wallH, t, mats.west.clad, [...wests, { c: 0, w: o.d - 4, ...win }, ...bands], 1.28);
      wsWallWithOpenings(g, 'z', hx, -hz, hz, wallH, t, mats.east.clad, [...easts, { c: 0, w: o.d - 4, ...win }, ...bands], 1.28);
      // The dark band under the eaves carries a glazed strip all round, as on the Workshop
      const top = mmGroup(g, 0, wallH, 0), strip = { h: 0.9, y0: 0.3 };
      if (lone) wsWallWithOpenings(top, 'x', hz, -hx, hx, 1.5, t, mats.front.band, [{ c: 0, w: o.w - 1.2, ...strip }], 1.28);
      wsWallWithOpenings(top, 'x', -hz, -hx, hx, 1.5, t, mats.back.band, [{ c: 0, w: o.w - 1.2, ...strip }], 1.28);
      wsWallWithOpenings(top, 'z', -hx, -hz, hz, 1.5, t, mats.west.band, [{ c: 0, w: o.d - 1.2, ...strip }], 1.28);
      wsWallWithOpenings(top, 'z', hx, -hz, hz, 1.5, t, mats.east.band, [{ c: 0, w: o.d - 1.2, ...strip }], 1.28);
      const glass = new THREE.MeshStandardMaterial({ color: 0x9cc7e6, roughness: 0.16, metalness: 0.3, transparent: true, opacity: 0.38 });
      // Glazing with mullions and a sill and head (navy), like the Workshop's windows
      const glaze = (axis, fixed, c, w, y0, h) => {
        if (axis === 'x') mmBox(g, w, h, 0.04, glass, c, y0, fixed); else mmBox(g, 0.04, h, w, glass, fixed, y0, c);
        const n = Math.max(1, Math.round(w / 1.6));
        for (let i = 0; i <= n; i++) { const u = c - w / 2 + i * w / n; if (axis === 'x') mmBox(g, 0.07, h, 0.1, navy, u, y0, fixed); else mmBox(g, 0.1, h, 0.07, navy, fixed, y0, u); }
        [y0, y0 + h - 0.06].forEach(y => { if (axis === 'x') mmBox(g, w, 0.06, 0.12, navy, c, y, fixed); else mmBox(g, 0.12, 0.06, w, navy, fixed, y, c); });
      };
      // (a band never glazes across a door in its wall: it is glazed in pieces either side, 0.5 units clear of
      // the opening; the north building's floor-1 band ran its glass and mullions across the dock door)
      const glazeAround = (x, doors, c, w, y0, h) => {
        let pieces = [[c - w / 2, c + w / 2]];
        doors.filter(d => y0 < d.h && y0 + h > 0).forEach(d => {
          const a = d.c - d.w / 2 - 0.5, b = d.c + d.w / 2 + 0.5;
          pieces = pieces.flatMap(([p0, p1]) => [[p0, Math.min(p1, a)], [Math.max(p0, b), p1]]).filter(([p0, p1]) => p1 - p0 > 0.6);
        });
        pieces.forEach(([p0, p1]) => glaze('z', x, (p0 + p1) / 2, p1 - p0, y0, h));
      };
      [[-hx, wests], [hx, easts]].forEach(([x, ds]) => { glazeAround(x, ds, 0, o.d - 4, win.y0, win.h); bands.forEach(b => glazeAround(x, ds, 0, b.w, b.y0, b.h)); });
      if (o.backWindows) glaze('x', -hz, o.backWindows.c, o.backWindows.w, win.y0, win.h);
      if (lone) glaze('x', hz, 0, o.w - 1.2, wallH + strip.y0, strip.h);
      glaze('x', -hz, 0, o.w - 1.2, wallH + strip.y0, strip.h);
      [-hx, hx].forEach(x => glaze('z', x, 0, o.d - 1.2, wallH + strip.y0, strip.h));
      // A concrete plinth course round the foot of the walls (open at the doors)
      const pt = t + 0.06, foot = list => list.map(d => ({ c: d.c, w: d.w, h: 0.9 }));
      if (lone) wsWallWithOpenings(g, 'x', hz, -hx, hx, 0.9, pt, plinth, foot(fronts), 2.4);
      wsWallWithOpenings(g, 'x', -hz, -hx, hx, 0.9, pt, plinth, foot(backs), 2.4);
      wsWallWithOpenings(g, 'z', -hx, -hz, hz, 0.9, pt, plinth, foot(wests), 2.4);
      wsWallWithOpenings(g, 'z', hx, -hz, hz, 0.9, pt, plinth, foot(easts), 2.4);
      // Doors: a header and guide rails each, the curtain (closed until its motion sensor sees something coming,
      // wsDoorAdd, js/workshopbuilding.js), bollards outside; a door 2.2 units wide or less is a steel man-door that
      // Kelo opens at the handle. Each wall side's doors have their own materials, in that side's fade list, so a
      // shut door fades with its wall while he is inside (wnFade).
      const doorSideMat = {}, trimSideMat = {};
      const sideMat = sd => {
        if (!doorSideMat[sd]) { doorSideMat[sd] = doorMat.clone(); trimSideMat[sd] = navy.clone(); sides[sd].push(doorSideMat[sd], trimSideMat[sd]); }
        return doorSideMat[sd];
      };
      const manGlass = new THREE.MeshStandardMaterial({ color: 0x9cc7e6, roughness: 0.16, metalness: 0.3, transparent: true, opacity: 0.38 });
      const doorReach = d => d.h > 7 ? 14 : d.h > 5.5 ? 9 : 7;
      const doorRow = (z, list) => list.forEach(d => {
        const c = d.c, sz = Math.sign(z), sd = z > 0 ? 'front' : 'back';
        const name = (o.sign || 'shed') + ' ' + sd + ' door at ' + c;
        if (d.w <= 2.2) {
          // a man-door: frame, the leaf hinged at its -x jamb opening outward
          const fg = mmGroup(g, c, 0, z + sz * 0.02);
          sideMat(sd);
          mmBox(fg, d.w + 0.2, 0.1, 0.22, navy, 0, d.h, 0);
          [-1, 1].forEach(s => mmBox(fg, 0.1, d.h, 0.22, navy, s * (d.w / 2 + 0.05), 0, 0));
          const { leaf, levers } = wsManDoorLeaf(fg, d.w, d.h, sz, trimSideMat[sd], manGlass);
          leaf.position.z = sz * 0.08;
          wsDoorAdd({ name, kind: 'man', host: g, part: leaf, levers, along: 'x', c, p: z, out: sz, w: d.w, h: d.h });
          return;
        }
        mmBox(g, d.w + 0.6, 0.7, 0.5, navy, c, d.h, z - sz * 0.1);
        const curtain = wsRollCurtain(g, sideMat(sd), d.w, d.h, c, z + sz * 0.05, 'x');
        [-1, 1].forEach(s => {
          mmBox(g, 0.16, d.h, 0.2, 'steel', c + s * (d.w / 2 + 0.08), 0, z);
          if (o.bollards !== false && d.w > 3) mmCyl(g, 0.13, 1.0, yellow, c + s * (d.w / 2 + 0.55), 0.5, z + sz * 0.9);
        });
        // the motion sensors on the header's outside and inside faces
        const lenses = [1, -1].map(side => wsDoorSensor(g, c + d.w / 2 - Math.min(1.0, d.w / 4), d.h + 0.05, z - sz * 0.1 + side * sz * 0.25, 'x', side * sz));
        wsDoorAdd({ name, kind: 'roll', host: g, part: curtain, lenses, along: 'x', c, p: z, out: sz, w: d.w, h: d.h, top: d.h, reach: doorReach(d) });
      });
      doorRow(hz, fronts);
      doorRow(-hz, backs);
      // side doors: the same, turned to face along x
      const sideRow = (x, list) => list.forEach(d => {
        const c = d.c, sx = Math.sign(x), sd = x > 0 ? 'east' : 'west';
        mmBox(g, 0.5, 0.7, d.w + 0.6, navy, x - sx * 0.1, d.h, c);
        const curtain = wsRollCurtain(g, sideMat(sd), d.w, d.h, x + sx * 0.05, c, 'z');
        [-1, 1].forEach(s => {
          mmBox(g, 0.2, d.h, 0.16, 'steel', x, 0, c + s * (d.w / 2 + 0.08));
          if (o.bollards !== false && d.w > 3) mmCyl(g, 0.13, 1.0, yellow, x + sx * 0.9, 0.5, c + s * (d.w / 2 + 0.55));
        });
        const lenses = [1, -1].map(side => wsDoorSensor(g, x - sx * 0.1 + side * sx * 0.25, d.h + 0.05, c + d.w / 2 - Math.min(1.0, d.w / 4), 'z', side * sx));
        wsDoorAdd({ name: (o.sign || 'shed') + ' ' + sd + ' door at ' + c, kind: 'roll', host: g, part: curtain, lenses, along: 'z', c, p: x, out: sx, w: d.w, h: d.h, top: d.h, reach: doorReach(d) });
      });
      sideRow(-hx, wests);
      sideRow(hx, easts);
      if (lone) {
        const sign = makeSignMesh(o.sign, { bg: '#1e3a5f', fg: '#f8fafc', width: o.signW || 6.4, height: 0.8 });
        sign.position.set(o.signX || 0, o.h - 0.75, hz + 0.1);
        g.add(sign);
      }
      // the back wall's own sign (the side that faces the town or the field), on the cladding below the band
      if (o.backSign) {
        const bs = makeSignMesh(o.backSign, { bg: '#1e3a5f', fg: '#f8fafc', width: o.backSignW || 10, height: o.backSignH || 1.1 });
        bs.position.set(o.backSignX || 0, o.backSignY || wallH - 1.0, -hz - 0.12);
        bs.rotation.y = Math.PI;
        g.add(bs);
      }
      // small doors get a steel canopy over them
      [...fronts.map(d => [d, 1]), ...backs.map(d => [d, -1])].forEach(([d, s]) => {
        if (d.w > 2.2) return;
        const c = mmBox(g, d.w + 1.0, 0.12, 1.1, navy, d.c, d.h + 0.35, s * (hz + 0.55));
        c.rotation.x = -s * 0.12;
      });
      wsExteriorDetail(g, { W: o.w, D: o.d, eave: o.h, rise: o.rise, trim: navy,
        walls: [{ side: 'west', a: -hz, b: hz, y0: 0.35, flash: true, skip: wests.map(d => [d.c - d.w / 2, d.c + d.w / 2]) }, { side: 'east', a: -hz, b: hz, y0: 0.35, flash: true, skip: easts.map(d => [d.c - d.w / 2, d.c + d.w / 2]) },
          { side: 'back', a: -hx, b: hx, y0: 0.35, flash: true, skip: backs.map(d => [d.c - d.w / 2, d.c + d.w / 2]) },
          ...(lone ? [{ side: 'front', a: -hx, b: hx, y0: 0.35, flash: true, skip: fronts.map(d => [d.c - d.w / 2, d.c + d.w / 2]) }] : [])],
        spouts: [...(lone ? [[-hx, hz - 0.45, -1, 0], [hx, hz - 0.45, 1, 0]] : []), [-hx, -hz + 0.45, -1, 0], [hx, -hz + 0.45, 1, 0]],
        lamps: [['west', -o.d / 4, 5], ['west', o.d / 4, 5], ['east', -o.d / 4, 5], ['east', o.d / 4, 5],
          // and over each door, either side (wall packs that light the aprons after dusk)
          ...fronts.flatMap(d => [-1, 1].map(s => ['front', d.c + s * (d.w / 2 + 0.7), Math.min(wallH - 0.6, d.h + 0.9)])),
          ...backs.flatMap(d => [-1, 1].map(s => ['back', d.c + s * (d.w / 2 + 0.7), Math.min(wallH - 0.6, d.h + 0.9)]))] });
      // The roof (see-through with the cutaway switch), trusses and columns
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b98a6, roughness: 0.55, metalness: 0.5, transparent: true, opacity: state.roofCutaway ? 0.18 : 0.95, side: THREE.DoubleSide });
      const pitch = Math.atan2(o.rise, lone ? hz : o.d);
      const roofs = [];
      // (against another building: one slope, falling away from its wall)
      const run = lone ? hz : o.d;
      (lone ? [-1, 1] : [-1]).forEach(s => {
        const roof = new THREE.Mesh(wsUV(new THREE.BoxGeometry(o.w + 0.8, 0.08, Math.hypot(run + 0.5, o.rise)), 1.0), roofMat);
        roof.position.set(0, o.h + o.rise / 2, s * (run + 0.5) / 2 + (lone ? 0 : hz));
        roof.rotation.x = s * pitch;
        g.add(roof);
        roofs.push(roof);
        // narrow translucent rooflight strips running up each slope (one every other bay), and the ridge cap
        const sky = new THREE.MeshStandardMaterial({ color: 0x95a3af, roughness: 0.25, metalness: 0.1, transparent: true, opacity: state.roofCutaway ? 0.18 : 0.95, side: THREE.DoubleSide });
        const n = Math.max(2, Math.round(o.w / 9));
        for (let k = 0; k < n; k++) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, Math.hypot(run, o.rise) * 0.62), sky);
          p.position.set(-o.w / 2 + (k + 0.5) * o.w / n, 0.06, 0.04 * s);
          roof.add(p);
          roofs.push(p);
        }
      });
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.9, 0.16, 0.7), roofMat);
      ridge.position.set(0, o.h + o.rise + 0.02, lone ? 0 : hz - 0.4);
      g.add(ridge);
      roofs.push(ridge);
      const bays = Math.max(4, Math.round(o.w / 8));
      for (let k = 0; k <= bays; k++) {
        const x = -hx + 0.3 + k * (o.w - 0.6) / bays;
        [-hz + 0.2, ...(lone ? [hz - 0.2] : [])].forEach(z => { if (!(z > 0 ? fronts : backs).some(d => Math.abs(x - d.c) < d.w / 2 + 0.2)) mmBox(g, 0.28, o.h - 0.1, 0.28, navy, x, 0, z); });
        mmBox(g, 0.18, 0.6, o.d - 0.4, navy, x, o.h - 0.65, 0);
      }
      // High-bay lights under the trusses (one shared lens material, lit by wsUpdateLighting)
      if (!wnLightMat) {
        wnLightMat = mmGlow('window');
        wnLightMat.emissive.setHex(0xf1f5ff);
        wnLightMat.emissiveIntensity = 1.2;
        if (typeof wsLights !== 'undefined') wsLights.push({ mesh: { material: wnLightMat } });
      }
      const fixGeo = new THREE.PlaneGeometry(1, 1);
      fixGeo.rotateX(Math.PI / 2);
      for (let k = 0; k < bays && !o.ownLamps; k++) {
        const x = -hx + 0.3 + (k + 0.5) * (o.w - 0.6) / bays;
        [-o.d / 4, o.d / 4].forEach(z => { const m = new THREE.Mesh(fixGeo, wnLightMat); m.scale.set(0.7, 1, 0.4); m.position.set(x, o.h - 0.67, z); g.add(m); });
      }
      if (typeof dressBuilding === 'function') dressBuilding(g, [[roofMat, 'metalroof', 1.2], [plinth, 'stone', 2]]);
      // (what the far stand-in paints: js wnFarBox)
      g.userData.shedLook = { w: o.w, d: o.d, h: o.h, wallH, win, strip, fronts, backs, backWindows: o.backWindows || null, sign: o.sign, signW: o.signW || 6.4, signX: o.signX || 0,
        backSign: o.backSign || null, backSignW: o.backSignW || 10, backSignX: o.backSignX || 0, backSignY: o.backSignY || wallH - 1.0 };
      return { g, roofs, sides, roofMat, floorMat };
    }

// Painted floor bays: outline, label, optional hatching (lane)
function wnPaintBay(g, b, mat, labelAlong = true, labelParent = g) {
      const line = (x, z, w, d, m = mat) => mmBox(g, w, 0.008, d, m, x, 0.125, z);
      line(b.x, b.z - b.d / 2, b.w, 0.1); line(b.x, b.z + b.d / 2, b.w, 0.1);
      line(b.x - b.w / 2, b.z, 0.1, b.d); line(b.x + b.w / 2, b.z, 0.1, b.d);
      if (b.kind === 'lane') for (let k = 0; k < 6; k++) line(b.x, b.z - b.d / 2 + 1 + k * (b.d - 2) / 5, b.w - 0.8, 0.14, mmMat('hazard'));
      const lw = Math.min(b.w - 0.8, 5.2);
      return floorWords(labelParent, b.label, lw, lw * 0.11, b.x, 0.12, labelAlong ? b.z + b.d / 2 - 0.6 : b.z);
    }

// The solid walls as obstacles, open at the doors (a box obstacle would turn every walk to a bay into a
// walk to the door: the halls are entered on foot and by vehicle)
function wnWallObstacles(cx, cz, w, d, frontZ, frontGaps, backGaps, rot) {
      const hx = w / 2, hz = d / 2, s = rot ? -1 : 1, tag = { workshop: true, north: true };
      // gaps given in local x; with the building turned round, local x runs the other way
      const gapsAlong = list => list.map(([a, b]) => rot ? [hx - b, hx - a] : [a + hx, b + hx]);
      const fz = cz + s * hz, bz = cz - s * hz;
      addObstacle(
        obstacleWall(cx - hx, fz, cx + hx, fz, 0.6, gapsAlong(frontGaps), tag),
        obstacleWall(cx - hx, bz, cx + hx, bz, 0.6, gapsAlong(backGaps), tag),
        obstacleWall(cx - hx, cz - hz, cx - hx, cz + hz, 0.6, [], tag),
        obstacleWall(cx + hx, cz - hz, cx + hx, cz + hz, 0.6, [], tag));
    }

// --- The garage hall --------------------------------------------------------------------------------
function buildGarageHall3D() {
      if (wnBuilt.hall || !scene) return;
      const G = GARAGE_HALL, hz = G.d / 2;
      const fronts = GARAGE_HALL_BAYS.map(b => b.x), backs = GARAGE_HALL_BAYS.filter(b => b.back).map(b => b.x);
      const s = wnShed({ x: G.x, z: G.z, w: G.w, d: G.d, h: G.h, rise: G.rise, front: fronts, back: backs, doorW: G.door.w, doorH: G.door.h, ownLamps: true,
        sign: 'GARAGE HALL', signW: 5.6, signX: 0, backWindows: { c: 11.8, w: 7 }, backSign: 'GARAGE HALL  •  BAY 1', backSignW: 3.8, backSignH: 0.58, backSignX: -12, backSignY: G.door.h + 0.38 });
      const g = s.g;
      g.position.set(G.x, WORKSHOP_PAD_Y, G.z);
      g.userData.isWorkshop = true;
      wnFade.hall = s.sides;
      const yellow = mmMat('yellow'), white = mmMat('white');
      const inside = mmGroup(g, 0, 0, 0);      // what fills in only when the camera is near
      // Bay numbers over the doors and bay outlines on the floor
      GARAGE_HALL_BAYS.forEach((b, i) => {
        mmLabel(inside, String(i + 1), 0.6, 0.6, b.x, G.door.h + 0.36, hz + 0.12, { bg: '#facc15', fg: '#111827' });
        wnPaintBay(g, { ...b, z: 0, d: G.d - 2 }, i === 0 ? yellow : white, true, inside);
        // painted lead-in lines out front
        mmBox(g, 0.12, 0.01, 6, yellow, b.x - G.door.w / 2 + 0.4, 0.02, hz + 3.2);
        mmBox(g, 0.12, 0.01, 6, yellow, b.x + G.door.w / 2 - 0.4, 0.02, hz + 3.2);
      });
      // A concrete apron in front of the doors (and behind the drive-through's back door)
      const apron = floorMaterial('concrete', { color: 0xaaa69d });
      wsPanel(g, G.w + 2, 0.06, 7, apron, 0, -0.05, hz + 3.5, 3.2).castShadow = false;
      wsPanel(g, HALL_BACK_APRON.w, 0.06, 7, apron, HALL_BACK_APRON.x, -0.05, -hz - 3.5, 3.2).castShadow = false;
      mmLabel(g, '2', 0.6, 0.6, HALL_LIFT_BAY.x, G.door.h + 0.36, -hz - 0.12, { bg: '#facc15', fg: '#111827', ry: Math.PI });
      [-1, 1].forEach(s => mmBox(g, 0.12, 0.01, 6, yellow, HALL_LIFT_BAY.x + s * (G.door.w / 2 - 0.4), 0.02, -hz - 3.2));   // painted lead-in lines
      const parts = {};
      // Bay 3: four heavy-duty mobile column lifts (one under each wheel of a truck)
      const lift = HALL_LIFT_BAY;
      parts.columns = []; parts.stands = [];
      [[-2.3, -3.6], [2.3, -3.6], [-2.3, 3.6], [2.3, 3.6]].forEach(([dx, dz]) => {
        const col = mmGroup(inside, lift.x + dx, 0.1, dz);
        const out = Math.sign(dx);
        mmBox(col, 0.9, 0.18, 1.1, yellow, out * 0.25, 0, 0);
        mmBox(col, 0.42, 4.4, 0.42, yellow, out * 0.45, 0.18, 0);
        mmBox(col, 0.3, 0.6, 0.25, 'dark', out * 0.45, 1.2, 0.3);
        mmLabel(col, '7.5 T', 0.36, 0.18, out * 0.45, 3.6, 0.23, { bg: '#111827', fg: '#facc15' });
        const carriage = mmGroup(col, 0, 0.25, 0);
        mmBox(carriage, 0.55, 0.5, 0.55, 'dark', out * 0.45, 0, 0);
        mmBox(carriage, 0.7, 0.08, 0.5, 'steel', -out * 0.15, 0.2, 0);
        col.userData.carriage = carriage;
        // its bar, on the outer side: he pushes it by that (js/garagehall.js hallColumnRoller)
        const bar = 0.95;
        [-0.24, 0.24].forEach(z => mmBox(col, bar - 0.6, 0.05, 0.05, 'dark', out * (bar + 0.6) / 2, 1.075, z));
        mmBox(col, 0.05, 0.05, 0.58, 'dark', out * bar, 1.075, 0);
        const grip = col.userData.grip = mmGroup(col, 0, 0, 0); grip.rotation.y = out > 0 ? Math.PI : 0;
        parts.columns.push(carriage); parts.stands.push(col);
      });
      hallColumnsRoll(0, parts);
      // a control console on the first column's cable
      const con = mmGroup(inside, HALL_CONSOLE.x, 0.1, HALL_CONSOLE.z);
      mmBox(con, 0.5, 1.2, 0.35, yellow, 0, 0, 0);
      mmBox(con, 0.4, 0.3, 0.05, 'screen', 0, 0.95, 0.18);
      mmEstop(con, 0.15, 0.8, 0.18);
      // two axle stands and a transmission jack against the wall
      [-1, 1].forEach(k => { const st = mmGroup(inside, lift.x + 3.9, 0.1, -9 + k * 0.6); mmCone(st, 0.22, 0.6, 'red', 0, 0.3, 0); mmCyl(st, 0.04, 0.55, 'steel', 0, 0.85, 0); });
      // Bay 1 is the wash bay too, its middle kept clear (flush trench drain, pressure washer cart, hose reel, curtain rails)
      const wash = GARAGE_HALL_BAYS[0];
      mmBox(inside, 0.6, 0.02, 20, 'steel', wash.x, 0.13, 0);
      for (let z = -9.8; z <= 9.8; z += 0.4) mmBox(inside, 0.6, 0.025, 0.05, 'dark', wash.x, 0.13, z);
      const washer = mmGroup(inside, wash.x - 3.0, 0.1, -3.5);
      mmRBox(washer, 0.8, 0.9, 1.1, 'blue', 0, 0.25, 0);
      [-0.35, 0.35].forEach(dx => mmCyl(washer, 0.22, 0.12, 'tire', dx, 0.22, -0.45, { axis: 'x' }));
      mmRod(washer, [0, 1.15, 0.5], [0, 1.6, 0.7], 0.03, 'steel');
      mmCyl(washer, 0.25, 0.12, 'dark', 0, 1.2, -0.2, { axis: 'z' });
      const reel = mmGroup(g, -G.w / 2 + 0.35, 2.4, 0);
      mmCyl(reel, 0.42, 0.25, 'red', 0, 0, 0, { axis: 'x' });
      mmCyl(reel, 0.28, 0.27, 'black', 0, 0, 0, { axis: 'x' });
      [-1, 1].forEach(k => mmBox(g, 0.06, 0.06, G.d - 3, 'steel', wash.x + k * 3.4, 7.2, 0));
      // Along the back wall: roll cabinets, a bench with a vise, shelving with parts, a tyre rack, drums
      const backZ = -hz + 0.9;
      const bench = mmGroup(inside, HALL_BENCH.x, 0.1, HALL_BENCH.z); bench.rotation.y = HALL_BENCH.ry;
      mmBox(bench, 3.2, 0.08, 0.9, 'bench', 0, 0.95, 0);
      [-1.5, 1.5].forEach(x => mmBox(bench, 0.08, 0.95, 0.8, 'steel', x, 0, 0));
      mmBox(bench, 0.35, 0.25, 0.25, 'castIron', 1.1, 1.03, 0.1);
      mmBox(bench, 3.2, 1.2, 0.04, 'ply', 0, 1.6, -0.45);
      HALL_CABINETS.forEach(([x, z, ry, c]) => { const cab = mmGroup(inside, x, 0.1, z); cab.rotation.y = ry; mmRBox(cab, 0.95, 1.05, 0.55, c, 0, 0.12, 0); for (let k = 0; k < 5; k++) mmBox(cab, 0.85, 0.02, 0.02, 'chrome', 0, 0.3 + k * 0.17, 0.29); [-0.38, 0.38].forEach(dx => mmCyl(cab, 0.06, 0.06, 'black', dx, 0.06, 0.2, { axis: 'x' })); });
      const shelf = mmGroup(inside, 10.5, 0.1, backZ - 0.2);
      [-1.4, 1.4].forEach(x => mmBox(shelf, 0.08, 3.2, 0.6, 'orange', x, 0, 0));
      [0.3, 1.2, 2.1, 3.0].forEach(y => mmBox(shelf, 2.9, 0.06, 0.6, 'blue', 0, y, 0));
      [[-0.8, 0.36, 'oil'], [0, 0.36, 'red'], [0.8, 1.26, 'grey'], [-0.6, 2.16, 'orange'], [0.6, 2.16, 'oil']].forEach(([x, y, c]) => mmBox(shelf, 0.6, 0.45, 0.45, c, x, y, 0));
      const tyres = mmGroup(inside, -14.9, 0.1, 2.6);
      for (let k = 0; k < 4; k++) mmCyl(tyres, 0.55, 0.32, 'tire', 0, 0.55, -1.2 + k * 0.42, { axis: 'z' });
      mmBox(tyres, 0.1, 1.2, 1.9, 'steel', 0.6, 0, -0.55);
      g.userData.parts = parts;
      g.userData.inside = inside;
      if (typeof hallLampsBuild === 'function') hallLampsBuild(g);
      // the equipment joins per material on its own (the lift carriages move), then the shell
      parts.stands.forEach((c, i) => wsMergeStatic(c, new Set(), [parts.columns[i], c.userData.grip]));
      wsMergeStatic(inside, new Set(), parts.stands);
      wsMergeStatic(g, new Set(s.roofs), [inside]);
      scene.add(g);
      s.roofs.forEach(r => { wnRoofs.push(r); if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(r); });
      if (typeof mergeStaticMeshesSoon === 'function') mergeStaticMeshesSoon(g, () => [...s.roofs, inside]);
      const gap = c => [c - G.door.w / 2 - 0.3, c + G.door.w / 2 + 0.3];
      wnWallObstacles(G.x, G.z, G.w, G.d, G.z + G.d / 2, fronts.map(gap), backs.map(gap), false);
      // What stands inside: the columns of the lift, the bench, cabinets, shelves, drums
      const H = (lx, lz, r) => { const p = hallToWorld(lx, lz); return { x: p.x, z: p.z, r, workshop: true, north: true }; };
      addObstacle(...HALL_COLUMNS_OUT.map(([dx, dz]) => H(lift.x + dx + Math.sign(dx) * 0.45, dz, 0.45)),
        H(HALL_CONSOLE.x, HALL_CONSOLE.z, HALL_CONSOLE.r),
        ...hallBenchCircles().map(c => H(c.x, c.z, c.r)),
        H(10, backZ - 0.2, 0.6), H(11, backZ - 0.2, 0.6), H(-14.9, 1.4, 0.7), H(-14.9, 2.6, 0.7), H(wash.x - 3.0, -3.5, 0.7),
        // the oil drums, the filter shelf, the drain pan and the oil dolly (js/oilchange.js)
        ...(typeof oilCircles === 'function' ? oilCircles().map(c => H(c.x, c.z, c.r)) : []),
        // the garage's machines and lift posts (js/garagehall.js)
        ...garageHallMachineKeys().flatMap(d => hallMachineCircles(d)).map(c => H(c.x, c.z, c.r)));
      wnBuilt.hall = g;
      return g;
    }

// --- The big hangar ---------------------------------------------------------------------------------
function buildNorthHangar3D() {
      if (wnBuilt.hangar || !scene) return;
      const H = NORTH_HANGAR, hx = H.w / 2, hz = H.d / 2;
      // a back door for people (and the forklift) on the south face, by the lane
      const s = wnShed({ x: H.x, z: H.z, w: H.w, d: H.d, h: H.h, rise: H.rise, front: [0], back: [{ c: 0, w: H.backDoor, h: 4.9 }, { c: -14, w: 1.5, h: 3.1 }], doorW: H.door.w, doorH: H.door.h, sills: true,
        sign: 'HANGAR 2  •  ASSEMBLY & PARKING', signW: 9, bollards: false, backWindows: { c: 14, w: 20 },
        backSign: 'KELO-1 WORKSHOP  •  NORTH YARD', backSignW: 13, backSignX: -4.5, backSignY: H.h - 1.5 - 3.4 });
      const g = s.g;
      g.position.set(H.x, WORKSHOP_PAD_Y, H.z);
      g.rotation.y = Math.PI;
      g.userData.isWorkshop = true;
      wnFade.hangar = s.sides;
      const yellow = mmMat('yellow'), navy = mmMat('navy'), white = mmMat('white');
      const inside = mmGroup(g, 0, 0, 0);
      NORTH_HANGAR_BAYS.forEach(b => wnPaintBay(g, b, b.kind === 'build' ? yellow : b.kind === 'parking' ? white : mmMat('hazard'), b.kind !== 'parking', inside));
      // span gauge along the back of each build bay (every metre)
      NORTH_HANGAR_BAYS.filter(b => b.kind === 'build').forEach(b => { for (let i = -6; i <= 6; i++) mmBox(g, 0.05, 0.008, i % 5 ? 0.4 : 0.7, yellow, b.x + i * 1.6, 0.125, b.z - b.d / 2 + 0.35); });
      // The 20 t bridge crane over both build bays (the rig: js/workshopbuilding.js wsCraneRig): runways along
      // x on the long walls, the bridge spans z and travels along x below the trusses (bottom H.h - 0.65), an
      // underhung crab between its girders. It moves only when he works it with its remote.
      const CN = { rz: hz - 0.5, x0: -(H.w - 0.6) / 2, x1: (H.w - 0.6) / 2, y: H.craneY, railH: 0.32 }, cnTop = CN.y + CN.railH;
      [-CN.rz, CN.rz].forEach(z => {
        mmBox(g, CN.x1 - CN.x0, CN.railH, 0.32, yellow, 0, CN.y, z);
        [CN.x0 + 0.06, CN.x1 - 0.06].forEach(x => mmBox(g, 0.12, 0.22, 0.34, 'red', x, cnTop, z));
      });
      const crane = mmGroup(g, -8, cnTop, 0);
      crane.name = 'crane20tNorth';
      [-1, 1].forEach(s => {
        mmBox(crane, 0.45, 0.48, 2 * CN.rz, yellow, s * 0.45, 0, 0);
        mmBox(crane, 1.5, 0.32, 0.3, yellow, 0, 0, s * CN.rz);
      });
      const nBeaconMat = mmMat('lampAmber').clone();
      mmCyl(crane, 0.08, 0.12, nBeaconMat, 0.45, -0.07, CN.rz - 0.7);   // (hung under the girder: clear of the trusses)
      const trolley = mmGroup(crane, 0, 0, 2);
      mmBox(trolley, 0.4, 0.44, 1.0, mmMat('dark'), 0, 0.02, 0);
      const rope = mmCyl(trolley, 0.012, 1, 'steel', 0, -0.5, 0);
      const hook = mmGroup(trolley, 0, -3.4, 0);
      mmBox(hook, 0.32, 0.32, 0.16, yellow, 0, -0.32, 0);
      mmBox(hook, 0.06, 0.1, 0.06, 'steel', 0, -0.42, 0);
      mmLabel(crane, '20 T', 0.6, 0.3, 0.7, 0.08, 0, { bg: '#facc15', fg: '#111827', ry: Math.PI / 2 });
      // its remote's holder on the end wall, half way along
      const remN = wsCraneHolder(g, -hx + 0.3, 1.75, 0, Math.PI / 2, '20T-N');
      wsCraneRig({ id: 'north20T', name: '20 t crane', parent: g, bridge: crane, trolley, rope, block: hook, blockH: 0.42, run: 'x',
        lim: { b: [CN.x0 + 0.85, CN.x1 - 0.85], t: [-(CN.rz - 0.15 - 0.55), CN.rz - 0.15 - 0.55], d: [0.6, cnTop - 0.12 - 0.42 - 0.15] },
        park: { b: -8, t: 2, d: 3.4 }, runways: [-CN.rz, CN.rz].map(c => ({ c, a0: CN.x0, a1: CN.x1 })), clearY: H.craneY - 0.5,
        beacon: nBeaconMat, remote: { ...remN, stand: { x: -hx + 1.05, z: 0 } } });
      g.userData.crane = crane;
      g.userData.hook = hook;
      // Parts carts, trestles and a work platform by the build bays; a tug charger by the back door
      NORTH_HANGAR_BAYS.filter(b => b.kind === 'build').forEach((b, i) => {
        const cart = mmGroup(inside, b.x + (i ? -1 : 1) * (b.w / 2 - 1.2), 0.1, b.z - b.d / 2 + 1.2);
        mmBox(cart, 0.9, 0.05, 0.6, 'red', 0, 0.35, 0);
        mmBox(cart, 0.9, 0.05, 0.6, 'red', 0, 0.9, 0);
        [-0.42, 0.42].forEach(x => mmBox(cart, 0.04, 0.95, 0.04, 'red', x, 0, 0.27));
        // (at the bay's back, beside the airplane's tail: 3 out from its middle they stood where its struts and its trailer pass, 23 cm from the wheels)
        [-NORTH_TRESTLE.x, NORTH_TRESTLE.x].forEach(x => { const z = b.z + NORTH_TRESTLE.z; mmBox(inside, 1.2, 0.08, 0.3, 'wood', b.x + x, 0.95, z); [-0.5, 0.5].forEach(dx => mmBox(inside, 0.06, 0.95, 0.4, 'wood', b.x + x + dx, 0.1, z)); });
        const plat = mmGroup(inside, b.x + (i ? 1 : -1) * (b.w / 2 - 1.6), 0.1, b.z + 3);
        mmBox(plat, 1.6, 0.06, 1.2, 'steel', 0, 1.8, 0);
        [[-0.75, -0.55], [0.75, -0.55], [-0.75, 0.55], [0.75, 0.55]].forEach(([x, z]) => mmBox(plat, 0.06, 1.8, 0.06, 'steel', x, 0, z));
        mmBox(plat, 1.6, 0.05, 0.05, yellow, 0, 2.8, -0.58);
        for (let k = 1; k < 6; k++) mmBox(plat, 0.6, 0.04, 0.2, 'steel', 0, k * 0.3, 0.75 + k * 0.12);
      });
      const charger = mmGroup(inside, -6, 0.1, -hz + 0.6);
      mmBox(charger, 0.8, 1.4, 0.4, 'green', 0, 0, 0);
      mmBox(charger, 0.5, 0.3, 0.04, 'screen', 0, 1.0, 0.21);
      floorWords(inside, 'KEEP CLEAR  •  CRANE OVERHEAD', 5, 0.55, 0, 0.12, hz - 0.8, { fg: '#b91c1c' });
      // Apron outside the door (concrete, with a yellow centre line toward the taxiway)
      const apronMat = floorMaterial('concrete', { color: 0xaaa69d });
      wsPanel(g, H.door.w + 4, 0.06, 6, apronMat, 0, -0.05, hz + 3, 3.2).castShadow = false;
      for (let z = hz + 1; z < hz + 6; z += 1.4) mmBox(g, 0.18, 0.012, 0.8, yellow, 0, 0.02, z);
      // and a smaller apron at the back door, with a walk to the people door
      wsPanel(g, 8, 0.06, 4.5, apronMat, 0, -0.05, -hz - 2.25, 3.2).castShadow = false;
      wsPanel(g, 13, 0.06, 1.6, apronMat, -8.5, -0.05, -hz - 0.8, 3.2).castShadow = false;
      [-1, 1].forEach(s => mmCyl(g, 0.13, 1.0, yellow, s * 2.9, 0.5, -hz - 1.0));
      g.userData.inside = inside;
      wsMergeStatic(inside, new Set(), []);
      wsMergeStatic(g, new Set(s.roofs), [inside, crane, remN.holder]);
      scene.add(g);
      s.roofs.forEach(r => { wnRoofs.push(r); if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(r); });
      if (typeof mergeStaticMeshesSoon === 'function') mergeStaticMeshesSoon(g, () => [...s.roofs, inside, crane]);
      wnWallObstacles(H.x, H.z, H.w, H.d, null, [[-H.door.w / 2 - 0.3, H.door.w / 2 + 0.3]], [[-2.5, 2.5], [-14.9, -13.1]], true);
      const O = (lx, lz, r) => { const p = northHangarToWorld(lx, lz); return { x: p.x, z: p.z, r, workshop: true, north: true }; };
      const obs = [O(-6, -hz + 0.6, 0.5)];
      NORTH_HANGAR_BAYS.filter(b => b.kind === 'build').forEach((b, i) => {
        obs.push(O(b.x + (i ? -1 : 1) * (b.w / 2 - 1.2), b.z - b.d / 2 + 1.2, 0.55), O(b.x + (i ? 1 : -1) * (b.w / 2 - 1.6), b.z + 3, 0.95));
      });
      addObstacle(...obs);
      wnBuilt.hangar = g;
      return g;
    }

// --- Layout step 2: the north building (js/workshopbuilding.js NORTH_BUILDING) -------------------------
// Three storeys across the forklift road from the hangar. A steel shed like the others, with concrete
// decks for floors 2 and 3 on a row of columns, the freight lift's shaft in the north-west corner, the
// south door onto the road and the dock door on the east side. Floor 1's aisles, P/D spots and zones are
// painted on the floor. Its walls (open at the doors), the lift shaft and the columns are obstacles.
// A deck's slabs (floors 2 to 4, local units, 0.3 thick under each floor's top): the whole floor less the lift
// shaft and the stairwell (the stair's flights and half landing; its floor landing is deck)
function northDeckPanels() {
      const B = NORTH_BUILDING, L = B.lift, SG = northStairGeom(), hx = B.w / 2, hz = B.d / 2, w = B.w - 0.3;
      const lx1 = L.x + L.w / 2, lz0 = L.z - L.d / 2, lz1 = L.z + L.d / 2, r = (x0, x1, z0, z1) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 });
      return [
        r(-w / 2, w / 2, -hz + 0.15, lz0),
        r(lx1, hx - 0.15, lz0, lz1),
        r(-w / 2, w / 2, lz1, SG.z0),
        r(SG.x1, hx - 0.15, SG.z0, SG.landZ),
        r(-w / 2, w / 2, SG.landZ, hz - 0.15)
      ];
    }
// The walls' openings as buildNorthBuilding3D's shed has them (wnShed: doors, the high window band, one band a
// storey above floor 1, the glazed strip under the eaves), by side, for the Blender model
function northWallSpec() {
      const B = NORTH_BUILDING, hx = B.w / 2, hz = B.d / 2, wallH = B.h - 1.5, SD = B.doors.south, DK = B.doors.dock;
      const win = { c: 0, w: B.d - 4, y0: wallH - 2.4, h: 1.4 }, bands = B.floors.slice(1).map(y => ({ c: 0, w: B.d - 4, y0: y + 2.4, h: 1.4 }));
      const strip = n => ({ c: 0, w: n - 1.2, y0: wallH + 0.3, h: 0.9 });
      return { t: 0.16, h: B.h, wallH, rise: B.rise, sides: {
        front: { axis: 'x', fixed: hz, a: -hx, b: hx, open: [{ c: SD.x, w: SD.w, y0: 0, h: SD.h }, strip(B.w)] },
        back: { axis: 'x', fixed: -hz, a: -hx, b: hx, open: [{ c: B.doors.bay.x, w: B.doors.bay.w, y0: 0, h: B.doors.bay.h }, strip(B.w)] },
        west: { axis: 'z', fixed: -hx, a: -hz, b: hz, open: [win, ...bands, strip(B.d)] },
        east: { axis: 'z', fixed: hx, a: -hz, b: hz, open: [{ c: DK.z, w: DK.w, y0: 0, h: DK.h }, win, ...bands, strip(B.d)] }
      } };
    }
// The bay's walls at the back (NORTH_BUILDING.bay), the same way: its shed's side windows, eaves strip and east door
function northBayWallSpec() {
      const Y = NORTH_BUILDING.bay, w = Y.x1 - Y.x0, d = Y.z1 - Y.z0, cx = (Y.x0 + Y.x1) / 2, cz = (Y.z0 + Y.z1) / 2, wallH = Y.h - 1.5, K = Y.dock;
      const win = { c: cz, w: d - 4, y0: wallH - 2.4, h: 1.4 }, strip = (c, n) => ({ c, w: n - 1.2, y0: wallH + 0.3, h: 0.9 });
      return { t: 0.16, h: Y.h, wallH, rise: Y.rise, sides: {
        bay_back: { axis: 'x', fixed: Y.z0, a: Y.x0, b: Y.x1, open: [strip(cx, w)] },
        bay_west: { axis: 'z', fixed: Y.x0, a: Y.z0, b: Y.z1, open: [win, strip(cz, d)] },
        bay_east: { axis: 'z', fixed: Y.x1, a: Y.z0, b: Y.z1, open: [{ c: K.z, w: K.w, y0: 0, h: K.h }, win, strip(cz, d)] }
      } };
    }
// The NW stair (NORTH_BUILDING.stair, local units). Each storey: the floor landing is the stair's south strip
// (1.1 m) on every floor, open to the east; the west flight climbs north to the half landing (the north strip),
// the east flight climbs back south to the next floor's landing. A storey's rise is split into 2 x n risers of
// about 0.222 m (n = 10 from floor 1, 9 above); treads 0.28 m. Kelo's foot spot on each floor: door.
function northStairGeom() {
      const B = NORTH_BUILDING, S = B.stair, M = 1.6, fw = 1.1 * M, land = 1.1 * M, tread = 0.28 * M;
      const x0 = S.x - S.w / 2, x1 = S.x + S.w / 2, z0 = S.z - S.d / 2, z1 = S.z + S.d / 2, landZ = z1 - land;
      const storeys = B.floors.slice(0, -1).map((y0, i) => {
        const y1 = B.floors[i + 1], n = Math.round((y1 - y0) / 2 / (0.222 * M)), riser = (y1 - y0) / (2 * n);
        return { from: i + 1, y0, y1, n, riser, run: (n - 1) * tread, half: landZ - (n - 1) * tread };
      });
      return { x0, x1, z0, z1, fw, land, tread, landZ, westX: x0 + fw / 2, eastX: x1 - fw / 2, door: { x: x1 + 0.9, z: (landZ + z1) / 2 }, storeys };
    }
// Kelo's walk on the stair from one floor's door spot to another's (local x, z and the floor height y): up the
// west flight, across the half landing, up the east flight, onto the next landing (down: the same, reversed)
function northStairPath(from, to) {
      const G = northStairGeom(), pts = [], up = to > from;
      const lm = (G.landZ + G.z1) / 2;
      const storey = st => {
        const yh = st.y0 + st.n * st.riser, hz = (G.z0 + st.half) / 2;
        // (on a flight he climbs along the line through the treads' middles: each tread's top under his foot)
        const t2 = G.tread / 2;
        return [{ x: G.westX, z: lm, y: st.y0 }, { x: G.westX, z: G.landZ + t2, y: st.y0 }, { x: G.westX, z: st.half - t2, y: yh },
          { x: G.westX, z: hz, y: yh }, { x: G.eastX, z: hz, y: yh }, { x: G.eastX, z: st.half - t2, y: yh },
          { x: G.eastX, z: G.landZ + t2, y: st.y1 }, { x: G.eastX, z: lm, y: st.y1 }];
      };
      const lo = Math.min(from, to), hi = Math.max(from, to);
      let mid = [];
      G.storeys.filter(st => st.from >= lo && st.from < hi).forEach(st => { mid = mid.concat(storey(st)); });
      if (!up) mid.reverse();
      const yA = NORTH_BUILDING.floors[from - 1], yB = NORTH_BUILDING.floors[to - 1];
      pts.push({ x: G.door.x, z: G.door.z, y: yA }, ...mid, { x: G.door.x, z: G.door.z, y: yB });
      return pts;
    }
// The stair's flights, landings, stringers and rails into a group (local units)
function buildNorthStair(parent) {
      const G = northStairGeom(), tm = 'anthracite', rail = 'yellow';
      G.storeys.forEach(st => {
        const yh = st.y0 + st.n * st.riser;
        for (let i = 1; i < st.n; i++) {
          // west flight (up northward), east flight (up southward); each tread a riser-high block
          mmBox(parent, G.fw, st.riser, G.tread, tm, G.westX, st.y0 + (i - 1) * st.riser, G.landZ - (i - 0.5) * G.tread);
          mmBox(parent, G.fw, st.riser, G.tread, tm, G.eastX, yh + (i - 1) * st.riser, st.half + (i - 0.5) * G.tread);
        }
        // the half landing (a 0.2 slab), the stringers under the flights' outer edges, the rails
        mmBox(parent, G.x1 - G.x0, 0.2, st.half - G.z0, tm, (G.x0 + G.x1) / 2, yh - 0.2, (G.z0 + st.half) / 2);
        const len = Math.hypot(st.run + G.tread, yh - st.y0), ang = Math.atan2(yh - st.y0, st.run + G.tread);
        [[G.x0 + 0.05, st.y0, -1], [G.x1 - 0.05, yh, 1]].forEach(([x, yb, dir]) => {
          const zc = (G.landZ + st.half) / 2;
          mmBox(parent, 0.08, 0.3, len, 'steel', x, (yb + (dir < 0 ? yh : st.y1)) / 2 - 0.2, zc, { centre: true, rx: dir < 0 ? ang : -ang });
        });
        // handrails 1.0 m over the nosings: on each flight's inner edge (the well between them) and the east side
        const zc = (G.landZ + st.half) / 2;
        mmBox(parent, 0.06, 0.06, len, rail, G.x0 + G.fw, (st.y0 + yh) / 2 + 1.6, zc, { centre: true, rx: ang });
        mmBox(parent, 0.06, 0.06, len, rail, G.x1 - G.fw, (yh + st.y1) / 2 + 1.6, zc, { centre: true, rx: -ang });
        mmBox(parent, 0.06, 0.06, len, rail, G.x1 - 0.05, (yh + st.y1) / 2 + 1.6, (G.landZ + st.half) / 2, { centre: true, rx: -ang });
      });
    }
// The stair's sides for the indoor walk and the world (circles 0.2 across, every 0.4): its east side and
// north end, and its south edge where the flights leave the landing (he steps on only by northStairPath)
function northStairCircles() {
      const G = northStairGeom(), out = [];
      for (let z = G.z0; z <= G.landZ + 1e-6; z += 0.4) out.push({ x: G.x1 + 0.1, z, r: 0.2 });
      for (let x = G.x0; x <= G.x1 + 1e-6; x += 0.4) out.push({ x, z: G.z0 - 0.1, r: 0.2 }, { x, z: G.landZ - 0.1, r: 0.2 });
      return out;
    }
// --- The forklift on an upper floor (js/forklift.js forkliftNorthBuildingPlan) ---------------------------
// What the truck must keep clear of on floor 2, 3 or 4 (world units): that floor's machines, the columns,
// the lift shaft's north and south walls, the counterweight between the car and the west wall, and the
// stair (the deck is open over it). The outer walls are in northFloorOn.
function northFloorObstacles(floor) {
      const B = NORTH_BUILDING, L = B.lift, S = B.stair, out = [];
      const w = (x, z) => ({ x: B.x + x, z: B.z + z });
      // (each machine by its real footprint: the truck's 0.5 margin is kept from the machine itself, not from
      // the walking circles, which are 0.25 bigger all round)
      northMachinesOn(floor).forEach(m => {
        const sz = m.size || { w: 1, d: 1 }, across = Math.abs(Math.sin(m.at.ry || 0)) > 0.7;
        out.push({ ...w(m.at.x, m.at.z), hw: (across ? sz.d : sz.w) / 2, hd: (across ? sz.w : sz.d) / 2, rot: 0, flWhat: `the ${m.short || m.name}` });
      });
      northBuildingColumns().forEach(([x, z]) => out.push({ ...w(x, z), r: 0.3, flWhat: 'a column' }));
      [L.z - L.d / 2, L.z + L.d / 2].forEach(z => out.push({ ...w(L.x, z), hw: L.w / 2, hd: 0.1, rot: 0, flWhat: 'the lift shaft wall' }));
      out.push(northLiftCounterweight());
      out.push({ ...w(S.x, S.z), hw: S.w / 2, hd: S.d / 2, rot: 0, flWhat: 'the stair' });
      // (floor 1: the jib crane's pillar, its model's bounds once it is in)
      if (floor === 1 && typeof NORTH_JIB !== 'undefined') out.push(northJibRig && northJibRig.collider || northJibCollider());
      // (things standing on that floor that are not machines, world boxes: the parked MJF unit, js/additive.js)
      if (typeof amFloorExtras === 'function') out.push(...(amFloorExtras(floor) || []));
      return out;
    }
// The counterweight's screen at the back (west) of the car, on every floor (world box)
function northLiftCounterweight() {
      const B = NORTH_BUILDING, L = B.lift;
      return { x: B.x + L.x - L.w / 2 + L.cw / 2, z: B.z + L.z, hw: L.cw / 2, hd: L.d / 2, rot: 0, flWhat: 'the back of the lift car' };
    }
// Is a world point on an upper floor's deck (or on the car's floor, which is at that floor while the truck is
// on it)? Inside the walls (their inner face 0.3 in, plus the 0.5 margin), off the stair and the open shaft
function northFloorOn(floor) {
      const B = NORTH_BUILDING, L = B.lift, car = northLiftCar(), M = 0.3 + 0.5;
      const on = (wx, wz) => {
        const x = wx - B.x, z = wz - B.z;
        if (Math.abs(x) > B.w / 2 - M || Math.abs(z) > B.d / 2 - M) return false;
        if (Math.abs(x - B.stair.x) < B.stair.w / 2 && Math.abs(z - B.stair.z) < B.stair.d / 2) return false;
        if (x > L.x - L.w / 2 && x < L.x + L.w / 2 && Math.abs(z - L.z) < L.d / 2) return x >= car.x0 && Math.abs(z - L.z) < car.d / 2;   // (the car, and the sill between it and the deck)
        return true;
      };
      // (is a whole disk on the deck: inside the walls, clear of the stair, and clear of the shaft or on the car;
      // the forklift planner's clear cells, js/forklift.js flClearCells; box: its bounds; deck: the floor is the deck,
      // not the ground under the building)
      const off = (x, z, r, cx, cz, hw, hd) => Math.hypot(Math.max(Math.abs(x - cx) - hw, 0), Math.max(Math.abs(z - cz) - hd, 0)) >= r;
      on.disk = (wx, wz, r) => {
        const x = wx - B.x, z = wz - B.z;
        if (Math.abs(x) + r > B.w / 2 - M || Math.abs(z) + r > B.d / 2 - M) return false;
        if (!off(x, z, r, B.stair.x, B.stair.z, B.stair.w / 2, B.stair.d / 2)) return false;
        return off(x, z, r, L.x, L.z, L.w / 2, L.d / 2) || (x - r >= car.x0 && Math.abs(z - L.z) + r < car.d / 2);
      };
      on.box = { x0: B.x - B.w / 2, x1: B.x + B.w / 2, z0: B.z - B.d / 2, z1: B.z + B.d / 2 };
      on.deck = true;
      return on;
    }
// The cab to a floor (empty, or carrying the forklift: onY gets the cab floor's world height each frame)
// The gate of an upper floor's lift opening: up out of the way (its foot 2.9 m over the deck) before anything goes in or out,
// down again before the car leaves. Shut wherever the car is not (BUG-205: it was one fixed box, and the forklift drove through)
const WN_GATE_RISE = 4.6;
async function wnLiftGateSlide(floor, to) {
      const G = wnBuilt.north && wnBuilt.north.userData.liftGates && wnBuilt.north.userData.liftGates[floor];
      if (!G || G.k === to) return;
      const from = G.k;
      await wsAnimate(1400 * Math.abs(to - from), t => { const e = t * t * (3 - 2 * t); G.k = from + (to - from) * e; G.gate.position.y = G.y + WN_GATE_RISE * G.k; });
      G.k = to; G.gate.position.y = G.y + WN_GATE_RISE * to;
    }
// Which floor the car stands at now (0: between floors)
function wnLiftFloorNow() { const g = wnBuilt.north, y = g && g.userData.liftCab ? g.userData.liftCab.position.y : 0; return NORTH_BUILDING.floors.findIndex(f => Math.abs(f - y) < 0.05) + 1; }
async function wnCabTo(floor, onY = null) {
      const B = NORTH_BUILDING, g = wnBuilt.north || buildNorthBuilding3D(), cab = g && g.userData.liftCab;
      if (!cab) return;
      const from = cab.position.y, to = B.floors[floor - 1];
      if (Math.abs(to - from) > 0.01) {
        await wnLiftGateSlide(wnLiftFloorNow(), 0);
        const ms = Math.max(1200, Math.abs(to - from) / (B.lift.mps * 1.6) * 1000);
        // (eased at both ends, like the cab's other rides)
        await wsAnimate(ms, k => {
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, y = from + (to - from) * e;
          cab.position.y = y;
          if (onY) onY(g.position.y + y);
        });
      }
      cab.position.y = to;
      if (onY) onY(g.position.y + to);
      wnJobTrip.liftFloor = floor;
      await wnLiftGateSlide(floor, 1);
    }
// --- The Blender model (assets/models/workshop/north_building.glb, tools/blender/workshop/north_building.py) ---
// Its pieces "<group>__<name>" replace the drawn walls (each side keeps its own fading cladding material), decks
// (each floor's see-through material), columns, lift shaft and machinery and the stair; the lift's car parts go
// on the moving cab. Pieces ending "_solid" are the colliders, from their real bounds (northGlbColliders): they
// take the place of the drawn building's (walls padded to the 0.6 the game's walls have). The drawn building
// stays if the file can't load.
const NORTH_GLB_FILE = 'assets/models/workshop/north_building.glb';
const northGlb = { scene: null, failed: false, promise: null };
function northBuildingGlbLoad(onReady) {
      const rec = northGlb;
      if (!rec.promise) {
        if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') { rec.failed = true; rec.promise = Promise.resolve(null); }
        else {
          const shared = typeof realModelQueue !== 'undefined' && typeof startRealModelLoads === 'function' && typeof realModelLoadDone === 'function';
          rec.promise = new Promise(resolve => {
            const done = sc => { if (shared) realModelLoadDone(); resolve(sc); };
            const job = () => new THREE.GLTFLoader().load(NORTH_GLB_FILE, gltf => { rec.scene = keloModelColors(gltf.scene); rec.scene.updateMatrixWorld(true); done(rec.scene); }, undefined, () => { rec.failed = true; done(null); });
            if (shared) { realModelQueue.push(job); startRealModelLoads(); } else job();
          });
        }
      }
      if (onReady && !rec.scene && !rec.failed) rec.promise.then(sc => { if (sc) onReady(sc); });
      return rec.scene;
    }
// A model's mesh in the building's frame (units): its geometry baked, with real-size texture coordinates
function northGlbMesh(o, mat) {
      const geo = o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().makeScale(1.6, 1.6, 1.6).multiply(o.matrixWorld));
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      wsUV(geo, 3.2);
      const c = new THREE.Mesh(geo, mat);
      c.castShadow = true; c.receiveShadow = true;
      return c;
    }
// The colliders of the model's "_solid" pieces (units, the building's frame): [{ piece, x, z, hw, hd }]
function northGlbColliders(sc) {
      sc.updateMatrixWorld(true);
      const out = [];
      sc.children.forEach(node => {
        if (!/_solid$/.test(node.name)) return;
        const b = new THREE.Box3().setFromObject(node);
        out.push({ piece: node.name, x: (b.min.x + b.max.x) / 2 * 1.6, z: (b.min.z + b.max.z) / 2 * 1.6, hw: (b.max.x - b.min.x) / 2 * 1.6, hd: (b.max.z - b.min.z) / 2 * 1.6, y0: b.min.y * 1.6 });
      });
      return out;
    }
// The lift's floor: checker plate (js/floors.js), laid on the car, which rides
function northLiftPlate() { return floorMaterial('treadplate', { still: false, extra: { metalness: 0.2 } }); }
// The lift's car is hung this much lower than it was drawn: its 5 cm plate flush with the floor it stands at (2 mm proud), as a
// freight lift's is; he and the forklift ride at the floor's height, and his feet were in the plate (BUG-208)
const WN_LIFT_SINK = 0.076;
function northApplyGlb(g, sc) {
      if (!g || !sc || g.userData.glb || !g.userData.struct) return;
      const U = g.userData, model = new THREE.Group(), car = sc.getObjectByName('lift_car');
      model.name = 'north_building_glb';
      sc.updateMatrixWorld(true);
      sc.children.forEach(node => {
        if (node === car) return;
        const m = /^(?:walls_(front|back|west|east|bay_back|bay_west|bay_east)|deck(\d)|frame|lift|stair)__/.exec(node.name);
        if (!m) return;
        node.traverse(o => {
          if (!o.isMesh) return;
          const c = northGlbMesh(o, m[1] ? U.shellMats[m[1]] : m[2] ? U.deckMats[+m[2] - 2] : o.material);
          c.userData.piece = node.name;
          model.add(c);
        });
      });
      // the car's parts on the cab (which rides), in the cab's own frame
      const cab = U.liftCab;
      if (car && cab) {
        const inv = new THREE.Matrix4().copy(car.matrixWorld).invert();
        [...cab.children].forEach(ch => cab.remove(ch));
        car.traverse(o => {
          if (!o.isMesh) return;
          const geo = o.geometry.clone();
          geo.applyMatrix4(new THREE.Matrix4().makeTranslation(0, -WN_LIFT_SINK, 0).scale(new THREE.Vector3(1.6, 1.6, 1.6)).multiply(inv).multiply(o.matrixWorld));
          const c = new THREE.Mesh(geo, o.material);
          c.castShadow = true; c.name = o.parent && o.parent.name || 'lift_car'; if (c.name === 'lift_car_platform') c.material = northLiftPlate();
          cab.add(c);
        });
      }
      U.struct.visible = false;
      // (not the doors' curtains: they have their wall side's fading material too, and are not in the model)
      const curtains = new Set((typeof WS_DOOR_LIST !== 'undefined' ? WS_DOOR_LIST : []).map(d => d.part));
      g.traverse(o => { if (o.isMesh && (o.parent === g || o.parent === U.bay) && U.wallMats.has(o.material) && !curtains.has(o)) o.visible = false; });
      g.add(model);
      U.glb = model;
      // the colliders: the drawn building's out, the model's in (walls at least 0.6 thick, as the game's are)
      const X = g.position.x, Z = g.position.z, tag = { workshop: true, north: true, northBuilding: true, northShell: true };
      const cols = northGlbColliders(sc).filter(c => c.y0 < 0.5);
      worldObstacles = worldObstacles.filter(o => !o.northShell);
      addObstacle(cols.map(c => {
        const wall = /^walls_/.test(c.piece), hw = wall ? Math.max(c.hw, 0.3) : c.hw, hd = wall ? Math.max(c.hd, 0.3) : c.hd;
        return obstacleBox(X + c.x, Z + c.z, hw, hd, { ...tag, flWhat: /stair/.test(c.piece) ? 'the stair' : /col/.test(c.piece) ? 'a column' : /lift/.test(c.piece) ? 'the lift shaft' : 'a wall', piece: c.piece });
      }));
      U.glbColliders = cols;
    }
// The freight lift's car (local units): from the counterweight's space to 0.1 in from the shaft's open east
// side, 0.1 in from its north and south walls; cx is its middle, h its clear height under the roof
function northLiftCar() {
      const L = NORTH_BUILDING.lift, x0 = L.x - L.w / 2 + L.cw, x1 = L.x + L.w / 2 - 0.1;
      return { x0, x1, cx: (x0 + x1) / 2, w: x1 - x0, d: L.d - 0.2, h: L.carH * 1.6 };
    }
function buildNorthBuilding3D() {
      if (wnBuilt.north || !scene || typeof NORTH_BUILDING === 'undefined') return null;
      try { northRowsMigrateSave(); northWoodMigrateSave(); } catch (e) { console.warn('north rows save', e); }
      const B = NORTH_BUILDING, hx = B.w / 2, hz = B.d / 2, SD = B.doors.south, DK = B.doors.dock, L = B.lift;
      const s = wnShed({ x: B.x, z: B.z, w: B.w, d: B.d, h: B.h, rise: B.rise, front: [{ c: SD.x, w: SD.w, h: SD.h }], back: [{ c: B.doors.bay.x, w: B.doors.bay.w, h: B.doors.bay.h }], bollards: true, east: [{ c: DK.z, w: DK.w, h: DK.h }],
        bands: [2.4, ...B.floors.slice(1).map(y => y + 2.4)], doorW: SD.w, doorH: SD.h, sign: 'NORTH BUILDING  •  FABRICATION', signW: 9 });
      const g = s.g;
      g.position.set(B.x, WORKSHOP_PAD_Y, B.z);
      g.userData.isWorkshop = true;
      const yellow = mmMat('yellow'), white = mmMat('white'), navy = mmMat('navy');
      const inside = mmGroup(g, 0, 0, 0);
      // Decks for floors 2 and 3 (0.3 thick), open over the lift shaft
      const lx0 = L.x - L.w / 2, lx1 = L.x + L.w / 2, lz0 = L.z - L.d / 2, lz1 = L.z + L.d / 2;
      // (each deck has its own material, so it can go see-through while he works on a floor below it)
      const deckMats = B.floors.slice(1).map(() => s.floorMat.clone());
      // (the structure the Blender model replaces when it is in: decks, columns, the lift's shaft and machinery,
      // the stair; joined on its own so it can be hidden in one go: northApplyGlb)
      const struct = mmGroup(g, 0, 0, 0);
      struct.name = 'north_structure';
      B.floors.slice(1).forEach((y, i) => {
        const t = 0.3, y0 = y - t, dm = deckMats[i], SG = northStairGeom();
        // (open over the lift shaft, and over the stair's flights and half landing, its floor landing kept)
        northDeckPanels().forEach(p => wsPanel(struct, p.w, t, p.d, dm, p.x, y0, p.z, 3.2));
        // a guard rail round the stairwell's east side
        mmBox(struct, 0.06, 1.1, SG.landZ - SG.z0, yellow, SG.x1 + 0.05, y, (SG.z0 + SG.landZ) / 2);
        // a guard rail round the shaft's open side on the decks (a gate at the cab)
        // (it goes up between two posts while the car stands at that floor: wnLiftGateSlide)
        const gate = mmGroup(g, lx1 + 0.1, y, L.z), bar = mmBox(gate, 0.06, 1.1, L.d - 0.4, yellow, 0, 0, 0);
        gate.name = `lift_gate_${i + 2}`; bar.userData.wsKeep = true;
        [-1, 1].forEach(sz => mmBox(g, 0.12, WN_GATE_RISE + 1.2, 0.12, navy, lx1 + 0.2, y, L.z + sz * (L.d / 2 - 0.2)));
        (g.userData.liftGates = g.userData.liftGates || {})[i + 2] = { gate, y, k: 0 };
        mmBox(g, L.w, 0.06, 0.06, yellow, L.x, y + 1.05, lz0 - 0.05);
        mmBox(g, L.w, 0.06, 0.06, yellow, L.x, y + 1.05, lz1 + 0.05);
      });
      // The VS-3's bay at the back (NORTH_BUILDING.bay): a shed of the same cladding against the back wall, open to the
      // building by the back wall's door, its own roll door on the east side; its walls fade with the building's sides
      const Y = B.bay, bayS = wnShed({ x: B.x + (Y.x0 + Y.x1) / 2, z: B.z + (Y.z0 + Y.z1) / 2, w: Y.x1 - Y.x0, d: Y.z1 - Y.z0, h: Y.h, rise: Y.rise, noFront: true, front: [], back: [], east: [{ c: Y.dock.z - (Y.z0 + Y.z1) / 2, w: Y.dock.w, h: Y.dock.h }],
        doorW: Y.dock.w, doorH: Y.dock.h, sign: 'NORTH BUILDING BAY' });
      const bayG = bayS.g;
      bayG.name = 'north_bay';
      bayG.position.set((Y.x0 + Y.x1) / 2, 0, (Y.z0 + Y.z1) / 2);
      g.add(bayG);
      ['back', 'west', 'east'].forEach(sd => s.sides[sd].push(...bayS.sides[sd]));
      // Columns under the decks: a row down zone A and one along zone B's east side (outside the aisles)
      const cols = northBuildingColumns();
      cols.forEach(([x, z]) => mmBox(struct, 0.36, B.floors[B.floors.length - 1] - 0.3, 0.36, navy, x, 0.12, z));
      B.floors.slice(1).forEach(y => northDeckBeams().forEach(b => mmBox(struct, b.w, b.t, b.z1 - b.z0, navy, b.x, y - 0.3 - b.t, (b.z0 + b.z1) / 2)));
      // The freight lift (20 t, NORTH_BUILDING.lift): shaft walls north and south, a guide rail on each at the
      // car's middle, the drive on top of the shaft, the counterweight against the west wall, and the car: its
      // platform, its posts and roof 2.5 m up (at 3.0 its roof went into the drive at floor 4), open to the east (the cab group moves; its parts are named)
      const shaftH = B.floors[B.floors.length - 1] + 4.0, car = northLiftCar();
      const wallN = mmBox(struct, L.w + 0.3, shaftH, 0.2, 'steel', L.x - 0.15, 0.12, lz0 - 0.1), wallS = mmBox(struct, L.w + 0.3, shaftH, 0.2, 'steel', L.x - 0.15, 0.12, lz1 + 0.1);
      wallN.name = 'lift_shaft_wall_n'; wallS.name = 'lift_shaft_wall_s';
      [[lz0 + 0.07, 'n'], [lz1 - 0.07, 's']].forEach(([z, k]) => { mmBox(struct, 0.2, shaftH, 0.14, 'dark', car.cx, 0.12, z).name = 'lift_rail_' + k; });
      const drive = mmGroup(struct, lx0 + 1.2, shaftH + 0.32, L.z);
      drive.name = 'lift_drive';
      mmBox(drive, 1.6, 1.1, 2.0, 'navy', 0, 0, 0); mmCyl(drive, 0.45, 0.5, 'steel', 0, 1.25, 0, { rx: Math.PI / 2 });
      mmBox(struct, L.cw - 0.1, 1.6 * 1.6, 1.4, 'dark', lx0 + L.cw / 2, B.floors[B.floors.length - 1] + 0.6, L.z).name = 'lift_counterweight';
      const cab = mmGroup(g, car.cx, 0.12, L.z);
      cab.name = 'lift_car';
      const plate = mmBox(cab, car.w, 0.08, car.d, 'dark', 0, -WN_LIFT_SINK, 0); plate.name = 'lift_car_platform'; plate.material = northLiftPlate();
      // (its top is what he stands on while it rides: a walk surface that follows the car, once js/chunks.js has them)
      if (typeof addWalkSurface === 'function') addWalkSurface(cab, car.w, car.d, 0.08 - WN_LIFT_SINK);
      [-1, 1].forEach(sz => mmBox(cab, car.w, 0.012, 0.12, mmMat('hazard'), 0, 0.085 - WN_LIFT_SINK, sz * (car.d / 2 - 0.25)));
      [-1, 1].forEach(sx => [-1, 1].forEach(sz => mmBox(cab, 0.14, car.h, 0.14, 'yellow', sx * (car.w / 2 - 0.07), 0.08 - WN_LIFT_SINK, sz * (car.d / 2 - 0.07))));
      mmBox(cab, car.w, 0.08, car.d, 'steel', 0, 0.08 - WN_LIFT_SINK + car.h, 0).name = 'lift_car_roof';
      mmBox(struct, 0.3, 0.6, L.d + 0.3, navy, lx1 + 0.15, B.floors[0] + 5.0, L.z);
      mmLabel(g, `FREIGHT LIFT  ${(car.d / 1.6).toFixed(1)} x ${(car.w / 1.6).toFixed(2)} m  •  ${L.kg.toLocaleString('en-US')} kg`, 3.4, 0.32, lx1 + 0.32, B.floors[0] + 5.0 + 0.15, L.z, { bg: '#facc15', fg: '#111827', ry: Math.PI / 2 });
      g.userData.liftCab = cab;
      buildNorthStair(struct);
      // Floor 1: aisle edges (yellow), the P/D spots (white outlines, with their names), the zones
      const line = (x, z, w, d, m = yellow, y = 0.125) => mmBox(inside, w, 0.008, d, m, x, y, z);
      // (floors 2 to 4: the main aisle and the lift aisle again, the same lines; no dock up there)
      // (each line kept on the floor: the dock aisle's east edge would run past the floor's end, 0.1 inside the wall)
      const onFloorX = x => Math.max(-B.w / 2 + 0.2, Math.min(B.w / 2 - 0.2, x));
      B.aisles.forEach(a => {
        const xw = onFloorX(a.x - a.w / 2), xe = onFloorX(a.x + a.w / 2);
        line(xw, a.z, 0.12, a.d); line(xe, a.z, 0.12, a.d);
        if (a.key !== 'dock') B.floors.slice(1).forEach(f => { line(xw, a.z, 0.12, a.d, yellow, f + 0.005); line(xe, a.z, 0.12, a.d, yellow, f + 0.005); });
      });
      northBuildingPD().forEach(p => {
        const along = Math.abs(Math.cos(p.ry)) > 0.5, w = along ? 1.92 : 1.6, d = along ? 1.6 : 1.92, y = B.floors[(p.floor || 1) - 1] + 0.005;
        line(p.x, p.z - d / 2, w, 0.07, white, y); line(p.x, p.z + d / 2, w, 0.07, white, y);
        line(p.x - w / 2, p.z, 0.07, d, white, y); line(p.x + w / 2, p.z, 0.07, d, white, y);
        if (p.key !== 'lift') floorWords(inside, 'P/D ' + p.key, 1.2, 0.26, p.x, y - 0.005, p.z, { fg: '#334155' });
      });
      Object.values(B.zones).forEach(zn => { floorWords(inside, zn.label, Math.min(zn.w - 1, 5), 0.5, zn.x, 0.12, zn.z); });
      // Concrete outside the dock door, out onto the pass (NORTH_BUILDING.dockApron, kept free of grass)
      const DA = B.dockApron;
      wsPanel(g, DA.maxX - DA.minX, 0.06, DA.maxZ - DA.minZ, s.floorMat, (DA.minX + DA.maxX) / 2 - B.x, -0.01, (DA.minZ + DA.maxZ) / 2 - B.z, 3.2).castShadow = false;
      // Lights: high-bay fittings under each deck too (floors 1 and 2; floor 3 has the roof's), and one real
      // light kept in the scene (turned up only while he works in here, over the floor and spot he is at:
      // wnLampAt), so switching it never recompiles a material and it costs one light, not one a floor
      if (!wnLightMat) { wnLightMat = mmGlow('window'); wnLightMat.emissive.setHex(0xf1f5ff); wnLightMat.emissiveIntensity = 1.2; if (typeof wsLights !== 'undefined') wsLights.push({ mesh: { material: wnLightMat } }); }
      const fixGeo = new THREE.PlaneGeometry(0.7, 0.4);
      fixGeo.rotateX(Math.PI / 2);
      B.floors.slice(1).forEach(y => [-5.6, 4.65, 10.3].forEach(x => [-14, -6, 2, 10, 17].forEach(z => {
        if (x < lx1 + 0.4 && z > lz0 - 0.4 && z < lz1 + 0.4) return;
        const m = new THREE.Mesh(fixGeo, wnLightMat); m.position.set(x, y - 0.32, z); inside.add(m);
      })));
      const lampCfg = typeof KELO_LIGHTING !== 'undefined' && KELO_LIGHTING.lamps && KELO_LIGHTING.lamps.workshopBay || { intensity: 30, distance: 18, decay: 1.6 };
      const lamp = new THREE.PointLight(0xf1f5ff, 0, lampCfg.distance, lampCfg.decay);
      lamp.userData.full = lampCfg.intensity;
      lamp.position.set(0, B.floors[0] + 4.4, 0);
      g.add(lamp);
      g.userData.lamp = lamp;
      g.userData.inside = inside;
      g.userData.deckMats = deckMats;
      wnFade.north = s.sides;
      wsMergeStatic(inside, new Set(), []);
      // (the machines stand in their own group, not joined with the building: their parts move)
      const machines = mmGroup(g, 0, 0, 0);
      g.userData.machines = machines;
      wsMergeStatic(struct, new Set(), []);
      wsMergeStatic(bayG, new Set(bayS.roofs), []);
      wsMergeStatic(g, new Set(s.roofs), [inside, cab, machines, struct, bayG]);
      g.userData.struct = struct;
      g.userData.shellMats = { front: s.sides.front[0], back: s.sides.back[0], west: s.sides.west[0], east: s.sides.east[0], bay_back: bayS.sides.back[0], bay_west: bayS.sides.west[0], bay_east: bayS.sides.east[0] };
      g.userData.bay = bayG;
      g.userData.wallMats = new Set(Object.values(s.sides).flat());
      scene.add(g);
      [...s.roofs, ...bayS.roofs].forEach(r => { wnRoofs.push(r); if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(r); });
      // Walls (south door and east dock door open), the lift shaft's two walls, the columns
      const tag = { workshop: true, north: true, northBuilding: true, northShell: true }, X = B.x, Z = B.z;
      addObstacle(
        obstacleWall(X - hx, Z + hz, X + hx, Z + hz, 0.6, [[hx + SD.x - SD.w / 2 - 0.2, hx + SD.x + SD.w / 2 + 0.2]], tag),
        obstacleWall(X - hx, Z - hz, X + hx, Z - hz, 0.6, [[hx + B.doors.bay.x - B.doors.bay.w / 2 - 0.2, hx + B.doors.bay.x + B.doors.bay.w / 2 + 0.2]], tag),
        obstacleWall(X + Y.x0, Z + Y.z0, X + Y.x1, Z + Y.z0, 0.6, [], tag),
        obstacleWall(X + Y.x0, Z + Y.z0, X + Y.x0, Z + Y.z1, 0.6, [], tag),
        obstacleWall(X + Y.x1, Z + Y.z0, X + Y.x1, Z + Y.z1, 0.6, [[Y.dock.z - Y.z0 - Y.dock.w / 2 - 0.2, Y.dock.z - Y.z0 + Y.dock.w / 2 + 0.2]], tag),
        obstacleWall(X - hx, Z - hz, X - hx, Z + hz, 0.6, [], tag),
        obstacleWall(X + hx, Z - hz, X + hx, Z + hz, 0.6, [[hz + DK.z - DK.w / 2 - 0.2, hz + DK.z + DK.w / 2 + 0.2]], tag),
        obstacleWall(X - hx, Z + lz0 - 0.1, X + lx1 + 0.1, Z + lz0 - 0.1, 0.3, [], tag),
        obstacleWall(X - hx, Z + lz1 + 0.1, X + lx1 + 0.1, Z + lz1 + 0.1, 0.3, [], tag),
        ...cols.map(([x, z]) => ({ x: X + x, z: Z + z, r: 0.3, ...tag, flWhat: 'a column' })),
        ...northStairCircles().map(c => ({ ...c, x: X + c.x, z: Z + c.z, ...tag, flWhat: 'the stair' })));
      wnBuilt.north = g;
      if (!wnForkliftLampHooked && typeof keloEveryFrame === 'function') { wnForkliftLampHooked = true; keloEveryFrame(wnForkliftLampTick); }
      const glb = northBuildingGlbLoad(sc => northApplyGlb(g, sc));
      if (glb) northApplyGlb(g, glb);
      // Its machines (js/machines.js defs with building: 'north'), built with it: they are part of the world
      northMachinesOn().forEach(def => {
        if (def.kind === 'wood') return;   // (floor 3's woodshop: built when someone goes in, wnWoodshopView)
        northMachineModel(def.key);
        // (floor 1's stand in the world too, each by its real footprint: the walking circles bulge past a machine's front,
        // so the forklift's 0.5 margin could not be kept at the P/D before it; and as part of the shell they were dropped
        // once the Blender model replaced it, so the truck then planned as if no machine stood there)
        if ((def.floor || 1) === 1) {
          const across = Math.abs(Math.sin(def.at.ry || 0)) > 0.7, sz = def.size;
          const { northShell, ...mt } = tag;   // (not part of the shell the model replaces)
          addObstacle(obstacleBox(X + def.at.x, Z + def.at.z, (across ? sz.d : sz.w) / 2, (across ? sz.w : sz.d) / 2, { ...mt, flWhat: `the ${def.short || def.name}` }));
        }
      });
      // The GM-2-5AX's pillar jib crane, parked, with its pillar in the world's obstacles
      buildNorthJib(g);
      return g;
    }

// The columns under the decks (local; floors 1 to 3, floor 4 spans wall to wall under the roof): a row
// down zone A (x -7.2, behind the GM-2-5AX) and one along the east side, outside the aisles. The west row's two middle
// ones stand clear of the Haas VS-1's footprint, either end of it (z -2.4 and 9.72, were 0 and 8), on every floor they
// carry; the 12.12 units (7.6 m) between them are spanned by a beam (northDeckBeams).
const NORTH_COLUMN_Z = { west: [-16, -8, -2.4, 9.72, 16], east: [-16, -8, 0, 8, 16] };
function northBuildingColumns() {
      const B = NORTH_BUILDING, DK = B.doors.dock, cols = [];
      [-7.2, B.w / 2 - 0.9].forEach(x => NORTH_COLUMN_Z[x < 0 ? 'west' : 'east'].forEach(z => {
        if (B.aisles.some(a => Math.abs(x - a.x) < a.w / 2 + 0.4 && Math.abs(z - a.z) < a.d / 2 + 0.4)) return;
        if (Math.abs(z - DK.z) < DK.w / 2 + 0.6 && x > 0) return;
        if (Math.abs(x - B.lift.x) < B.lift.w / 2 + 0.4 && Math.abs(z - B.lift.z) < B.lift.d / 2 + 0.4) return;
        cols.push([x, z]);
      }));
      return cols;
    }
// The beams on the column rows under floors 2 to 4 (est., "assumed" as the decks): slim-floor beams within the deck's
// depth, each a wide bottom plate that shows 0.08 units (5 cm) under it, so the VS-1 keeps 0.30 m above it. From the
// first column of a row to the last, and one run from the west row's last to the wall. { x, z0, z1, w, t }
function northDeckBeams() {
      const cols = northBuildingColumns(), out = [];
      [...new Set(cols.map(c => c[0]))].forEach(x => {
        const zs = cols.filter(c => c[0] === x).map(c => c[1]).sort((a, b) => a - b);
        for (let i = 1; i < zs.length; i++) out.push({ x, z0: zs[i - 1], z1: zs[i], w: zs[i] - zs[i - 1] > 9 ? 0.6 : 0.4, t: 0.08 });
      });
      return out;
    }

// --- Machine jobs in the north building -------------------------------------------------------------
// A machine def with building: 'north' stands in the north building; its at, stand and floor are the
// north building's own (local x east, z south, floor 1 to 3). Its size is its real footprint (units,
// 1.6 to the metre): the model is scaled to fit it. A job's stops in the Workshop and here are walked
// in turn (goIntoWorkshop splits them): out of one building, across the road, in at the other's door.
const wnModels = {};

// The machines' rows in the north building (layout steps 3 and 5, real sizes). Real W x D x H in metres
// (Appendix A of qa/workshop-audit/LAYOUT-PLAN-real-sizes.md; "est" where no figure was found): W runs
// along the row, D back from the aisle. Each row faces the main aisle with a P/D spot in front of each
// machine (northBuildingPD), the pallet's length (1.92 units) plus 0.55 off the aisle edge, so a pallet
// set down there stays 0.5 units off every machine; at least 0.5 units between machines.
// Jeremiah's floor plan (2026-12-21, "Yes optimize workshop and workshop north"): floor 1 the large mills, the Haas
// GM-2-5AX (10 t, rolled in at the dock door) by the south wall and the VS-1 beside it, the VS-3 in its own bay at the
// back (NORTH_BUILDING.bay); floor 2 all industrial 3D printing with its finishing; floor 3 the woodshop's (the
// AltMill stands at the north end of its west row); floor 4 the CNC routers.
const NORTH_ROWS = [
  // (gap: 1 unit from the GM-2-5AX to the VS-1; the VS-1's far end is 0.89 off the stair)
  { floor: 1, side: 'west', zone: 'A', from: 'south', gap: 1.0, rows: [
    ['taurus', 5.74, 3.63, 3.48],       // Haas GM-2-5AX, its domestic shipping size (no installed footprint found)
    ['haasvs1', 6.706, 6.731, 3.886]    // Haas VS-1: est. (its brochure's largest operating size, second hand)
  ] },
  // Floor 2, west: the wire EDM in the open south end (at 2.5 m it is too deep for the east side), then the heavy
  // printers where they stood on floor 1 (their gaps are what the MJF build unit is parked in, js/additive.js)
  { floor: 2, side: 'west', zone: 'A', from: 'south', inset: 3.3, rows: [
    ['edm', 2.115, 2.5, 2.23]           // Sodick ALC400G (sodick.com: 2,115 x 2,500 x 2,230 mm, 3,400 kg)
  ] },
  { floor: 2, side: 'west', zone: 'A', from: 'south', inset: 10.014, rows: [
    ['mjfstation', 2.99, 0.934, 2.40],  // HP Jet Fusion 5200 Processing Station
    ['mjf', 2.21, 1.268, 1.804],        // HP Jet Fusion 5200
    ['binder', 1.208, 0.935, 1.434],    // ExOne InnoventX
    ['dmls', 2.50, 1.30, 2.19],         // EOS M 290
    ['ebm', 2.06, 1.066, 2.608]         // Arcam Q10plus
  ] },
  // (starting 1.7 units further from the south wall than the span: the forklift squares up to the row by
  // turning on the spot in front of the first machine's P/D, and its swing reaches 2.66 units round the drive
  // axle with a pallet on, js/forklift.js; from the span's end it could not turn there)
  { floor: 2, side: 'east', zone: 'A', from: 'south', inset: 1.7, rows: [
    ['beadblast', 1.42, 1.02, 2.12],    // Clemco Zero BNP 220P
    ['depowder', 1.015, 0.61, 1.545],   // Formlabs Fuse Sift
    ['sls', 1.32, 1.067, 2.204],        // EOS Formiga P 110 Velocis
    ['polyjet', 1.40, 1.26, 1.10],      // Stratasys J850 Prime
    ['furnace', 0.89, 1.18, 1.47, 'noPD']   // Nabertherm LH 120/12 (nabertherm.com: 890 x 1,180 x 1,470 mm, 410 kg)
  ] },
  // Floor 3, the woodshop's: the Sienci AltMill 4x8 (~181 kg) at the north end of the west row, where floor 4's first
  // router stands, so the forklift's run from the lift is the same
  { floor: 3, side: 'west', zone: 'B', from: 'north', gap: 0, back: 0.3, rows: [
    ['altmill', 2.896, 1.676, 0.975]
  ] },
  // (coordinator, 2026-12-21: each router's long side faces the aisle, so the forklift brings the sheet across its
  // forks square to the bed and he slides it 1.22 m on; W is the machine's length now. The four fill the row with
  // the walk-round gaps between them even, 2.01 units, and 1 (0.6 m) from the last to the south wall (tail). back: the
  // rows stand that much further from the aisle than the pallet needs, for the sheet overhanging the pallet's front
  // when it is set down at the P/D, so the truck keeps its 0.5 off the machine)
  { floor: 4, side: 'west', zone: 'B', from: 'north', tail: 0.5, back: 0.3, rows: [
    ['avid4896', 3.66, 2.03, 2.03],     // Avid PRO4896 (279-283 kg, avidcnc.com)
    ['avid60120', 4.3, 2.4, 2.03],      // Avid PRO60120: est (not found; the PRO4896's height)
    ['shopsaber', 3.2, 2.2, 1.8],       // ShopSabre IS 510: est (table ~1.65 x 3.18 m)
    ['laguna', 4.06, 2.29, 2.03]        // Laguna SmartShop II 4x8 (1,590-2,040 kg); height est
  ] },
  { floor: 4, side: 'east', zone: 'B', from: 'north', gap: 0, rows: [
    ['dust', 1.07, 0.64, 1.73, 'noPD']  // Laguna P|Flux 1 dust collector (no pallet deliveries)
  ] }
];
// A row's front line (local x), each side of the main aisle
function northRowFront(side) {
      const A = NORTH_BUILDING.aisles[0];
      return side === 'west' ? A.x - A.w / 2 - 1.92 - 0.55 : A.x + A.w / 2 + 1.92 + 0.55;
    }
// Its ends: 0.5 units in from the south wall and from the lift aisle's north edge
function northRowSpan() {
      const B = NORTH_BUILDING, LA = B.aisles.find(a => a.key === 'lift');
      return { south: B.d / 2 - 0.3 - 0.5, north: LA.z + LA.d / 2 + 0.5 };
    }
(function placeNorthRows() {
      const U = 1.6, r2 = v => Math.round(v * U * 100) / 100, span = northRowSpan();
      NORTH_ROWS.forEach(R => {
        const row = R.rows.filter(([k]) => WORKSHOP_MACHINES[k]);
        const len = row.reduce((s, [, w]) => s + r2(w), 0);
        const inset = R.inset || 0, gap = R.gap !== undefined ? R.gap : (span.south - span.north - inset - (R.tail || 0) - len) / Math.max(1, row.length - 1);
        const front = northRowFront(R.side) + (R.side === 'west' ? -1 : 1) * (R.back || 0), ry = R.side === 'west' ? Math.PI / 2 : -Math.PI / 2;
        let z = R.from === 'south' ? span.south - inset : span.north + inset;
        row.forEach(([key, w, d, h, flag]) => {
          const def = WORKSHOP_MACHINES[key], size = { w: r2(w), h: r2(h), d: r2(d) };
          def.building = 'north'; def.floor = R.floor; def.zone = R.zone; def.side = R.side; def.noPD = flag === 'noPD';
          def.size = size;
          const cz = R.from === 'south' ? z - size.w / 2 : z + size.w / 2;
          def.at = { x: R.side === 'west' ? front - size.d / 2 : front + size.d / 2, z: cz, ry };
          delete def.stand;            // (in front of it, machineStand)
          z += (R.from === 'south' ? -1 : 1) * (size.w + gap);
        });
      });
      // The VS-3 in its bay, facing the building: 10.19 x 6.78 x 4.24 m, est. as the VS-1's
      const v3 = WORKSHOP_MACHINES.haasvs3, M = NORTH_BUILDING.bay.mill;
      if (v3) { Object.assign(v3, { building: 'north', floor: 1, zone: 'C', side: 'bay', noPD: false, at: { ...M } }); delete v3.stand; }
    })();
// Old saves: where each P/D was before the rows moved (building-local z; x is the same line each side), by the save's
// layout (workshopState().northRows): none, the floor plan until 2026-12-21; 2, the routers turned (their long sides to
// the aisle). Now 3 (Jeremiah's floor plan). A pallet left at a machine's P/D goes to that machine's P/D now, on its new
// floor, and a part waiting at one (downWait) keeps its machine: the key is mapped to the new one. Once per save.
const NORTH_PD_HEAVY_OLD = { A1: [1, 14.61, 'taurus'], A2: [1, 6.796, 'mjfstation'], A3: [1, 1.802, 'mjf'], A4: [1, -1.767, 'binder'], A5: [1, -5.566, 'dmls'], A6: [1, -10.05, 'ebm'],
  E1: [4, 16.365, 'beadblast'], E2: [4, 9.607, 'depowder'], E3: [4, 2.93, 'sls'], E4: [4, -4.057, 'polyjet'] };
const NORTH_PD_OLD = {
  1: { ...NORTH_PD_HEAVY_OLD, R1: [4, 6.62, 'laguna'], R2: [4, 2.23, 'shopsaber'], R3: [4, -1.67, 'altmill'], R4: [4, -5.73, 'avid60120'], R5: [4, -10.075, 'avid4896'] },
  2: { ...NORTH_PD_HEAVY_OLD, R1: [2, -9.385, 'altmill'], R2: [4, 15.45, 'laguna'], R3: [4, 7.627, 'shopsaber'], R4: [4, -0.387, 'avid60120'], R5: [4, -8.77, 'avid4896'] }
};
const NORTH_ROWS_VERSION = 3;
// Old saves' half-done woodshop job: its sanding stop comes before the glue-up now (js/woodshop.js), so its place in the
// plan (stopIdx) follows it
function northWoodMigrateSave() {
      const w = typeof state !== 'undefined' && state && state.workshop;
      if (!w || typeof w !== 'object' || w.northWood) return 0;
      w.northWood = 1;
      let n = 0;
      (Array.isArray(w.cycles) ? w.cycles : []).forEach(c => { if (c && c.key === 'woodshop' && c.stopKey === 'sanders' && c.stopIdx === 7) { c.stopIdx = 6; n++; } });
      return n;
    }
function northRowsMigrateSave() {
      if (typeof state === 'undefined' || !state) return false;
      // (a new game: nothing laid out the old way, stamped now)
      if (!state.workshop || typeof state.workshop !== 'object') { state.workshop = { northRows: NORTH_ROWS_VERSION }; return false; }
      const w = state.workshop;
      if (w.northRows >= NORTH_ROWS_VERSION) return false;
      const old = Object.entries(NORTH_PD_OLD[w.northRows === 2 ? 2 : 1]).map(([pd, [floor, z, key]]) => ({ pd, floor, z, key }));
      w.northRows = NORTH_ROWS_VERSION;
      const B = NORTH_BUILDING, A = B.aisles[0], now = northBuildingPD();
      const west = A.x - A.w / 2 - 0.95, east = A.x + A.w / 2 + 0.95;
      const spot = machine => now.find(q => q.machine === machine);
      let moved = 0;
      (Array.isArray(w.pallets) ? w.pallets : []).forEach(r => {
        if (!r) return;
        const x = r.x - B.x, zz = r.z - B.z, o = old.find(q => q.floor === (r.floor || 1) && Math.abs(x - (q.pd[0] === 'E' ? east : west)) < 1.2 && Math.abs(zz - q.z) < 1.2);
        const q = o && spot(o.key);
        if (!q) return;
        const at = northBuildingToWorld(q.x, q.z);
        r.x = at.x; r.z = at.z;
        if (q.floor > 1 || r.floor) r.floor = q.floor;
        moved++;
      });
      (Array.isArray(w.downWait) ? w.downWait : []).forEach(d => {
        const o = d && old.find(q => q.pd === d.pd), q = o && spot(o.key);
        if (q) d.pd = q.key;
      });
      return moved;
    }

// The Taurus's replacement (Jeremiah, 2026-12-14): the Haas GM-2-5AX 5-axis gantry mill. It keeps the
// Taurus's key so old saves keep its skill and jobs.
if (WORKSHOP_MACHINES.taurus) Object.assign(WORKSHOP_MACHINES.taurus, {
  name: 'Haas GM-2-5AX', short: 'GM-2-5AX gantry mill', brand: 'Haas', skill: 'Gantry milling on the GM-2-5AX',
  words: [/gm-?2|gantry mill|5.?axis gantry|taurus/i],
  learned: 'The Haas GM-2-5AX is a 5-axis gantry mill: the bridge carries the spindle over a 3.66 x 1.83 m table (travels 3.68 x 2.22 x 1.0 m) and its head turns and tilts the cutter, so big aluminium parts are machined from five sides in one setup. It weighs 10 t and is rolled in on skates, never lifted overhead.',
  // (the casting on its table is drawn only once the jib has set one there: workshopState().gmTable)
  onBuilt: m => gmTableShow(m)   // (js/gmcasting.js)
});

// Its casting (bigCasting): what it weighs and what it travels on. No published weight was found for a ~1.5 m bronze
// propeller casting (searched 2026-12-15), so est.: the 1.75 m four-blade propeller as it is drawn
// (tools/blender/workshop/machines/castings.py: 0.085 m3) in aluminium bronze (7.6 t/m3) -> 650 kg. Under every limit on its way: the GM-2-5AX's table, 2,722 kg (DirectIndustry listing text,
// not checked on haas.com), the jib's 3.2 t, and the forklift's 2 t derated for the skid's load centre
// (FL_SKID_LOADS, js/forklift.js). Its skid is sized to its footprint (castingSkidModel, js/machinemodels.js).
if (typeof WORKSHOP_SUPPLIES !== 'undefined' && WORKSHOP_SUPPLIES.bigCasting) Object.assign(WORKSHOP_SUPPLIES.bigCasting, { kg: 650, kgEst: true, skid: 'casting' });

// The pillar jib crane that sets the GM-2-5AX's casting from the pallet at P/D A1 onto its table (the forklift's
// forks cannot reach the table: its spot is 2.76 units inside the machine's front). Rated 3.2 t, 5 m jib, 3 m lift,
// 360 degree slewing (ABUS pillar jib crane VS example; the rest est., tools/blender/workshop/pillar_jib.py). Its
// pillar stands between P/D A1 and A2 in front of the machines (local, floor 1); the forklift's runs to A1 and A2
// were planned live with it in place (qa-results-workshop casting-r9 pillarspot.cjs). tableSpot: the middle of the
// casting on the GM-2-5AX's table, measured on the drawn model (probe.cjs). Sizes in metres from the model's spec
// (tools/blender/workshop/pillar_jib.json; plate, pillar, arm and hook heights est.); the holder for its radio
// remote is on the pillar's south face, 1.25 m up.
const NORTH_JIB = { x: 0.3, z: 10.4, floor: 1, ratedKg: 3200, file: 'assets/models/workshop/pillar_jib.glb', tableSpot: { x: -3.376, z: 15.096 },
  m: { plate: 0.9, pillarD: 0.457, armBottom: 3.62, armDepth: 0.3, armFlange: 0.3, jib: 5.0, headD: 0.6, headH: 0.42, hoist: [0.95, 0.42, 0.48],
    hookTop: 3.0, hookBlock: [0.24, 0.32, 0.16], hookBelow: 0.18, holderY: 1.25, trolley: [0.75, 4.75] } };
// Its travels (metres, radians): a slew (the arm's angle about the pillar, 0 = east; parked pointing south over the
// P/D strip, where no machine stands under it), the trolley's radius out along the arm (its end stops), and the hook's
// drop below its top position (up: the block just under the hoist; down: the hook 5 cm off the floor). Speeds of an
// electric pillar jib crane, est.: slew 0.7 rpm, trolley 20 m/min, hoist 8 m/min (two-speed, fast step).
// (the slew stops short of the column at (-7.2, 8) behind the GM-2-5AX: its arm would meet it between 159 and 166
// degrees, measured along the arm with 0.15 to spare; a slewing limit switch holds it to -192..157 degrees)
// (the slew stops short of the Haas VS-1, whose front line is beside the pillar and which is taller than the arm, and of the
// column behind it: from just past west over the GM-2-5AX, south, east, to north along the VS-1's front)
const NORTH_JIB_LIM = { a: [-175 * Math.PI / 180, 88 * Math.PI / 180], r: [0.75, 4.75], d: [0.25, 2.77] };
const NORTH_JIB_PARK = { a: -Math.PI / 2, r: 0.75, d: 0.25 };
const NORTH_JIB_SPEED = { a: 0.7 * 2 * Math.PI / 60, r: 20 / 60, d: 8 / 60 };
const northJibGlb = { scene: null, failed: false, promise: null };
let northJibRig = null;

// The jib's pillar for the world (Kelo's walk and the forklift's planner, flWorldObstacles reads worldObstacles,
// and northFloorObstacles(1)): its base plate's square, from the model's base__pillar_solid bounds once it is in
// (northJibApplyGlb), from the spec until then (the same 0.9 m)
function northJibCollider(hw = NORTH_JIB.m.plate / 2 * 1.6, hd = hw) {
      const B = NORTH_BUILDING;
      return obstacleBox(B.x + NORTH_JIB.x, B.z + NORTH_JIB.z, hw, hd, { workshop: true, north: true, northBuilding: true, northJib: true, flWhat: "the jib crane's pillar" });
    }
// The crane drawn (building frame g, floor 1): a group at the pillar in metres (scaled 1.6), with the moving parts
// named as in the model: jib_arm (slews), jib_trolley (runs out along the arm), jib_hook (on its rope). The model
// replaces the drawn parts when it loads; the rope is the game's own, so it stretches as the hook goes down.
function buildNorthJib(g) {
      const B = NORTH_BUILDING, J = NORTH_JIB, M = J.m;
      const root = mmGroup(g, J.x, B.floors[J.floor - 1], J.z);
      root.name = 'north_jib';
      root.scale.setScalar(1.6);
      // drawn stand-in (the same sizes as the model): plate, pillar, head and arm, trolley and hoist, hook block
      const base = new THREE.Group(); base.name = 'base__pillar_solid'; root.add(base);
      mmBox(base, M.plate, 0.04, M.plate, 'dark', 0, 0, 0);
      mmCyl(base, M.pillarD / 2, M.armBottom - 0.04, 'yellow', 0, 0.04 + (M.armBottom - 0.04) / 2, 0);   // (a cylinder's y is its middle)
      const arm = new THREE.Group(); arm.name = 'jib_arm'; root.add(arm);
      mmCyl(arm, M.headD / 2, M.headH, 'yellow', 0, M.armBottom - 0.06 + M.headH / 2, 0);
      mmBox(arm, M.jib, M.armDepth, M.armFlange, 'yellow', M.jib / 2, M.armBottom, 0);
      const trolley = new THREE.Group(); trolley.name = 'jib_trolley'; arm.add(trolley);
      mmBox(trolley, M.hoist[0], M.hoist[1], M.hoist[2], 'grey', 0, M.armBottom - 0.1 - M.hoist[1], 0);
      const hook = new THREE.Group(); hook.name = 'jib_hook'; trolley.add(hook);
      mmBox(hook, M.hookBlock[0], M.hookBlock[1], M.hookBlock[2], 'yellow', 0, M.hookTop, 0);
      mmBox(hook, 0.1, 0.18, 0.03, 'steel', 0, M.hookTop - M.hookBelow, 0);
      const rope = mmBox(trolley, 0.02, 1, 0.02, 'steel', 0, 0, 0);
      rope.name = 'jib_rope';
      // the remote's holder on the pillar's south face (building frame: the remote is life size, not in metres)
      const face = { x: J.x, z: J.z + (M.pillarD / 2 + 0.06) * 1.6 };
      const R = wsCraneHolder(g, face.x, B.floors[J.floor - 1] + M.holderY * 1.6, face.z, 0, 'JIB');
      // (he stands a step south of the holder, facing it)
      R.stand = { x: face.x, z: face.z + 0.75 };
      const rig = { id: 'JIB', name: 'jib crane', root, base, arm, trolley, hook, rope, lim: NORTH_JIB_LIM, park: { ...NORTH_JIB_PARK }, ratedKg: J.ratedKg,
        operator: null, load: null, remote: R, glb: false };
      rig.pose = { ...rig.park };
      northJibApply(rig);
      northJibRig = rig;
      worldObstacles = worldObstacles.filter(o => !o.northJib);
      addObstacle(northJibCollider());
      const sc = northJibGlbLoad(s => northJibApplyGlb(rig, s));
      if (sc) northJibApplyGlb(rig, sc);
      try { northRestoreSkids(g); } catch (e) { console.warn('north skids', e); }
      return rig;
    }
function northJibGlbLoad(onReady) {
      const rec = northJibGlb;
      if (!rec.promise) {
        if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') { rec.failed = true; rec.promise = Promise.resolve(null); }
        else {
          const shared = typeof realModelQueue !== 'undefined' && typeof startRealModelLoads === 'function' && typeof realModelLoadDone === 'function';
          rec.promise = new Promise(resolve => {
            const done = sc => { if (shared) realModelLoadDone(); resolve(sc); };
            const job = () => new THREE.GLTFLoader().load(NORTH_JIB.file, gltf => { rec.scene = keloModelColors(gltf.scene); rec.scene.updateMatrixWorld(true); done(rec.scene); }, undefined, () => { rec.failed = true; done(null); });
            if (shared) { realModelQueue.push(job); startRealModelLoads(); } else job();
          });
        }
      }
      if (onReady && !rec.scene && !rec.failed) rec.promise.then(sc => { if (sc) onReady(sc); });
      return rec.scene;
    }
// The model in place of the drawn crane: its pillar, arm, trolley and hook (named nodes) become the rig's parts,
// its ropes give way to the game's stretching one, and the pillar's collider comes from its real bounds
function northJibApplyGlb(rig, sc) {
      if (!rig || !sc || rig.glb) return;
      const parts = ['base__pillar_solid', 'jib_arm'].map(n => sc.getObjectByName(n));
      if (parts.some(p => !p)) return;
      const trolley = sc.getObjectByName('jib_trolley'), hook = sc.getObjectByName('jib_hook');
      if (!trolley || !hook) return;
      const rope = rig.rope;
      [rig.base, rig.arm].forEach(o => rig.root.remove(o));
      parts.forEach(p => rig.root.add(p));
      hook.traverse(o => { if (/^rope/.test(o.name)) o.visible = false; });
      trolley.add(rope);
      parts.forEach(p => p.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }));
      Object.assign(rig, { base: parts[0], arm: parts[1], trolley, hook, glb: true });
      northJibApply(rig);
      rig.root.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(parts[0]), c = northJibCollider((b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2);
      worldObstacles = worldObstacles.filter(o => !o.northJib);
      addObstacle(c);
      rig.collider = c;
    }
function northJibClamp(p) {
      const L = NORTH_JIB_LIM, c = (v, r, d) => Math.min(r[1], Math.max(r[0], Number.isFinite(v) ? v : d));
      return { a: c(p.a, L.a, NORTH_JIB_PARK.a), r: c(p.r, L.r, NORTH_JIB_PARK.r), d: c(p.d, L.d, NORTH_JIB_PARK.d) };
    }
// An angle a whole turn round so it lies between the slew limits (the one nearest their middle)
function northJibAngle(a) {
      const L = NORTH_JIB_LIM.a, mid = (L[0] + L[1]) / 2;
      return a + Math.round((mid - a) / (2 * Math.PI)) * 2 * Math.PI;
    }
function northJibApply(rig) {
      const p = rig.pose = northJibClamp(rig.pose), M = NORTH_JIB.m;
      rig.arm.rotation.y = p.a;
      rig.trolley.position.x = p.r;
      rig.hook.position.y = -p.d;
      // the rope from under the hoist to the top of the block
      const top = M.armBottom - 0.1 - M.hoist[1], bottom = M.hookTop + M.hookBlock[1] - p.d, len = Math.max(0.01, top - bottom);
      rig.rope.scale.set(0.02, len, 0.02);   // (the box it is drawn with is one unit: at 1 the rope was a block a metre thick)
      rig.rope.position.set(0, bottom + len / 2, 0);   // (a box's middle)
    }
// Where the hook is (the bowl's bottom, building frame and world), and the pose that puts it `gap` above a world point
function northJibHookAt(rig, pose = rig.pose) {
      const J = NORTH_JIB, M = J.m, B = NORTH_BUILDING, p = northJibClamp(pose);
      const x = J.x + Math.cos(p.a) * p.r * 1.6, z = J.z - Math.sin(p.a) * p.r * 1.6, y = B.floors[J.floor - 1] + (M.hookTop - M.hookBelow - p.d) * 1.6;
      return { x, y, z };
    }
function northJibPoseAt(rig, world, gap = 0) {
      const J = NORTH_JIB, M = J.m, B = NORTH_BUILDING, g = wnBuilt.north;
      const lx = world.x - (g ? g.position.x : B.x) - J.x, lz = world.z - (g ? g.position.z : B.z) - J.z;
      const floorY = (g ? g.position.y : 0) + B.floors[J.floor - 1];
      return { a: northJibAngle(Math.atan2(-lz, lx)), r: Math.hypot(lx, lz) / 1.6, d: M.hookTop - M.hookBelow - ((world.y - floorY) / 1.6 + gap) };
    }
// Travel to `to` ({ a, r, d }, any of them), each motion at its own speed, held to the end stops (the slew between
// its limits: an angle outside them is taken a turn round, nearest the limits' middle). Refused (false, nothing moves) unless he has the remote in his hands.
async function northJibMove(rig, to, title = null, ctx = null) {
      if (!rig || !rig.operator) return false;
      const from = { ...rig.pose }, end = northJibClamp({ ...from, ...to, ...(Number.isFinite(to.a) ? { a: northJibAngle(to.a) } : {}) });
      const delta = { a: end.a - from.a, r: end.r - from.r, d: end.d - from.d };
      const secs = Math.max(...['a', 'r', 'd'].map(k => Math.abs(delta[k]) / NORTH_JIB_SPEED[k]));
      if (title && ctx && ctx.say) ctx.say(title);
      if (secs > 0.01) {
        await wsAnimate(secs * 1000, (k, t) => {
          const s = k * secs;
          ['a', 'r', 'd'].forEach(q => { rig.pose[q] = from[q] + Math.sign(delta[q]) * Math.min(Math.abs(delta[q]), NORTH_JIB_SPEED[q] * s); });
          northJibApply(rig);
          if (rig.onMove) rig.onMove(rig);
        }, typeof lsArmGate === 'function' && wnBuilt.north ? lsArmGate(rig, wnBuilt.north.position.y + NORTH_BUILDING.floors[NORTH_JIB.floor - 1], [rig.load && rig.load.isObject3D ? rig.load : null]) : undefined);   // (it stands while something is in its way: js/liftsolid.js)
      }
      const there = ['a', 'r', 'd'].every(q => Math.abs(rig.pose[q] - end[q]) < 1e-6);
      if (there) { rig.pose = end; northJibApply(rig); }
      return there;
    }

// --- The casting from the skid at P/D A1 onto the GM-2-5AX's table, with the jib ----------------------------
// A skid the forklift left on floor 1 is in his records (state.workshop.pallets); one with the casting still on it
// (or emptied by the jib: .empty) is drawn there again when the building is built after a reload.
function northRestoreSkids(g) {
      const recs = (state.workshop && Array.isArray(state.workshop.pallets)) ? state.workshop.pallets : [];
      const B = NORTH_BUILDING;
      recs.forEach(r => {
        if (!r || (r.floor || 1) !== 1 || !/casting/i.test(String(r.what || '')) || typeof castingSkidModel !== 'function') return;
        const lx = r.x - B.x, lz = r.z - B.z;
        if (Math.abs(lx) > B.w / 2 || Math.abs(lz) > B.d / 2) return;
        if (northSkidNear(r.x, r.z)) return;
        const sk = castingSkidModel(!r.empty && !r.part, r.form);
        // (a skid the jib set the finished part on: the part on its deck, northJibUnloadPart)
        if (r.part) { const pt = gmCastingMesh(1, r.form || 'propeller'); pt.name = 'part'; pt.position.y = sk.userData.skidTop; sk.add(pt); }
        sk.position.set(r.x, g.position.y + B.floors[0], r.z);
        sk.rotation.y = Number.isFinite(r.ry) ? r.ry : 0;
        sk.userData.isPallet = true; sk.userData.skid = sk; sk.userData.record = r;
        scene.add(sk);
      });
    }
// The skid standing near a world point (the forklift's, or one drawn again): { obj, skid, casting, part } (part: the
// finished part the jib set on it)
function northSkidNear(x, z, r = 1.5) {
      if (typeof scene === 'undefined' || !scene) return null;
      const cands = [typeof forkliftPartsPallet !== 'undefined' ? forkliftPartsPallet : null, ...scene.children];
      for (const o of cands) {
        if (!o || o.parent !== scene || !o.userData || !o.userData.skid) continue;
        if (Math.hypot(o.position.x - x, o.position.z - z) > r) continue;
        let casting = null, part = null;
        o.userData.skid.traverse(c => { if (!casting && c.name === 'casting') casting = c; if (!part && c.name === 'part') part = c; });
        return { obj: o, skid: o.userData.skid, casting, part };
      }
      return null;
    }
// How the casting hangs: a lifting eye in the hole in its middle (js/gmcasting.js), the hook straight in it; from the hook's bowl to the casting's top
const NORTH_EYE_H = 0.10;   // = GM_EYE.hook
// Where the casting goes on the table (world): the middle of the drawn work block's bottom, and its turn
function northTableSpot(model) {
      model.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(model.userData.work.children[0]);
      return { x: (b.min.x + b.max.x) / 2, y: b.min.y, z: (b.min.z + b.max.z) / 2 };
    }
// The whole Clamping lift (ctx: the GM-2-5AX stop's, wnContext; u: the machine model's parts). False (and the job
// stops) when there is no casting on a skid at P/D A1, or no jib. He walks to the jib and takes its remote; with
// the gantry parked at the far end, the hook goes over the skid and down; he puts it in the lifting eye by hand, it is lifted
// clear and slewed over the table, squared up with the tag line and set down; he unhooks it, the jib parks and he
// puts the remote back.
async function northJibClampCasting(ctx, u, model) {
      const rig = northJibRig, B = NORTH_BUILDING, g = wnBuilt.north, pd = northBuildingPD().find(p => p.key === 'A1');
      if (!rig || !g || !pd || !model || !model.userData.work) return false;
      const pw = northBuildingToWorld(pd.x, pd.z), at = northSkidNear(g.position.x + pd.x, g.position.z + pd.z) || northSkidNear(pw.x, pw.z);
      if (!at || !at.casting) {
        ctx.say('No casting at P/D A1', "The casting isn't on its skid at P/D A1, so there's nothing for the jib to lift.");
        return false;
      }
      if (workshopState().gmTable) {
        ctx.say('The table is not clear', 'The last part is still on the table: it comes off onto its skid before a new casting goes on.');
        return false;
      }
      const kg = WORKSHOP_SUPPLIES.bigCasting && WORKSHOP_SUPPLIES.bigCasting.kg || 0;
      if (kg > rig.ratedKg) { ctx.say('Too heavy for the jib', `The casting is ${kg} kg; the jib takes ${rig.ratedKg} kg.`); return false; }
      const R = rig.remote, casting = at.casting, U = 1.6, C = GM_CASTING;
      const local = w => ({ x: w.x - g.position.x, z: w.z - g.position.z });
      // the gantry parked at the far end of its rails first (it stands over the table otherwise)
      const home = u.home;   // (at the south end of its rails, off the table)
      if (u.gantry && Math.abs(u.gantry.position.x - home) > 1e-3) {
        const x0 = u.gantry.position.x;
        await machineStep(ctx, 'Parking the gantry at the far end', 2000, k => { u.gantry.position.x = x0 + (home - x0) * k; });
      }
      let ok = false;
      try {
        await ctx.walk(R.stand.x, R.stand.z);
        ctx.face(R.stand.x, R.stand.z - 1);
        ctx.say('Taking the jib crane remote', 'Remote out of the holder on the pillar. Key on, horn: the jib is mine.');
        await wsCraneTakeRemote(rig);
        // over the skid, hook down to the lifting eye
        casting.updateMatrixWorld(true);
        const cw = casting.getWorldPosition(new THREE.Vector3()), top = cw.y + C.h * U;
        await northJibMove(rig, { d: rig.lim.d[0] }, 'Jib: hook up', ctx);
        const over = northJibPoseAt(rig, { x: cw.x, y: top + NORTH_EYE_H * U, z: cw.z });
        await northJibMove(rig, { a: over.a, r: over.r }, 'Jib: over the casting at P/D A1', ctx);
        // he steps up on the skid between two blades, brings the hook down there and puts it in the eye
        await gmOnSkid(ctx, at.skid);
        await northJibMove(rig, { d: over.d }, 'Jib: hook down to the casting', ctx);
        if (Math.abs(rig.pose.d - over.d) > 0.02) return false;
        await gmAtHook(ctx, rig, 'Hooking the casting on', 'Hook into the lifting eye, safety latch shut. Tag line on.', 2200, () => { rig.hook.attach(casting); rig.load = casting; });
        ctx.idle();
        await gmOffSkid(at.skid);
        // lifted clear: its bottom 1.25 m off the floor, over the machine's rails and side covers
        const clearD = rig.lim.d[0] + Math.max(0, (NORTH_JIB.m.hookTop - NORTH_JIB.m.hookBelow - rig.lim.d[0]) - (1.25 + C.h + NORTH_EYE_H));
        await ctx.walk(R.stand.x, R.stand.z);
        await northJibMove(rig, { d: clearD }, 'Jib: lifting it clear', ctx);
        const spot = northTableSpot(model);
        const to = northJibPoseAt(rig, { x: spot.x, y: spot.y + C.h * U + NORTH_EYE_H * U, z: spot.z });
        ctx.face(local(spot).x, local(spot).z);
        // slewed and run in over the table; he squares it with the tag line on the way
        const yawOf = o => new THREE.Euler().setFromQuaternion(o.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y, tableYaw = yawOf(model.userData.work);
        const square = () => casting.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), tableYaw - yawOf(rig.hook));   // (its turn in the world the table's, whatever the arm's slew)
        rig.onMove = square;
        await northJibMove(rig, { a: to.a, r: to.r }, 'Jib: carrying it over the table', ctx);
        rig.onMove = null;
        square();
        await northJibMove(rig, { d: to.d }, 'Jib: setting it down on the table', ctx);
        if (Math.abs(rig.pose.d - to.d) > 0.02) return false;
        // down, still on the hook: he goes up the steps to it, takes the hook off and the eye out of the cutter's way
        await gmUp(ctx, model);
        await gmAtHook(ctx, rig, 'Unhooking the casting', 'Down square on the table. Hook out of the eye, tag line off.', 1800, () => {
          // (it is the casting on the table from here: the same metal, in the same place)
          rig.load = null;
          if (casting.parent) casting.parent.remove(casting);
          gmMill(model.userData.work.children[0], 0);
          gmEyeIn(model);
          model.userData.work.visible = true;
          workshopState().gmTable = 'casting';
          const rec = at.obj.userData.record || (state.workshop.pallets || []).find(r => r && /casting/i.test(String(r.what || '')) && Math.hypot(r.x - at.obj.position.x, r.z - at.obj.position.z) < 1.5);
          if (rec) rec.empty = true;
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        });
        await northJibMove(rig, { d: rig.lim.d[0] }, 'Jib: hook up', ctx);
        await gmRemoteHang(rig, true);
        await gmEyeMove(ctx, model, true);
        await gmRemoteHang(rig, false);
        ctx.idle();
        await gmDown(model);
        await ctx.walk(R.stand.x, R.stand.z);
        await northJibMove(rig, { d: rig.park.d }, 'Jib: hook up', ctx);
        await northJibMove(rig, { a: rig.park.a, r: rig.park.r }, 'Parking the jib', ctx);
        ok = true;
      } finally {
        rig.onMove = null;
        if (rig.operator) {
          try { await ctx.walk(R.stand.x, R.stand.z); ctx.face(R.stand.x, R.stand.z - 1); } catch (e) { console.warn('jib remote', e.message); }
          ctx.say('Remote back in its holder', 'Jib parked, remote back on the pillar.');
          await wsCraneReturnRemote(rig);
        }
      }
      return ok;
    }

// --- The finished part off the GM-2-5AX's table onto its skid at P/D A1, with the jib --------------------------------
// The Clamping lift the other way round (the empty skid the casting came on waits at A1): he takes the remote, the
// gantry is parked at the far end, the hook goes over the table; he climbs up and hooks the part on, it is lifted clear,
// slewed over the skid and squared to it with the tag line, set down on its deck and unhooked there; the jib parks
// and the remote goes back. The table is clear after (workshopState().gmTable deleted, no block drawn) and his
// records say the skid carries the part (.part: the forklift takes it, a reload draws it). False when there is no
// empty skid at A1 or no jib: the part stays on the table (gmTable 'part') and nothing moves.
async function northJibUnloadPart(ctx, u, model, part) {
      const rig = northJibRig, B = NORTH_BUILDING, g = wnBuilt.north, pd = northBuildingPD().find(p => p.key === 'A1');
      const w = workshopState(), what = String(part || 'part').replace(/^(an?|the)\s+/i, '');
      if (!rig || !g || !pd || !model || !model.userData.work) { w.gmTable = 'part'; return false; }
      const pw = northBuildingToWorld(pd.x, pd.z), at = northSkidNear(g.position.x + pd.x, g.position.z + pd.z) || northSkidNear(pw.x, pw.z);
      if (!at || at.casting || at.part) {
        w.gmTable = 'part';
        ctx.say('No empty skid at P/D A1', `The ${what} stays on the table until there is an empty skid at P/D A1 for it.`);
        return false;
      }
      const R = rig.remote, U = 1.6, C = GM_CASTING, Y = new THREE.Vector3(0, 1, 0);
      const local = q => ({ x: q.x - g.position.x, z: q.z - g.position.z });
      const yawOf = o => new THREE.Euler().setFromQuaternion(o.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y;
      const home = u.home;
      if (u.gantry && Math.abs(u.gantry.position.x - home) > 1e-3) {
        const x0 = u.gantry.position.x;
        await machineStep(ctx, 'Parking the gantry at the far end', 2000, k => { u.gantry.position.x = x0 + (home - x0) * k; });
      }
      let ok = false;
      try {
        await ctx.walk(R.stand.x, R.stand.z);
        ctx.face(R.stand.x, R.stand.z - 1);
        ctx.say('Taking the jib crane remote', 'Remote out of the holder on the pillar. Key on, horn: the jib is mine.');
        await wsCraneTakeRemote(rig);
        const spot = northTableSpot(model), top = spot.y + C.h * U;
        await northJibMove(rig, { d: rig.lim.d[0] }, 'Jib: hook up', ctx);
        const over = northJibPoseAt(rig, { x: spot.x, y: top + NORTH_EYE_H * U, z: spot.z });
        await northJibMove(rig, { a: over.a, r: over.r }, 'Jib: over the table', ctx);
        // up the steps to it: the eye back in its hole, the hook down and into it
        await gmUp(ctx, model);
        await gmRemoteHang(rig, true);
        await gmEyeMove(ctx, model, false);
        await gmRemoteHang(rig, false);
        await northJibMove(rig, { d: over.d }, `Jib: hook down to the ${what}`, ctx);
        if (Math.abs(rig.pose.d - over.d) > 0.02) return false;
        const metal = model.userData.work.children[0], load = gmCastingMesh(1, metal.userData.form);
        load.name = 'part';
        await gmAtHook(ctx, rig, `Hooking the ${what} on`, 'Hook into the lifting eye, safety latch shut. Tag line on.', 2200, () => {
          // (what lay on the table is the load on the hook from here: the same metal, where it was drawn)
          load.position.set(spot.x, spot.y, spot.z);
          load.quaternion.setFromAxisAngle(Y, yawOf(model.userData.work));
          scene.add(load);
          model.userData.work.visible = false;
          rig.hook.attach(load);
          rig.load = load;
        });
        ctx.idle();
        await gmDown(model);
        // lifted clear: its bottom 1.25 m off the floor, over the machine's rails and side covers
        const clearD = rig.lim.d[0] + Math.max(0, (NORTH_JIB.m.hookTop - NORTH_JIB.m.hookBelow - rig.lim.d[0]) - (1.25 + C.h + NORTH_EYE_H));
        await ctx.walk(R.stand.x, R.stand.z);
        await northJibMove(rig, { d: clearD }, 'Jib: lifting it clear', ctx);
        delete w.gmTable;
        // over the skid, squared to it with the tag line on the way (its turn held at the skid's, whatever the slew)
        at.skid.updateMatrixWorld(true);
        const deck = at.skid.localToWorld(new THREE.Vector3(0, at.skid.userData.skidTop || 0, 0)), skidYaw = yawOf(at.skid);
        const to = northJibPoseAt(rig, { x: deck.x, y: deck.y + C.h * U + NORTH_EYE_H * U, z: deck.z });
        const square = () => { load.quaternion.setFromAxisAngle(Y, skidYaw - yawOf(rig.hook)); };
        ctx.face(local(deck).x, local(deck).z);
        rig.onMove = square;
        await northJibMove(rig, { a: to.a, r: to.r }, 'Jib: carrying it over the skid at P/D A1', ctx);
        rig.onMove = null;
        square();
        // he guides it down from beside the skid, steps up to it and unhooks it there
        const side = gmSkidPoint(at.skid, 1.25);
        await ctx.walk(local(side).x, local(side).z);
        ctx.face(pd.x, pd.z);
        await northJibMove(rig, { d: to.d }, 'Jib: setting it down on the skid', ctx);
        if (Math.abs(rig.pose.d - to.d) > 0.02) return false;
        await gmOnSkid(ctx, at.skid);
        await gmAtHook(ctx, rig, `Unhooking the ${what}`, `Down square on the skid at P/D A1. Hook out, tag line off: it waits there for the forklift.`, 1800, () => {
          rig.load = null;
          at.skid.attach(load);
          const rec = at.obj.userData.record || (state.workshop.pallets || []).find(r => r && /casting/i.test(String(r.what || '')) && Math.hypot(r.x - at.obj.position.x, r.z - at.obj.position.z) < 1.5);
          if (rec) { rec.empty = false; rec.part = part; rec.form = load.children[0].userData.form; }
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        });
        await northJibMove(rig, { d: rig.lim.d[0] }, 'Jib: hook up', ctx);
        ctx.idle();
        await gmOffSkid(at.skid);
        await ctx.walk(R.stand.x, R.stand.z);
        await northJibMove(rig, { d: rig.park.d }, 'Jib: hook up', ctx);
        await northJibMove(rig, { a: rig.park.a, r: rig.park.r }, 'Parking the jib', ctx);
        ok = true;
      } finally {
        rig.onMove = null;
        if (rig.operator) {
          try { await ctx.walk(R.stand.x, R.stand.z); ctx.face(R.stand.x, R.stand.z - 1); } catch (e) { console.warn('jib remote', e.message); }
          ctx.say('Remote back in its holder', 'Jib parked, remote back on the pillar.');
          await wsCraneReturnRemote(rig);
        }
      }
      return ok;
    }

function northMachinesOn(floor) {
      return Object.values(WORKSHOP_MACHINES).filter(d => d.building === 'north' && d.at && (floor === undefined || (d.floor || 1) === floor));
    }

function northMachineModel(key) {
      const def = WORKSHOP_MACHINES[key];
      if (!def || def.building !== 'north' || !def.model) return null;
      if (wnModels[key]) return wnModels[key];
      const g = wnBuilt.north || buildNorthBuilding3D();
      if (!g || !g.userData.machines) return null;
      let m;
      try { m = def.model(); } catch (e) { console.warn('north machine model', key, e); return null; }
      if (typeof machineMergeStatic === 'function') { try { machineMergeStatic(m); } catch (e) { console.warn('machine merge', key, e); } }
      // scaled to its real size (its box, unturned, made to fill size w x h x d)
      // (a real-size Blender model, userData.glb, is that size already and stands by its own origin, its marks' frame)
      const real = Boolean(m.userData.glb);
      if (def.size && !real) {
        m.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(m), sz = new THREE.Vector3();
        b.getSize(sz);
        if (sz.x > 0.01 && sz.y > 0.01 && sz.z > 0.01) m.scale.set(def.size.w / sz.x, (def.size.h || sz.y) / sz.y, def.size.d / sz.z);
      }
      // (centred on its spot: the footprint drawn is the one its obstacles and stand are worked out from)
      m.updateMatrixWorld(true);
      const c = real ? new THREE.Vector3() : new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()), ry = def.at.ry || 0;
      m.position.set(def.at.x - (c.x * Math.cos(ry) + c.z * Math.sin(ry)), NORTH_BUILDING.floors[(def.floor || 1) - 1], def.at.z - (-c.x * Math.sin(ry) + c.z * Math.cos(ry)));
      m.rotation.y = ry;
      m.userData.machineKey = key;
      g.userData.machines.add(m);
      if (typeof machineLook === 'function') { try { machineLook(m, key, def); } catch (e) { console.warn('machine look', key, e); } }   // (js/machinelooks.js)
      wnModels[key] = m;
      if (m.userData.gantry && typeof routerHoseStand === 'function') { try { routerHoseStand(m, def); } catch (e) { console.warn('router hose', key, e); } }   // (js/routerhose.js)
      if (typeof def.onBuilt === 'function') def.onBuilt(m);
      return m;
    }

// A machine's Blender model came after its stand-in was built: built again from it (the caller sees that he is not at it)
function northMachineReload(key) {
      const old = wnModels[key], def = WORKSHOP_MACHINES[key];
      if (!old || old.userData.glb || !def || def.building !== 'north') return;
      if (old.parent) old.parent.remove(old);
      old.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      delete wnModels[key];
      northMachineModel(key);
    }

// The woodshop on floor 3, its machines and their ducts, is drawn only while he, the forklift or the visitor is in the
// building: from outside its walls and floor 4's deck hide it. Built the first time, one machine a check (all at once for
// someone already up there)
const wnWood = { ducts: null, routers: null, on: null };
function wnWoodshopView() {
      const g = wnBuilt.north;
      if (!g || !g.userData.machines) return;
      const q = typeof workshopTrip !== 'undefined' ? workshopTrip.forkliftPose : null, S = WORKSHOP_SITE;
      const visitor = typeof shopVisit !== 'undefined' && shopVisit.on ? shopVisit : null;
      const on = wnJobTrip.active || Boolean(q && inNorthBuilding(S.x + q.x, S.z + q.z)) || Boolean(visitor && inNorthBuilding(visitor.x, visitor.z)) || inNorthBuilding(state.botPos.x, state.botPos.z);
      const defs = northMachinesOn(3).filter(d => d.kind === 'wood');
      if (on) {
        // (on the visitor's glide up there is time: one a frame, wnWoodshopStep; all in one frame took 70-105 ms)
        const missing = defs.filter(d => !wnModels[d.key]), all = (wnJobTrip.active && wnJobTrip.floor === 3) || (visitor && visitor.floor === SV_NB + 3 && !wnVisitorGliding());
        (all ? missing : missing.slice(0, 1)).forEach(d => northMachineModel(d.key));
        if (!wnWood.ducts && (all || !missing.length)) { wnWood.ducts = northWoodDucts(defs); g.userData.machines.add(wnWood.ducts); }
      }
      if (on && !wnWood.routers && WORKSHOP_MACHINES.dust && WORKSHOP_MACHINES.dust.building === 'north') { wnWood.routers = routerDucts(); g.userData.machines.add(wnWood.routers); }   // (floor 4's: js/routerhose.js)
      if (on === wnWood.on && !on) return;
      wnWood.on = on;
      if (wnWood.routers) wnWood.routers.visible = on;
      defs.forEach(d => { if (wnModels[d.key]) wnModels[d.key].visible = on; });
      if (wnWood.ducts) wnWood.ducts.visible = on;
    }
function wnVisitorGliding() { return Boolean(shopVisit.trans) || Boolean(shopVisit.entered && shopVisit.entered() < 700); }
function wnWoodshopStep() {
      if (typeof shopVisit === 'undefined' || !shopVisit.on || shopVisit.floor !== SV_NB + 3 || wnWood.ducts || !wnVisitorGliding()) return;
      try { wnWoodshopView(); } catch (e) { console.warn('north woodshop', e); }
    }

// A machine wholly behind a solid deck (the camera above it, the machine below) is not drawn, as in the Workshop
// (js/workshopbuilding.js wsBehindDeck, wsViewCull): from floor 3 that is most of floors 1 and 2
const wnDeckView = { at: 0, rects: null, boxes: new Map(), hidden: new Set() };
function wnDeckCull(now) {
      const g = wnBuilt.north;
      if (!g || !camera || !g.userData.deckMats || typeof wsBehindDeck !== 'function' || now - wnDeckView.at < 150) return;
      wnDeckView.at = now;
      const B = NORTH_BUILDING, y0 = g.position.y, D = wnDeckView, cam = camera.position;
      if (!D.rects) D.rects = B.floors.slice(1).map(y => northDeckPanels().map(p => ({ x0: B.x + p.x - p.w / 2 + 0.02, x1: B.x + p.x + p.w / 2 - 0.02, z0: B.z + p.z - p.d / 2 + 0.02, z1: B.z + p.z + p.d / 2 - 0.02, y: y0 + y })));
      const solid = g.userData.deckMats.map((m, i) => m.opacity >= 0.97 && cam.y > y0 + B.floors[i + 1] ? D.rects[i] : null);
      for (const key in wnModels) {
        const m = wnModels[key], f = (WORKSHOP_MACHINES[key] && WORKSHOP_MACHINES[key].floor) || 1;
        if (!m) continue;
        let b = D.boxes.get(m);
        if (!b) { m.updateWorldMatrix(true, true); b = new THREE.Box3().setFromObject(m).expandByScalar(0.3); b.max.y -= 0.3; D.boxes.set(m, b); }   // (0.3: its moving parts)
        let hide = false;
        for (let i = f - 1; i < solid.length && !hide; i++) if (solid[i]) hide = wsBehindDeck(b, cam, solid[i]);
        // (applied again while hidden: a job may have added a part to it since)
        if (hide || D.hidden.has(m)) wsSetModelLayer(m, hide);
        if (hide) D.hidden.add(m); else D.hidden.delete(m);
      }
      if (D.boxes.size > 60) D.boxes.forEach((b, m) => { if (!m.parent) { D.boxes.delete(m); D.hidden.delete(m); } });
    }
// The dust collector's pipes (metres in each machine's own frame: where its port is; drop: the pipe stands there): a 6 in
// main under the deck, down the east side and across to the west, a 4 in branch with a blast gate to every machine that
// makes chips. Also the booth's exhaust out through the south wall, and the floor's lines round the saws
const NORTH_WOOD_PORTS = {
  jointer: [0.15, 0.35, -0.32], planer: [0, 1.05, -0.36], tablesaw: [0.66, 0.35, -0.10], mitresaw: [0, 0.95, -0.42], woodbandsaw: [0.20, 0.55, -0.60],
  routertable: [0, 0.97, -0.40], drillpress: [0.30, 0.95, -0.30], woodlathe: [0.45, 1.0, -0.46], sanders: [-0.50, 1.0, -0.46], altmill: [ROUTER_PORT.x, ROUTER_PORT.top, 0]   // (the port over its table: js/routerhose.js)
};
const NORTH_WOOD_MAIN = { y: 5.5, x: 11.2, z: 1.2 };
function northWoodDuctRuns() {
      const M = NORTH_WOOD_MAIN, D = WORKSHOP_MACHINES.wooddust, U = 1.6, runs = [];
      const put = (d, [x, y, z]) => { const a = d.at.ry || 0, X = x * U, Z = z * U; return [d.at.x + X * Math.cos(a) + Z * Math.sin(a), y * U, d.at.z - X * Math.sin(a) + Z * Math.cos(a)]; };
      const inlet = put(D, [-0.22, 1.62, -0.42]);
      const ports = Object.entries(NORTH_WOOD_PORTS).filter(([k]) => WORKSHOP_MACHINES[k] && WORKSHOP_MACHINES[k].floor === 3).map(([key, p]) => ({ key, at: put(WORKSHOP_MACHINES[key], p) }));
      const east = ports.filter(p => p.at[0] > 7.45), west = ports.filter(p => p.at[0] <= 7.45);
      runs.push({ r: 0.12, pts: [inlet, [inlet[0], M.y, inlet[2]], [M.x, M.y, inlet[2]], [M.x, M.y, Math.max(...east.map(p => p.at[2]))]] });
      runs.push({ r: 0.12, pts: [[M.x, M.y, M.z], [Math.min(...west.map(p => p.at[0])), M.y, M.z]] });
      ports.forEach(p => { const [x, y, z] = p.at; runs.push({ r: 0.08, key: p.key, pts: [x > 7.45 ? [M.x, M.y, z] : [x, M.y, M.z], [x, M.y, z], [x, y, z]] }); });
      return runs;
    }
function northWoodDucts(defs) {
      const g = new THREE.Group(), y0 = NORTH_BUILDING.floors[2];
      g.position.y = y0; g.name = 'north_wood_ducts';
      northWoodDuctRuns().forEach(({ r, pts, key }) => {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 0.02) mmRod(g, a, b, r, 'duct');
        }
        if (key && key !== 'altmill') { const e = pts[pts.length - 1]; mmBox(g, r * 2.6, 0.12, r * 2.6, 'yellow', e[0], Math.max(e[1] + 0.3, 2.5), e[2]); }   // (its blast gate, at hand height or over the port)
      });
      const S = WORKSHOP_MACHINES.spraybooth;
      if (S) { const z = S.at.z + 0.72; mmRod(g, [S.at.x, S.size.h - 0.05, z], [S.at.x, 5.0, z], 0.2, 'duct'); mmRod(g, [S.at.x, 5.0, z], [S.at.x, 5.0, NORTH_BUILDING.d / 2 - 0.1], 0.2, 'duct'); }
      // (yellow lines on the floor: nobody walks through the feed of the table saw while it runs, 2.4 m in front and behind)
      const T = WORKSHOP_MACHINES.tablesaw;
      if (T) {
        const hw = 1.9, hd = 4.46, line = (x, z, w, d) => mmBox(g, w, 0.008, d, 'yellow', T.at.x + x, 0.005, T.at.z + z);
        line(-hw, 0, 0.09, hd * 2); line(hw, 0, 0.09, hd * 2); line(0, -hd, hw * 2, 0.09); line(0, hd, hw * 2, 0.09);
      }
      floorWords(g, 'WOODSHOP', 3.4, 0.5, 0.1, 0, 11.6);
      wsMergeStatic(g, new Set(), []);
      return g;
    }

// Which building a stop is in, and a job's stops cut into runs, one building each (each stop keeps
// its place in the whole job, origIdx, which the cycles go by)
function wsStopBuilding(st) {
      const d = st && st.key ? WORKSHOP_MACHINES[st.key] : null;
      return d && d.building ? d.building : null;
    }

function wsStopSegments(stops) {
      const segs = [];
      (stops || []).forEach((st, i) => {
        const b = wsStopBuilding(st), s = { ...st, origIdx: Number.isFinite(st.origIdx) ? st.origIdx : i };
        if (b) s.floor = WORKSHOP_MACHINES[st.key].floor || 1;
        if (!segs.length || segs[segs.length - 1].building !== b) segs.push({ building: b, stops: [] });
        segs[segs.length - 1].stops.push(s);
      });
      return segs;
    }

// One visit after another, in one go (nothing else gets in between): a run that fails ends the job,
// and so does a machine left running by itself (the rest waits for the collection)
async function runVisitsAcross(plan, segs) {
      const results = [];
      for (const seg of segs) {
        if (plan.leave && plan.leave()) break;
        const sub = { ...plan, stops: seg.stops, stepCount: plan.stepCount || (plan.stops || []).length };
        const r = seg.building === 'hall' ? await runGarageHallVisit(sub) : seg.building === 'north' ? await runNorthBuildingVisit(sub) : await runWorkshopVisit(sub);
        if (!r) return results.length ? [...results, false] : r;
        results.push(...r);
        if (r.length < seg.stops.length || r.some(x => x === false)) break;
      }
      return results;
    }

const wnJobTrip = { active: false, floor: 1, liftFloor: 1 };

// For the indoor walk (js/basements.js): the open floor on a coarse grid, the machines, the columns,
// the lift shaft's walls (and the shaft itself, open only at the floor the cab is at)
function northBuildingSite() {
      const g = wnBuilt.north;
      if (!g) return null;
      const B = NORTH_BUILDING, hx = B.w / 2, hz = B.d / 2, L = B.lift, SD = B.doors.south;
      const lx1 = L.x + L.w / 2, lz0 = L.z - L.d / 2, lz1 = L.z + L.d / 2, SG = northStairGeom();
      const nodes = [];
      for (let x = -hx + 0.8; x <= hx - 0.7; x += 1.6) for (let z = -hz + 0.8; z <= hz - 0.7; z += 1.6) {
        if (x < lx1 + 0.5 && z > lz0 - 0.5 && z < lz1 + 0.5) continue;
        if (x < SG.x1 + 0.4 && z > SG.z0 - 0.4 && z < SG.landZ + 0.3) continue;
        nodes.push({ x, z });
      }
      // (the bay at the back, floor 1 only: its floor, and the way through its door)
      const Y = B.bay, BD = B.doors.bay, bayWall = [];
      for (let x = Y.x0 + 0.8; x <= Y.x1 - 0.7; x += 1.6) for (const z of [Y.z1 - 0.8, Y.z1 - 1.7, Y.z1 - 2.6, Y.z0 + 0.7]) nodes.push({ x, z, bay: true });
      for (let z = Y.z0 + 0.7; z <= Y.z1 - 0.7; z += 1.6) nodes.push({ x: Y.x0 + 0.7, z, bay: true }, { x: Y.x1 - 0.7, z, bay: true });
      [-1.6, 0, 1.6].forEach(k => nodes.push({ x: BD.x + k, z: Y.z1, bay: true }));
      for (let x = -hx; x <= hx; x += 0.4) if (Math.abs(x - BD.x) > BD.w / 2 + 0.1) bayWall.push({ x, z: -hz, r: 0.2 });
      [-1.2, 0, 1.2].forEach(k => nodes.push({ x: lx1 + 0.9, z: L.z + k }));
      nodes.push({ ...SG.door });
      const shaft = [];
      for (let x = -hx; x <= lx1 + 0.1; x += 0.4) shaft.push({ x, z: lz0 - 0.1, r: 0.2 }, { x, z: lz1 + 0.1, r: 0.2 });
      for (let z = lz0; z <= lz1 + 1e-6; z += 0.4) shaft.push({ x: lx1 + 0.1, z, r: 0.2, gate: true });
      return {
        key: 'north-building', name: 'North building', group: g, w: B.w, d: B.d, floorY: B.floors[0],
        outside: { x: SD.x, z: hz + 1.6 },
        walkIn: [{ x: SD.x, z: hz + 0.6, y: 0 }, { x: SD.x, z: hz - 0.4, y: B.floors[0] }, { x: SD.x, z: hz - 1.6, y: B.floors[0] }],
        get nodes() { return wnJobTrip.floor === 1 ? nodes : nodes.filter(n => !n.bay); },
        obstacles: () => [
          ...(wnJobTrip.floor === 1 ? bayWall : []),
          ...northMachinesOn(wnJobTrip.floor).flatMap(d => machineCircles(d)),
          ...(wnJobTrip.floor < NORTH_BUILDING.floors.length ? northBuildingColumns().map(([x, z]) => ({ x, z, r: 0.32 })) : []),
          ...shaft,
          ...northStairCircles(),
          // (things standing on that floor that are not machines, building-local circles: the parked MJF unit, js/additive.js)
          ...(typeof amSiteExtras === 'function' ? amSiteExtras(wnJobTrip.floor) || [] : [])
        ],
        levels: () => 0, camDist: 15, cutFlat: 8
      };
    }

// See-through decks over the floor he is on (and the ones above it); all solid again when he is out
function wnSetDecksFor(floor) {
      const g = wnBuilt.north;
      if (!g || !g.userData.deckMats) return;
      g.userData.deckMats.forEach((m, i) => wnSetFade(m, floor && i + 2 > floor ? 0.12 : 1));
    }

// The building's light over the floor he is on, above a local spot (null: off)
// Where the light hangs for someone at a local spot: over it, 2.4 units in from the walls, 3.6 in the bay (nearer it washed its side wall out) (floor 1: the bay's too)
function wnLampSpot(lx, lz, floor) {
      const B = NORTH_BUILDING, Y = B.bay, c = (v, a, b, off = 2.4) => Math.max(a + off, Math.min(b - off, v));
      if (floor === 1 && lz < Y.z1) return { x: c(lx, Y.x0, Y.x1, 3.6), z: c(lz, Y.z0, Y.z1 + 2) };
      return { x: c(lx, -B.w / 2, B.w / 2), z: c(lz, -B.d / 2, B.d / 2) };
    }
// ...and while he works a machine: a good step behind him. Over the machine it hung inside a big mill, and an arm's length over the
// tall ones: their tops and white fronts, and the window beside them, were burnt out
function wnMachineLamp(def, stand, floor) {
      const a = def.at.ry || 0, back = 2.2 + (floor > 1 && def.size ? Math.max(0, Math.min(1.8, (def.size.h - 2.6) * 1.6)) : 0);   // (upstairs a tall one stands in its glare: further off)
      return wnLampSpot(stand.x + Math.sin(a) * back, stand.z + Math.cos(a) * back, floor);
    }
function wnLampAt(floor, at) {
      const g = wnBuilt.north, lamp = g && g.userData.lamp;
      if (!lamp) return;
      if (!floor) { lamp.intensity = 0; return; }
      const B = NORTH_BUILDING, top = floor < B.floors.length ? B.floors[floor] - 0.6 : B.h - 1.6;
      lamp.position.set(at ? at.x : 0, Math.min(B.floors[floor - 1] + 4.4, top), at ? at.z : 0);
      lamp.intensity = lamp.userData.full * (state.roofCutaway ? 0.68 : 1);
    }

// While he works in here himself the lamp goes along with him (BUG-336: it hung over the next machine the moment he set off, and he walked in
// the dark): over his head on the way, on stair and lift too, and over to the machine as he comes up to where he stands at it
const wnLampTrip = { at: null, stand: null, ran: null, t: 0 };
const WN_LAMP_LAG = 0.55;   // seconds it takes to come after him
function wnLampWith(floor, at, stand) {
      const g = wnBuilt.north, lamp = g && g.userData.lamp;
      if (!lamp) return;
      Object.assign(wnLampTrip, { at: at || null, stand: stand || at || null });
      if (!(lamp.intensity > 0)) wnLampTrip.ran = null;   // (just switched on: over him at once)
      lamp.intensity = lamp.userData.full * (state.roofCutaway ? 0.68 : 1);
      if (!wnLampTrip.ran) wnLampFrame();
    }
function wnLampGoal(x, y, z) {
      const B = NORTH_BUILDING, h = Math.max(B.floors[0], y), T = wnLampTrip, q = wnLampSpot(x, z, h < B.floors[0] + 1 ? 1 : 2);
      if (T.at) {
        const k = Math.max(0, Math.min(1, (5 - Math.hypot(x - T.stand.x, z - T.stand.z)) / 4)), w = k * k * (3 - 2 * k);
        q.x += (T.at.x - q.x) * w; q.z += (T.at.z - q.z) * w;
      }
      q.y = h + 4.4;
      return q;
    }
function wnLampFrame() {
      const g = wnBuilt.north, lamp = g && g.userData.lamp, p = indoorTrip.pos;
      if (!lamp || !wnJobTrip.active || !indoorTrip.active || !p || !(lamp.intensity > 0)) { wnLampTrip.ran = null; return; }
      if (typeof shopVisit !== 'undefined' && shopVisit.on && shopVisit.cutBld === 'north') return;   // (it is the visitor's: js/shopvisit.js)
      const T = wnLampTrip, first = !T.ran, ran = first ? (T.ran = keloClock(), 0) : T.ran(), q = wnLampGoal(p.x - g.position.x, p.y - g.position.y, p.z - g.position.z);
      const k = first ? 1 : 1 - Math.exp(-(ran - T.t) / 1000 / WN_LAMP_LAG);
      T.t = ran;
      lamp.position.set(lamp.position.x + (q.x - lamp.position.x) * k, q.y, lamp.position.z + (q.z - lamp.position.z) * k);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(wnLampFrame);

// The building's lights are on while he drives the forklift in it: the lamp over the truck on its floor (the floor
// from the leg's height: upstairs legs carry it, floor-1 legs follow the ground), off again once it has left. His own
// visit (wnJobTrip) puts the lamp where he works and keeps it.
var wnForkliftLampHooked = false, wnForkliftLit = false;   // (var: buildNorthBuilding3D, above, may run before this line)
function wnForkliftLampTick() {
      if (typeof wnBuilt === 'undefined' || !wnBuilt.north || typeof workshopTrip === 'undefined') return;
      if (typeof wnJobTrip !== 'undefined' && wnJobTrip.active) { wnForkliftLit = false; return; }
      const q = workshopTrip.forkliftPose, B = NORTH_BUILDING, S = WORKSHOP_SITE;
      const lx = q ? S.x + q.x - B.x : 0, lz = q ? S.z + q.z - B.z : 0;
      if (q && Math.abs(lx) < B.w / 2 && Math.abs(lz) < B.d / 2) {
        const leg = workshopTrip.forkliftLeg, y = leg && Number.isFinite(leg.y) ? leg.y - WORKSHOP_PAD_Y : 0;
        let floor = 1;
        B.floors.forEach((f, i) => { if (y >= f - 0.1) floor = i + 1; });
        wnLampAt(floor, wnLampSpot(lx, lz, floor));
        wnForkliftLit = true;
      } else if (wnForkliftLit) { wnLampAt(null); wnForkliftLit = false; }
    }

async function wnWalkInside(site, from, to) {
      const y = NORTH_BUILDING.floors[wnJobTrip.floor - 1];
      wayFloorAsk(site, to);
      const route = await wayPlan(() => (typeof wsRouteInside === 'function' ? wsRouteInside : routeInsideOrNull)(site, from, to), 'no clear route inside the north building');
      return tripWalk(wayToPlace(route.map(p => siteToWorld(site, p.x, p.z, y))));
    }

// The freight lift: to the landing, onto the cab, up or down with it (he rides on its floor), off again
// The NW stair, one floor up or down (or more): to its door spot, up or down the flights, off at the other
// floor's landing; the decks over him go see-through as he climbs
async function wnTakeStair(site, cur, floor) {
      const G = northStairGeom();
      await wnWalkInside(site, cur, G.door);
      tripMood(`Taking the stair to floor ${floor}`, null);
      wnSetDecksFor(Math.min(wnJobTrip.floor, floor));
      const up = northStairPath(wnJobTrip.floor, floor).map(p => siteToWorld(site, p.x, p.z, p.y));
      try { await tripWalk(up.slice(1)); }
      catch (e) {   // (shut half way: back to the landing he came from)
        if (!e || !e.solid) throw e;
        const y = indoorTrip.pos.y; await tripWalk([...up.slice(1).filter(p => floor > wnJobTrip.floor ? p.y < y - 0.02 : p.y > y + 0.02).reverse(), up[0]]);
        wnSetDecksFor(wnJobTrip.floor); throw e;
      }
      wnJobTrip.floor = floor;
      wnSetDecksFor(floor);
      wnLampWith(floor);
      return { x: G.door.x, z: G.door.z };
    }

// A floor change: the stair for one floor, the freight lift for more
async function wnChangeFloor(site, cur, floor) {
      const g = site.group.position, stair = Math.abs(floor - wnJobTrip.floor) === 1;   // (the one shut, the other: js/findaway.js)
      return wayTry(stair ? [wnTakeStair, wnRideLift] : [wnRideLift, wnTakeStair], go => go(site, indoorTrip.pos ? { x: indoorTrip.pos.x - g.x, z: indoorTrip.pos.z - g.z } : cur, floor));
    }

async function wnRideLift(site, cur, floor) {
      const B = NORTH_BUILDING, L = B.lift, g = wnBuilt.north, cab = g.userData.liftCab;
      const landing = { x: L.x + L.w / 2 + 0.9, z: L.z }, onCab = { x: northLiftCar().cx + 1.0, z: L.z };
      // (the cab is called to his floor first, if it is elsewhere)
      if (wnJobTrip.liftFloor !== wnJobTrip.floor) await wnRideCab(wnJobTrip.floor, null);
      await wnWalkInside(site, cur, landing);
      const y0 = B.floors[wnJobTrip.floor - 1];
      tripMood(`Taking the freight lift to floor ${floor}`, null);
      await tripWalk([siteToWorld(site, onCab.x, onCab.z, y0)]);
      tripFace(siteToWorld(site, landing.x, landing.z, 0));
      await wnRideCab(floor, y => { indoorTrip.pos.y = y; });
      wnJobTrip.floor = floor;
      wnSetDecksFor(floor);
      wnLampWith(floor);
      const y1 = B.floors[floor - 1];
      await tripWalk([siteToWorld(site, landing.x, landing.z, y1)]);
      return landing;
    }

async function wnRideCab(floor, rider) {
      const B = NORTH_BUILDING, g = wnBuilt.north, cab = g.userData.liftCab;
      const from = B.floors[wnJobTrip.liftFloor - 1], to = B.floors[floor - 1];
      const ms = Math.max(1200, Math.abs(to - from) / (B.lift.mps * 1.6) * 1000), base = g.position.y;
      if (from !== to) await wnLiftGateSlide(wnLiftFloorNow(), 0);
      await tripRide(ms, e => {
        const y = from + (to - from) * e;
        cab.position.y = y;
        if (rider) rider(base + y);
      });
      cab.position.y = to;
      wnJobTrip.liftFloor = floor;
      await wnLiftGateSlide(floor, 1);
    }

// What a machine's act(ctx) gets here: the same as in the Workshop (wsContext), on this building's floors
function wnContext(site, def, model, stop) {
      const floorY = NORTH_BUILDING.floors[wnJobTrip.floor - 1];
      return {
        site, def, model, stop,
        world: (lx, lz, ly = 0) => siteToWorld(site, lx, lz, floorY + ly),
        say: (title, speech) => tripMood(title, speech),
        wait: ms => tripPause(ms),
        animate: (ms, fn) => wsAnimate(ms, fn),
        face: (lx, lz) => tripFace(siteToWorld(site, lx, lz, 0)),
        reach: h => { indoorTrip.pose = () => reachPose(h); },
        work: () => { indoorTrip.pose = wsWorkPose; },
        idle: () => { indoorTrip.pose = null; indoorTrip.crouchTarget = 0; },
        walk: async (lx, lz) => {
          const cur = { x: indoorTrip.pos.x - site.group.position.x, z: indoorTrip.pos.z - site.group.position.z };
          await wnWalkInside(site, cur, { x: lx, z: lz });
        },
        floor: wnJobTrip.floor
      };
    }

// His walk there can be far longer than the straight line (round the Workshop and the yard): wait while he
// keeps getting closer along it (moves at least 1 unit every 15 s), up to 5 minutes, not a straight-line time
async function wnWaitWhileWalking(to) {
      const t0 = Date.now();
      let mark = { x: state.botPos.x, z: state.botPos.z }, markT = t0;
      while (Date.now() - t0 < 300000) {
        await waitForArrival(3000);
        if (Math.hypot(state.botPos.x - to.x, state.botPos.z - to.z) <= 3.5) return true;
        if (Math.hypot(state.botPos.x - mark.x, state.botPos.z - mark.z) >= 1) { mark = { x: state.botPos.x, z: state.botPos.z }; markT = Date.now(); }
        else if (Date.now() - markT > 15000) return false;
      }
      return false;
    }

// The visit: walk to its south door (from wherever he is: out of the Workshop and across the road), in,
// each stop at its machine (by the freight lift to another floor), back down and out of the south door
async function runNorthBuildingVisit(plan) {
      const g = wnBuilt.north || buildNorthBuilding3D();
      const site = northBuildingSite();
      if (!g || !site || !keloGroup || typeof indoorTrip === 'undefined') return false;
      const outside = siteToWorld(site, site.outside.x, site.outside.z, 0);
      const far = Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z);
      tripMood('Walking over to the north building', null);
      if (far > 14 && typeof travelTo === 'function') await travelTo({ x: outside.x, z: outside.z }, 'Heading to the north building', { door: true });
      // (he may have ridden part of the way, to where the road ends: the ride is parked there, he walks on)
      if (state.riding) {
        const rv = (state.vehicles || []).find(v => v.id === state.riding);
        if (rv) { rv.x = Math.round(state.botPos.x * 10) / 10; rv.z = Math.round(state.botPos.z * 10) / 10; rv.rotY = state.botRotY - Math.PI / 2; }
        state.riding = null;
        state.ridingSpeed = 1;
        state.ridingMode = null;
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
      }
      const left = Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z);
      if (left > 1) {
        tripMood('Walking over to the north building', null);
        state.targetPos = { x: outside.x, z: outside.z };
        await wnWaitWhileWalking(outside);
      }
      if (Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z) > 3.5) return false;
      const results = [];
      let cur = null, out = false;
      try {
        Object.assign(indoorTrip, {
          active: true, site, pos: { x: state.botPos.x, y: getIslandGroundHeight(state.botPos.x, state.botPos.z), z: state.botPos.z },
          rotY: state.botRotY, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, cutLevel: 0
        });
        Object.assign(wnJobTrip, { active: true, floor: 1 });
        wnSetDecksFor(1);
        wnLampWith(1);
        await tripWalk([outside, ...site.walkIn.map(p => siteToWorld(site, p.x, p.z, p.y))]);
        const hub = site.walkIn[site.walkIn.length - 1];
        cur = { x: hub.x, z: hub.z };
        const n = plan.stepCount || (plan.stops || []).length;
        for (const stop of plan.stops || []) {
          if (plan.leave && plan.leave()) break;
          const def = stop.key ? WORKSHOP_MACHINES[stop.key] : null;
          const floor = stop.floor || (def && def.floor) || 1;
          const idx = Number.isFinite(stop.origIdx) ? stop.origIdx : plan.stops.indexOf(stop);
          workshopTrip.stop = { key: stop.key || null, i: idx, origIdx: stop.origIdx, n, t0: performance.now() };
          if (floor !== wnJobTrip.floor) cur = await wnChangeFloor(site, cur, floor);
          const stand = stop.stand || (def ? machineStand(def) : null);
          wnLampWith(floor, def && def.at && stand ? wnMachineLamp(def, stand, floor) : stand, stand);
          if (stand) {
            try { await wnWalkInside(site, cur, stand); } catch (e) { console.warn('north building walk', e.message); results.push(false); break; }
            cur = stand;
          }
          const model = def ? northMachineModel(def.key) : null;
          if (model) tripFace(siteToWorld(site, def.at.x, def.at.z, 0));
          const ctx = wnContext(site, def, model, stop);
          const focusFn = typeof machineFocusFn === 'function' ? machineFocusFn(model) : null;
          if (focusFn) setKeloFocus(focusFn);
          const reachFn = typeof setKeloReach === 'function' ? wsControlReach(model) : null;
          if (reachFn) setKeloReach(reachFn);
          try {
            const res = await stop.act(ctx);
            if (n > 1 && state.moodTitle && !/^\[Step \d+/.test(state.moodTitle)) state.moodTitle = `[Step ${idx + 1}/${n}] ${state.moodTitle}`.slice(0, 80);
            results.push(res);
          } catch (e) { console.warn('north building stop', e); results.push(false); }
          finally { if (focusFn) clearKeloFocus(focusFn); if (reachFn) clearKeloReach(reachFn); }
          indoorTrip.pose = null;
          indoorTrip.crouchTarget = 0;
          if (results[results.length - 1] === false) break;
        }
        workshopTrip.stop = null;
        out = await wnWalkOut(site, cur);
        return results;
      } catch (e) {
        console.warn('north building visit', e);
        return results;
      } finally {
        if (!out && indoorTrip.active && indoorTrip.pos) {
          try { out = await wnWalkOut(site, cur || { x: indoorTrip.pos.x - g.position.x, z: indoorTrip.pos.z - g.position.z }); } catch (e) { console.warn('north building walk out', e); }
        }
        workshopTrip.stop = null;
        indoorTrip.path = null;
        const hold = indoorTrip.resolve;
        indoorTrip.resolve = null;
        if (hold) hold();
        indoorTrip.active = false;
        indoorTrip.site = null;
        if (typeof clearKeloReach === 'function') clearKeloReach();
        indoorTrip.pose = null;
        indoorTrip.crouch = 0;
        state.basementDepth = 0;
        if (out) state.botPos = { x: out.x, z: out.z };
        else if (indoorTrip.pos) state.botPos = { x: indoorTrip.pos.x, z: indoorTrip.pos.z };
        if (Number.isFinite(indoorTrip.rotY)) state.botRotY = indoorTrip.rotY;
        state.targetPos = { ...state.botPos };
        Object.assign(wnJobTrip, { active: false, floor: 1 });
        wnSetDecksFor(null);
        wnLampAt(null);
      }
    }

// Back to floor 1 (the cab comes down with him) and out of the south door; null if there is no clear way
async function wnWalkOut(site, cur) {
      if (wnJobTrip.floor !== 1) cur = await wnChangeFloor(site, cur, 1);
      const g = site.group, here = indoorTrip.pos ? { x: indoorTrip.pos.x - g.position.x, z: indoorTrip.pos.z - g.position.z } : cur;
      const hub = site.walkIn[site.walkIn.length - 1];
      const route = await (typeof wsRouteInside === 'function' ? wsRouteInside : routeInsideOrNull)(site, here, { x: hub.x, z: hub.z });
      if (!route) {
        state.speechBubble = "I can't find a clear way out of the north building right now. I'll stay put until it's moved.";
        tripMood('Waiting inside the north building: no clear way out', null);
        return null;
      }
      const y = NORTH_BUILDING.floors[0];
      const outside = siteToWorld(site, site.outside.x, site.outside.z, 0);
      outside.y = getIslandGroundHeight(outside.x, outside.z);
      await tripWalk([...route.map(p => siteToWorld(site, p.x, p.z, y)), ...site.walkIn.slice().reverse().map(p => siteToWorld(site, p.x, p.z, p.y)), outside]);
      return { x: outside.x, z: outside.z };
    }

// --- Cost while he isn't near: drawn only when the range doesn't hide them, filled in only close up ---
// From the valley the crest of the range hides the north land, except through the pass. A few sight
// lines from the camera to the north buildings (and the yard's middle) are tested against the ground.
function wnSightClear(c, tx, ty, tz) {
      for (let k = 1; k < 40; k++) {
        const f = k / 40, x = c.x + (tx - c.x) * f, z = c.z + (tz - c.z) * f, y = c.y + (ty - c.y) * f;
        if (getAnalyticalGroundHeight(x, z) > y + 0.5) return false;
      }
      return true;
    }

// { buildings, ground }: can the camera see either building (corners, roof ridges) / the pass and yard?
function wnInSight() {
      if (!camera) return { buildings: true, ground: true };
      const c = camera.position;
      if (c.z < -60) return { buildings: true, ground: true };
      const G = GARAGE_HALL, H = NORTH_HANGAR;
      const bld = [];
      [[G, 10.5], [H, 13.6]].forEach(([B, top]) => [-1, 1].forEach(sx => [-1, 1].forEach(sz => bld.push([B.x + sx * B.w / 2, top, B.z + sz * B.d / 2]))));
      const buildings = bld.some(([x, y, z]) => wnSightClear(c, x, y, z));
      const ground = buildings || [[62, 0.5, -60], [62, 0.5, -100], [40, 0.5, -150], [100, 0.5, -150], [20, 0.5, -110]].some(([x, y, z]) => wnSightClear(c, x, y, z));
      return { buildings, ground };
    }

// Far away each building is a plain box and roof (two draw calls instead of its whole shell)
const WN_FAR = 110;
const wnFar = { hall: null, hangar: null };
// The stand-in's walls are painted from the shed's own layout (cladding ribs, plinth, the window bands,
// the dark band with its glazed strip, doors and signs), so from the town it reads as the same building
const WN_FAR_PX = 14;   // pixels a unit
function wnFarWallTexture(L, face) {
      const along = face === 'front' || face === 'back', len = along ? L.w : L.d, px = WN_FAR_PX;
      const cw = Math.min(1024, Math.ceil(len * px)), ch = Math.ceil(L.h * px), sx = cw / len, sy = ch / L.h;
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const x = c.getContext('2d');
      const Y = y => ch - y * sy;                                 // wall height (units) to canvas y
      // u along the wall as seen from outside: front runs -x..+x, back +x..-x, east +z..-z, west -z..+z
      const U = v => (face === 'front' || face === 'west' ? v + len / 2 : len / 2 - v) * sx;
      const rect = (v0, v1, y0, y1, col) => { x.fillStyle = col; const a = U(v0), b = U(v1); x.fillRect(Math.min(a, b), Y(y1), Math.abs(b - a), (y1 - y0) * sy); };
      // cladding with its ribs
      x.fillStyle = '#cfd5dc'; x.fillRect(0, 0, cw, ch);
      x.fillStyle = 'rgba(70,80,95,0.16)';
      for (let u = 0; u < cw; u += 0.3 * sx * 2) x.fillRect(u, Y(L.wallH), Math.max(1, 0.06 * sx), (L.wallH - 0.9) * sy);
      // panel joints (navy) every fifth of the wall
      for (let k = 1; k < 5; k++) { x.fillStyle = '#26364d'; x.fillRect(k * cw / 5 - 1, Y(L.wallH), 2, (L.wallH - 0.9) * sy); }
      // dark band and its glazed strip with mullions
      rect(-len / 2, len / 2, L.wallH, L.h, '#3b4a5e');
      const g0 = L.wallH + L.strip.y0, g1 = g0 + L.strip.h;
      rect(-len / 2 + 0.6, len / 2 - 0.6, g0, g1, '#6f8ea8');
      for (let v = -len / 2 + 0.6; v <= len / 2 - 0.6; v += 1.6) rect(v - 0.04, v + 0.04, g0, g1, '#1e3a5f');
      // window bands (sides, and the back windows)
      const band = (c0, w) => { rect(c0 - w / 2, c0 + w / 2, L.win.y0, L.win.y0 + L.win.h, '#6f8ea8'); for (let v = c0 - w / 2; v <= c0 + w / 2 + 0.01; v += w / Math.max(1, Math.round(w / 1.6))) rect(v - 0.04, v + 0.04, L.win.y0, L.win.y0 + L.win.h, '#1e3a5f'); };
      if (!along) band(0, L.d - 4);
      if (face === 'back' && L.backWindows) band(L.backWindows.c, L.backWindows.w);
      // plinth course
      rect(-len / 2, len / 2, 0, 0.9, '#8f8f8a');
      // doors: the big ones stand open (the dark hall inside), the small ones are steel; a navy header each
      (face === 'front' ? L.fronts : face === 'back' ? L.backs : []).forEach(d => {
        rect(d.c - d.w / 2, d.c + d.w / 2, 0, d.h, d.w > 2.2 ? '#2b3138' : '#9aa3ad');
        if (d.w > 2.2) { rect(d.c - d.w / 2, d.c + d.w / 2, d.h - 0.6, d.h, '#dfe3e8'); for (let y = d.h - 0.6; y < d.h; y += 0.15) rect(d.c - d.w / 2, d.c + d.w / 2, y, y + 0.03, '#b9c0c8'); }
        rect(d.c - d.w / 2 - 0.3, d.c + d.w / 2 + 0.3, d.h, d.h + 0.7, '#1e3a5f');
      });
      // signs
      const sign = (text, c0, w, y, h) => {
        rect(c0 - w / 2, c0 + w / 2, y - h / 2, y + h / 2, '#1e3a5f');
        x.fillStyle = '#f8fafc'; x.font = `bold ${Math.round(h * sy * 0.62)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(text, U(c0), Y(y), w * sx * 0.94);
      };
      if (face === 'front' && L.sign) sign(L.sign, L.signX, L.signW, L.h - 0.75, 0.8);
      if (face === 'back' && L.backSign) sign(L.backSign, L.backSignX, L.backSignW, L.backSignY, 1.1);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    }
function wnFarBox(B, rotY, clad, roof, look) {
      const g = new THREE.Group();
      // painted walls when the shed's layout is known (BoxGeometry faces: +x east, -x west, +y, -y, +z front, -z back)
      const mats = look ? ['east', 'west', null, null, 'front', 'back'].map(f => f ? new THREE.MeshStandardMaterial({ map: wnFarWallTexture(look, f), roughness: 0.55, metalness: 0.15 }) : roof) : clad;
      const walls = new THREE.Mesh(new THREE.BoxGeometry(B.w, B.h, B.d), mats);
      walls.position.y = B.h / 2;
      const shape = new THREE.Shape([new THREE.Vector2(-B.d / 2 - 0.5, 0), new THREE.Vector2(B.d / 2 + 0.5, 0), new THREE.Vector2(0, B.rise)]);
      const r = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: B.w + 0.8, bevelEnabled: false }), roof);
      r.rotation.y = Math.PI / 2;
      r.position.set(-B.w / 2 - 0.4, B.h, 0);
      g.add(walls, r);
      g.position.set(B.x, WORKSHOP_PAD_Y, B.z);
      g.rotation.y = rotY;
      g.visible = false;
      g.userData.solidPass = 'a picture of the building for a camera far away';
      scene.add(g);
      return g;
    }

const wnView = { at: 0, seen: true, ground: true, key: '' };
function wnUpdateView(now) {
      if (now - wnView.at < 300) return;
      wnView.at = now;
      try { wnWoodshopView(); } catch (e) { console.warn('north woodshop', e); }
      const v = wnTrip.active ? { buildings: true, ground: true } : wnInSight();
      wnView.seen = v.buildings;
      const show = (key, B) => {
        const g = wnBuilt[key], far = wnFar[key];
        if (!g) return '';
        const d = camera ? Math.hypot(camera.position.x - B.x, camera.position.z - B.z, camera.position.y) : 0;
        const full = v.buildings && (d < WN_FAR || wnTrip.active), imp = v.buildings && !full;
        g.visible = full;
        g.userData.solidKept = true;   // (hidden only for the camera's sake: js/solid.js)
        if (far) far.visible = imp;
        return `${full ? 1 : 0}${imp ? 1 : 0}`;
      };
      wnView.key = show('hall', GARAGE_HALL) + show('hangar', NORTH_HANGAR);
      if (v.ground !== wnView.ground) {
        wnView.ground = v.ground;
        if (typeof northPatchMesh !== 'undefined' && northPatchMesh) northPatchMesh.visible = v.ground;
      }
    }

// The insides (equipment, carts, the crane's hook) only while the camera is close
function wnShowInsides(on) {
      [wnBuilt.hall, wnBuilt.hangar].forEach(g => { if (g && g.userData.inside) { g.userData.inside.visible = on; g.userData.inside.userData.solidKept = true; } });   // (still in the way when not drawn: the forklift plans its way through the hall from far off)
    }

// --- Cutaway: roofs with the switch; while he is inside, the roof and the wall nearest the camera fade --
function wnInside(p) {
      const G = GARAGE_HALL, H = NORTH_HANGAR;
      if (inNorthBuilding(p.x, p.z)) return 'north';
      if (Math.abs(p.x - G.x) < G.w / 2 && Math.abs(p.z - G.z) < G.d / 2) return 'hall';
      if (Math.abs(p.x - H.x) < H.w / 2 && Math.abs(p.z - H.z) < H.d / 2) return 'hangar';
      return null;
    }

const wnFadeState = { key: '', kept: null };   // kept: the building whose walls all stay on, the lens is in there with him
function wnUpdateFade() {
      const where = wnInside(state.botPos);
      let key = where || '';
      let side = null;
      if (where && camera) {
        // (in the bay at the north building's back: the bay's own middle and size)
        const N = NORTH_BUILDING, Y = N.bay, inBay = where === 'north' && state.botPos.z < N.z + Y.z1;
        const B = where === 'hall' ? GARAGE_HALL : inBay ? { x: N.x + (Y.x0 + Y.x1) / 2, z: N.z + (Y.z0 + Y.z1) / 2, w: Y.x1 - Y.x0, d: Y.z1 - Y.z0 } : where === 'north' ? N : NORTH_HANGAR, rot = where === 'hangar';
        const dx = camera.position.x - B.x, dz = camera.position.z - B.z;
        // the wall facing the camera, in the building's own terms (the hangar is turned round)
        const lx = rot ? -dx : dx, lz = rot ? -dz : dz;
        side = Math.abs(lz) / B.d > Math.abs(lx) / B.w ? (lz > 0 ? 'front' : 'back') : (lx > 0 ? 'east' : 'west');
        const at = typeof fcamLensInRoom === 'function' ? where + (inBay ? '-bay' : '') : null, M = 0.3;
        wnFadeState.kept = at && fcamLensInRoom(B.x - B.w / 2 + M, B.x + B.w / 2 - M, B.z - B.d / 2 + M, B.z + B.d / 2 - M, WORKSHOP_PAD_Y + (B.h || N.h), Boolean(wnFadeState.kept) && wnFadeState.kept.startsWith(where)) ? at : null;
        if (wnFadeState.kept) side = null;
        key += ':' + side;
      } else wnFadeState.kept = null;
      key += ':' + Boolean(state.roofCutaway);
      if (key === wnFadeState.key) return;
      wnFadeState.key = key;
      ['hall', 'hangar', 'north'].forEach(b => {
        const g = wnBuilt[b];
        if (!g) return;
        const on = where === b;
        g.traverse(o => { if (wnRoofs.includes(o)) o.material.opacity = on ? 0.1 : state.roofCutaway ? 0.18 : 0.95; });
        Object.entries(wnFade[b] || {}).forEach(([sd, list]) => list.forEach(mat => wnSetFade(mat, on && sd === side ? 0.14 : 1)));
      });
    }

function wnSetFade(mat, opacity) {
      if (!mat || mat.opacity === opacity) return;
      mat.transparent = opacity < 1;
      mat.opacity = opacity;
      mat.depthWrite = opacity >= 1;
      mat.needsUpdate = true;
    }

// --- The hall's own trips: a big vehicle in through its bay's door, serviced, and back out ----------
const wnTrip = { active: false, vehicle: null, trailer: null };

// fn(k 0..1 by the clock, seconds since start), once a frame (keloTween, js/scene.js: frame-driven, a slow
// timer in a hidden tab)
function wnAnimate(ms, fn) {
      if (typeof keloTween === 'function') {
        return keloTween(ms, k => { try { fn(k, k * ms / 1000); } catch (e) { console.warn(e); } });
      }
      return new Promise(resolve => {
        const ran = keloClock();
        const step = () => {
          const k = Math.min(1, ran() / ms);
          try { fn(k, k * ms / 1000); } catch (e) { console.warn(e); }
          if (k >= 1) return resolve();
          if (document.hidden) setTimeout(step, 50); else requestAnimationFrame(step);
        };
        step();
      });
    }

// Drive the vehicle he sits in along points (eased, facing the way it goes, or keeping its heading
// when reversing); a hitched trailer follows
async function wnDriveAlong(v, pts, ms, reverse = false) {
      const mesh = vehicleMeshes[v.id];
      let from = { x: state.botPos.x, z: state.botPos.z };
      const total = pts.reduce((s, p, i) => s + Math.hypot(p.x - (i ? pts[i - 1].x : from.x), p.z - (i ? pts[i - 1].z : from.z)), 0) || 1;
      // (the doors on its way open as it sets off: js/workshopbuilding.js wsDoorRouteSet)
      const route = mesh && typeof wsDoorRouteSet === 'function' ? wsDoorRouteSet(mesh, [from, ...pts].map(p => ({ x: p.x, z: p.z }))) : null;
      try {
      if (route) await wsDoorDriveWait(route);
      for (const p of pts) {
        const len = Math.hypot(p.x - from.x, p.z - from.z);
        if (len < 0.05) continue;
        const want = Math.atan2(p.x - from.x, p.z - from.z) + (reverse ? Math.PI : 0);
        const r0 = state.botRotY;
        let dr = ((want - r0 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        // (js/scriptmoves.js: its whole drawn body has to be free on the way; what does not go away ends the drive there)
        const solid = mesh && typeof smGate === 'function' ? smGate(v) : null, go = () => !(solid && solid.over());
        const run = (t, fn, gate) => (gate ? wsDoorGatedAnimate(t, fn, gate, go) : wnAnimate(t, fn));
        if (Math.abs(dr) > 0.05) await run(600 + Math.abs(dr) * 500, k => { state.botRotY = r0 + dr * k * k * (3 - 2 * k); if (mesh && wnTrip.trailer) wsTowTrailer(mesh); }, solid);
        if (!go()) { solid.say(); return false; }
        const a = { ...from };
        const leg = k => {
          const e = k * k * (3 - 2 * k);
          state.botPos = { x: a.x + (p.x - a.x) * e, z: a.z + (p.z - a.z) * e };
          state.targetPos = { ...state.botPos };
          if (mesh && wnTrip.trailer) { mesh.updateMatrixWorld(); wsTowTrailer(mesh); }
        };
        // (it waits at a shut door: js/workshopbuilding.js wsDoorDriveGate)
        const gate = mesh && typeof wsDoorDriveGate === 'function' ? wsDoorDriveGate(mesh, true) : null;
        await run(ms * len / total, leg, typeof smBoth === 'function' ? smBoth(gate, solid) : gate);
        if (!go()) { solid.say(); return false; }
        from = { x: p.x, z: p.z };
      }
      } finally { if (route) wsDoorRouteEnd(route); }
    }

// Into the cab from beside it (false, and nothing happens, when he is not there)
async function wnBoard(v) {
      if (typeof keloAtVehicle === 'function' && !keloAtVehicle(v)) return false;
      state.riding = v.id;
      state.ridingMode = 'land';
      state.botRotY = (v.rotY || 0) + Math.PI / 2;
      await vehClimbIn(v);   // (along the climb-in, js/vehicles.js)
      state.targetPos = { ...state.botPos };
      return true;
    }

async function wnPark(v) {
      v.x = Math.round(state.botPos.x * 10) / 10;
      v.z = Math.round(state.botPos.z * 10) / 10;
      v.rotY = state.botRotY - Math.PI / 2;
      state.riding = null;
      state.ridingMode = null;
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      await vehClimbOut(v);   // (out beside the door along the climb, js/vehicles.js)
      state.targetPos = { ...state.botPos };
    }

async function wnWalk(p, ms = 20000) {
      return walkToJobSpot(p, ms);
    }

async function wnStep(title, ms, fn, say) {
      state.moodTitle = String(title).slice(0, 80);
      if (say) state.speechBubble = say;
      if (typeof renderAllUI === 'function') renderAllUI();
      await wnAnimate(ms, (k, t) => { if (fn) fn(k, t); });
    }

// Does this job go through the drive-through bay (garageHallVisit) and not onto a lift (js/garagehall.js)? With its
// trailer (garageHallWanted). A vehicle's size, turned straight
function vehicleSizeOf(v) {
      const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      if (!m) return null;
      const ry = m.rotation.y;
      m.rotation.y = 0;
      m.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(m), s = new THREE.Vector3();
      m.rotation.y = ry;
      m.updateMatrixWorld(true);
      b.getSize(s);
      return { x: s.x, y: s.y, z: s.z };
    }

function garageHallWanted(v, job = {}) { return Boolean(v && job.trailer && job.service !== 'oil'); }   // (its oil change is on a lift, the trailer left outside)

// The garage job in the hall: the same services (and supplies) as the Workshop's floor-2 garage
function garageHallPlan(job, v, service) {
      const svc = GARAGE_SERVICES[service];
      const vname = plainItem(v.name).toLowerCase();
      const bay = garageHallBays().find(b => b.key === (job.trailer ? 'g1' : 'g2'));
      return {
        title: `${svc.title[0].toUpperCase()}${svc.title.slice(1)} on the ${vname} in the garage hall`, product: `${svc.title} on the ${vname}`,
        speech: `Taking the ${vname} over the pass to the garage hall for ${svc.title}.`,
        visit: () => garageHallVisit(v, service, bay, job),
        finish: () => {
          if (typeof maintPartsUsed === 'function') maintPartsUsed(v, service);
          const s = vehicleService(v);
          // (hydraulics and the battery are not in GARAGE_PARTS: js/maintenance.js keeps their wear)
          if (GARAGE_PARTS[service]) s[service] = 0;
          if (service === 'engine') s.oil = 0;
          v.wear = Math.round(100 - vehicleCondition(v));
          machineSkill('garage', 8);
          state.moodEmoji = '🔧';
          state.moodTitle = `Finished ${svc.title} on the ${vname}`.slice(0, 80);
          state.speechBubble = `All done: the ${vname} is at ${vehicleCondition(v)}% now.`;
          state.diaryEntries.unshift({
            time: 'In the Garage Hall', location: 'his garage hall', mood: `🔧 ${state.moodTitle}`.slice(0, 80),
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, I drove the ${vname} over the pass to my garage hall (${bay.label.toLowerCase()}) and did ${svc.title} myself. It's at ${vehicleCondition(v)}% condition now.`
          });
          showToast(`🔧 Kelo-1 did ${svc.title} on the ${vname} in the garage hall`);
        }
      };
    }

// The hall for the glove box (js/nitrilegloves.js) when he walks in it as outdoors, beside a machine on the big lift
function garageGloveCtx(bay = null) {
      const G = GARAGE_HALL;
      return { floor: 1, def: { key: 'hall', building: 'hall', floor: 1, at: { x: bay ? bay.x - G.x : 4, z: 0 } }, site: { group: wnBuilt.hall },
        walk: (x, z) => wnWalk({ x: G.x + x, z: G.z + z }, 12000),
        face: (x, z) => { state.botRotY = Math.atan2(G.x + x - state.botPos.x, G.z + z - state.botPos.z); },
        wait: ms => wnAnimate(ms, () => {}),
        say: (title, speech) => { state.moodTitle = title; if (speech) state.speechBubble = speech; if (typeof renderAllUI === 'function') renderAllUI(); } };
    }
async function garageHallVisit(v, service, bay, job = {}) {
      buildGarageHall3D();
      const mesh = vehicleMeshes[v.id];
      if (!mesh || typeof driveVehicle !== 'function') return false;
      const home = { x: v.x, z: v.z, rotY: v.rotY || 0 };
      const nm = plainItem(v.name).toLowerCase();
      const G = GARAGE_HALL, parts = wnBuilt.hall.userData.parts;
      const N = Math.PI, inside = { x: bay.x, z: G.z + 1.2 };
      const results = [];
      let entered = false;
      try {
        // Over the pass to the yard in front of its bay door
        const way = await hallDriveUp(v, job.trailer || job.through ? { ...bay, back: null } : bay, `Driving the ${nm} to the garage hall`);
        if (!way) return false;
        entered = true;
        wnTrip.active = true;
        wnTrip.vehicle = v;
        wnShowInsides(true);
        if (!(await wnBoard(v))) return false;
        if (job.trailer && typeof wsHitchTrailer === 'function') {
          const saved = workshopTrip.trailer;
          wnTrip.trailer = wsHitchTrailer(v) ? workshopTrip.trailer : null;
          if (saved && saved !== wnTrip.trailer) workshopTrip.trailer = saved;
        }
        // (job.through: only driving through, in at the front and out of the back door; the Workshop's
        // drive-through sends a vehicle too long for its turns here, js/workshopbuilding.js wsDriveThroughFits)
        if (job.through && bay.back) {
          state.moodTitle = `Driving the ${nm} through the garage hall`;
          // (where its body has room between what stands along the walls: the middle, or a little beside it)
          const lane = x => [G.z + G.d / 2 + 1, G.z, G.z - G.d / 2 - 1, bay.back.z].map(z => ({ x, z, rotY: Math.PI / 2 }));
          const off = typeof smFree === 'function' ? [0, 0.25, -0.25, 0.5, -0.5, 0.75].find(o => !smLane(v, lane(bay.x + o))) || 0 : 0, x = bay.x + off;
          await wnDriveAlong(v, [{ x, z: bay.front.z }, { x, z: G.z + G.d / 2 + 1 }, { x, z: G.z - G.d / 2 - 1 }, { x, z: bay.back.z }], 10000).then(r => { if (r !== false) results.push(true); });
          await wnPark(v);
          return results.length ? results : false;
        }
        state.moodTitle = `Driving the ${nm} into ${bay.label.split('•')[0].trim().toLowerCase()}`;
        if ((await wnDriveAlong(v, [{ x: bay.x, z: way.at.z }, way.door, inside], 6500, way.back)) === false) {
          await wnDriveAlong(v, [way.at], 5000, !way.back);
          return false;
        }
        state.botRotY = N;
        await wnPark(v);
        const side = { x: bay.x - 3.0, z: G.z + 2.5 };
        const lift = bay.kind === 'lift';
        const raise = async (h, ms) => {
          if (!lift) return;
          const y0 = parts.columns[0].position.y, base = WORKSHOP_PAD_Y + 0.12;
          await wnStep(h > 0 ? `Raising the ${nm} on the column lifts` : `Lowering the ${nm}`, ms, k => {
            const e = k * k * (3 - 2 * k), y = y0 + (0.25 + h - y0) * e;
            parts.columns.forEach(c => { c.position.y = y; });
            mesh.position.y = base + (y - 0.25);
          }, h > 0 ? 'All four columns synced. Up she goes.' : null);
        };
        if (!(await wnWalk(side))) return false;
        // A blocked walk can interrupt a visit between phases or at the cab.
        // Keep the completed phases with this vehicle until it leaves the bay.
        if (!v.hallWork) v.hallWork = {};
        if (!Object.hasOwn(v.hallWork, service)) {
          if (typeof useWorkshopSupply === 'function') useWorkshopSupply('gloves', 1, 'Garage work');
          v.hallWork[service] = 0;
        }
        if (lift) await wnStep('Rolling the column lifts to the wheels', 2200, k => hallColumnsRoll(k), typeof MAINT_TRACKED !== 'undefined' && MAINT_TRACKED.has(v.kind) ? 'Under the track frames at all four corners, the columns paired to the console.' : 'Forks under every tyre, all four columns paired to the console.');
        await raise(service === 'oil' || service === 'engine' ? 2.2 : 1.6, 3200);
        // Each phase lists work minutes. Walking and lifting have separate timings.
        const S = {
          tires: [['Wheels off with the impact wrench', 4, 'Brrrt! Big truck lug nuts, 500 ft-lb.', 'airToolOil'], ['New tyres on the truck rims', 12, 'Bead breaker, then the big tyre machine. Inflated in the cage.', 'tires'], ['Wheels on, torqued in a star pattern', 4, 'Torque wrench: 450 ft-lb, star pattern, then again after 50 km.', 'wheelWeights']],
          brakes: [['Wheels off, calipers apart', 5, 'Air brakes: caged the spring brakes first.', 'airToolOil'], ['New pads and shoes', 10, 'New linings, drums measured in spec.', 'brakePads'], ['Bleeding and adjusting', 5, 'Slack adjusters set. Brake cleaner on everything.', 'brakeCleaner']],
          engine: [['Pulling the engine with the crane hoist', 25, 'Everything disconnected and labelled. Out it comes.', 'gasketSet'], ['Rebuilding it on the stand', 60, 'New gaskets, rings and bearings.', 'solvent'], ['Engine back in and filled', 30, 'Torqued to spec, fresh oil, and it fires first time.', 'engineOil']],
          body: [['Grinding out the frame crack', 5, 'V-groove ground to bright steel.', null], ['MIG welding the frame', 15, 'A nice stack of dimes.', 'migWire'], ['Fish plate on, primer and paint', 10, 'Reinforced and painted.', 'shieldGas']],
          hydraulics: [['Draining the hydraulic tank', 5, 'Boom and blade down on the floor, cylinders retracted, tank drain open into the caddy.', null], ['New seals on the leaking line, new return filter', 12, 'The weeping fitting gets new O-rings; a fresh return filter while the tank is empty.', null], ['Refilling and bleeding the cylinders', 8, 'Filled to the sight glass, every cylinder run end to end, then topped up again.', null]],
          battery: [['Old battery out, negative first', 2, 'Negative clamp off first, then positive, then the hold-down.', null], ['Terminals cleaned, new battery in', 2, 'Wire brush on the clamps. New battery in, positive on first, negative last.', null], ['Starting it, checking the charge', 1, 'It fires first time, and the voltmeter shows the alternator charging it.', null]]
        }[service] || [];
        const gloves = service !== 'body' && typeof nitrileOn === 'function' ? garageGloveCtx(bay) : null;
        for (const [index, [title, minutes, say, supply]] of S.entries()) {
          if (gloves && index >= v.hallWork[service] && !nitrileWorn()) await nitrileOn(gloves, 'Hands clean, and nothing soaks in: gloves on.');
          if (index < v.hallWork[service]) {
            results.push(true);
            continue;
          }
          const welds = service === 'body' && index === 1 ? garageGloveCtx(bay) : null, hood = Boolean(welds) && await faceGearOn(welds, 'hood', null, 'My helmet first, then the torch.');
          const point = { x: bay.x + (results.length % 2 ? 2.9 : -2.9), z: G.z + (results.length % 2 ? -2 : 2.5) };
          if (!(await wnWalk(point, 8000))) {
            await raise(0, 2600);
            return false;
          }
          if (supply && typeof useWorkshopSupply === 'function') useWorkshopSupply(supply, 1, 'Garage hall');
          if (hood) { faceGear.dark = true; await faceGearDown(true); }
          await wnStep(title, jobMinutesMs(minutes), null, hood ? 'Helmet down. ' + say : say);
          if (hood) await faceGearOff(welds);
          v.hallWork[service] = index + 1;
          savePersistentBrainState();
          results.push(true);
        }
        if (gloves) await nitrileOff(gloves);
        await raise(0, 2600);
        if (lift) await wnStep('Rolling the columns back', 2200, k => hallColumnsRoll(1 - k));
        // Back in the cab and out: straight on through the back door (bay 1), or reversing out the front
        if (!(await wnWalk(typeof boardingSpot === 'function' ? boardingSpot(v) : side, 8000))) return false;
        if (typeof machineSkill === 'function') machineSkill('garage', 2);
        if (!(await wnBoard(v)) && !((await keloWalkUpTo(v, 8000)) && (await wnBoard(v)))) { keloCantReach(v); return results.length ? results : false; }
        if (way.back || (bay.back && bay.kind === 'through')) {
          state.moodTitle = `Driving the ${nm} out through the back door`;
          await wnDriveAlong(v, [{ x: bay.x, z: G.z - G.d / 2 - 1 }, way.back ? way.at : bay.back], 5000);
        } else {
          state.moodTitle = `Reversing the ${nm} out of the bay`;
          await wnDriveAlong(v, [{ x: bay.x, z: G.z + G.d / 2 + 1 }, bay.front], 6000, true);
        }
        await wnPark(v);
        delete v.hallWork[service];
        return results.length ? results : [true];
      } finally {
        if (wnTrip.trailer && wnTrip.trailer.mesh && wnTrip.trailer.mesh.parent) wnTrip.trailer.mesh.parent.remove(wnTrip.trailer.mesh);
        if (workshopTrip.trailer === wnTrip.trailer) workshopTrip.trailer = null;
        Object.assign(wnTrip, { active: false, vehicle: null, trailer: null });
        wnShowInsides(false);
        if (state.riding === v.id) await wnPark(v);
        if (parts) { parts.columns.forEach(c => { c.position.y = 0.25; }); if (hallColumnsIn()) hallColumnsRoll(0); }
        // Home again, where it was parked
        if (entered && !state.riding && Math.hypot(v.x - home.x, v.z - home.z) > 3) {
          try { await driveVehicle(v, { x: home.x, z: home.z }, `Driving the ${nm} home`); } catch (e) { console.warn(e); }
        }
      }
    }

// --- Bays for builds and vehicles (extends js/workshopbuilding.js) ------------------------------------
// workshopAssemblyBay(3) and (4) are the big hangar's build bays; their builds face the north door.
// (The airplane keeps build bay 1: its flights start from the first hangar's door onto the helipad.)
function northAssemblyBay(n) {
      const bays = northHangarBays('build'), bay = bays[n - 3] || bays[0];
      const H = NORTH_HANGAR;
      return {
        key: bay.key, x: bay.x, y: bay.y, z: bay.z, w: bay.w, d: bay.d, rotY: 0, north: true,
        craneHookY: WORKSHOP_PAD_Y + H.craneY - 3.5,
        door: { x: H.x, z: H.z - H.d / 2, w: H.door.w, h: H.door.h, facing: 'north' },
        outside: { x: bay.x, z: H.z - H.d / 2 - 3 }
      };
    }

if (typeof workshopAssemblyBay === 'function') {
  const wnOrigAssemblyBay = workshopAssemblyBay, wnOrigAssemblyBays = workshopAssemblyBays, wnOrigParking = workshopParkingSpots, wnOrigFits = workshopFits;
  workshopAssemblyBay = function (n = 1) { return n >= 3 ? northAssemblyBay(n) : wnOrigAssemblyBay(n); };
  workshopAssemblyBays = function () { return [...wnOrigAssemblyBays(), northAssemblyBay(3), northAssemblyBay(4)]; };
  workshopParkingSpots = function () { return [...wnOrigParking(), ...northHangarBays('parking'), ...garageHallBays().map(b => ({ ...b, kind: 'parking', label: `Garage hall ${b.label}` }))]; };
  // workshopFits(size) also answers for the big hangar and the hall: bays.build3/4, park3-5, hall
  workshopFits = function (sizeOrList) {
    const r = wnOrigFits(sizeOrList);
    const add = (size, out) => {
      const L = Math.max(size.x, size.z), W = Math.min(size.x, size.z), Hh = size.y;
      const inBay = b => L < Math.max(b.w, b.d) + 0.01 && W < Math.min(b.w, b.d) + 0.01;
      if (!out.bays) out.bays = {};
      NORTH_HANGAR_BAYS.filter(b => b.kind !== 'lane').forEach(b => { out.bays[b.key] = inBay(b) && Hh < NORTH_HANGAR.craneY - 0.5; });
      out.northHangarDoor = W < NORTH_HANGAR.door.w - 0.6 && Hh < NORTH_HANGAR.door.h - 0.3;
      out.hallDoor = W < GARAGE_HALL.door.w - 0.4 && Hh < GARAGE_HALL.door.h - 0.3;
      out.hallBay = out.hallDoor && L < GARAGE_HALL.d - 2.5;
      out.hallDriveThrough = out.hallDoor && L < GARAGE_HALL.d + 20;
      return out;
    };
    if (!Array.isArray(sizeOrList)) return add(sizeOrList, r);
    (r.each || []).forEach((e, i) => { const it = sizeOrList[i]; add(it && it.size ? it.size : it, e); });
    return r;
  };
}

// (the Workshop viewer's areas for the two halls and the north building's floors: js/shopvisit.js SV_AREAS)

// The minimap and Map tab (north sheet): the two buildings
if (typeof minimapBuildings === 'function') {
  const wnOrigBuildings = minimapBuildings;
  minimapBuildings = function () {
      const b = wnOrigBuildings();
      b.push({ x: GARAGE_HALL.x, z: GARAGE_HALL.z, w: GARAGE_HALL.w, d: GARAGE_HALL.d, color: '#475569', icon: '🔧' });
      b.push({ x: NORTH_HANGAR.x, z: NORTH_HANGAR.z, w: NORTH_HANGAR.w, d: NORTH_HANGAR.d, color: '#1e3a5f', icon: '✈️' });
      return b;
    };
}

// The AI's picture of the Workshop includes the north yard
if (typeof workshopSummaryForAI === 'function') {
  const wnOrigSummary = workshopSummaryForAI;
  workshopSummaryForAI = function () { return `${wnOrigSummary()}. ${northYardSummaryForAI()}`; };
}

// For the AI: what the north yard holds
// A check that no ground is drawn inside the north yard's buildings: the highest point of every ground
// mesh (the island, the outer lands, the north patch, the far lands) over a 1-unit grid in each
// footprint, against its floor. { hall: { top, floor, ok, at }, hangar: {...}, ok }. (QA and the console.)
function northYardGroundProbe(step = 1) {
      const meshes = [terrainGroundMesh, northPatchMesh, farLandsMesh, ...(typeof siteValleyMeshes === 'function' ? siteValleyMeshes() : [])].filter(m => m && m.geometry);
      const vis = meshes.map(m => m.visible);
      meshes.forEach(m => { m.visible = true; m.updateMatrixWorld(); });
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3();
      const out = { ok: true };
      [['hall', GARAGE_HALL], ['hangar', NORTH_HANGAR]].forEach(([key, B]) => {
        const floor = WORKSHOP_PAD_Y + 0.12, r = { top: -Infinity, floor, at: null, samples: 0 };
        for (let x = B.x - B.w / 2 + 0.25; x <= B.x + B.w / 2 - 0.25; x += step) for (let z = B.z - B.d / 2 + 0.25; z <= B.z + B.d / 2 - 0.25; z += step) {
          ray.set(o.set(x, 80, z), down);
          const hit = ray.intersectObjects(meshes, false)[0];
          r.samples++;
          if (hit && hit.point.y > r.top) { r.top = +hit.point.y.toFixed(3); r.at = { x: +x.toFixed(2), z: +z.toFixed(2), mesh: hit.object.name || 'island' }; }
        }
        r.ok = r.top <= floor;
        out[key] = r; out.ok = out.ok && r.ok;
      });
      meshes.forEach((m, i) => { m.visible = vis[i]; });
      return out;
    }

function northYardSummaryForAI() {
      const free = northHangarBays('build').filter(b => !(state.buildProjects || []).some(p => p.site && p.site.bayKey === b.key && p.status !== 'finished' && p.status !== 'complete'));
      return `North yard (over the pass behind the Workshop): garage hall, his car garage, with 4 tall bays (drive-through and wash, a plain bay for tracked machines, heavy column lift, two-post and four-post lifts) and the tire changer, balancer, brake lathe, press, parts washer, engine hoist, compressor and MIG welder; big hangar with build bays 3 and 4 (${free.length} free) and 3 parking bays. Runway field north of it: ${RUNWAY_FIELD.developed ? 'runway built' : 'undeveloped, kept clear'}.`;
    }

function buildWorkshopNorth3D() {
      try { buildGarageHall3D(); } catch (e) { console.warn('garage hall', e); }
      try { buildNorthHangar3D(); } catch (e) { console.warn('big hangar', e); }
      try { buildNorthBuilding3D(); } catch (e) { console.warn('north building', e); }
      try {
        const clad = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.6, metalness: 0.2 }), roof = new THREE.MeshStandardMaterial({ color: 0x8b98a6, roughness: 0.6, metalness: 0.4 });
        const look = k => wnBuilt[k] && wnBuilt[k].userData && wnBuilt[k].userData.shedLook;
        wnFar.hall = wnFarBox(GARAGE_HALL, 0, clad, roof, look('hall'));
        wnFar.hangar = wnFarBox(NORTH_HANGAR, Math.PI, clad, roof, look('hangar'));
      } catch (e) { console.warn('north far boxes', e); }
      wnShowInsides(false);
      if (typeof perfWatchBuilding === 'function') {
        perfWatchBuilding({
          key: 'workshop-north', radius: 34,
          center: () => new THREE.Vector3(62, 5, -128),
          forced: () => Boolean(wnTrip.active) || /^(hall|hangar)$/.test(wnInside(state.botPos) || ''),
          show: near => wnShowInsides(near)
        });
      } else wnShowInsides(true);
      if (typeof keloEveryFrame === 'function') keloEveryFrame(now => { wnUpdateView(now); wnWoodshopStep(); wnDeckCull(now); wnUpdateFade(); });
      else {
        const wnViewTick = () => { wnUpdateView(performance.now()); wnUpdateFade(); };
        if (typeof perfEvery === 'function') perfEvery(300, wnViewTick); else setInterval(wnViewTick, 300);
      }
    }

async function runwayScenicFlight() {
      const R = RUNWAY_FIELD;
      if (!R || !R.developed || typeof scene === 'undefined' || !scene) return false;
      state.moodEmoji = '🛩️';
      state.moodTitle = 'Scenic flight from Runway 16/34';
      state.speechBubble = 'Cleared for takeoff on Runway 16/34 — going for a scenic loop over the valley!';
      state.changedLatelySummary = 'Flew a scenic loop from Runway 16/34 over the valley and lake.';
      renderAllUI();
      const startX = R.centerX, startZ = R.maxZ - 14, baseY = R.groundY;
      // (the flight starts where the plane is: he walks out to it first, or there is no flight today)
      if (!(await keloGoTo({ x: startX, z: startZ }, 45000, 2))) {
        state.speechBubble = "I can't get out to the runway from here, so the flight waits for another day.";
        renderAllUI();
        return false;
      }
      const plane = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.3 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.4 });
      const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.24, 3.6, 10), bodyMat);
      fuse.rotation.x = Math.PI / 2; plane.add(fuse);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.1, 1.0), trimMat);
      wing.position.set(0, 0.15, 0.2); plane.add(wing);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.55), trimMat);
      tail.position.set(0, 0.15, -1.55); plane.add(tail);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.65), trimMat);
      fin.position.set(0, 0.48, -1.5); plane.add(fin);
      plane.position.set(startX, baseY + 0.5, startZ);
      scene.add(plane);
      if (typeof keloCarriedBy !== 'undefined') keloCarriedBy = 'scenic flight';
      try {
        const flyMs = 11000, ran = keloClock();
        for (let k = 0; k < 1;) {
          k = Math.min(1, ran() / flyMs);
          const ang = k * Math.PI * 2;
          const x = startX - Math.sin(ang) * 58;
          const z = (startZ - 55) + Math.cos(ang) * 55;   // (the loop starts and ends where the plane stood)
          const alt = baseY + 0.6 + Math.sin(k * Math.PI) * 26;
          plane.position.set(x, alt, z);
          plane.rotation.y = Math.atan2(-Math.cos(ang) * 58, -Math.sin(ang) * 55);
          plane.rotation.z = -0.22 * Math.sin(k * Math.PI);
          state.botPos.x = x; state.botPos.z = z;
          await new Promise(r => setTimeout(r, 30));
        }
        state.happiness = Math.min(100, (state.happiness || 0) + 10);
        state.wonderLevel = Math.min(100, (state.wonderLevel || 0) + 10);
        if (typeof awardScrapbookStamp === 'function') awardScrapbookStamp('runway_flight', 'First Scenic Flight (Runway 16/34)', '🛩️', 'Flew a loop over the Okanagan valley and lake.');
        if (typeof wishDiary === 'function') {
          wishDiary('Runway 16/34', '🛩️ Scenic Flight Over the Valley',
            'Dear Diary, I taxied out onto Runway 16/34, checked the windsock, and took a scenic loop high above the valley and lake. Everything looked peaceful from up there.', 'Runway 16/34');
        }
        return true;
      } finally {
        if (plane.parent) plane.parent.remove(plane);
        if (typeof keloCarriedBy !== 'undefined') keloCarriedBy = null;
        state.botPos.x = startX; state.botPos.z = startZ;
        state.targetPos = { x: startX, z: startZ };
        renderAllUI();
      }
    }

(function wnStart() {
  const go = () => { if (typeof scene !== 'undefined' && scene && typeof wsRibTexture === 'function') buildWorkshopNorth3D(); else setTimeout(go, 500); };
  setTimeout(go, 0);
})();

// --- Heavy stock on skids: the skid bay outside the town (coordinator decision 2026-12-15, option A) ---------------
// A load that travels on its own skid (WORKSHOP_SUPPLIES[k].skid: the GM-2-5AX's 650 kg casting) is never shelved and
// never carried by hand. The Storehouse is in the town, where no vehicle goes (SITE.townNoVehicles), and its AS/RS
// takes totes, so the casting is kept on its skid in a skid bay beside the Post Office's crate pad, at the west end
// of the yard's aisle (outside the town, where the forklift comes in). It is booked as his (workshopState().kept, so
// the Storehouse leaves it off its shelves) and in workshopState().skidBay: [{ name, key, where }], where 'bay' (a
// delivery is set down straight in the bay on its skid; the crate pad keeps the ordinary crates) or, in an older
// save, 'pad' (booked into the bay at load). The Workshop's forklift takes it bay ->
// the machine's P/D when a job needs it (wsSkidRun). One already on a shelf in an older save is booked into the bay
// when the game loads, before anything is drawn (wsSkidSweep at load: nothing is seen to move).
// The bay: the skid's middle, and the forklift's heading as its forks go in (west, like the crate pad's: flFwd = -x).
// North of the pad: the pad's slab runs to z -1.2 + 1.25; the skid's 2.59 units along z from 0.45 to 3.04, inside
// the aisle (z to 3.1). Across, the skid is 2.38 units along the forks: at x 18.4 its west end (17.21) keeps the
// forklift's 0.5-unit margin from the Post Office's wall (east face 16.53); at 18.11 it was 0.39 off it and no
// pick there could be planned.
const WS_SKID_BAY = { x: 18.4, z: 1.75, ry: Math.PI };
function wsSkidKeys() {
      return typeof WORKSHOP_SUPPLIES === 'undefined' ? [] : Object.keys(WORKSHOP_SUPPLIES).filter(k => WORKSHOP_SUPPLIES[k] && WORKSHOP_SUPPLIES[k].skid);
    }
function wsSkidRecs() {
      const w = workshopState();
      if (!Array.isArray(w.skidBay)) w.skidBay = [];
      return w.skidBay;
    }
// The skid record holding one of these names (a heavy supply a job needs), or null
function wsSkidRecFor(names) {
      const low = (names || []).map(n => String(n).toLowerCase());
      return wsSkidRecs().find(r => r && low.includes(String(r.name).toLowerCase()) && (r.where === 'pad' || r.where === 'bay')) || null;
    }
// Where a skid record stands: { x, z, ry, y } (world; ry: the forklift's heading at it)
function wsSkidSpot(where) {
      if (where === 'pad' && typeof poCratePadSpot === 'function') {
        // (0.2 off the bollards, toward the truck: a skid is longer than a crate's pallet, and it stood against them)
        const p = poCratePadSpot(), f = flFwd(p.ry);
        return { ...p, x: p.x - f.x * 0.2, z: p.z - f.z * 0.2 };
      }
      const B = WS_SKID_BAY;
      return { x: B.x, z: B.z, ry: B.ry, y: wsSkidBayTopY() };
    }
// The bay is a flush yard slab (tools/blender/buildings/casting_skid.py, skid-bay.glb: 1.89 x 2.02 m, its top
// 0.03 m over the highest of its corners and middle, 0.18 m thick so a slope leaves no gap), like the crate pad
const WS_SKID_BAY_FILE = 'skid-bay.glb';
let wsSkidBayBaseY = null, wsSkidBayGroup = null;
function wsSkidBayGroundY() {
      if (wsSkidBayBaseY !== null) return wsSkidBayBaseY;
      const B = WS_SKID_BAY, hx = 0.95 * 1.6, hz = 1.01 * 1.6;
      const at = (x, z) => {
        const y = typeof terrainMeshHeightAt === 'function' ? terrainMeshHeightAt(x, z) : null;
        return typeof y === 'number' && isFinite(y) ? y : (typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(x, z) : 0);
      };
      const ys = [[0, 0], [-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].map(([dx, dz]) => at(B.x + dx, B.z + dz));
      if (ys.some(y => typeof y !== 'number' || !isFinite(y))) return 0;
      // (only kept once the drawn ground is there to measure)
      if (typeof terrainMeshHeightAt === 'function' && typeof terrainMeshHeightAt(B.x, B.z) === 'number') wsSkidBayBaseY = Math.max(...ys);
      return Math.max(...ys);
    }
function wsSkidBayTopY() { return wsSkidBayGroundY() + 0.03 * 1.6; }
function wsSkidBayDraw() {
      if (wsSkidBayGroup || typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return;
      const B = WS_SKID_BAY, g = new THREE.Group();
      g.name = 'skidBay';
      g.position.set(B.x, wsSkidBayGroundY(), B.z);
      g.scale.setScalar(1.6);
      // (a plain slab until the model has loaded, or if it fails)
      const drawn = new THREE.Mesh(new THREE.BoxGeometry(1.89, 0.18, 2.02), new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.92 }));
      drawn.position.y = 0.03 - 0.09;
      drawn.receiveShadow = true;
      g.add(drawn);
      scene.add(g);
      wsSkidBayGroup = g;
      if (typeof buildingModelFile === 'function') buildingModelFile(WS_SKID_BAY_FILE).then(tmpl => {
        const node = tmpl && tmpl.getObjectByName('bay');
        if (!node || !g.parent) return;
        const copy = node.clone();
        copy.position.set(0, 0, 0);
        copy.userData.buildingModel = WS_SKID_BAY_FILE;
        g.remove(drawn);
        g.add(copy);
      }).catch(() => {});
    }
// Book every skid supply he has that is not booked yet: one just delivered (in state.unstoredItems) is set down
// straight in the skid bay on its skid, as a crate is set down on the crate pad (coordinator, pad option (a),
// 2026-12-16: the crate pad keeps the ordinary crates); one on a Storehouse shelf (an older save) goes 'bay' too.
// An older save's record still on the crate pad ('pad') is booked into the bay as well: this runs at load, before
// anything is drawn, so nothing is seen to move. True when anything was booked or moved.
function wsSkidSweep() {
      if (typeof state === 'undefined' || !state || typeof workshopState !== 'function') return false;
      const keys = wsSkidKeys();
      if (!keys.length) return false;
      const w = workshopState(), recs = wsSkidRecs();
      if (!w.kept || typeof w.kept !== 'object') w.kept = {};
      let any = false;
      // The bay holds one skid (its slab is one skid's size), and so does the crate pad: two never share a spot. A second
      // waits on the crate pad (the forklift takes it to the bay once the bay is free, wsSkidTick); any more stay with
      // the supplier ('held', not drawn) and are set down, like a delivery, as soon as the pad or the bay is free.
      const taken = where => recs.some(r => r && r.where === where);
      recs.forEach(r => { if (r && r.where === 'pad' && !wsSkidDrawn.has(r) && !taken('bay')) { r.where = 'bay'; any = true; } });
      recs.forEach(r => { if (r && r.where === 'held') { const to = !taken('bay') ? 'bay' : !taken('pad') ? 'pad' : null; if (to) { r.where = to; any = true; } } });
      const book = (name, key) => {
        const k = String(name).toLowerCase();
        w.kept[k] = (Number(w.kept[k]) || 0) + 1;
        recs.push({ name, key, where: !taken('bay') ? 'bay' : !taken('pad') ? 'pad' : 'held', at: Date.now() });
        any = true;
      };
      keys.forEach(key => {
        const re = WORKSHOP_SUPPLIES[key].re;
        const made = n => typeof isMadeThing === 'function' && isMadeThing(n);
        if (Array.isArray(state.unstoredItems)) {
          for (let i = state.unstoredItems.length - 1; i >= 0; i--) {
            const n = state.unstoredItems[i];
            if (typeof n === 'string' && re.test(n) && !made(n)) { state.unstoredItems.splice(i, 1); book(n, key); }
          }
        }
        if (Array.isArray(state.storeCopies)) {
          for (let i = state.storeCopies.length - 1; i >= 0; i--) {
            const c = state.storeCopies[i];
            if (c && !c.out && typeof c.name === 'string' && re.test(c.name) && !made(c.name)) { state.storeCopies.splice(i, 1); book(c.name, key); }
          }
        }
      });
      if (any && typeof invalidateStoreCache === 'function') invalidateStoreCache();
      return any;
    }
// The skids drawn at the pad and the bay (one per record; the forklift's own while it is on the forks)
const wsSkidDrawn = new Map();
function wsSkidDraw() {
      if (typeof scene === 'undefined' || !scene || typeof castingSkidModel !== 'function') return;
      wsSkidBayDraw();
      const recs = wsSkidRecs().filter(r => r && (r.where === 'pad' || r.where === 'bay'));
      for (const [r, o] of wsSkidDrawn) if (!recs.includes(r) || (o.parent !== scene && o !== (typeof forkliftPartsPallet !== 'undefined' ? forkliftPartsPallet : null))) wsSkidDrawn.delete(r);
      // (a skid standing at the pad or the bay is solid: its box, from the drawn skid and casting; gone with it)
      const keep = worldObstacles.filter(o => !o.skidRec || (wsSkidDrawn.has(o.skidRec) && wsSkidDrawn.get(o.skidRec).parent === scene));
      if (keep.length !== worldObstacles.length) { worldObstacles = keep; if (typeof obstacleVersion !== 'undefined') obstacleVersion++; }
      recs.forEach(r => {
        if (wsSkidDrawn.has(r)) return;
        const sp = wsSkidSpot(r.where), wrap = new THREE.Group(), sk = castingSkidModel(true);
        sk.scale.setScalar(1 / FORKLIFT_SCALE);
        wrap.add(sk);
        wrap.scale.setScalar(FORKLIFT_SCALE);
        wrap.position.set(sp.x, sp.y, sp.z);
        wrap.rotation.y = sp.ry;
        wrap.userData = { isPallet: true, skid: sk, skidRec: r };
        scene.add(wrap);
        wsSkidDrawn.set(r, wrap);
        const b = typeof wsSolidBox === 'function' ? wsSolidBox(wrap) : null;
        if (b && typeof obstacleBox === 'function' && typeof addObstacle === 'function') addObstacle(obstacleBox((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2, { skidRec: r, flWhat: 'a skid standing there', placeR: -Infinity }));
      });
    }
let wsSkidTicking = false;
function wsSkidTick() {
      if (wsSkidSweep()) { if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); }
      wsSkidDraw();
      // one on the crate pad goes to the bay with the forklift when he is free (a job may take it straight on)
      const pad = wsSkidRecs().find(r => r && r.where === 'pad');
      if (pad && !wsSkidRecs().some(r => r && r.where === 'bay') && !wsSkidTicking && typeof doWhenFree === 'function' && typeof forkliftBusy !== 'undefined' && !forkliftBusy) {
        wsSkidTicking = true;
        doWhenFree(async () => { try { return await wsSkidRun(pad, 'bay'); } finally { wsSkidTicking = false; } }, { key: 'ws-skid-pad' });
      }
    }
// The forklift run for a skid record: from where it stands to the bay ('bay') or a P/D (its key). True when it is
// there (the record then says 'bay', or is gone: at the P/D it is in state.workshop.pallets like any the forklift
// sets down, and counted at that machine, workshopState().upstairs).
async function wsSkidRun(rec, to) {
      if (!rec || (rec.where !== 'pad' && rec.where !== 'bay') || rec.where === to || typeof forkliftCarryBuildParts !== 'function') return false;
      const what = String(WORKSHOP_SUPPLIES[rec.key] && WORKSHOP_SUPPLIES[rec.key].label || rec.name).replace(/^an?\s+/i, '');
      const restore = flUseLoad(what);
      if (!restore) return false;
      const from = wsSkidSpot(rec.where), pdDef = to === 'bay' ? null : northBuildingPD().find(q => q.key === to);
      if (to !== 'bay' && !pdDef) { restore(); return false; }
      const dest = to === 'bay' ? wsSkidSpot('bay') : (() => { const pw = flPDSpot(pdDef); return { x: WORKSHOP_SITE.x + pw.x, z: WORKSHOP_SITE.z + pw.z, ry: pdDef.ry, y: WORKSHOP_PAD_Y + NORTH_BUILDING.floors[(pdDef.floor || 1) - 1] }; })();
      const label = rec.where === 'pad' ? "the Post Office's crate pad" : 'the skid bay by the crate pad';
      const toLabel = to === 'bay' ? 'the skid bay by the crate pad' : `P/D ${to} in the north building`;
      const p = { id: 'skid:' + rec.where + '>' + to, bom: { name: 'north building' }, site: {} };
      let ok = false;
      try {
        ok = await forkliftCarryBuildParts(p, { name: what }, (site, v) => wsSkidPlan(site, v, rec, from, dest, what, label, toLabel, to), { what, title: `Fetching the ${what} with the forklift`, failSay: `It stays on its skid at ${label}.` });
      } finally { restore(); }
      if (ok) {
        if (to === 'bay') rec.where = 'bay';
        else {
          const recs = wsSkidRecs(), i = recs.indexOf(rec);
          if (i >= 0) recs.splice(i, 1);
          const up = typeof wsUpstairs === 'function' ? wsUpstairs() : null, k = String(rec.name).toLowerCase();
          if (up) up[k] = (Number(up[k]) || 0) + 1;
        }
        wsSkidDrawn.delete(rec);
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
      return ok;
    }
// The run's plan: from the charger to the skid (its forks in on the record's heading), lifted and backed off, to the
// destination, set down, backed off and home. Every pose checked as for the forklift's other runs (the Workshop's
// walls and machines inside it, the world's obstacles and ground everywhere else).
async function wsSkidPlan(site, v, rec, from, dest, what, label, toLabel, to) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
      // (the skid it goes for is not in its own way)
      // (nor the pad's own bollards behind it: the truck only ever comes and goes away from them)
      const others = flWorldObstacles(v).filter(o => o.skidRec !== rec && !(o.poCratePad && rec.where === 'pad')), world = flWorldPrep(others);
      const take = flPoseForLoad({ x: from.x - S.x, z: from.z - S.z }, from.ry), stage = flLoadAt(take);
      // (the skid drawn there is the one the forks go under: flStagePallet takes it)
      const drawn = wsSkidDrawn.get(rec);
      if (drawn) { drawn.userData.waitingAt = { x: stage.x, z: stage.z }; forkliftPartsPallet = drawn; }
      const toPick = await flLegIn(site, start, take, [], flSiteHit(base, world, false));
      if (toPick.fail) return { fail: `to the skid at ${label}: ${toPick.fail}` };
      const out1 = forkliftBackOut(take, 2.0 + FL_MARGIN + 0.25, [], true, flSiteHit(base, world, true));
      if (out1.fail) return { fail: `backing off ${label} with the skid: ${out1.fail}` };
      const drop = flPoseForLoad({ x: dest.x - S.x, z: dest.z - S.z }, dest.ry), at = flLoadAt(drop);
      const toDrop = await forkliftLeg(site, out1.poses[out1.poses.length - 1], drop, [], true, flSiteHit(base, world, true));
      if (toDrop.fail) return { fail: `to ${toLabel}: ${toDrop.fail}` };
      const out2 = forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, [], false, flSiteHit(base, world, false));
      if (out2.fail) return { fail: `backing away from the skid at ${toLabel}: ${out2.fail}` };
      const withSkid = flWorldPrep([...others, { x: S.x + at.x, z: S.z + at.z, r: FL_SIZE.loadHalf.x, flWhat: 'the set-down skid' }]);
      const home = await forkliftLeg(site, out2.poses[out2.poses.length - 1], start, [], false, flSiteHit(base, withSkid, false));
      if (home.fail) return { fail: `home from ${toLabel}: ${home.fail}` };
      return { start, here, stage, stageRy: from.ry, floorY: from.y, from: label, drop: at, pd: to === 'bay' ? null : to, place: to === 'bay' ? 'the yard' : 'his north building', legs: [
        { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: `Out of the hangar to the skid at ${label}`, outside: true },
        { kind: 'lift', say: `Picking up the ${what} on its skid` },
        { kind: 'back', poses: out1.poses, loaded: true, say: 'Backing off with the skid', outside: true },
        { kind: 'drive', poses: toDrop.poses, loaded: true, say: `To ${toLabel}`, outside: true },
        { kind: 'lower', y: dest.y, ...(to === 'bay' ? {} : { floor: 1 }), say: `Setting the ${what} down at ${toLabel}` },
        { kind: 'back', poses: out2.poses, loaded: false, say: 'Backing away from the skid', outside: true },
        { kind: 'drive', poses: home.poses, loaded: false, say: 'Back into the hangar to the charger', outside: true }
      ],
      diaryText: (pl, tv) => `Dear Diary, I moved the ${what} on its skid from ${label} to ${toLabel} with the forklift, far too heavy to carry (${pl.driveS < 90 ? `${pl.driveS} seconds` : `${Math.round(pl.driveS / 60)} minutes`} of driving, ${pl.used}% of the battery). Battery at ${Math.round(tv.charge)}%.`,
      doneSay: (pl, tv) => [`Forklift: the ${what} ${flAre(what)} at ${toLabel}`, `The ${what} ${flAre(what)} on its skid at ${toLabel}. Forklift back on charge at ${Math.round(tv.charge)}%.`] };
    }
// At load, before the world is drawn: an older save's casting on a shelf is booked into the bay (and one just
// delivered onto the pad); then the skids are drawn and kept in step once a second.
try { wsSkidSweep(); } catch (e) { console.warn('skid bay sweep', e.message); }
if (typeof perfEvery === 'function') perfEvery(1000, () => { try { wsSkidTick(); } catch (e) { console.warn('skid bay', e.message); } });
