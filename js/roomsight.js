// What the lens can see from inside a closed room. Following him indoors the whole valley was still drawn behind the
// walls: 250 draw calls with the lens towards the hills, 1250 towards the town. With the lens in a room whose walls are
// all on and solid, a thing outside is only drawn when it is in sight through an opening: a window, a door, or the top of
// the walls (roofs are taken off or thinned out while he is in, so that is always open). The openings are the ones the
// walls were built with (sightWall, called where a wall is made), each a flat rectangle; from the lens each makes a
// pyramid, and what touches none of them, and not the room itself either, is hidden behind a wall. Shadows are not touched.
const sightWalls = [];   // { root, axis: 'x'|'z', at, a, b, y0, y1, holes: [[a, b, y0, y1]] } in root's own space
const SIGHT_EDGE = 0.08, SIGHT_SKIN = 0.3;   // openings are taken this much wider, the room this much bigger
const sight = { on: false, key: '', room: null, frustum: null, rooms: null, tried: 0, open: [], n: 0, skipped: 0 };

// LA was thrown away: its rooms are listed anew when they are next asked for (the list kept the whole city in memory)
function sightForget(...groups) {
  if (sight.la && groups.includes(sight.la.group)) Object.assign(sight, { la: null, rooms: null, room: null, open: [], on: false });
}

// A wall as it is built: along x or z of `parent` from a to b, `at` across, holes [{ c, w, y0, h }], mat what it is made of (while that is thinned out it is open)
function sightWall(parent, axis, at, a, b, h, holes, mat = null) {
  // (parents up to the building's own group are only moved, never turned)
  let x = 0, y = 0, z = 0, g = parent;
  while (g.parent && !g.parent.isScene) { x += g.position.x; y += g.position.y; z += g.position.z; g = g.parent; }
  const along = axis === 'x' ? x : z, across = axis === 'x' ? z : x;
  sightWalls.push({ root: g, axis, at: at + across, a: a + along, b: b + along, y0: y, y1: y + h, mat,
    holes: holes.map(o => [Math.max(a, o.c - o.w / 2) + along, Math.min(b, o.c + o.w / 2) + along, y + (o.y0 || 0), y + Math.min(h, (o.y0 || 0) + o.h)]) });
}

