// Kelo-bot-1 — js/lastationway.js
// LA Station: the way from the hall up to platform 1 (Jeremiah 2026-12-31: "Kelo should be able to access the train platform from inside too").
// Along the east wall a stair 3 m wide with a landing half way, beside it an escalator that stands until he steps on, both to a landing at the platform's
// height; there, and at the gallery's end, sliding glass doors that open for him. What stands still is baked with the hall (tools/blender/la-station/
// insideup.py), what moves comes from way.glb (escalator.py). Numbers: LA_STATION_HALL.up; hall measures as there (x from the glass front, z from its middle).
const LA_ESC = { V: 0.8, UP_S: 1.6, ON_S: 6, STAND: 0.96, OFF: 0.5, SINK: -0.005 };   // (the steps stand 3 mm over the floor's level: lower, the terrazzo lay over the second one; 0.5 m/s, up to it in 1.6 s, runs on 6 s behind him; he stands on the second step from the comb)
const LA_SLIDE = { x: 30.3, go: 1.45, s: 1.1, near: [4.6, 3.4] };                     // (the leaves' line, how far each goes, in how long; how near he is when they open)
let laEscLineAt = null;
// The line of the steps, the same as way.py line(s): s along it from the lower comb -> { z, y }
function laEscLine() {
      if (laEscLineAt) return laEscLineAt;
      const U = LA_STATION_HALL.up, E = U.esc, y0 = 0.3, y1 = 9, A = Math.PI / 6, t = E.bend * Math.tan(A / 2), arc = E.bend * A, fl = E.flat - t, len = 2 * fl + 2 * arc + (y1 - y0) / Math.sin(A) - 2 * t, comb = U.head + 2 * E.flat + (y1 - y0) / Math.tan(A);
      const at = s => {
        if (s > len / 2) { const q = at(len - s); return { z: U.head + comb - q.z, y: y1 + y0 - q.y }; }
        if (s <= fl) return { z: comb - s, y: y0 };
        if (s <= fl + arc) { const a = (s - fl) / E.bend; return { z: comb - fl - E.bend * Math.sin(a), y: y0 + E.bend * (1 - Math.cos(a)) }; }
        const q = s - fl - arc; return { z: comb - fl - E.bend * Math.sin(A) - q * Math.cos(A), y: y0 + E.bend * (1 - Math.cos(A)) + q * Math.sin(A) };
      };
      return laEscLineAt = { at, len, comb };
    }
// The stair from its foot to its head: a point on every tread, the half-way landing, w: how deep each is
function laStationUpSteps() {
      const U = LA_STATION_HALL.up, r = 8.7 / U.risers, x = (U.x0 + U.x1) / 2, out = []; let z = U.foot;
      for (let i = 1; i < U.risers; i++) { const w = i === U.n1 ? U.rest : U.tread; out.push({ x, z: z - w / 2, y: 0.3 + i * r, w }); z -= w; }
      return out;
    }
// How far the steps have gone t seconds after he stepped on
function laEscGone(t) { const E = LA_ESC, a = E.V / E.UP_S; return t < E.UP_S ? a * t * t / 2 : E.V * (t - E.UP_S / 2); }

