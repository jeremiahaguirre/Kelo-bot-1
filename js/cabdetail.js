// Kelo-bot-1 — js/cabdetail.js
// Loaded after cabs.js and grading.js. A real operator's cab for the four heavy machines (dozer, grader,
// excavator, dump truck), added to the working cab js/cabs.js builds when he rides:
//   - a dashboard with an instrument cluster under a visor, round air vents, a switch panel (lights, beacon,
//     wipers, hazard, park brake, A/C) and a row of warning lamps that light from the machine's state;
//   - a colour display (512 x 320) with machine pages that update live: engine rpm and coolant arcs, fuel and
//     DEF, gear and speed, and the work page (grader: moldboard plan and cut/fill bar; excavator: boom, stick
//     and bucket side view with the tip height and swing; dozer: blade height and tilt; truck: box angle, load
//     and a rear-camera guide);
//   - joysticks with contoured grips, coloured buttons and ribbed rubber boots, lever boots, three pedals
//     with rubber pads (decelerator/inching, brake, accelerator), a steering column shroud with the indicator
//     and wiper stalks, armrests and an orange lap belt, a keypad on the right console;
//   - the cab itself: door handle and pull strap, fire extinguisher, coat hook, speakers, dome light, sun
//     visor; the glass is tinted and dusty (js/heavykit.js hvGlassDirt);
//   - the driver's-side mirror shows the world behind (a small render target updated a few times a second
//     while he looks through his eyes; Medium/High only, a plain mirror finish on Low).
// Static parts are merged per material (hvParts), so the detail costs about ten draw calls, only while the
// cab exists (it is built when he rides or the camera comes near, js/cabs.js).

const CABD_KINDS = new Set(['dozer', 'grader', 'excavator', 'truck', 'helicopter', 'snowmobile', 'boat']);
function cabdKind(v) {
      if (v && v.kind === 'air') {
        const n = String(v.name || '');
        if (/balloon|glider/i.test(n)) return null;
        return 'helicopter';
      }
      return v ? v.kind : null;
    }
// Each cab's inside in seat-relative units (x forward, y up from his seat point, z to his right):
// back/front glass, left (door) / right wall, floor, roof; and the outside driver's mirror in machine units.
const CABD_BOX = {
  dozer: { x0: -0.99, x1: 1.0, zl: -1.1, zr: 1.1, fl: -0.47, rf: 1.75, wheel: false, mirror: { p: [-0.05, 4.05, -1.38], w: 0.22, h: 0.34, add: true } },
  grader: { x0: -1.28, x1: 1.66, zl: -1.22, zr: 1.22, fl: -0.5, rf: 2.07, wheel: true, mirror: { p: [0.676, 4.24, -1.568], w: 0.256, h: 0.416 } },
  excavator: { x0: -0.83, x1: 1.48, zl: -0.76, zr: 0.76, fl: -0.47, rf: 1.94, wheel: false, mirror: { p: [1.59, 3.456, -1.984], w: 0.224, h: 0.352 } },
  truck: { x0: -0.58, x1: 1.74, zl: -1.02, zr: 2.62, fl: -0.5, rf: 1.8, wheel: true, mirror: { p: [3.478, 3.6, -2.368], w: 0.288, h: 0.608 } },
  helicopter: { open: true, x0: -0.6, x1: 1.1, zl: -0.6, zr: 0.6, fl: -0.45, rf: 1.5, wheel: false },
  snowmobile: { open: true, x0: -0.4, x1: 0.9, zl: -0.4, zr: 0.4, fl: -0.35, rf: 1.2, wheel: false },
  boat: { open: true, x0: -0.5, x1: 1.1, zl: -0.6, zr: 0.6, fl: -0.3, rf: 1.4, wheel: true }
};
const CABD_MODEL = { dozer: 'KELO KD5', grader: 'KELO KG140', excavator: 'KELO KX308', truck: 'KELO KT12' };

// --- Canvas panels: the switch panel with its warning lamps ----------------------------------------------
const CABD_LAMPS = [['PARK', '#ef4444'], ['ENG', '#f59e0b'], ['TEMP', '#ef4444'], ['FUEL', '#f59e0b'], ['BATT', '#ef4444'], ['BEAC', '#f59e0b'], ['LAMP', '#22c55e'], ['BELT', '#ef4444']];
const CABD_SWITCHES = ['LIGHTS', 'BEACON', 'WIPER', 'HAZARD', 'P BRAKE', 'A/C'];
function cabdPanelDraw(P, st) {
      const g = P.ctx, W = P.canvas.width, H = P.canvas.height;
      g.fillStyle = '#15181d'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#2c3138'; g.lineWidth = 4; g.strokeRect(2, 2, W - 4, H - 4);
      // warning lamps: dark until lit
      CABD_LAMPS.forEach(([t, col], i) => {
        const x = 34 + i * 62, y = 34, on = st.lamps[i];
        g.fillStyle = on ? col : '#3a4049'; g.beginPath(); g.arc(x, y, 20, 0, Math.PI * 2); g.fill();
        if (on) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - 6, y - 6, 6, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = on ? '#0b0b0b' : '#9aa3ad'; g.font = 'bold 12px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1);
      });
      // rocker switches with their own little LEDs and labels
      CABD_SWITCHES.forEach((t, i) => {
        const x = 18 + i * 82, y = 78, on = st.sw[i];
        g.fillStyle = '#0c0d10'; g.fillRect(x, y, 66, 74);
        const grd = g.createLinearGradient(0, y + 6, 0, y + 66); grd.addColorStop(0, on ? '#3a3f47' : '#2a2e35'); grd.addColorStop(1, on ? '#22262c' : '#3a3f47');
        g.fillStyle = grd; g.fillRect(x + 6, y + 6, 54, 62);
        g.fillStyle = on ? (i === 3 ? '#f97316' : i === 4 ? '#ef4444' : '#4ade80') : '#3b4048'; g.fillRect(x + 26, y + (on ? 12 : 56), 14, 5);
        g.fillStyle = '#f1f5f9'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText(t, x + 33, y + 92);
      });
      P.tex.needsUpdate = true;
    }