// A room from its box (to the walls' middle, y1 the top of its walls) and its walls: the openings in the world. A side
// with no wall known all the way along and up is open altogether
function sightRoom(box, walls) {
  const open = [], T = 0.35;
  const face = (axis, at, lo, hi) => {
    const mine = walls.filter(w => w.axis === axis && Math.abs(w.at - at) < T);
    // (every bit of the side has to be wall or a hole of one)
    const as = [...new Set([lo, hi, ...mine.flatMap(w => [w.a, w.b])])].filter(v => v >= lo && v <= hi).sort((p, q) => p - q);
    const ys = [...new Set([box.y0, box.y1, ...mine.flatMap(w => [w.y0, w.y1])])].filter(v => v >= box.y0 && v <= box.y1).sort((p, q) => p - q);
    let whole = true;
    for (let i = 1; i < as.length; i++) for (let j = 1; j < ys.length; j++) {
      if (as[i] - as[i - 1] < T || ys[j] - ys[j - 1] < 0.03) continue;
      const a = (as[i] + as[i - 1]) / 2, y = (ys[j] + ys[j - 1]) / 2;
      if (!mine.some(w => w.a <= a && w.b >= a && w.y0 <= y && w.y1 >= y)) whole = false;
    }
    if (!whole) { open.push({ axis, at, r: [lo, hi, box.y0, box.y1] }); return; }
    // (a wall can be built of courses, one over the other, and a plinth in front: a hole counts whichever has it)
    // (a wall may go on past this room, the next one's holes in it are not this one's)
    mine.forEach(w => w.holes.forEach(r => { if (r[1] > lo && r[0] < hi && r[3] > box.y0 && r[2] < box.y1) open.push({ axis, at: w.at, r, shut: r.shut }); }));   // (shut(): its door is to, js/farminside.js)
    // (the wall itself, looked at only while its material lets light through: the shop's front while he works in there, and with it the
    // plinth all round, one material with the front's)
    mine.forEach(w => { const r = [Math.max(lo, w.a), Math.min(hi, w.b), Math.max(box.y0, w.y0), Math.min(box.y1, w.y1)]; if (w.mat && r[1] > r[0] && r[3] > r[2]) open.push({ axis, at: w.at, r, mat: w.mat }); });
  };
  face('x', box.z0, box.x0, box.x1); face('x', box.z1, box.x0, box.x1);
  face('z', box.x0, box.z0, box.z1); face('z', box.x1, box.z0, box.z1);
  open.push({ axis: 'y', at: box.y1, r: [box.x0, box.x1, box.z0, box.z1], top: true });
  if (box.down) open.push({ axis: 'y', at: box.y0, r: [box.x0, box.x1, box.z0, box.z1] });   // (stairs and a lift through its floor)
  (box.wells || []).forEach(w => open.push({ axis: 'y', at: box.y0, r: [w.x0, w.x1, w.z0, w.z1] }));   // (a lift's shaft through its floor and nothing else)
  open.forEach(o => sightOpening(o, box));
  return { box, open };
}
// The corners, middle and way out of an opening { axis, at, r }, with room for the four planes through the lens
function sightOpening(o, box) {
  const p = o.r[0] - SIGHT_EDGE, q = o.r[1] + SIGHT_EDGE, s = o.r[2] - SIGHT_EDGE, t = o.r[3] + SIGHT_EDGE, k = o.at;
  o.c = o.axis === 'x' ? [[p, s, k], [q, s, k], [q, t, k], [p, t, k]] : o.axis === 'z' ? [[k, s, p], [k, s, q], [k, t, q], [k, t, p]] : [[p, k, s], [q, k, s], [q, k, t], [p, k, t]];
  o.mid = [0, 1, 2].map(i => (o.c[0][i] + o.c[2][i]) / 2);
  o.out = o.axis === 'x' ? [0, 0, k > (box.z0 + box.z1) / 2 ? 1 : -1] : o.axis === 'z' ? [k > (box.x0 + box.x1) / 2 ? 1 : -1, 0, 0] : [0, k > (box.y0 + box.y1) / 2 ? 1 : -1, 0];
  o.box = new THREE.Box3(); o.c.forEach(c => o.box.expandByPoint(new THREE.Vector3(...c)));
  o.planes = new Float64Array(20); o.live = false;
  return o;
}
// Two rooms side by side: an opening of one that lies whole in the wall they share leads into the other. What is seen through it stands
// in there, or is seen through one of that room's own openings (`others`: all but those in the shared wall)
function sightNext(from, to) {
  const b = to.box, on = (o, q) => o.axis === q.axis && Math.abs(o.at - q.at) < 0.35, near = (v, a, z) => Math.abs(v - a) < 0.35 || Math.abs(v - z) < 0.35;
  for (const o of from.open) {
    if (o.axis === 'y') continue;
    const x = o.axis === 'x', lo = x ? b.x0 : b.z0, hi = x ? b.x1 : b.z1;
    if (!near(o.at, x ? b.z0 : b.x0, x ? b.z1 : b.x1) || o.r[0] < lo - 0.1 || o.r[1] > hi + 0.1 || o.r[2] < b.y0 - 0.1 || o.r[3] > b.y1 + 0.1) continue;
    o.next = { room: to, others: to.open.filter(q => !on(o, q)) };
  }
}
// A wall, or a part of one, that the follow view thins out to see him: as long as it does, its outline is an opening too
const sightThin = new WeakMap();   // mesh -> { key, open }
function sightThinned(o, k) {
  const c = fcamMeshes.get(o), b = c && c.box;
  if (!b) return null;   // (not known where it is)
  const key = b.join() + k.x0 + k.z0, was = sightThin.get(o);
  if (was && was.key === key) return was.open;
  const open = [], on = (lo, hi, at) => lo < at + 0.02 && hi > at - 0.02;
  if (b[3] > k.x0 && b[0] < k.x1) for (const at of [k.z0, k.z1]) if (on(b[2], b[5], at)) open.push({ axis: 'x', at, r: [b[0], b[3], b[1], b[4]] });
  if (b[5] > k.z0 && b[2] < k.z1) for (const at of [k.x0, k.x1]) if (on(b[0], b[3], at)) open.push({ axis: 'z', at, r: [b[2], b[5], b[1], b[4]] });
  if (b[3] > k.x0 && b[0] < k.x1 && b[5] > k.z0 && b[2] < k.z1 && b[4] > k.y1 - 0.3) open.push({ axis: 'y', at: k.y1, r: [b[0], b[3], b[2], b[5]] });   // (its ceiling)
  open.forEach(q => sightOpening(q, k));
  sightThin.set(o, { key, open });
  return open;
}
// The walls of one building in the world (a building is only turned by quarter turns)
function sightWallsOf(root) {
  root.updateWorldMatrix(true, false);
  const v = new THREE.Vector3(), at = (w, u, y) => v.set(w.axis === 'x' ? u : w.at, y, w.axis === 'x' ? w.at : u).applyMatrix4(root.matrixWorld).toArray();
  return sightWalls.filter(w => w.root === root).map(w => {
    const p = at(w, w.a, w.y0), q = at(w, w.b, w.y1), x = Math.abs(p[0] - q[0]) > Math.abs(p[2] - q[2]), i = x ? 0 : 2;
    return { axis: x ? 'x' : 'z', at: p[2 - i], a: Math.min(p[i], q[i]), b: Math.max(p[i], q[i]), y0: p[1], y1: q[1], mat: w.mat,
      holes: w.holes.map(h => { const m = at(w, h[0], h[2]), n = at(w, h[1], h[3]); return [Math.min(m[i], n[i]), Math.max(m[i], n[i]), m[1], n[1]]; }) };
  });
}
// A roll-up door (js/workshopbuilding.js wsDoorAdd) that hangs down over the whole of an opening: as long as it does it is wall. Half
// way up, thinned out or see-through the opening is open as before
const sightShut = { n: -1, doors: [], box: new THREE.Box3() };
function sightShutDoors() {
  if (typeof WS_DOOR_LIST === 'undefined') return;
  if (sightShut.n !== WS_DOOR_LIST.length) { sightShut.n = WS_DOOR_LIST.length; sightShut.doors = WS_DOOR_LIST.filter(d => d.kind === 'roll' && d.part && d.part.isMesh).map(d => ({ d, drop: NaN, b: new Float64Array(6), shut: false })); }
  for (const D of sightShut.doors) {
    const m = D.d.part, drop = m.userData.wsDrop, mat = m.material;
    D.shut = D.d.open === 0 && Boolean(mat) && mat.visible !== false && !(mat.opacity < 0.995) && !(typeof fcamFades !== 'undefined' && fcamFades.has(m));
    for (let o = m; D.shut && o; o = o.parent) if (!o.visible) D.shut = false;
    if (!D.shut || D.drop === drop) continue;
    m.updateWorldMatrix(true, false);
    const p = sightShut.box.setFromBufferAttribute(m.geometry.attributes.position).applyMatrix4(m.matrixWorld);
    D.drop = drop; D.b.set([p.min.x, p.min.y, p.min.z, p.max.x, p.max.y, p.max.z]);
  }
}
function sightIsShut(o) {
  if (o.axis === 'y' || o.mat) return false;
  const i = o.axis === 'x' ? 0 : 2, k = 2 - i, r = o.r;
  for (const { shut, b } of sightShut.doors) {
    if (shut && b[k] < o.at + 0.5 && b[k + 3] > o.at - 0.5 && b[i] < r[0] + 0.02 && b[i + 3] > r[1] - 0.02 && b[1] < r[2] + 0.06 && b[4] > r[3] - 0.02) return true;
  }
  return false;
}
const sightSolid = list => list.every(m => !m || m.opacity > 0.995 && m.visible !== false);