function laStationWay(W, g, parts, at) {
      const H = LA_STATION_HALL, U = H.up, N = laEscLine(), O = LA_ORIGIN, M = laStationMaterials(W), X = at.x0 + U.esc.x, m4 = new THREE.Matrix4(), mid = new THREE.Vector3(X, 5, at.cz + 2);
      // (what moves stands in the hall's own light too; keepLook: the plain steel's joints of the game lay as a dark groove down the middle of every step)
      const own = o => { const m = new THREE.MeshStandardMaterial(o); m.onBeforeCompile = laStationRoomLit; m.customProgramCacheKey = () => 'la-st-room'; Object.assign(m.userData, { finish: 'painted', keepLook: true, laNoShare: true, lookWear: true, lookWeather: 'none (indoors)' }); return m; };
      const make = (part, colours, mat, n) => {
        const L = parts.filter(q => q.part === part && colours[q.mat]), len = L.reduce((t, q) => t + q.P.length, 0); if (!len) return null;
        const P = new Float32Array(len), Q = new Float32Array(len), C = new Float32Array(len), UV = new Float32Array(len / 3 * 2), c = new THREE.Color(); let k = 0;
        for (const q of L) { P.set(q.P, k); Q.set(q.N, k); if (q.own) UV.set(q.own, k / 3 * 2); c.setHex(colours[q.mat]); for (let i = k; i < k + q.P.length; i += 3) c.toArray(C, i); k += q.P.length; }
        const geo = new THREE.BufferGeometry(); for (const [name, a, z] of [['position', P, 3], ['normal', Q, 3], ['color', C, 3], ['uv', UV, 2]]) geo.setAttribute(name, new THREE.BufferAttribute(a, z));
        const o = n ? new THREE.InstancedMesh(geo, mat, n) : new THREE.Mesh(geo, mat); o.name = 'la-st-way-' + part; o.receiveShadow = true; o.castShadow = false; Object.assign(o.userData, { laKeep: true, castLocked: true });
        if (n) { o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.boundingSphere = new THREE.Sphere(mid, 30); } W.group.add(o); return o;
      };
      const n = Math.ceil(N.len / U.esc.step) + 2, steps = make('step', { grey: 0x6f7072, yellow: 0xe8b51f }, own({ color: 0xffffff, roughness: 0.5, metalness: 0.25, vertexColors: true }), n);
      // the hand belts: black rubber, a small mark every metre that runs along with the steps
      const c = document.createElement('canvas'); c.width = 128; c.height = 16; const x = c.getContext('2d'); x.fillStyle = '#17171a'; x.fillRect(0, 0, 128, 16); x.fillStyle = '#26262a'; for (let i = 0; i < 128; i += 9) x.fillRect(i, 0, 3, 16); x.fillStyle = '#b9a272'; x.fillRect(60, 8, 7, 3);
      const run = new THREE.CanvasTexture(c); run.wrapS = run.wrapT = THREE.RepeatWrapping; run.colorSpace = THREE.SRGBColorSpace; run.anisotropy = 4;
      const belt = make('belt', { belt: 0xffffff }, own({ map: run, roughness: 0.55, metalness: 0 })); if (belt) belt.position.set(at.x0, 0, at.cz);
      const leaves = [make('slide', { bronze: 0x7a6040 }, own({ color: 0xffffff, roughness: 0.42, metalness: 0.45, vertexColors: true }), 4), make('slide', { balustrade: 0xffffff }, M.balustrade, 4)].filter(Boolean);
      if (steps) steps.userData.solidPass = 'the escalator\'s steps: he stands on them and they carry him; its sides are solid';
      leaves.forEach(o => { o.userData.solidDoor = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(at.x0 + LA_SLIDE.x, 11, at.cz - 15.8), 12); });
      const E = W.stationEsc = { s: 0, v: 0, on: 0, riding: false }, doors = W.stationDoors = [U.door.z, -H.len / 2 + (H.upperDoor.z0 + H.upperDoor.z1) / 2].map(z => ({ z, open: 0 }));
      let was = NaN;
      E.draw = () => {
        if (E.s === was) return; was = E.s; const d = U.esc.step, f = ((E.s % d) + d) % d;
        if (steps) { for (let i = 0; i < n; i++) { const p = N.at((i - 0.5) * d + f); steps.setMatrixAt(i, m4.makeTranslation(X, p.y - LA_ESC.SINK, at.cz + p.z)); } steps.instanceMatrix.needsUpdate = true; }
        run.offset.x = -((E.s / LA_U) % 1);
      };
      const place = () => { const w = U.door.w / 4; doors.forEach((q, i) => [-1, 1].forEach((s, k) => leaves.forEach(o => { m4.makeRotationY(s > 0 ? Math.PI : 0).setPosition(at.x0 + LA_SLIDE.x, LA_PLATFORM_Y, at.cz + q.z + s * (w + LA_SLIDE.go * q.open)); o.setMatrixAt(i * 2 + k, m4); }))); leaves.forEach(o => { o.instanceMatrix.needsUpdate = true; }); };
      E.draw(); place();
      W.ticks.push((t, dt) => {
        const h = Math.min(0.1, dt || 1 / 60), p = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos; let moved = false;
        for (const q of doors) {
          const near = p && Math.abs(p.y - LA_PLATFORM_Y) < 1.5 && Math.abs(p.x - O.x - at.x0 - LA_SLIDE.x) < LA_SLIDE.near[0] && Math.abs(p.z - O.z - at.cz - q.z) < LA_SLIDE.near[1], o = Math.max(0, Math.min(1, q.open + (near ? h : -h) / LA_SLIDE.s));
          if (o !== q.open) { q.open = o; moved = true; }
        }
        if (moved) place();
        if (E.riding || !E.v) return;
        // (behind him it runs on a little, then slows and stands with a step square at the comb, as it began)
        E.on -= h; const a = LA_ESC.V / LA_ESC.UP_S, d = U.esc.step;
        if (E.on > 0) E.s += E.v * h;
        else { if (E.end === undefined) E.end = Math.ceil((E.s + E.v * E.v / (2 * a)) / d) * d; const left = E.end - E.s; E.v = Math.min(E.v, Math.max(0.03, Math.sqrt(2 * a * left))); E.s = Math.min(E.end, E.s + E.v * h); if (E.end - E.s < 1e-4) { E.s = 0; E.v = 0; E.end = undefined; } }
        E.draw();
      });
    }
