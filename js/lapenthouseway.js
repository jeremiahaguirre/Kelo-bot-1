// Kelo-bot-1 — js/lapenthouseway.js
// The LA penthouse's way up, all of it walked: the spiral stair, the upper floor, the core's stair behind its door, the drum, the path on
// the roof, the steel stair, the helipad, and down again the same way. Metres in the P-frame (js/lapenthouserooms.js); the stairs' sizes
// are those of tools/blender/penthouse/salon.py, way.py and shell.py (tests/la-penthouse-way.test.js holds them together).

const LA_PH_STAIR = {
  spiral: { x: 11.8, z: 12.4, n: 22, h: 3.8, end: -25, turn: 300, walk: 1.5, rail: 1.925 },
  core: { y0: 3.8, y1: 7.92, n: 12, go: 0.27, z: 12.57, up: 22.46, back: 21.28, railUp: 22.04, railBack: 21.71 },
  steel: { x: 21.7, go: 0.28, n: 22, y0: 7.9, y1: 11.6, z: 17.93, rail: 18.33 }
};
// [x, z, y] all the way from before the lift up to the pad: one point a step
function laPhWayUp() {
      const { spiral: S, core: C, steel: T } = LA_PH_STAIR, w = [[19.48, 15.0, 0], [14.0, 14.8, 0], [14.35, 13.2, 0], [14.3, 11.2, 0], [13.6, 10.2, 0], [12.7, 10.6, 0], [12.2, 10.94, 0]], q = Math.PI / 180;
      const step = S.turn / (S.n - 1), rise = (C.y1 - C.y0) / (2 * C.n);
      for (let i = 0; i < S.n - 1; i++) { const a = (S.end + S.turn - (i + 0.5) * step) * q; w.push([S.x + Math.cos(a) * S.walk, S.z + Math.sin(a) * S.walk, (i + 1) * S.h / S.n]); }
      w.push([13.2, 11.5, C.y0], [13.45, 11.0, C.y0], [13.75, 10.2, C.y0], [16.8, 10.2, C.y0], [16.8, 14.6, C.y0], [22.6, 14.7, C.y0], [C.up + 0.05, 13.1, C.y0]);
      for (let i = 0; i < C.n - 1; i++) w.push([C.up, C.z - C.go * (i + 0.5), C.y0 + rise * (i + 1)]);
      const half = C.y0 + rise * C.n, end = C.z - C.go * (C.n - 1);
      w.push([C.up, end - 0.58, half], [C.back, end - 0.58, half]);
      for (let i = 0; i < C.n - 1; i++) w.push([C.back, end + C.go * (i + 0.5), half + rise * (i + 1)]);
      w.push([C.back, 12.9, C.y1], [21.3, 14.9, C.y1 + 0.01], [28.5, 15.05, C.y1 + 0.01], [28.6, 17.2, C.y1 + 0.01], [28.1, T.z, C.y1 + 0.01]);
      const r = (T.y1 - T.y0) / T.n;
      for (let i = T.n - 2; i >= 0; i--) w.push([T.x + T.go * (i + 0.5) + 0.01, T.z, T.y1 - (i + 1) * r]);
      w.push([21.1, T.z, T.y1], [21.0, 16.9, T.y1], [20.48, 14.8, T.y1]);
      return w;
    }
// ... and only to the upper floor, before the core's south side
function laPhUpstairs() { const w = laPhWayUp(); return w.slice(1, w.findIndex(q => q[0] === 22.6)); }
// The rails his hand goes along: [x, y, z]
function laPhWayRails() {
      const { spiral: S, core: C, steel: T } = LA_PH_STAIR, half = (C.y0 + C.y1) / 2, rise = (C.y1 - C.y0) / (2 * C.n), end = C.z - C.go * (C.n - 1), round = [];
      for (let i = 0; i <= 30; i++) { const t = i / 30, a = (S.end + S.turn - S.turn * t) * Math.PI / 180; round.push([S.x + Math.cos(a) * S.rail, S.h * (t * (S.n - 1) + 0.5) / S.n + 1.05, S.z + Math.sin(a) * S.rail]); }
      const x1 = T.x + (T.n - 1) * T.go;
      return [round, [[C.railUp, C.y0 + rise + 0.9, C.z], [C.railUp, half + 0.9, end]], [[C.railBack, half + rise + 0.9, end], [C.railBack, C.y1 + 0.9, C.z]], [[x1, T.y0 + 1.13, T.rail], [T.x, T.y1 + 0.96, T.rail]]];
    }