// The rooms, once their buildings stand: { key, box, open, ok(): its walls are all on and solid now }
function sightRooms() {
  const out = [], around = (b, d) => ({ x0: b.x - b.w / 2 + d, x1: b.x + b.w / 2 - d, z0: b.z - b.d / 2 + d, z1: b.z + b.d / 2 - d });
  const add = (key, box, walls, ok) => out.push({ key, ok, ...sightRoom(box, walls) });
  const house = typeof houseFrontWall !== 'undefined' && houseFrontWall;
  if (house) add('house', { ...around(HOUSE, 0.1), y0: HOUSE.floorY, y1: HOUSE.floorY + HOUSE.wallH }, sightWallsOf(house.root), () => sightSolid([house.mat]));
  if (typeof interiorRooms !== 'undefined') for (const key of Object.keys(interiorRooms)) {
    const room = interiorRooms[key], b = fcamRoomBox(key);
    if (!room || !b) continue;
    // (the lining is solid on three sides, its windows are lit panes on it; the front is glass, and off while he comes in)
    const w = (axis, at, a, z) => ({ axis, at, a, b: z, y0: b.y0, y1: b.y1, holes: [] });
    add(key, b, [w('x', b.z0, b.x0, b.x1), w('z', b.x0, b.z0, b.z1), w('z', b.x1, b.z0, b.z1)], () => Boolean(room.inside && room.inside.visible));
  }
  if (typeof wsGroup !== 'undefined' && wsGroup) add('workshop', { ...around(WORKSHOP_SITE, 0), y0: WORKSHOP_PAD_Y, y1: WORKSHOP_PAD_Y + WS_EAVE }, sightWallsOf(wsGroup).filter(w => w.y1 <= WORKSHOP_PAD_Y + WS_EAVE + 0.1), () => true);
  // ...and its north wing, behind it. What is seen from the one through the other is seen through the other's openings too
  if (typeof wsGroup !== 'undefined' && wsGroup && typeof wsWingBounds === 'function') {
    const b = wsWingBounds(), S = WORKSHOP_SITE;
    add('wing', { x0: S.x + b.x0, x1: S.x + b.x1, z0: S.z + b.z0, z1: S.z + b.z1, y0: WORKSHOP_PAD_Y, y1: WORKSHOP_PAD_Y + WS_WING.h }, sightWallsOf(wsGroup), () => true);
    const [shop, wing] = out.slice(-2);
    sightNext(shop, wing); sightNext(wing, shop);
  }
  if (typeof wnBuilt !== 'undefined' && wnBuilt.north) add('north', { ...around(NORTH_BUILDING, 0), y0: WORKSHOP_PAD_Y, y1: WORKSHOP_PAD_Y + NORTH_BUILDING.h }, sightWallsOf(wnBuilt.north),
    () => Object.values(wnFade.north || {}).every(sightSolid));
  // The Storehouse and the Museum: solid at the back and the sides, the front all open (a door that rolls up, a row of columns)
  const three = b => [['x', b.z0, b.x0, b.x1], ['z', b.x0, b.z0, b.z1], ['z', b.x1, b.z0, b.z1]].map(w => ({ axis: w[0], at: w[1], a: w[2], b: w[3], y0: b.y0, y1: b.y1, holes: [] }));
  if (typeof basementSite === 'function') for (const key of ['storehouse', 'museum']) {
    const s = basementSite(key), inner = s && fcamRoomBox(key);
    if (!inner) continue;
    const o = s.group.position, k = siteScale(s), b = { x0: o.x - s.w / 2 * k, x1: o.x + s.w / 2 * k, z0: o.z - s.d / 2 * k, z1: o.z + s.d / 2 * k, y0: inner.y0 - 0.1, y1: inner.y1, down: true };
    add(key, b, three(b), () => s.group.visible && !(typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.cutLevel > 0));
  }
  // The farm's big barn: its windows and its two doors, while they are open; its roof is on
  const barn = typeof farmInSight === 'function' && farmInSight();
  if (barn) { add('barn', barn.box, barn.walls, barn.ok); const R = out[out.length - 1]; R.lid = () => true; R.under = R.open.filter(o => !o.top); }
  const shed = typeof farmShedSight === 'function' && farmShedSight();   // (and its machine shed)
  if (shed) { add('shed', shed.box, shed.walls, shed.ok); const R = out[out.length - 1]; R.lid = () => true; R.under = R.open.filter(o => !o.top); }
  const dairy = typeof farmMilkSight === 'function' && farmMilkSight();   // (and the milk house)
  if (dairy) { add('milkhouse', dairy.box, dairy.walls, dairy.ok); const R = out[out.length - 1]; R.lid = () => true; R.under = R.open.filter(o => !o.top); }
  const packing = typeof farmPackSight === 'function' && farmPackSight();   // (and the packing shed)
  if (packing) { add('packshed', packing.box, packing.walls, packing.ok); const R = out[out.length - 1]; R.lid = () => true; R.under = R.open.filter(o => !o.top); }
  // Los Angeles: the rooms built with laShopShell (js/lashops.js): the same three walls, the glass front all open
  if (typeof laWorld !== 'undefined' && laWorld) for (const r of laWorld.roofs || []) {
    if (!r.shellH) continue;
    r.group.updateWorldMatrix(true, false);
    const at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(r.group.matrixWorld), p = at(-r.Wd / 2 + 0.15, LA_CURB, -r.D + 0.15), q = at(r.Wd / 2 - 0.15, r.shellH, -0.15);
    const b = { x0: Math.min(p.x, q.x), x1: Math.max(p.x, q.x), z0: Math.min(p.z, q.z), z1: Math.max(p.z, q.z), y0: p.y, y1: q.y }, f = at(0, 0, 0), c = at(0, 0, -r.D / 2);
    const alongX = Math.abs(f.x - c.x) > Math.abs(f.z - c.z), front = alongX ? (f.x > c.x ? b.x1 : b.x0) : f.z > c.z ? b.z1 : b.z0;
    const all = three(b).concat([{ axis: 'x', at: b.z1, a: b.x0, b: b.x1, y0: b.y0, y1: b.y1, holes: [] }]);
    add('la:' + r.group.name, b, all.filter(w => !(w.axis === (alongX ? 'z' : 'x') && w.at === front)), () => r.group.visible);
  }
  // ...and its rooms with glass round them (the station's hall, the lounge, the penthouse, Pacific Motors: W.glassRooms, each { key,
  // box in the world, walls, lid }): glass is an opening like any other; what is hidden is behind their floor, their solid walls and,
  // while it is on and solid (lid), their roof
  if (typeof laWorld !== 'undefined' && laWorld) for (const r of laWorld.glassRooms || []) { add('la:' + r.key, { ...r.box, wells: r.wells }, r.walls || [], () => true); const R = out[out.length - 1]; R.lid = r.lid; R.under = R.open.filter(o => !o.top); }
  return out;
}