// --- The colour display -----------------------------------------------------------------------------
function cabdArc(g, x, y, r, f, col, label, text) {
      g.lineWidth = 9; g.strokeStyle = '#1f2630'; g.beginPath(); g.arc(x, y, r, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
      g.strokeStyle = col; g.beginPath(); g.arc(x, y, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0.001, Math.min(1, f)))); g.stroke();
      g.fillStyle = '#e5e7eb'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y);
      g.fillStyle = '#8b94a3'; g.font = '11px Arial'; g.fillText(label, x, y + r * 0.62);
    }
function cabdBar(g, x, y, w, f, col, label) {
      g.fillStyle = '#8b94a3'; g.font = '11px Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(label, x, y);
      g.fillStyle = '#1f2630'; g.fillRect(x + 34, y - 6, w - 34, 12);
      g.fillStyle = f < 0.15 ? '#ef4444' : col; g.fillRect(x + 34, y - 6, (w - 34) * Math.max(0, Math.min(1, f)), 12);
    }
let cabdBaseDrawScreen = null;
const _cabdScreenV = new THREE.Vector3();
function cabdDrawScreen(m, v, cab, vals) {
      const S = cab.screen;
      if (S && (S.kind === 'air' || S.kind === 'balloon') && typeof cabdBaseDrawScreen === 'function') {
        return cabdBaseDrawScreen(m, v, cab, vals);
      }
      const g = S.ctx, W = S.canvas.width, H = S.canvas.height, k = v.kind;
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#101820'); bg.addColorStop(1, '#070b10');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      if (!vals) {
        g.fillStyle = '#334155'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(CABD_MODEL[k] || 'KELO', W / 2, H / 2 - 14); g.font = '16px Arial'; g.fillText('engine off', W / 2, H / 2 + 20);
        S.tex.needsUpdate = true; return;
      }
      // top bar: model, clock, gear and the warnings
      g.fillStyle = '#f2a900'; g.fillRect(0, 0, W, 30);
      g.fillStyle = '#111'; g.font = 'bold 15px Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(CABD_MODEL[k] || 'KELO', 10, 15);
      let hh = 12;
      try { hh = worldNow().hour; } catch (e) {}
      const clock = `${String(Math.floor(hh)).padStart(2, '0')}:${String(Math.floor((hh % 1) * 60)).padStart(2, '0')}`;
      g.textAlign = 'center'; g.fillText(clock, W / 2, 15);
      g.textAlign = 'right'; g.fillText(`${vals.gear}   ${vals.kmh.toFixed(1)} km/h`, W - 10, 15);
      // left column: engine
      g.fillStyle = '#0d141c'; g.fillRect(6, 36, 150, 246);
      cabdArc(g, 81, 96, 44, vals.rpm / 2600, vals.rpm > 2300 ? '#ef4444' : '#38bdf8', 'RPM', String(Math.round(vals.rpm)));
      cabdArc(g, 81, 198, 38, (vals.temp - 40) / 80, vals.temp > 105 ? '#ef4444' : '#22c55e', 'COOLANT °C', String(Math.round(vals.temp)));
      cabdBar(g, 14, 252, 136, vals.fuel / 100, '#22c55e', 'FUEL');
      cabdBar(g, 14, 270, 136, 0.82, '#60a5fa', 'DEF');
      // work page
      const X = 164, Y = 36, PW = W - X - 6, PH = 246;
      g.fillStyle = '#0d141c'; g.fillRect(X, Y, PW, PH);
      g.fillStyle = '#8b94a3'; g.font = 'bold 12px Arial'; g.textAlign = 'left'; g.fillText('WORK', X + 8, Y + 12);
      const u = m.userData, deg = r => Math.round(r * 180 / Math.PI);
      const big = (t, x, y, col = '#f8fafc') => { g.fillStyle = col; g.font = 'bold 22px Arial'; g.textAlign = 'left'; g.fillText(t, x, y); };
      const small = (t, x, y) => { g.fillStyle = '#8b94a3'; g.font = '11px Arial'; g.textAlign = 'left'; g.fillText(t, x, y); };
      if (k === 'grader' && u.grd) {
        const d = u.grd, edge = typeof gradeEdgeCm === 'function' ? gradeEdgeCm(m) : 0;
        const cx = X + 90, cy = Y + 110;
        g.strokeStyle = '#334155'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.stroke();
        const ax = Math.sin(d.angle) * 70, ay = Math.cos(d.angle) * 70;
        g.strokeStyle = d.mode === 'cut' ? '#facc15' : '#f2a900'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - ay, cy - ax); g.lineTo(cx + ay, cy + ax); g.stroke(); g.lineCap = 'butt';
        if (d.load > 0.05) { g.fillStyle = '#a16207'; for (let i = 0; i < Math.round(d.load * 8); i++) g.fillRect(cx + ay + 6 + i * 4, cy + ax + i * 5, 6, 6); }
        small('BLADE', X + 196, Y + 40); big(d.mode.toUpperCase(), X + 196, Y + 62, d.mode === 'cut' ? '#facc15' : '#f8fafc');
        small('EDGE', X + 196, Y + 92); big(`${edge > 0 ? '+' : ''}${edge} cm`, X + 196, Y + 114, edge < 0 ? '#facc15' : '#f8fafc');
        small('CROSS SLOPE', X + 196, Y + 144); big(`${(Math.tan(d.bank) * 100).toFixed(1)} %`, X + 196, Y + 166);
        small(`ANGLE ${deg(d.angle)}°   TILT ${deg(d.tilt)}°   ARTIC ${deg(d.artic)}°`, X + 10, Y + 196);
        // cut / fill bar against the target grade
        const f = Math.max(-1, Math.min(1, edge / 20));
        g.fillStyle = '#1f2630'; g.fillRect(X + 10, Y + 214, PW - 20, 16);
        g.fillStyle = '#22c55e'; g.fillRect(X + 10 + (PW - 20) / 2 - 2, Y + 210, 4, 24);
        g.fillStyle = f < 0 ? '#facc15' : '#38bdf8'; g.fillRect(X + 10 + (PW - 20) / 2, Y + 216, f * (PW - 20) / 2, 12);
        small('CUT', X + 12, Y + 240); g.textAlign = 'right'; g.fillText('FILL', X + PW - 10, Y + 240);
      } else if (k === 'excavator' && u.boom) {
        // a side view drawn from the real pin angles
        const ox = X + 60, oy = Y + 190, sc = 34;
        g.fillStyle = '#334155'; g.fillRect(ox - 50, oy, 100, 14); g.fillStyle = '#f2a900'; g.fillRect(ox - 44, oy - 34, 74, 34);
        const a1 = u.boom.rotation.z, L1 = 3.1, a2 = a1 + (u.stick ? u.stick.rotation.z : -1.55), L2 = 1.75, a3 = a2 + (u.bucket ? u.bucket.rotation.z : 0.35);
        const p1 = [ox + 30, oy - 26], p2 = [p1[0] + Math.cos(a1) * L1 * sc, p1[1] - Math.sin(a1) * L1 * sc], p3 = [p2[0] + Math.cos(a2) * L2 * sc, p2[1] - Math.sin(a2) * L2 * sc];
        g.strokeStyle = '#f2a900'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(...p1); g.lineTo(...p2); g.lineTo(...p3); g.stroke();
        g.lineWidth = 6; g.strokeStyle = '#cbd5e1'; g.beginPath(); g.moveTo(...p3); g.lineTo(p3[0] + Math.cos(a3 - 0.9) * 22, p3[1] - Math.sin(a3 - 0.9) * 22); g.stroke(); g.lineCap = 'butt';
        g.strokeStyle = '#475569'; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X + 6, oy + 14); g.lineTo(X + PW - 6, oy + 14); g.stroke(); g.setLineDash([]);
        let tip = 0;
        if (u.bucket) { const p = u.bucket.getWorldPosition(_cabdScreenV); tip = (p.y - getIslandGroundHeight(p.x, p.z)) / 1.6; }
        small('BUCKET PIN', X + 230, Y + 40); big(`${tip >= 0 ? '+' : ''}${tip.toFixed(2)} m`, X + 230, Y + 62, tip < 0 ? '#facc15' : '#f8fafc');
        small('BOOM', X + 230, Y + 92); big(`${deg(a1)}°`, X + 230, Y + 114);
        small('SWING', X + 230, Y + 144); big(`${deg(u.house ? u.house.rotation.y : 0)}°`, X + 230, Y + 166);
        const sx = X + 300, sy = Y + 214, sw = u.house ? u.house.rotation.y : 0;
        g.strokeStyle = '#334155'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 20, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#f2a900'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.sin(-sw) * 18, sy - Math.cos(sw) * 18); g.stroke();
      } else if (k === 'dozer' && u.blade) {
        const lift = u.blade.rotation.z, hcm = Math.round(lift * 1.95 * 100);
        const ox = X + 40, oy = Y + 170;
        g.fillStyle = '#334155'; g.fillRect(ox, oy, 130, 18); g.fillStyle = '#f2a900'; g.fillRect(ox + 10, oy - 40, 80, 40); g.fillRect(ox + 20, oy - 76, 44, 36);
        g.save(); g.translate(ox + 140, oy + 10); g.rotate(-lift); g.fillStyle = '#f2a900'; g.fillRect(16, -48 - hcm * 0.3, 12, 50); g.restore();
        g.strokeStyle = '#475569'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X + 6, oy + 18); g.lineTo(X + PW - 6, oy + 18); g.stroke(); g.setLineDash([]);
        small('BLADE HEIGHT', X + 230, Y + 40); big(`${hcm > 0 ? '+' : ''}${hcm} cm`, X + 230, Y + 62);
        small('TILT', X + 230, Y + 92); big(`${deg(u.blade.rotation.x)}°`, X + 230, Y + 114);
        small('PITCH', X + 230, Y + 144); big(`${deg(m.rotation.z)}°`, X + 230, Y + 166);
        small('RIPPER  UP', X + 230, Y + 196);
      } else if (k === 'truck') {
        const bed = u.bed ? u.bed.rotation.z : 0, ox = X + 30, oy = Y + 150;
        g.fillStyle = '#a3121a'; g.fillRect(ox + 120, oy - 46, 40, 40); g.fillRect(ox + 160, oy - 30, 36, 24);
        g.fillStyle = '#334155'; g.fillRect(ox, oy - 6, 196, 10);
        g.save(); g.translate(ox + 4, oy - 6); g.rotate(-bed); g.fillStyle = '#64748b'; g.fillRect(0, -40, 112, 40); if (v.load) { g.fillStyle = '#7a4b2a'; g.beginPath(); g.ellipse(56, -40, 52, 14, 0, Math.PI, 0); g.fill(); } g.restore();
        [ox + 26, ox + 50, ox + 170].forEach(x => { g.fillStyle = '#0b0b0b'; g.beginPath(); g.arc(x, oy + 8, 11, 0, Math.PI * 2); g.fill(); });
        small('BOX', X + 236, Y + 40); big(`${deg(bed)}°`, X + 236, Y + 62);
        small('PAYLOAD', X + 236, Y + 92); big(v.load ? '8.0 t' : '0.0 t', X + 236, Y + 114);
        // rear camera guide lines
        const cx = X + 236, cy = Y + 140, cw = 100, ch = 90;
        g.fillStyle = '#1c2530'; g.fillRect(cx, cy, cw, ch); small('REAR CAM', cx + 4, cy + 10);
        [['#ef4444', 0.85], ['#facc15', 0.6], ['#22c55e', 0.35]].forEach(([c, f]) => { g.strokeStyle = c; g.lineWidth = 2; const y = cy + ch * f, w = cw * (0.3 + f * 0.5); g.beginPath(); g.moveTo(cx + cw / 2 - w / 2, y); g.lineTo(cx + cw / 2 + w / 2, y); g.stroke(); });
      }
      // bottom tabs
      ['WORK', 'ENGINE', 'CAMERA', 'SETUP'].forEach((t, i) => {
        const x = 6 + i * 126;
        g.fillStyle = i === 0 ? '#f2a900' : '#1a222c'; g.fillRect(x, 288, 120, 26);
        g.fillStyle = i === 0 ? '#111' : '#8b94a3'; g.font = 'bold 12px Arial'; g.textAlign = 'center'; g.fillText(t, x + 60, 301);
      });
      S.tex.needsUpdate = true;
    }
