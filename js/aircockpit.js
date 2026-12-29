// Kelo-bot-1 — js/aircockpit.js
// Loaded after flight.js. The aircraft cabs (js/cabs.js CAB_SPECS.plane / .helicopter / .balloon) made real:
//   - A glass flight display on the airplane's and the helicopter's panel (one CanvasTexture, redrawn while he
//     flies): attitude (sky/ground ball that pitches and banks with the aircraft), airspeed tape, altitude tape,
//     heading tape, vertical speed, fuel and rpm. Values come from the flight itself, not from anything drawn.
//   - The stick follows the aircraft: the airplane's bank and pitch, the helicopter's cyclic (leaning into its
//     turns and forward with its speed); his right hand stays on it. The airplane's throttle sits on his left.
//   - The balloon basket gets an instrument box: altimeter, vario and envelope temperature (warms while the
//     burner roars, cools while it idles).
//   - A walk-around before every flight: he walks round the aircraft, stopping at four points with the check a
//     pilot makes there (fuel, oil, controls, prop/rotor, tyres/skids; balloon: envelope, burner, tanks, ropes).
// Built only with the cab (when he rides or the camera is near); nothing here changes routes or collisions.

// --- The airplane's throttle on his left (the stick takes his right hand) -------------------------------
if (typeof CAB_CTRL !== 'undefined' && CAB_CTRL.throttle && !CAB_CTRL.throttleL) {
  CAB_CTRL.throttleL = { ...CAB_CTRL.throttle, side: 'l' };
  if (CAB_SPECS.plane) CAB_SPECS.plane = { ...CAB_SPECS.plane, ctrls: ['throttleL'], dials: ['rpm'] };
  if (CAB_SPECS.helicopter) CAB_SPECS.helicopter = { ...CAB_SPECS.helicopter, dials: ['rpm'] };
  // (the balloon's basket gets a small screen of its own: the instrument box)
  if (CAB_SPECS.balloon) CAB_SPECS.balloon = { ...CAB_SPECS.balloon, screen: 'balloon' };
}

// --- What the instruments read ---------------------------------------------------------------------------
// Per vehicle: the last heading, speed and height, to work out turn rate, acceleration and climb
const airInstr = new Map();
function airReadings(m, v) {
      const u = m.userData, now = performance.now() / 1000, f = u.flight;
      let st = airInstr.get(v.id);
      if (!st) airInstr.set(v.id, st = { t: now, hdg: state.botRotY || 0, spd: 0, alt: u.alt || 0, vsi: 0, bank: 0, pitch: 0, envT: 60 });
      const dt = Math.max(1e-3, now - st.t);
      // speed over the ground (units/s): the airplane's planned speed, else his own motion
      let spd = 0;
      if (f && f.plan && typeof planeSpeedAt === 'function') spd = planeSpeedAt(f.plan, f.s);
      else if (typeof drvMotion !== 'undefined' && drvMotion.id === state.riding) spd = Math.hypot(drvMotion.vx, drvMotion.vz);
      const hdg = state.botRotY || 0, turn = Math.atan2(Math.sin(hdg - st.hdg), Math.cos(hdg - st.hdg)) / dt;
      const alt = u.alt || 0, k = Math.min(1, dt * 3);
      st.vsi += ((alt - st.alt) / dt - st.vsi) * k;
      if (f) { st.bank = f.shownBank ?? f.bank ?? 0; st.pitch = f.shownPitch ?? f.pitch ?? 0; }
      else {
        // a helicopter leans into its turns and noses down to speed up
        st.bank += (Math.max(-0.4, Math.min(0.4, -turn * spd * 0.06)) - st.bank) * k;
        st.pitch += (Math.max(-0.25, Math.min(0.2, -(spd - st.spd) / dt * 0.05 - spd * 0.01)) - st.pitch) * k;
      }
      // the balloon's envelope warms with the burner roaring and cools while it idles
      if (u.flame) { const roar = u.flame.scale.y; st.envT += ((roar > 1.6 ? 110 : roar > 0.9 ? 95 : 70) - st.envT) * Math.min(1, dt * 0.25); }
      Object.assign(st, { t: now, hdg, spd, alt });
      const kmh = spd / 1.6 * 3.6;
      // heading: 0 = north (-z), 90 = east (+x)
      const deg = ((180 - hdg * 180 / Math.PI) % 360 + 360) % 360;
      return { pitch: st.pitch, bank: st.bank, kmh, altM: alt / 1.6, hdg: deg, vsi: st.vsi / 1.6, fuel: Number(v.fuel) || 0, envT: st.envT, turn };
    }