// Doors on hinges: [node, hinge x, z, how far it turns (radians, about y), floor, the middle of its opening, its lever from the hinge]
const LA_PH_HINGED = [['door_core', 23.055, 13.7325, 1.6, 3.8, [22.6, 13.71], -0.79], ['door_pad', 20.84, 14.125, -1.6, 7.92, [21.3, 14.125], 0.82]];
function laPhHinges(W, up, roof, floorY) {
      const list = LA_PH_HINGED.map(([n, x, z, turn, y, mid, lever]) => {
        const at = laPhXZ(x, z), g = laPhNode(W, n === 'door_pad' ? roof : up, n, at); g.position.set(at.x, 0, at.z); g.userData.laKeep = true;
        return { n, g, at, turn, y: floorY + laM(y), c: laPhXZ(...mid), open: 0, lever };
      });
      W.phHinges = list;
      W.ticks.push((t, dt) => {
        const p = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip.pos : null;
        for (const d of list) {
          const want = p && Math.abs(p.y - d.y) < 1.2 && Math.hypot(p.x - LA_ORIGIN.x - d.c.x, p.z - LA_ORIGIN.z - d.c.z) < laM(1.55) ? 1 : 0;
          if (d.open === want) continue;
          d.open = want ? Math.min(1, d.open + Math.min(dt, 0.1) / 0.9) : Math.max(0, d.open - Math.min(dt, 0.1) / 1.6);   // (a closer brings it back)
          d.g.rotation.y = d.turn * d.open * d.open * (3 - 2 * d.open);
        }
      });
      return list;
    }

// Which floors are drawn while he is looked in on from above: on the main floor neither the upper one nor the roof, upstairs only the roof is off,
// on the roof all stands. With the lens in the room with him, or he out of it, all of it stands (js/lashops.js laShellShow).
function laPhLevels(W, up, roof, floorY) {
      W.ticks.push((t, dt) => {
        const ph = W.penthouse, s = typeof laTrip !== 'undefined' ? laTrip.room : null; if (!ph || s !== ph) return;
        // (the lamp that goes with him: 2.6 m over the floor he is on; all rooms are lit by their own lamps, so only enough to see him by: at 30 the plates on the scullery's shelves shone, and it burnt a white spot into the library's edge)
        const L = W.roomLight; if (L) {
          const h = indoorTrip.pos.y - (LA_ORIGIN.y || 0), want = 8;
          if (laRoomWant) { if (laRoomWant.power) laRoomWant.power = want; } else if (Math.abs(L.intensity - want) > 0.5) laRoomWant = { x: L.position.x, y: L.position.y, z: L.position.z, power: want, last: L.intensity };
          L.position.y += (Math.max(floorY, h) + laM(2.6) - L.position.y) * Math.min(1, (dt || 0) * 2);
        }
        if (s.shellKept) return;
        const y = (indoorTrip.pos.y - floorY) / LA_U, u = y > 2.3, r = y > 6.2;
        if (up.visible !== u) { up.visible = u; up.userData.solidKept = !u; }
        if (roof.visible !== r) { roof.visible = r; roof.userData.solidKept = !r; }
      });
    }