if (typeof cabDrawScreen === 'function') {
  cabdBaseDrawScreen = cabDrawScreen;
  cabDrawScreen = function (m, v, cab, vals) {
      if (cab && cab.detail) return cabdDrawScreen(m, v, cab, vals);
      return cabdBaseDrawScreen(m, v, cab, vals);
    };
}

// --- Building the detail ------------------------------------------------------------------------------
function cabdBoot(h, r) {
      // a ribbed rubber gaiter (lathe), h tall, r wide at the base
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, rr = r * (1 - t * 0.55) * (i % 2 ? 0.82 : 1); pts.push(new THREE.Vector2(Math.max(0.004, rr), t * h)); }
      return new THREE.LatheGeometry(pts, hvLow() ? 8 : 14);
    }
function cabdGrip() {
      // a contoured joystick grip (units), with its own buttons
      const g = new THREE.Group();
      const prof = [[0.001, 0], [0.018, 0.0], [0.021, 0.02], [0.019, 0.045], [0.024, 0.075], [0.026, 0.095], [0.02, 0.11], [0.001, 0.115]];
      const body = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 16), hvMat('black'));
      body.scale.set(1, 1, 1.15);
      g.add(body);
      [['ff3b30', 0.008, 0.112, 0], ['facc15', -0.01, 0.108, 0.012], ['22c55e', -0.01, 0.108, -0.012]].forEach(([c, x, y, z]) => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 10), hvMat('lamp:' + c));
        b.position.set(x, y, z); g.add(b);
      });
      const trig = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 0.012), hvMat('black'));
      trig.position.set(0.022, 0.075, 0); g.add(trig);
      return g;
    }