// The stick (js/cabs.js asks for it when there is no road steering): lat -1..1 left/right, lon -1..1 back/forward
function cabAirStick(m, v) {
      const r = airInstr.get(v.id);
      if (!r) return null;
      return { lat: Math.max(-1, Math.min(1, -r.bank * 2.2)), lon: Math.max(-1, Math.min(1, -r.pitch * 3)) };
    }

// --- The glass flight display ------------------------------------------------------------------------------
function airPfdDraw(g, W, H, d) {
      g.save();
      g.fillStyle = '#05070b'; g.fillRect(0, 0, W, H);
      // attitude: sky and ground, rolled by the bank and shifted by the pitch
      const cx = W * 0.5, cy = H * 0.47, R = H * 0.42, pxPerRad = R * 2.2;
      g.save();
      g.beginPath(); g.rect(W * 0.2, H * 0.08, W * 0.6, H * 0.78); g.clip();
      g.translate(cx, cy); g.rotate(-d.bank); g.translate(0, d.pitch * pxPerRad);
      g.fillStyle = '#2f78c4'; g.fillRect(-W, -H * 2, W * 2, H * 2);
      g.fillStyle = '#8a5a2b'; g.fillRect(-W, 0, W * 2, H * 2);
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-W, 0); g.lineTo(W, 0); g.stroke();
      g.lineWidth = 1.5; g.font = `${Math.round(H * 0.045)}px sans-serif`; g.fillStyle = '#fff'; g.textAlign = 'left';
      for (const p of [-20, -10, 10, 20]) { const y = -p * Math.PI / 180 * pxPerRad, w = W * (p % 20 ? 0.06 : 0.1); g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); g.fillText(String(Math.abs(p)), w + 4, y + 5); }
      g.restore();
      // the aircraft symbol
      g.strokeStyle = '#facc15'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - W * 0.14, cy); g.lineTo(cx - W * 0.04, cy); g.lineTo(cx, cy + H * 0.03); g.lineTo(cx + W * 0.04, cy); g.lineTo(cx + W * 0.14, cy); g.stroke();
      // tapes: airspeed (left) and altitude (right)
      const tape = (x, w, val, step, unit, color) => {
        g.fillStyle = 'rgba(20,24,32,0.85)'; g.fillRect(x, H * 0.08, w, H * 0.78);
        g.fillStyle = '#cbd5e1'; g.font = `${Math.round(H * 0.045)}px sans-serif`; g.textAlign = 'center';
        const px = H * 0.78 / (step * 6);
        for (let n = Math.floor((val - step * 3) / step) * step; n <= val + step * 3; n += step) { const y = cy - (n - val) * px; if (y > H * 0.1 && y < H * 0.84) g.fillText(String(Math.round(n)), x + w / 2, y + 5); }
        g.fillStyle = '#000'; g.fillRect(x, cy - H * 0.05, w, H * 0.1); g.strokeStyle = color; g.lineWidth = 2; g.strokeRect(x, cy - H * 0.05, w, H * 0.1);
        g.fillStyle = color; g.font = `bold ${Math.round(H * 0.06)}px sans-serif`; g.fillText(String(Math.round(val)), x + w / 2, cy + H * 0.022);
        g.fillStyle = '#94a3b8'; g.font = `${Math.round(H * 0.04)}px sans-serif`; g.fillText(unit, x + w / 2, H * 0.06);
      };
      tape(W * 0.02, W * 0.16, d.kmh, 10, 'KM/H', '#4ade80');
      tape(W * 0.82, W * 0.16, d.altM, 5, 'ALT M', '#38bdf8');
      // vertical speed (beside the altitude)
      g.fillStyle = d.vsi >= 0 ? '#4ade80' : '#f97316'; g.font = `bold ${Math.round(H * 0.045)}px sans-serif`; g.textAlign = 'right';
      g.fillText(`${d.vsi >= 0 ? '▲' : '▼'} ${Math.abs(d.vsi).toFixed(1)} m/s`, W * 0.8, H * 0.83);
      // heading tape (bottom)
      g.fillStyle = 'rgba(20,24,32,0.9)'; g.fillRect(W * 0.2, H * 0.87, W * 0.6, H * 0.12);
      g.fillStyle = '#e2e8f0'; g.font = `${Math.round(H * 0.045)}px sans-serif`; g.textAlign = 'center';
      const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
      for (let a = Math.floor((d.hdg - 40) / 10) * 10; a <= d.hdg + 40; a += 10) { const x = W * 0.5 + (a - d.hdg) * W * 0.0072, n = ((a % 360) + 360) % 360; if (x > W * 0.21 && x < W * 0.79) g.fillText(names[n] || (n % 30 ? '·' : String(n / 10)), x, H * 0.95); }
      g.fillStyle = '#facc15'; g.font = `bold ${Math.round(H * 0.05)}px sans-serif`; g.fillText(String(Math.round(d.hdg)).padStart(3, '0') + '°', W * 0.5, H * 0.91);
      // fuel and rpm (bottom corners)
      g.textAlign = 'left'; g.font = `${Math.round(H * 0.042)}px sans-serif`;
      g.fillStyle = d.fuel < 15 ? '#f87171' : '#e2e8f0'; g.fillText(`FUEL ${Math.round(d.fuel)}%`, W * 0.02, H * 0.95);
      g.textAlign = 'right'; g.fillStyle = '#e2e8f0'; g.fillText(`RPM ${Math.round(d.rpm || 0)}`, W * 0.98, H * 0.95);
      g.restore();
    }