// Every frame, once the lens has its place (chunkFrame, js/chunks.js)
function sightFrame(cam, frustum, now) {
  const P = cam.position, S = sight;
  S.on = false; S.frustum = frustum; S.skipped = 0;
  if (window.KELO_SIGHT_OFF) return;
  const inside = b => P.x > b.x0 + 0.05 && P.x < b.x1 - 0.05 && P.z > b.z0 + 0.05 && P.z < b.z1 - 0.05 && P.y > b.y0 && P.y < b.y1 - 0.05;
  if (!S.rooms || now - S.tried > 5000) {   // (the Workshop and the north building come later than the rest)
    S.tried = now;
    const n = sightWalls.length + (typeof interiorRooms !== 'undefined' ? Object.keys(interiorRooms).length : 0);
    const la = typeof laWorld !== 'undefined' && laWorld && laWorld.roofs ? laWorld : null, m = n + (la ? la.roofs.length : 0) / 1000;   // (LA is built when he gets there, and again on his next trip)
    const barn = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.barn && farmBuildingMeshes.barn.userData.panes || null, shed = typeof farmShedMade === 'function' && typeof farmState === 'function' && farmShedMade() ? farmBuildingMeshes.shed.userData.still || null : null;   // (built, or built anew)
    const dairy = typeof farmMilkMade === 'function' && typeof farmState === 'function' && farmMilkMade() ? farmBuildingMeshes.milkhouse.userData.panes || null : null;
    const packing = typeof farmPackMade === 'function' && typeof farmState === 'function' && farmPackMade() ? farmBuildingMeshes.packshed.userData.panes || null : null;
    if (!S.rooms || m !== S.n || la !== S.la || barn !== S.barn || shed !== S.shed || dairy !== S.dairy || packing !== S.packing) { S.dairy = dairy; S.packing = packing; S.n = m; S.la = la; S.barn = barn; S.shed = shed; S.rooms = sightRooms(); }
  }
  const R = S.rooms.find(r => inside(r.box));
  if (!R || !R.ok()) return;
  S.open = R.lid && R.lid() ? R.under : R.open;
  if (typeof fcamFades !== 'undefined' && fcamFades.size) for (const o of fcamFades.keys()) {
    const more = sightThinned(o, R.box);
    if (!more) return;
    if (more.length) S.open = S.open.concat(more);
  }
  S.room = R; S.on = true;
  sightShutDoors();
  for (const o of S.open) {
    sightAim(o, P, frustum);
    o.on = null;
    if (!o.live || !o.next || !o.next.room.ok()) continue;
    // (a wall or the ceiling of the room behind thinned out: all of it counts as open)
    let thin = false;
    if (typeof fcamFades !== 'undefined' && fcamFades.size) for (const f of fcamFades.keys()) { const more = sightThinned(f, o.next.room.box); if (!more || more.length) { thin = true; break; } }
    if (thin) continue;
    o.on = o.next;
    for (const q of o.on.others) sightAim(q, P, frustum);
  }
}
// The pyramid from the lens through an opening
function sightAim(o, P, frustum) {
  o.live = (!o.mat || o.mat.opacity <= 0.995 || o.mat.visible === false) && frustum.intersectsBox(o.box) && !(o.shut && o.shut()) && !sightIsShut(o);
  if (!o.live) return;
  const L = o.planes, m = [o.mid[0] - P.x, o.mid[1] - P.y, o.mid[2] - P.z];
  for (let i = 0; i < 4; i++) {   // through the lens and one edge, the inside positive
    const a = o.c[i], b = o.c[(i + 1) % 4], ax = a[0] - P.x, ay = a[1] - P.y, az = a[2] - P.z, bx = b[0] - P.x, by = b[1] - P.y, bz = b[2] - P.z;
    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
    const n = (Math.hypot(x, y, z) || 1) * (x * m[0] + y * m[1] + z * m[2] < 0 ? -1 : 1);
    x /= n; y /= n; z /= n;
    L[i * 4] = x; L[i * 4 + 1] = y; L[i * 4 + 2] = z; L[i * 4 + 3] = -(x * P.x + y * P.y + z * P.z);
  }
  L[16] = o.out[0]; L[17] = o.out[1]; L[18] = o.out[2]; L[19] = -(o.out[0] * o.mid[0] + o.out[1] * o.mid[1] + o.out[2] * o.mid[2]);
}
// A ball or a box: in (or touching) a room, in the pyramid of an opening
const sightBallIn = (b, x, y, z, q) => x > b.x0 - q && x < b.x1 + q && z > b.z0 - q && z < b.z1 + q && y > b.y0 - q && y < b.y1 + q;
const sightBoxIn = (b, n, m, q) => m.x > b.x0 - q && n.x < b.x1 + q && m.z > b.z0 - q && n.z < b.z1 + q && m.y > b.y0 - q && n.y < b.y1 + q;
function sightBallBy(o, x, y, z, r) {
  const L = o.planes; let i = 0;
  while (i < 20 && L[i] * x + L[i + 1] * y + L[i + 2] * z + L[i + 3] > -r) i += 4;
  return i === 20;
}
function sightBoxBy(o, n, m) {
  const L = o.planes; let i = 0;
  while (i < 20 && L[i] * (L[i] > 0 ? m.x : n.x) + L[i + 1] * (L[i + 1] > 0 ? m.y : n.y) + L[i + 2] * (L[i + 2] > 0 ? m.z : n.z) + L[i + 3] > 0) i += 4;
  return i === 20;
}
// In sight: a ball at x, y, z
function sightBall(x, y, z, r) {
  if (sightBallIn(sight.room.box, x, y, z, r + SIGHT_SKIN)) return true;
  for (const o of sight.open) {
    if (!o.live || !sightBallBy(o, x, y, z, r)) continue;
    if (!o.on || sightBallIn(o.on.room.box, x, y, z, r + SIGHT_SKIN)) return true;
    for (const q of o.on.others) if (q.live && sightBallBy(q, x, y, z, r)) return true;
  }
  return false;
}
// In sight: a box (a chunk's)
function sightBox(B) {
  const n = B.min, m = B.max;
  if (sightBoxIn(sight.room.box, n, m, SIGHT_SKIN)) return true;
  for (const o of sight.open) {
    if (!o.live || !sightBoxBy(o, n, m)) continue;
    if (!o.on || sightBoxIn(o.on.room.box, n, m, SIGHT_SKIN)) return true;
    for (const q of o.on.others) if (q.live && sightBoxBy(q, n, m)) return true;
  }
  return false;
}