function cabdBuild(m, v, cab, dk) {
      const kind = dk || cabdKind(v) || v.kind, B = CABD_BOX[kind], root = cab.root, low = hvLow();
      cab.detail = true;
      const P = hvParts(1);
      const { x0, x1, zl, zr, fl, rf } = B, cz = (zl + zr) / 2;
      // the old plain dash box goes; a shaped dash takes its place
      root.children.forEach(o => { if (o.userData && o.userData.cabDash) o.visible = false; });
      let wox = 0, woy = 0, woz = 0;
      if (B.wheel && cab.wheel) {
        m.updateMatrixWorld(true);
        root.updateMatrixWorld(true);
        const wp = root.worldToLocal(cab.wheel.getWorldPosition(new THREE.Vector3()));
        if (Number.isFinite(wp.x)) { wox = wp.x - 0.55; woy = wp.y - 0.72; woz = wp.z; }
      }
      if (B.open) {
        // open-cab pod/cowl around the dash
        if (kind === 'snowmobile') {
          P.add(hvRBox(0.16, 0.16, 0.34, 0.04), 'interior', 0.68, 0.80, 0, 0, 0, 0.25);
          P.add(hvRBox(0.12, 0.03, 0.36, 0.012), 'black', 0.64, 0.90, 0, 0, 0, -0.15);
        } else {
          P.add(hvRBox(0.24, 0.24, 0.92, 0.06), 'interior', 0.92, 0.84, 0, 0, 0, 0.2);
          P.add(hvRBox(0.2, 0.04, 0.86, 0.018), 'black', 0.86, 1.0, 0, 0, 0, -0.15);
          if (B.wheel) P.add(hvRBox(0.2, 0.11, 0.12, 0.04), 'black', 0.68 + wox, 0.62 + woy, woz, 0, 0, 1.0);
        }
      } else if (B.wheel) {
        // dash: a moulded top, the instrument cluster under a visor, the centre stack, two air vents
        P.add(hvRBox(0.34, 0.24, 1.5, 0.08), 'interior', 1.06, 0.64, cz * 0.4, 0, 0, 0.2);
        P.add(hvRBox(0.1, 0.3, 0.52, 0.04), 'black', 0.99, 0.9, -0.2, 0, 0, 0.35);
        P.add(hvRBox(0.18, 0.035, 0.58, 0.015), 'black', 0.9, 1.06, -0.2, 0, 0, -0.15);
        [-0.5, 0.42].forEach(z => {
          P.add(hvCyl(0.045, 0.05, 0.03, 16), 'black', 0.9, 0.86, z, 0, 0, Math.PI / 2 + 0.3);
          for (let i = 0; i < 4; i++) P.add(new THREE.BoxGeometry(0.006, 0.07, 0.006), 'alu', 0.885, 0.86, z - 0.03 + i * 0.02, 0, 0, 0.3);
        });
        // steering column shroud, indicator stalk (left) and wiper stalk (right)
        P.add(hvRBox(0.2, 0.11, 0.12, 0.04), 'black', 0.68 + wox, 0.62 + woy, woz, 0, 0, 1.0);
        P.add(hvRodGeo([0.64 + wox, 0.66 + woy, -0.05 + woz], [0.6 + wox, 0.68 + woy, -0.21 + woz], 0.007), 'black');
        P.add(hvCyl(0.011, 0.011, 0.04, 8), 'alu', 0.6 + wox, 0.68 + woy, -0.22 + woz, Math.PI / 2, 0, 0);
        P.add(hvRodGeo([0.64 + wox, 0.66 + woy, 0.05 + woz], [0.6 + wox, 0.68 + woy, 0.2 + woz], 0.007), 'black');
        // armrests on the seat, the seat belt
        [-1, 1].forEach(s => P.add(hvRBox(0.32, 0.06, 0.08, 0.03), 'seat', -0.02, 0.56, s * 0.42));
      } else {
        // a small front pod for the monitor post, the keypad on the right console
        P.add(hvRBox(0.12, 0.22, 0.5, 0.05), 'interior', 0.92, 0.76, 0.1, 0, 0, 0.3);
        P.add(hvRBox(0.22, 0.02, 0.15, 0.01), 'black', 0.3, 0.665, 0.6);
        P.add(new THREE.PlaneGeometry(0.2, 0.13), cabdKeypadMat(), 0.3, 0.677, 0.6, -Math.PI / 2, 0, 0);
        P.add(hvRodGeo([0.85, 0.5, 0.3], [0.82, 0.9, 0.3], 0.015), 'black');
      }
      if (!B.open) {
        P.add(hvRodGeo([-0.05, 0.36, -0.33], [0.13, 0.4, 0], 0.016), 'lamp:e8590c');
        P.add(hvRodGeo([0.13, 0.4, 0], [-0.05, 0.36, 0.33], 0.016), 'lamp:e8590c');
        P.add(hvRBox(0.05, 0.03, 0.06, 0.01), 'alu', 0.12, 0.4, 0.04);
        // the switch panel (canvas, below) sits left of the cluster; the third pedal
        // the door side: an inside handle and a pull strap; the right side: the fire extinguisher, a coat hook
        P.add(hvRBox(0.1, 0.03, 0.03, 0.01), 'alu', 0.25, 0.55, zl + 0.05);
        P.add(hvRBox(0.32, 0.02, 0.05, 0.01), 'black', 0.05, 0.6, zl + 0.04, 0, 0, 0.3);
        P.add(hvCyl(0.06, 0.06, 0.4, low ? 10 : 18), 'paint:c81e1e', x0 + 0.18, fl + 0.32, zr - 0.13);
        P.add(hvCyl(0.035, 0.06, 0.06, 14), 'paint:c81e1e', x0 + 0.18, fl + 0.55, zr - 0.13);
        P.add(hvRBox(0.06, 0.05, 0.05, 0.01), 'black', x0 + 0.18, fl + 0.6, zr - 0.13);
        P.add(hvTubeGeo([[x0 + 0.2, fl + 0.6, zr - 0.1], [x0 + 0.26, fl + 0.45, zr - 0.07], [x0 + 0.24, fl + 0.2, zr - 0.07]], 0.008), 'black');
        [fl + 0.22, fl + 0.45].forEach(y => P.add(hvRBox(0.03, 0.03, 0.15, 0.01), 'steel', x0 + 0.12, y, zr - 0.13));
        P.add(hvTubeGeo([[x0 + 0.03, rf - 0.35, zr - 0.25], [x0 + 0.07, rf - 0.37, zr - 0.25], [x0 + 0.08, rf - 0.32, zr - 0.25]], 0.008), 'alu');
        // headliner: speakers in the front corners, a dome light, the sun visor (flipped up)
        [zl + 0.28, zr - 0.28].forEach(z => { P.add(hvCyl(0.07, 0.07, 0.02, 16), 'black', x1 - 0.3, rf - 0.03, z); P.add(hvUV(new THREE.CircleGeometry(0.06, 16), 'vent'), 'atlas', x1 - 0.3, rf - 0.045, z, Math.PI / 2, 0, 0); });
        P.add(hvRBox(0.14, 0.03, 0.22, 0.02), 'black', (x0 + x1) / 2, rf - 0.02, cz);
        P.add(new THREE.PlaneGeometry(0.1, 0.18), 'lens', (x0 + x1) / 2, rf - 0.037, cz, Math.PI / 2, 0, 0);
        P.add(hvRBox(0.04, 0.2, 0.55, 0.02), 'black', x1 - 0.18, rf - 0.14, B.wheel ? -0.2 : cz, 0, 0, 0.35);
        // a rubber floor mat with ribs
        if (!low) for (let i = 0; i < 6; i++) P.add(new THREE.BoxGeometry(0.02, 0.012, 0.5), 'rubber', 0.45 + i * 0.08, fl + 0.02, 0);
      }
      P.build(root, { shadow: false });
      if (!B.open) {
        // the switch panel and warning lamps (a canvas redrawn only when something changes)
        const c = document.createElement('canvas'); c.width = 512; c.height = 192;
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
        cab.panel = { canvas: c, ctx: c.getContext('2d'), tex, key: '' };
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.15), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        if (B.wheel) cabFaceEye(pm, 0.86, 0.88, -0.66);
        else cabFaceEye(pm, 0.6, 0.66, 0.6);
        root.add(pm);
        cabdPanelDraw(cab.panel, { lamps: [], sw: [] });
        // the third pedal (decelerator / inching) and rubber pads on all three
        if (cab.pedals) {
          const third = new THREE.Group(); third.position.set(0.9, -0.55, -0.26);
          third.add(new THREE.Mesh(hvRBox(0.04, 0.16, 0.09, 0.015), hvMat('black')));
          third.children[0].position.y = 0.08;
          root.add(third);
          cab.pedals.push(third);
          cab.pedals.forEach(p => { const pad = new THREE.Mesh(hvRBox(0.02, 0.15, 0.08, 0.008), hvMat('rubber')); pad.position.set(-0.025, 0.08, 0); p.add(pad); });
        }
      }
      // controls: grips with buttons, rubber boots
      cab.ctrls.forEach(ct => {
        if (ct.c.kind === 'button') return;
        const old = ct.pivot.children.find(o => o.userData && o.userData.cabBootPlaceholder);
        if (old) old.visible = false;
        const boot = new THREE.Mesh(cabdBoot(0.07, 0.04), hvMat('rubber'));
        ct.pivot.add(boot);
        if (ct.c.kind === 'stick') {
          const grip = cabdGrip();
          grip.position.copy(ct.knob.position); grip.position.y -= 0.045;
          ct.knob.visible = false;
          ct.pivot.add(grip);
          ct.knob = grip;
        }
      });
      if (cab.bars) {
        cab.bars.children.forEach(o => {
          if (o.userData && o.userData.cabGrip) o.visible = false;
        });
        const boot = new THREE.Mesh(cabdBoot(0.08, 0.038), hvMat('rubber'));
        boot.position.y = -0.07;
        cab.bars.add(boot);
        [-1, 1].forEach(s => {
          const grip = cabdGrip();
          grip.rotation.x = s * Math.PI / 2;
          grip.position.z = s * 0.21;
          cab.bars.add(grip);
        });
      }
      // the bigger colour display: a new canvas in the same screen
      if (cab.screen) {
        const old = cab.screen.tex;
        const sc = document.createElement('canvas'); sc.width = 512; sc.height = 320;
        const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
        let holder = null;
        root.traverse(o => { if (o.isMesh && o.material && o.material.map === old) { o.material.map = st; o.material.needsUpdate = true; holder = o; } });
        if (holder && holder.parent) {
          holder.parent.scale.setScalar(1.25);
          if (!B.wheel) holder.parent.position.set(0.8, 0.95, 0.3);
          if (kind === 'truck' || kind === 'graintruck') {
            const rcMat = new THREE.ShaderMaterial({
              uniforms: { map: { value: null } },
              vertexShader: CABD_REARCAM_SHADER.vertexShader,
              fragmentShader: CABD_REARCAM_SHADER.fragmentShader
            });
            rcMat.toneMapped = true;
            const lw = (100 / 512) * 0.27, lh = (90 / 320) * 0.17;
            const rcMesh = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), rcMat);
            rcMesh.position.set((450 / 512 - 0.5) * 0.27, (0.5 - 221 / 320) * 0.17, 0.008);
            rcMesh.visible = false;
            holder.parent.add(rcMesh);
            m.userData.cabdRearCam = { mesh: rcMesh, mat: rcMat };
          }
        }
        old.dispose();
        Object.assign(cab.screen, { canvas: sc, ctx: sc.getContext('2d'), tex: st });
        cabDrawScreen(m, v, cab, null);
      }
      // the driver's mirror: a live view behind on Medium/High
      if (!B.open && B.mirror) cabdMirror(m, v, B.mirror);
      root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    }