function airBalloonDraw(g, W, H, d) {
      g.fillStyle = '#0b0f14'; g.fillRect(0, 0, W, H);
      const row = (y, label, val, color) => { g.fillStyle = '#94a3b8'; g.font = `${Math.round(H * 0.11)}px sans-serif`; g.textAlign = 'left'; g.fillText(label, W * 0.05, y); g.fillStyle = color; g.font = `bold ${Math.round(H * 0.17)}px monospace`; g.textAlign = 'right'; g.fillText(val, W * 0.95, y); };
      row(H * 0.3, 'ALT', `${Math.round(d.altM)} m`, '#38bdf8');
      row(H * 0.6, 'VARIO', `${d.vsi >= 0 ? '+' : ''}${d.vsi.toFixed(1)}`, d.vsi >= 0 ? '#4ade80' : '#f97316');
      row(H * 0.9, 'ENV', `${Math.round(d.envT)}°C`, d.envT > 105 ? '#f87171' : '#fbbf24');
    }
if (typeof cabDrawScreen === 'function') {
  const airBaseScreen = cabDrawScreen;
  cabDrawScreen = function (m, v, cab, vals) {
      const S = cab.screen, kind = S && S.kind;
      if ((kind !== 'air' && kind !== 'balloon') || !vals) return airBaseScreen(m, v, cab, vals);
      const d = { ...airReadings(m, v), rpm: cab.rpm };
      if (kind === 'air') airPfdDraw(S.ctx, S.canvas.width, S.canvas.height, d);
      else airBalloonDraw(S.ctx, S.canvas.width, S.canvas.height, d);
      S.tex.needsUpdate = true;
    };
}
// A sharper canvas for the flight display than the road machines' small screen
if (typeof cabBuild === 'function') {
  const airBaseBuild = cabBuild;
  cabBuild = function (m, v) {
      airBaseBuild(m, v);
      const cab = m.userData.cab, S = cab && cab.screen;
      if (S && S.kind === 'air' && S.canvas.width < 512) { S.canvas.width = 512; S.canvas.height = 320; S.tex.dispose(); S.tex.needsUpdate = true; }
    };
}