// A mesh drawn many times over whose ball does not hold its own copies says nothing about where they are (the aggregate
// plant's gravel heaps, seen from the Workshop's east window: 700 u off): never left out, nor the chunk it is in
const sightLooseSeen = new WeakMap(), sightLooseTmp = {};
function sightLoose(o) {
  if (!o.isInstancedMesh) return false;
  const was = sightLooseSeen.get(o), v = o.instanceMatrix.version;
  if (was && was.v === v && was.ball === o.boundingSphere) return was.loose;
  const m = sightLooseTmp.m || (sightLooseTmp.m = new THREE.Matrix4()), q = sightLooseTmp.q || (sightLooseTmp.q = new THREE.Vector3());
  let loose = !o.boundingSphere;
  for (let i = 0; !loose && i < o.count; i += Math.max(1, o.count >> 3)) { o.getMatrixAt(i, m); loose = q.setFromMatrixPosition(m).distanceTo(o.boundingSphere.center) > o.boundingSphere.radius * 1.5 + 1; }
  sightLooseSeen.set(o, { v, ball: o.boundingSphere, loose });
  return loose;
}
// In sight: a chunk (js/chunks.js). Looked through for such a mesh once in a while
function sightChunk(c, now) {
  if (sightBox(c.viewBox)) return true;
  if (!(now - c.looseAt < 4000)) {
    c.looseAt = now + Math.random() * 1000; c.loose = false;
    for (const e of c.entries) { e.obj.traverse(o => { if (sightLoose(o)) c.loose = true; }); if (c.loose) break; }
  }
  return c.loose;
}