let cabdKeypadM = null;
function cabdKeypadMat() {
      if (cabdKeypadM) return cabdKeypadM;
      const c = document.createElement('canvas'); c.width = 256; c.height = 160;
      const g = c.getContext('2d');
      g.fillStyle = '#16181c'; g.fillRect(0, 0, 256, 160);
      const keys = ['AUTO', 'IDLE', 'P', 'E', 'L', 'LIGHT', 'WIPE', 'HORN', 'CAM', 'MENU', '1', '2'];
      keys.forEach((t, i) => { const x = 8 + (i % 4) * 62, y = 8 + Math.floor(i / 4) * 50; g.fillStyle = '#2d3138'; g.fillRect(x, y, 54, 42); g.fillStyle = i === 0 ? '#4ade80' : '#d1d5db'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 27, y + 22); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      cabdKeypadM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
      return cabdKeypadM;
    }

// --- The live mirror -----------------------------------------------------------------------------------
const CABD_MIRROR_SHADER = {
  vertexShader: 'varying vec2 vUv; void main() { vUv = vec2(1.0 - uv.x, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb * 0.92, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
};
const CABD_REARCAM_SHADER = {
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { vec3 col = texture2D(map, vUv).rgb; float dy1 = abs(vUv.y - 0.15), dy2 = abs(vUv.y - 0.40), dy3 = abs(vUv.y - 0.65); float dx = abs(vUv.x - 0.5); if (dy1 < 0.015 && dx < 0.40) col = mix(col, vec3(0.94, 0.27, 0.27), 0.9); else if (dy2 < 0.015 && dx < 0.30) col = mix(col, vec3(0.98, 0.80, 0.08), 0.9); else if (dy3 < 0.015 && dx < 0.22) col = mix(col, vec3(0.13, 0.77, 0.37), 0.9); gl_FragColor = vec4(col, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
};
const cabdMirrorState = { rt: null, cam: null, n: 0, lastMesh: null };
const cabdRearCamState = { rt: null, cam: null, n: 0, lastMesh: null };
function cabdMirror(m, v, M) {
      if (!M) return;
      const host = m.userData.house || m;
      const ox = host !== m ? host.position.x : 0, oy = host !== m ? host.position.y : 0, oz = host !== m ? host.position.z : 0;
      if (M.add) {
        // the dozer has no mirror of its own: one on an arm from the left front pillar
        const P = hvParts(1);
        P.add(hvRodGeo([0.08 - ox, 4.0 - oy, -1.12 - oz], [-0.02 - ox, 4.05 - oy, -1.36 - oz], 0.014), 'black');
        P.add(hvRBox(0.05, M.h + 0.04, M.w + 0.04, 0.02), 'black', M.p[0] + 0.03 - ox, M.p[1] - oy, M.p[2] - oz);
        const g = P.build(); host.add(g);
      }
      const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: null } }, vertexShader: CABD_MIRROR_SHADER.vertexShader, fragmentShader: CABD_MIRROR_SHADER.fragmentShader });
      mat.toneMapped = true;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(M.w * 0.86, M.h * 0.86), mat);
      mesh.position.set(M.p[0] - 0.005 - ox, M.p[1] - oy, M.p[2] - oz);
      mesh.rotation.y = -Math.PI / 2;
      mesh.visible = false;
      host.add(mesh);
      m.userData.cabdMirror = { mesh, mat };
    }