// --- The walk-around before a flight ------------------------------------------------------------------------
const AIR_PREFLIGHT = {
  plane: ['Fuel: tanks full, caps on, drained a sample, no water.', 'Oil checked, cowling latched.', 'Ailerons, elevator and rudder move free and the right way.', 'Prop: no nicks. Tyres and brakes good. Clear prop!'],
  helicopter: ['Fuel full, sample clean.', 'Oil and hydraulics in the green.', 'Rotor blades: no nicks, tie-down off.', 'Skids and tail rotor clear. Ready.'],
  balloon: ['Envelope: no tears, the vent line runs free.', 'Burner test: good flame on both valves.', 'Fuel tanks full, hoses tight.', 'Basket ropes and karabiners checked.']
};
const AIR_SAME_OUTING_MS = 60000, airLanded = { id: null, at: 0 };   // (the last one he set down, and when)
async function airPreflight(v) {
      const kind = typeof flyKindOf === 'function' ? flyKindOf(v) : null;
      if (!kind || !AIR_PREFLIGHT[kind]) return;
      const m = vehicleMeshes[v.id];
      const r = kind === 'balloon' ? 2.8 : (typeof flyRadiusOf === 'function' ? flyRadiusOf(v) : 4) + 1.4, a0 = v.rotY || 0;   // (round the basket, under the envelope: at the envelope's width he read its gauges from 11 u off)
      state.moodEmoji = kind === 'balloon' ? '🎈' : kind === 'plane' ? '✈️' : '🚁';
      keloStepAt('Preflight walk-around', kind === 'balloon' ? 'the hot air balloon' : kind === 'plane' ? 'the airplane' : 'the helicopter', v, '', r + 4);
      // (from the corner nearest to him: to the far one first he went out under the wing, along its struts)
      const corner = i => { const a = a0 + Math.PI / 4 + i * Math.PI / 2; return Math.hypot(v.x + Math.cos(a) * r - state.botPos.x, v.z - Math.sin(a) * r - state.botPos.z); };
      const i0 = [0, 1, 2, 3].reduce((b, i) => (corner(i) < corner(b) - 0.05 ? i : b), 0);
      for (let i = 0; i < 4; i++) {
        const a = a0 + Math.PI / 4 + (i0 + i) * Math.PI / 2, spot = { x: v.x + Math.cos(a) * r, z: v.z - Math.sin(a) * r };
        // (round the outside: a spot inside a building or the water is skipped)
        if (typeof openGroundAt === 'function' && typeof flyWet === 'function' && flyWet(spot.x, spot.z)) continue;
        state.targetPos = spot;
        if (typeof renderAllUI === 'function') renderAllUI();
        await waitForArrival(20000);
        // (he turns to it, not in one frame: his hands went 57 to 67 cm)
        { const r0 = state.botRotY || 0, d = Math.atan2(v.x - state.botPos.x, v.z - state.botPos.z) - r0, turn = Math.atan2(Math.sin(d), Math.cos(d)); if (typeof keloTween === 'function') await keloTween(200 + Math.abs(turn) * 300, k => { state.botRotY = r0 + turn * k * k * (3 - 2 * k); }); else state.botRotY = r0 + turn; }
        state.speechBubble = AIR_PREFLIGHT[kind][i];
        if (typeof renderAllUI === 'function') renderAllUI();
        await new Promise(res => setTimeout(res, 1100));
      }
      v.preflightAt = Date.now();
      if (typeof flyNote === 'function') flyNote('preflight', { id: v.id, kind });
      if (m) m.userData.preflightDone = true;
    }
if (typeof driveVehicle === 'function') {
  const airBaseDrive = driveVehicle;
  driveVehicle = async function (v, target, label, opts) {
      const kind = typeof flyKindOf === 'function' ? flyKindOf(v) : null;
      if (!kind || kind === 'plane') return airBaseDrive(v, target, label, opts);
      // (the way home, a moment after he set down on the way out: he looked it over before he left, and gets back in. It was walked round again there, a
      // "Preflight walk-around" of 25 s after a landing)
      if (state.riding !== v.id && !(airLanded.id === v.id && performance.now() - airLanded.at < AIR_SAME_OUTING_MS)) await airPreflight(v);
      const there = await airBaseDrive(v, target, label, opts);
      if (there !== false) { airLanded.id = v.id; airLanded.at = performance.now(); }
      return there;
    };
}
if (typeof flyPlaneCircuit === 'function') {
  const airBaseCircuit = flyPlaneCircuit;
  flyPlaneCircuit = async function (v, start, u) {
      await airPreflight(v);
      return airBaseCircuit(v, start, u);
    };
}
