// Kelo-bot-1 — js/labridge.js
// The glass footbridge over Station Street (C-102, C-104): from a stair and lift tower on the downtown plaza,
// across the street at 5.6 m (5.25 m clear under it), into the station hall on a mezzanine, and down a stair
// (or the lift) to the concourse. Real sizes at LA_U 1.6 units a metre: risers 0.173-0.175 m, treads 0.28 m,
// stairs 1.2 m wide with landings and handrails at 0.9 m, the deck 3.2 m clear between glass walls with
// handrails at 1.07 m; the tower and two steel columns by the hall carry it to the ground, side trusses span
// the 24 m between. He walks it: on his way to the station from the downtown side, and on some arrivals.

// Everything about it in numbers (LA-local units): where its parts are and the way over it, step by step.
// hall: the station hall's bounds { x0, x1, z0, z1 }; floorY: the hall's floor (LA_HALL_Y)
function laBridgePlan(hall, floorY) {
      const U = LA_U, sx = laSheet(1620, 0).x, zb = laSheet(0, 1015).z;
      const walkW = sx - LA_ROAD_HALF - LA_WALK_W;            // the west sidewalk's outer edge
      const y0 = LA_CURB, Yd = 9.0;                            // the plaza; the deck's floor (5.6 m)
      const tread = 0.28 * U, stairW = 1.2 * U;
      const deck = { x0: walkW - 0.4, x1: hall.x0, z0: zb - 2.7, z1: zb + 2.7, y: Yd, depth: 0.6, glassH: 1.1 * U, roofY: Yd + 3.4 };
      // the tower: flight A up southward from the plaza, a landing, flight B up northward to the top landing
      const n = 16, riseA = (Yd - y0) / (2 * n);
      const T = { x0: walkW - 7.6, x1: walkW - 0.4, l1: walkW - 6.4, l2: walkW - 4.2 };
      T.zTop0 = zb - 1.4; T.zTop1 = zb + 1.6;                  // top landing (meets the deck)
      T.zA0 = T.zTop0;                                         // flight A's foot (north, under the top landing)
      T.zA1 = T.zA0 - n * tread;                               // flight A's head (south)
      T.zLand0 = T.zA1 - 2.4; T.zLand1 = T.zA1;                // the half-way landing
      T.ym = y0 + n * riseA;
      T.lift = { x0: T.x1 - 2.8, x1: T.x1, z0: T.zTop0 - 2.9, z1: T.zTop0, y0, y1: Yd };
      // in the hall: a mezzanine along its west wall at deck height, a stair east from it down to the concourse
      const r2 = (Yd - floorY) / 31, z2 = hall.z0 + 9.5;
      const M = { x0: hall.x0 + 0.3, x1: hall.x0 + 6.4, z0: hall.z0 + 0.3, z1: hall.z0 + 12, y: Yd };
      const S2 = { z: z2, xTop: M.x1, n1: 15, n2: 16, rise: r2, land: 3.0 };
      S2.xLand0 = S2.xTop + S2.n1 * tread; S2.xLand1 = S2.xLand0 + S2.land; S2.xFoot = S2.xLand1 + S2.n2 * tread;
      S2.yLand = Yd - S2.n1 * r2;
      const lift2 = { x0: M.x0 + 0.2, x1: M.x0 + 2.8, z0: M.z1, z1: M.z1 + 2.6, y0: floorY, y1: Yd };
      // the way up, from the plaza to the concourse: a point at the foot and head of every flight, each step's
      // tread on the way (so his path follows the steps), the landings, the deck and the mezzanine
      const up = [];
      const P = (x, z, y) => up.push({ x, z, y });
      // (from the sidewalk east of the tower, round its north-east corner and in at the door at the foot of flight A:
      // never through its glass)
      P(T.x1 + 1.2, T.zTop1 + 1.5, y0); P(T.l1, T.zTop1 + 1.5, y0);
      P(T.l1, T.zA0 + 2.2, y0); P(T.l1, T.zA0, y0);
      for (let i = 1; i <= n; i++) P(T.l1, T.zA0 - (i - 0.5) * tread, y0 + i * riseA);
      P(T.l1, T.zLand1 - 1.2, T.ym); P(T.l2, T.zLand1 - 1.2, T.ym);
      for (let i = 1; i <= n; i++) P(T.l2, T.zLand1 + (i - 0.5) * tread, T.ym + i * riseA);
      P(T.l2, zb, Yd); P(deck.x0 + 1.5, zb, Yd); P(deck.x1 - 0.5, zb, Yd); P(M.x0 + 3.0, zb, Yd); P(M.x1 - 0.6, z2, Yd);
      for (let i = 1; i <= S2.n1; i++) P(S2.xTop + (i - 0.5) * tread, z2, Yd - i * r2);
      P(S2.xLand0 + 1.5, z2, S2.yLand);
      for (let i = 1; i <= S2.n2; i++) P(S2.xLand1 + (i - 0.5) * tread, z2, S2.yLand - i * r2);
      P(S2.xFoot + 1.5, z2, floorY);
      P(S2.xFoot + 0.9, z2 + stairW / 2 + 1.2, floorY);   // (and to the side of it: his next way, to the hall's doors, cut over the bottom step's corner)
      return { sx, zb, y0, Yd, tread, stairW, riseA, deck, T, M, S2, lift2, up, base: up[0], foot: up[up.length - 1], clearUnder: Yd - deck.depth };
    }