// He stands on it at its foot (laWalk brought him there: the point marked ride): it starts, carries him up, and he is told to walk on before the upper comb
async function laEscRide() {
      const W = laWorld, E = W && W.stationEsc, at = laHallAt(), N = laEscLine(), O = LA_ORIGIN; if (!E) return;
      for (let i = 0; E.v && !E.riding && i < 200 && !laTrip.abort; i++) await laWait(100);   // (still running out behind somebody)
      const all = N.len - LA_ESC.OFF - LA_ESC.STAND, ms = ((all - LA_ESC.V * LA_ESC.UP_S / 2) / LA_ESC.V + LA_ESC.UP_S) * 1000, s0 = E.s; E.riding = true; E.end = undefined;
      try {
        await tripRide(ms, (e, t) => {
          const d = Math.min(all, laEscGone(t * ms / 1000)), p = N.at(LA_ESC.STAND + d); E.s = s0 + d; E.v = LA_ESC.V;
          if (indoorTrip.pos) Object.assign(indoorTrip.pos, { x: at.x0 + LA_STATION_HALL.up.esc.x + O.x, y: p.y - LA_ESC.SINK, z: at.cz + p.z + O.z }); E.draw();
        });
      } finally { E.riding = false; E.on = LA_ESC.ON_S; }
    }
// One of several ways, best first ([{ pts, speed }]): the one that is shut he goes back along, to where they part, and takes the next (js/findaway.js wayTry)
async function laStationWays(ways) {
      let last = null, i = -1; const plain = q => ({ x: q.x, y: q.y, z: q.z }), same = (a, b) => a && b && !a.ride === !b.ride && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.01;
      return wayTry(ways, async w => {
        let pts = w.pts;
        if (last) {   // (c: as far as the way he stands on and this one are the same; he is at about its point i)
          const L = last, r = L.findIndex(q => q.ride); let c = 0; while (same(L[c], w.pts[c])) c++;
          if (i >= c) await laWalk((r >= c && i > r ? [...L.slice(r + 1, i + 1).reverse(), ...laWorld.station.stairDown, ...L.slice(Math.max(0, c - 1), r - 1).reverse()] : L.slice(Math.max(0, c - 1), i + 1).reverse()).map(plain));
          pts = w.pts.slice(Math.min(i + 1, c));
        }
        try { await laWalk(pts, w.speed); return w; } catch (e) {
          if (e && e.solid) {
            const p = indoorTrip.pos; let best = Infinity; last = w.pts;
            last.forEach((q, k) => { const d = Math.hypot(q.x - p.x, (q.y - p.y) * 2, q.z - p.z); if (d < best) { best = d; i = k; } });
          }
          throw e;
        }
      });
    }