// The renderer asks its frustum about every mesh. Only its main view's is the one worked out above, number for number:
// the shadow map's and any other camera's differ, and are left alone
(function sightPatch() {
  if (typeof THREE === 'undefined' || !THREE.Frustum) return;
  const orig = THREE.Frustum.prototype.intersectsObject, ball = new THREE.Sphere();
  THREE.Frustum.prototype.intersectsObject = function (object) {
    if (!orig.call(this, object)) return false;
    if (!sight.on || this === sight.frustum) return true;
    const p = this.planes, q = sight.frustum.planes;
    if (p[0].constant !== q[0].constant || p[2].constant !== q[2].constant || p[0].normal.x !== q[0].normal.x || p[4].constant !== q[4].constant) return true;
    const s = object.boundingSphere !== undefined && object.boundingSphere !== null ? object.boundingSphere : object.geometry && object.geometry.boundingSphere;
    if (!s || sightLoose(object)) return true;
    ball.copy(s).applyMatrix4(object.matrixWorld);
    if (sightBall(ball.center.x, ball.center.y, ball.center.z, ball.radius)) return true;
    sight.skipped++;
    return false;
  };
  // (smoke, snow and the like: a flat picture each, 153 draws from inside the farm's shed)
  const flat = THREE.Frustum.prototype.intersectsSprite;
  if (flat) THREE.Frustum.prototype.intersectsSprite = function (s) {
    if (!flat.call(this, s)) return false;
    if (!sight.on || this === sight.frustum) return true;
    const p = this.planes, q = sight.frustum.planes;
    if (p[0].constant !== q[0].constant || p[2].constant !== q[2].constant || p[0].normal.x !== q[0].normal.x || p[4].constant !== q[4].constant) return true;
    ball.center.set(0, 0, 0); ball.radius = 0.7071067811865476 + Math.hypot(s.center.x - 0.5, s.center.y - 0.5); ball.applyMatrix4(s.matrixWorld);
    if (sightBall(ball.center.x, ball.center.y, ball.center.z, ball.radius)) return true;
    sight.skipped++;
    return false;
  };
})();