// His hand goes by itself to a door's lever and along the rails wherever he walks up there, whoever sends him (js/laheli.js too): by where he is
function laPhHands(W, hinges, floorY) {
      const world = q => { const p = laPhXZ(q[0], q[2]); return new THREE.Vector3(p.x + LA_ORIGIN.x, floorY + laM(q[1]), p.z + LA_ORIGIN.z); };
      const segs = laPhWayRails().flatMap(r => { const v = r.map(world); return v.slice(1).map((b, i) => new THREE.Line3(v[i], b)); });
      const at = new THREE.Vector3(), best = new THREE.Vector3(), c = new THREE.Vector3(), out = { l: null, r: null }, a = laPhXZ(9.5, 8), b = laPhXZ(29.5, 18.6); let on = false;
      const find = () => {
        const g = keloGroup.position, y = keloGroup.rotation.y, s = Math.sin(y), k = Math.cos(y); out.l = out.r = null;
        at.set(g.x + s * 0.3, g.y + 1.35, g.z + k * 0.3); let d = 1.1;
        for (const l of segs) { l.closestPointToPoint(at, true, c); const e = c.distanceTo(at); if (e < d) { d = e; best.copy(c); } }
        if (d >= 1.1) for (const h of hinges) {   // (the lever while the door swings away before him, on his way through it)
          if (h.open <= 0 || h.open > 0.75) continue;
          c.set(laM(h.lever), h.y - floorY + laM(1.05), 0); h.g.localToWorld(c); if (c.distanceTo(at) < 1.1 && (c.x - g.x) * s + (c.z - g.z) * k > 0) { best.copy(c); d = 0; }
        }
        if (d >= 1.1) return null;
        out[(best.x - g.x) * k - (best.z - g.z) * s > 0 ? 'r' : 'l'] = best; return out;
      };
      const hand = () => find() || out;
      W.ticks.push(() => {
        const p = typeof indoorTrip !== 'undefined' && indoorTrip.active && typeof keloGroup !== 'undefined' ? indoorTrip.pos : null, x = p ? p.x - LA_ORIGIN.x : 0, z = p ? p.z - LA_ORIGIN.z : 0;
        const near = p && p.y > floorY - 0.5 && !indoorTrip.pose && !indoorTrip.inBed && x > a.x && x < b.x && z > a.z && z < b.z && !(typeof carriedObject !== 'undefined' && carriedObject) && (!keloReach.fn || keloReach.fn === hand) && find();
        if (near && !on) { on = true; setKeloReach(hand, 10 * 60000, { held: true }); keloReach.walk = true; }
        else if (!near && on) { on = false; if (keloReach.fn === hand) { clearKeloReach(hand); keloReach.walk = false; } }
      });
    }

// LA-local points from before the lift to the pad (js/laheli.js walks them up and, turned round, down again)
function laPhPadWay(ph) { return laPhWayUp().map(q => laPhP(ph, ...q)); }

// Up on his pad: the sun going down over the sea, or the whole city by day; from the south-west of the deck, clear of a helicopter standing on it
function laPhSunset() { return worldNow().hour > 13 && SKY_STATE.sunDir.y > -0.03 && SKY_STATE.sunDir.y < 0.3; }
// (for the sunset whenever he is there then, else by day every third visit; not in the rain, not in the dark)
function laPhPadTime() {
      if ((typeof rainShown !== 'undefined' && rainShown > 0.05) || laState().sit?.key?.startsWith('la.penthouse.') || laCalledHome()) return false;
      if (laState().phWish === 'pad') { laState().phWish = null; return skyDarkness() < 0.9; }   // (he was asked to)
      return laPhSunset() || (skyDarkness() < 0.35 && (laState().phRound || 0) % 3 === 2);
    }
// (where he stands)
const LA_PH_PADVIEW = [18.7, 15.6, 11.6];
async function laPhPadVisit(W, ph) {
      const way = ph.padWay(), see = laPhP(ph, ...LA_PH_PADVIEW), late = laPhSunset();
      state.moodEmoji = '🌇'; state.moodTitle = 'Going up to his helipad';
      laShowRoomOf(ph, true);
      await laWalkLocal([...way.slice(1), see], 1.5);
      laShowRoomOf(ph, false);
      laFace(laPhYaw(-1, 0.25));
      state.moodTitle = late ? 'Watching the sun go down from his helipad' : 'Looking over LA from his helipad'; state.speechBubble = late ? 'The highest seat for the sunset, and it is mine.' : 'From up here I can see the whole city.';
      const all = jobMs('la.penthouse.pad', LA_TIME_SCALE);
      for (let i = 0; i < 3 && !laCalledHome(); i++) { await laWait(all / 3); if (!late) laFace(laPhYaw(...[[0.2, 1], [-1, -0.5], [-1, 0.25]][i])); state.speechBubble = ''; }
      state.moodTitle = 'Going down from his helipad';
      laShowRoomOf(ph, true);
      await laWalkLocal(way.slice(1).reverse(), 1.5);
    }