function laBuildStationBridge(W) {
      if (!W.station || !W.station.hall) return;
      const M = laMaterials(), g = new THREE.Group(), F = W.floors, hall = W.station.hall, PY = LA_HALL_Y;
      g.name = 'la-station-bridge';
      const B = laBridgePlan(hall, PY), { T, deck: D, S2, Yd, tread, stairW } = B;
      const steel = M.steel, glass = typeof laStationMaterials === 'function' ? laStationMaterials(W).clear : M.glass, conc = laFloor('concrete', { size: null, color: 0xb4afa4 }), tile = laFloor('porcelain', { color: 0xc6c1b7 }, B.deck.x0, B.deck.z0 + 0.1), mezz = laFloor('marble', {}, B.M.x0, B.M.z0);
      const floor = (w, d, x, y, z) => laBox(F, w, 0.1, d, M.proxy, x, y - 0.05, z, { shadow: false });
      const step = (x, z, y, wx, wz) => { laBox(g, wx, 0.08, wz, conc, x, y - 0.04, z); floor(wx, wz, x, y, z); };
      // --- the tower: columns at its corners to the ground, its flights, landings, handrails, glass sides ---
      [[T.x0, T.zLand0], [T.x0, T.zTop1], [T.x1, T.zLand0], [T.x1, T.zTop1]].forEach(([x, z]) => laBox(g, 0.4, B.Yd + 3.4, 0.4, steel, x, (B.Yd + 3.4) / 2, z));
      laBox(g, T.x1 - T.x0 + 0.4, 0.3, T.zTop1 - T.zLand0 + 0.4, M.canopy, (T.x0 + T.x1) / 2, B.Yd + 3.55, (T.zLand0 + T.zTop1) / 2);
      // flight A (up southward) and flight B (up northward): a tread and riser for each step, stringers under
      for (let i = 1; i <= 16; i++) {
        const za = T.zA0 - (i - 0.5) * tread, ya = B.y0 + i * B.riseA;
        step(T.l1, za, ya, stairW, tread);
        laBox(g, stairW, B.riseA, 0.04, conc, T.l1, ya - B.riseA / 2, za + tread / 2);
        const zb2 = T.zLand1 + (i - 0.5) * tread, yb = T.ym + i * B.riseA;
        step(T.l2, zb2, yb, stairW, tread);
        laBox(g, stairW, B.riseA, 0.04, conc, T.l2, yb - B.riseA / 2, zb2 - tread / 2);
      }
      // (each flight from its foot (zf, yf) to its head (zh, yh); rotation.x takes a box's +z end down)
      [[T.l1, T.zA0, B.y0, T.zA1, T.ym], [T.l2, T.zLand1, T.ym, T.zLand1 + 16 * tread, B.Yd]].forEach(([x, zf, yf, zh, yh]) => {
        const za = (zf + zh) / 2, l = Math.hypot(zh - zf, yh - yf), pitch = Math.atan2(yh - yf, Math.abs(zh - zf)) * (zh < zf ? 1 : -1), ya = yf, yb = yh, zz = za;
        [-1, 1].forEach(sd => {
          laBox(g, 0.12, 0.45, l, steel, x + sd * (stairW / 2 + 0.06), (ya + yb) / 2 - 0.2, za, { rx: pitch });           // stringer
          laBox(g, 0.06, 0.06, l, steel, x + sd * (stairW / 2 + 0.06), (ya + yb) / 2 + 1.44, za, { rx: pitch, shadow: false });  // handrail 0.9 m
        });
      });
      // the half-way landing and the top landing (to the deck), each on its slab
      laBox(g, T.l2 - T.l1 + stairW, 0.3, T.zLand1 - T.zLand0, conc, (T.l1 + T.l2) / 2, T.ym - 0.15, (T.zLand0 + T.zLand1) / 2);
      floor(T.l2 - T.l1 + stairW, T.zLand1 - T.zLand0, (T.l1 + T.l2) / 2, T.ym, (T.zLand0 + T.zLand1) / 2);
      laBox(g, T.x1 - T.x0, 0.4, T.zTop1 - T.zTop0, conc, (T.x0 + T.x1) / 2, B.Yd - 0.2, (T.zTop0 + T.zTop1) / 2);
      floor(T.x1 - T.x0, T.zTop1 - T.zTop0, (T.x0 + T.x1) / 2, B.Yd, (T.zTop0 + T.zTop1) / 2);
      // glass round the tower's sides, a door-height opening at the foot of flight A, and the east side open where the
      // deck joins the top landing (glass below the deck's beam only)
      const gh = B.Yd + 3.2, pane = (x, z0, z1, y0, y1) => { if (z1 - z0 > 0.05 && y1 - y0 > 0.05) laBox(g, 0.06, y1 - y0, z1 - z0, glass, x, (y0 + y1) / 2, (z0 + z1) / 2, { shadow: false }); };
      pane(T.x0 - 0.05, T.zLand0, T.zTop1, 0, gh);
      const dz0 = Math.max(T.zLand0, D.z0), dz1 = Math.min(T.zTop1, D.z1);
      pane(T.x1 + 0.05, T.zLand0, dz0, 0, gh); pane(T.x1 + 0.05, dz1, T.zTop1, 0, gh); pane(T.x1 + 0.05, dz0, dz1, 0, B.Yd - D.depth - 0.05);
      laBox(g, T.x1 - T.x0, B.Yd + 3.2, 0.06, glass, (T.x0 + T.x1) / 2, (B.Yd + 3.2) / 2, T.zLand0 - 0.05, { shadow: false });
      laBox(g, T.x1 - T.x0 - 2.0, B.Yd + 3.2 - 3.6, 0.06, glass, (T.x0 + T.x1) / 2 + 1.0, 3.6 + (B.Yd + 3.2 - 3.6) / 2, T.zTop1 + 0.05, { shadow: false });
      // the lift: a glass shaft beside the top landing, its cab at the bottom, doors at the plaza and the deck
      const L = T.lift;
      laBox(g, L.x1 - L.x0, L.y1 + 3.2, 0.08, glass, (L.x0 + L.x1) / 2, (L.y1 + 3.2) / 2, L.z0, { shadow: false });
      [L.x0, L.x1].forEach(x => laBox(g, 0.08, L.y1 + 3.2, L.z1 - L.z0, glass, x, (L.y1 + 3.2) / 2, (L.z0 + L.z1) / 2, { shadow: false }));
      laBox(g, L.x1 - L.x0 - 0.3, 3.7, L.z1 - L.z0 - 0.3, tile, (L.x0 + L.x1) / 2, B.y0 + 1.85, (L.z0 + L.z1) / 2);
      [B.y0, L.y1].forEach(y => laBox(g, 1.44, 3.36, 0.06, steel, (L.x0 + L.x1) / 2, y + 1.68, L.z1 + 0.02, { shadow: false }));   // doors 0.9 x 2.1 m
      // --- the deck: its floor beam, floor, glass walls with handrails, roof, side trusses ---
      const dl = D.x1 - D.x0, dcx = (D.x0 + D.x1) / 2, dcz = (D.z0 + D.z1) / 2, dw = D.z1 - D.z0;
      laBox(g, dl, D.depth, dw, steel, dcx, Yd - D.depth / 2 - 0.05, dcz);
      laBox(g, dl, 0.1, dw - 0.2, tile, dcx, Yd - 0.05, dcz);
      floor(dl, dw - 0.2, dcx, Yd, dcz);
      [D.z0, D.z1].forEach(z => {
        laBox(g, dl, D.roofY - Yd, 0.06, glass, dcx, (Yd + D.roofY) / 2, z, { shadow: false });
        laBox(g, dl, 0.08, 0.1, steel, dcx, Yd + 1.71, z + (z < dcz ? 0.12 : -0.12), { shadow: false });          // handrail 1.07 m
        laBox(g, dl, 0.25, 0.25, steel, dcx, D.roofY, z);                                                          // top chord
        for (let x = D.x0; x <= D.x1 + 0.01; x += 3.2) {
          laBox(g, 0.16, D.roofY - Yd + 0.6, 0.16, steel, Math.min(x, D.x1), (Yd - 0.6 + D.roofY) / 2, z);         // post
          if (x + 3.2 <= D.x1 + 0.01) laBox(g, Math.hypot(3.2, D.roofY - Yd), 0.12, 0.12, steel, x + 1.6, (Yd + D.roofY) / 2, z, { rz: Math.atan2(D.roofY - Yd, 3.2) * (Math.round(x / 3.2) % 2 ? 1 : -1), shadow: false });
        }
      });
      laBox(g, dl, 0.2, dw + 0.6, M.canopy, dcx, D.roofY + 0.2, dcz);
      // two steel columns by the hall, to the ground (the tower carries the west end)
      [D.z0 + 0.4, D.z1 - 0.4].forEach(z => laBox(g, 0.6, Yd, 0.6, steel, D.x1 - 0.8, Yd / 2, z));
      // --- in the hall: the mezzanine on four columns, its railing, the stair down, the lift ---
      // (with the hall's model it is baked with the room, tools/blender/la-station/mezz.py: only what he walks on is laid here. That one has no second lift: the station's own runs, js/lastation.js)
      const Mz = B.M, own = !W.stationIn;
      if (own) laBox(g, Mz.x1 - Mz.x0, 0.4, Mz.z1 - Mz.z0, mezz, (Mz.x0 + Mz.x1) / 2, Yd - 0.2, (Mz.z0 + Mz.z1) / 2);
      floor(Mz.x1 - Mz.x0, Mz.z1 - Mz.z0, (Mz.x0 + Mz.x1) / 2, Yd, (Mz.z0 + Mz.z1) / 2);
      if (own) [[Mz.x0 + 0.4, Mz.z0 + 0.4], [Mz.x1 - 0.4, Mz.z0 + 0.4], [Mz.x0 + 0.4, Mz.z1 - 0.4], [Mz.x1 - 0.4, Mz.z1 - 0.4]].forEach(([x, z]) => laBox(g, 0.4, Yd - PY, 0.4, steel, x, (Yd + PY) / 2, z));
      // railing round its open edges (east, but the stair's top, and south), 1.07 m
      const rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.1 || !own) return; laBox(g, Math.abs(x1 - x0) || 0.06, 1.71, Math.abs(z1 - z0) || 0.06, glass, (x0 + x1) / 2, Yd + 0.855, (z0 + z1) / 2, { shadow: false }); laBox(g, Math.abs(x1 - x0) || 0.08, 0.08, Math.abs(z1 - z0) || 0.08, steel, (x0 + x1) / 2, Yd + 1.71, (z0 + z1) / 2, { shadow: false }); };
      // (its north part is open to the gallery that goes on to the platform: js/lastation.js)
      rail(Mz.x1, hall.z0 + 8.3, Mz.x1, S2.z - stairW / 2); rail(Mz.x1, S2.z + stairW / 2, Mz.x1, Mz.z1); rail(Mz.x0 + 2.9, Mz.z1, Mz.x1, Mz.z1);
      for (let i = 1; i <= S2.n1 + S2.n2; i++) {
        const top = i <= S2.n1, x = top ? S2.xTop + (i - 0.5) * tread : S2.xLand1 + (i - S2.n1 - 0.5) * tread, y = top ? Yd - i * S2.rise : S2.yLand - (i - S2.n1) * S2.rise;
        if (!own) { floor(tread, stairW, x, y, S2.z); continue; }
        step(x, S2.z, y, tread, stairW);
        laBox(g, 0.04, S2.rise, stairW, conc, x - tread / 2, y + S2.rise / 2, S2.z);
      }
      if (own) laBox(g, S2.land, 0.3, stairW, conc, (S2.xLand0 + S2.xLand1) / 2, S2.yLand - 0.15, S2.z); floor(S2.land, stairW, (S2.xLand0 + S2.xLand1) / 2, S2.yLand, S2.z);
      if (own) laBox(g, 0.3, S2.yLand - PY, 0.3, steel, (S2.xLand0 + S2.xLand1) / 2, (S2.yLand + PY) / 2, S2.z);
      if (own) [[S2.xTop, S2.xLand0, Yd, S2.yLand], [S2.xLand1, S2.xFoot, S2.yLand, PY]].forEach(([xa, xb, ya, yb]) => {
        const l = Math.hypot(xb - xa, ya - yb), pitch = -Math.atan2(ya - yb, xb - xa);
        [-1, 1].forEach(sd => {
          laBox(g, l, 0.45, 0.12, steel, (xa + xb) / 2, (ya + yb) / 2 - 0.2, S2.z + sd * (stairW / 2 + 0.06), { rz: pitch });
          laBox(g, l, 0.06, 0.06, steel, (xa + xb) / 2, (ya + yb) / 2 + 1.44, S2.z + sd * (stairW / 2 + 0.06), { rz: pitch, shadow: false });
        });
      });
      const L2 = B.lift2;
      if (own) {
      [L2.z0, L2.z1].forEach(z => laBox(g, L2.x1 - L2.x0, Yd + 3.0 - PY, 0.08, glass, (L2.x0 + L2.x1) / 2, (Yd + 3.0 + PY) / 2, z, { shadow: false }));
      [L2.x0, L2.x1].forEach(x => laBox(g, 0.08, Yd + 3.0 - PY, L2.z1 - L2.z0, glass, x, (Yd + 3.0 + PY) / 2, (L2.z0 + L2.z1) / 2, { shadow: false }));
      laBox(g, L2.x1 - L2.x0 - 0.3, 3.7, L2.z1 - L2.z0 - 0.3, tile, (L2.x0 + L2.x1) / 2, PY + 1.85, (L2.z0 + L2.z1) / 2);
      }
      const sgn = laSignPlane('STATION ↔ DOWNTOWN', 3.6, 0.5, { bg: '#1e3a5f' }); laSignBack(sgn, true); sgn.position.set(T.x1 + 0.1, 3.2, B.zb); sgn.rotation.y = Math.PI / 2; g.add(sgn);
      laMergeStatic(g);
      W.group.add(g);
      const down = B.up.slice().reverse();
      W.stationBridge = { plan: B, up: B.up, down, across: down.slice(down.findIndex(p => p.y === Yd)) };   // (across: from the mezzanine, for him who comes off the train up there)
      laPlace(W, 'stationBridge', 'the station footbridge', { x: B.base.x, z: B.base.z, y: B.y0 });
    }
LA_BUILDERS.push(function laStationBridge(W) { laBuildStationBridge(W); });