const _cabdA = new THREE.Vector3(), _cabdN = new THREE.Vector3(), _cabdD = new THREE.Vector3(), _cabdT = new THREE.Vector3();
function cabdMirrorFrame() {
      const m = state.riding ? vehicleMeshes[state.riding] : null;
      const mir = m && m.userData.cabdMirror;
      const live = !!(mir && typeof renderer !== 'undefined' && renderer && state.cameraMode === 'eyes' && !hvLow());
      if (cabdMirrorState.lastMesh && (!live || cabdMirrorState.lastMesh !== mir.mesh)) {
        cabdMirrorState.lastMesh.visible = false;
        cabdMirrorState.lastMesh = null;
      }
      if (!live) return;
      mir.mesh.visible = !!cabdMirrorState.rt;
      cabdMirrorState.lastMesh = mir.mesh;
      const hi = typeof graphicsLevel === 'string' && graphicsLevel === 'high';
      if (!cabdMirrorState.rt) {
        cabdMirrorState.rt = new THREE.WebGLRenderTarget(hi ? 320 : 224, hi ? 480 : 336, { type: THREE.HalfFloatType });
        cabdMirrorState.cam = new THREE.PerspectiveCamera(32, 2 / 3, 0.3, 220);
      }
      mir.mat.uniforms.map.value = cabdMirrorState.rt.texture;
      if ((cabdMirrorState.n++) % (hi ? 3 : 6)) return;
      mir.mesh.updateMatrixWorld(true);
      mir.mesh.getWorldPosition(_cabdA);
      _cabdN.set(0, 0, 1).transformDirection(mir.mesh.matrixWorld);
      _cabdD.copy(_cabdA).sub(camera.position).normalize();
      _cabdD.addScaledVector(_cabdN, -2 * _cabdD.dot(_cabdN));
      const cam = cabdMirrorState.cam;
      cam.position.copy(_cabdA);
      cam.lookAt(_cabdT.copy(_cabdA).add(_cabdD));
      cam.updateMatrixWorld(true);
      const prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, info = renderer.info.autoReset;
      mir.mesh.visible = false;
      renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
      renderer.setRenderTarget(cabdMirrorState.rt);
      renderer.render(scene, cam);
      renderer.setRenderTarget(prev);
      renderer.shadowMap.autoUpdate = auto; renderer.info.autoReset = info;
      mir.mesh.visible = true;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(cabdMirrorFrame);

function cabdRearCamFrame() {
      const m = state.riding ? vehicleMeshes[state.riding] : null;
      const rc = m && m.userData.cabdRearCam;
      const cab = m && m.userData.cab;
      const live = !!(rc && cab && typeof renderer !== 'undefined' && renderer && (cab.spd || 0) < -0.15 && state.cameraMode === 'eyes' && !hvLow());
      if (cabdRearCamState.lastMesh && (!live || cabdRearCamState.lastMesh !== rc.mesh)) {
        cabdRearCamState.lastMesh.visible = false;
        cabdRearCamState.lastMesh = null;
      }
      if (!live) return;
      rc.mesh.visible = !!cabdRearCamState.rt;
      cabdRearCamState.lastMesh = rc.mesh;
      const hi = typeof graphicsLevel === 'string' && graphicsLevel === 'high';
      if (!cabdRearCamState.rt) {
        cabdRearCamState.rt = new THREE.WebGLRenderTarget(hi ? 256 : 192, hi ? 224 : 168, { type: THREE.HalfFloatType });
        cabdRearCamState.cam = new THREE.PerspectiveCamera(68, 100 / 90, 0.25, 120);
      }
      rc.mat.uniforms.map.value = cabdRearCamState.rt.texture;
      if ((cabdRearCamState.n++) % (hi ? 3 : 6)) return;
      m.updateMatrixWorld(true);
      const cam = cabdRearCamState.cam;
      m.localToWorld(_cabdA.set(-5.9, 1.5, 0));
      m.localToWorld(_cabdD.set(-14.0, 0.2, 0));
      cam.position.copy(_cabdA);
      cam.lookAt(_cabdD);
      cam.updateMatrixWorld(true);
      const prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, info = renderer.info.autoReset;
      rc.mesh.visible = false;
      renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
      renderer.setRenderTarget(cabdRearCamState.rt);
      renderer.render(scene, cam);
      renderer.setRenderTarget(prev);
      renderer.shadowMap.autoUpdate = auto; renderer.info.autoReset = info;
      rc.mesh.visible = true;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(cabdRearCamFrame);

// --- Hooking into js/cabs.js ---------------------------------------------------------------------------
if (typeof cabBuild === 'function') {
  const cabdBaseBuild = cabBuild;
  cabBuild = function (m, v) {
      cabdBaseBuild(m, v);
      const cab = m.userData.cab, dk = cabdKind(v);
      if (cab && dk && CABD_KINDS.has(dk) && typeof hvParts === 'function') {
        try { cabdBuild(m, v, cab, dk); } catch (e) { console.warn('cabdetail:', e); }
      }
    };
}
if (typeof cabUpdate === 'function') {
  const cabdBaseUpdate = cabUpdate;
  cabUpdate = function (m, v, cab, riding, dt, now) {
      cabdBaseUpdate(m, v, cab, riding, dt, now);
      if (cab && cab.pedals && cab.pedals[2]) {
        const spd = cab.spd || 0;
        const kmh = Math.abs(spd) / (typeof RW_UNITS_PER_M === 'number' ? RW_UNITS_PER_M : 1.6) * 3.6;
        const rs = typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
        const steer = rs ? Math.abs(rs.steer || 0) : 0;
        const crawl = riding && ((kmh > 0.15 && kmh < 5.5) || (kmh > 0.1 && steer > 0.25) || spd < -0.05);
        const want = crawl ? -Math.min(0.38, 0.16 + (5.5 - Math.min(5.5, kmh)) * 0.03 + steer * 0.12) : 0;
        cab.pedals[2].rotation.z = dampTo(cab.pedals[2].rotation.z, want, 8, dt);
      }
    };
}
// The lamps and switches follow the machine (redrawn only when they change)
function cabdPanelFrame() {
      if (!state.riding) return;
      const v = state.vehicles.find(x => x.id === state.riding), m = vehicleMeshes[state.riding], cab = m && m.userData.cab;
      if (!cab || !cab.panel) return;
      const spd = cab.spd || 0, moving = Math.abs(spd) > 0.15, reversing = spd < -0.15, fuel = Number(v.fuel) || 0;
      let hh = 12; try { hh = worldNow().hour; } catch (e) {}
      const dark = hh < 6.5 || hh > 19.5;
      const wiperOn = typeof isRaining === 'function' ? !!isRaining() : false;
      // (ENG and BATT also light from wear: js/maintenance.js maintLamps)
      const ml = typeof maintLamps === 'function' ? maintLamps(v) : null;
      const hazardOn = reversing || (cab.temp || 0) > 105 || fuel < 15 || !!(ml && ml.eng) || !!(m.userData.bed && m.userData.bed.rotation.z > 0.05);
      const hazardBlink = hazardOn && (Math.floor(performance.now() / 450) % 2 === 0);
      const lamps = [!moving, !!(ml && ml.eng), (cab.temp || 0) > 105, fuel < 15, (cab.rpm || 0) < 300 || !!(ml && ml.batt), true, dark, false];
      const sw = [dark, true, wiperOn, hazardBlink, !moving, true];
      const key = lamps.map(Number).join('') + sw.map(Number).join('');
      if (key === cab.panel.key) return;
      cab.panel.key = key;
      cabdPanelDraw(cab.panel, { lamps, sw });
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(cabdPanelFrame);
