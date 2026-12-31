// Kelo-bot-1 — js/hobbyplay.js
// What he does with the thing of his hobby while he is at it (js/hobbies.js practiceHobby): the yo-yo runs down its string and climbs back, the ukulele is strummed,
// the harmonica is at his mouth, the binoculars at his eyes. (He waved his arms with the thing between his palms, whatever the card said; seen on pictures, no table told.)
// Each play is a function of the seconds he has been at it: where the thing is and how it is turned in his own frame (x to his left, y up from his feet, z ahead; u), and
// where his hands go: l is the hand at his -x side, r the one at +x; gl, gr how far each shuts, al, ar the way a handle runs through the fist, nl, nr the way the face
// looks that a flat palm lies on. It is taken from the way he carries it at the start and comes back there at the end, so nothing jumps.

const HP_IN = 0.9, HP_OUT = 0.7;   // s: into the play from the carry, and back
const hpEase = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const hpV = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Turned so that the model's own axis `a` ('x', 'y', 'z') runs along A and its axis `b` as near along B as goes
function hpTurn(q, a, A, b, B) {
      const X = { [a]: A.clone().normalize() }, o = B.clone().addScaledVector(X[a], -B.dot(X[a])).normalize(), c = 'xyz'.replace(a, '').replace(b, ''); X[b] = o;
      X[c] = c === 'x' ? hpV().crossVectors(X.y, X.z) : c === 'y' ? hpV().crossVectors(X.z, X.x) : hpV().crossVectors(X.x, X.y);
      return q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.x, X.y, X.z));
    }
// A point of his head in his own frame, and the way he looks (his head as it was drawn last)
const _hpQ = new THREE.Quaternion(), _hpG = new THREE.Quaternion();
function hpFace(o, out) { return keloGroup.worldToLocal(o.getWorldPosition(out)); }
function hpAhead(out, x = 0, y = 0, z = 1) { keloHead.getWorldQuaternion(_hpQ); return out.set(x, y, z).applyQuaternion(_hpQ.premultiply(_hpG.copy(keloGroup.quaternion).invert())); }

// --- The plays: (C) => (t, P) => {}. C: { h: half its size, u: the thing, g, more: what else is drawn (in his frame), say } ---------------------------------------------
// The yo-yo: thrown down out of his hand, spinning at the end of its string, tugged and up again into his fist
const HP_YOYO = { long: 0.78, down: 0.34, sleep: 1.05, up: 0.36, every: 2.6 };
function hpYoyoAt(t) {   // (how much of the string is out, 0 to 1)
      const Y = HP_YOYO, s = ((t % Y.every) + Y.every) % Y.every; if (s < Y.down) return (s / Y.down) ** 2; if (s < Y.down + Y.sleep) return 1;
      const k = (s - Y.down - Y.sleep) / Y.up; return k < 1 ? 1 - k * (2 - k) : 0;
    }
function hpYoyo(C) {
      const loose = []; C.u.traverse(o => { if (o.isMesh && /string/.test((o.material && o.material.name) || '')) loose.push(o); });   // (the end that hangs out of it as it lies on a shelf)
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([hpV(), hpV()]), new THREE.LineBasicMaterial({ color: 0xf8fafc })), a = hpV(), hub = hpV(); line.frustumCulled = false; C.more.add(line);
      C.end = () => loose.forEach(o => { o.visible = true; });
      let turn = 0, last = 0;
      return (t, P) => {
        const Y = HP_YOYO, out = hpYoyoAt(t), s = ((t % Y.every) + Y.every) % Y.every, tug = hpEase((s - 0.95) / 0.25) * (1 - hpEase((s - 1.5) / 0.4)), back = hpEase((s - 1.9) / 0.5), y = 1.42 - 0.2 * hpEase(s / 0.3) + 0.12 * tug + 0.2 * back - 0.12 * back * (1 - back);
        P.r = hpV(0.36, y, 0.5); P.gr = 0.75 - 0.35 * hpEase(out * 4); P.p.set(0.36, y - 0.03 - Y.long * out, 0.5);
        turn += (t - last) * (out > 0.02 ? 26 : 0); last = t; P.q.setFromEuler(new THREE.Euler(0, 0, -turn));
        loose.forEach(o => { o.visible = out < 0.02; }); line.visible = out > 0.02; hub.copy(P.p); a.copy(P.r); a.y -= 0.03; setLineEnds(line, a, hub);
      };
    }
// Thrown up high with both hands and caught: a big ball
const HP_TOSS = { hold: 1.3, air: 0.95, g: 15.7 };   // (1.8 u up: over his head and out before him)
function hpToss(C) {
      const z = 0.34 + C.h.z, w = C.h.x; let spin = 0, last = 0;
      return (t, P) => {
        const T = HP_TOSS, every = T.hold + T.air, s = t % every, up = s > T.hold, k = up ? (s - T.hold) / T.air : 0, j = s / T.hold, dip = up ? 0 : -0.14 * Math.sin(Math.PI * Math.min(1, j / 0.95)) ** 2, throwUp = 0.1 * hpEase((j - 0.85) / 0.15) * (up ? 0 : 1);
        const y = 1.14 + dip + throwUp, h = up ? 0.1 * (1 - k) + T.g * T.air * T.air / 2 * k * (1 - k) : 0;
        P.p.set(0, y + h, z + (up ? 0.32 * Math.sin(Math.PI * k) : 0)); if (up) spin += (t - last) * 5; last = t; P.q.setFromEuler(new THREE.Euler(spin, 0, 0));
        const open = up ? 0.07 * Math.sin(Math.PI * k) : 0, hy = up ? 1.14 + 0.1 * (1 - hpEase(k * 1.6)) : y;
        P.l = hpV(-w - open, hy, z); P.r = hpV(w + open, hy, z); P.nl = hpV(-1, -0.25, 0).normalize(); P.nr = hpV(1, -0.25, 0).normalize(); P.gl = P.gr = 0.12;
      };
    }
// The frisbee: drawn back across him, thrown out over the grass, round and back to him on the air, caught in both hands (room for it: hobbyOpenSpot(6))
const HP_DISC = { aim: 1.3, swing: 0.22, fly: 2.7, far: 4.6, wide: 1.5, every: 5.2 };
function hpDiscAt(k, out) {   // (k 0 to 1 of the flight, in his frame)
      const D = HP_DISC, e = 1 - (1 - k) ** 1.25, s = Math.sin(Math.PI * e); return out.set(0.62 * (1 - k) + D.wide * Math.sin(2 * Math.PI * e), 1.34 + 1.15 * s - 0.09 * k, 0.6 + D.far * s ** 1.15);
    }
function hpDisc(C) {
      let spin = 0, last = 0; const w = C.h.x, V0 = hpV();
      return (t, P) => {
        const D = HP_DISC, s = t % D.every, k = (s - D.aim - D.swing) / D.fly, fly = k >= 0 && k < 1, dt = t - last; last = t;
        const back = hpEase((s - 0.5) / 0.6), go = hpEase((s - D.aim) / D.swing), caught = hpEase((s - D.aim - D.swing - D.fly) / 0.5);
        if (fly) { hpDiscAt(k, P.p); spin += dt * 20; P.q.setFromEuler(new THREE.Euler(0.12, spin, -0.4 * Math.sin(2 * Math.PI * k), 'ZXY')); const come = hpEase((k - 0.72) / 0.2); P.r = hpV(0.62 - 0.38 * come - 0.2 * (1 - come) * hpEase(k * 5), 1.36 - 0.3 * hpEase(k * 5) * (1 - come) - 0.1 * come, 0.6); P.l = hpV(-0.42 + 0.18 * come, 1.05 + 0.2 * come, 0.42 + 0.18 * come); P.gl = P.gr = 0.2; P.nl = hpV(-1, -0.3, 0).normalize(); P.nr = hpV(1, -0.3, 0).normalize(); return; }
        // (held level before him; drawn back to his -x side by its far rim in one hand; out)
        const y = s < D.aim ? 1.2 : 1.25; P.p.set(0, y, 0.34 + w).lerp(V0.set(-0.2, 1.16, 0.4 + 0.3 * w), back * (1 - go)).lerp(V0.set(0.62 - w * 0.9 + w, 1.34, 0.6), s < D.aim ? 0 : go * (k < 1 ? 1 : 0));
        if (k >= 1) P.p.lerpVectors(hpDiscAt(1, V0), hpV(0, 1.2, 0.34 + w), caught); P.q.setFromEuler(new THREE.Euler(0, spin, 0));
        const one = k < 0 ? back : 0; P.r = P.p.clone().add(hpV(w * 0.96, 0, 0)); P.nr = hpV(1, -0.3, 0).normalize(); P.gr = 0.4 + 0.3 * one; P.l = P.p.clone().add(hpV(-w * 0.96, 0, 0)).lerp(hpV(-0.45, 1.05, 0.35), one); P.nl = hpV(-1, -0.3, 0).normalize(); P.gl = 0.35;
      };
    }
// On his open palm: the spinning top, set going by its stem, runs out and is set going again; the wind-up frog, wound up, hops
const HP_PALM = { wind: 0.9, run: 4.2 };
function hpOnPalm(C) {
      const frog = !(C.h.x < C.h.y * 1.4 && Math.abs(C.h.x - C.h.z) < 0.01); let turn = 0, last = 0;
      return (t, P) => {
        const T = HP_PALM, every = T.wind + T.run, s = t % every, on = s > T.wind, k = on ? (s - T.wind) / T.run : 0, away = on ? hpEase((s - T.wind) / 0.35) * (1 - hpEase((s - every + 0.45) / 0.4)) : 0, x = -0.1, y = 1.16, z = 0.48;
        P.l = hpV(x, y, z); P.nl = hpV(0, -1, 0); P.gl = 0.12;
        turn += (t - last) * (on ? 34 * (1 - k * k) : 6 * Math.sin(Math.PI * Math.min(1, s / T.wind))); last = t;
        const lean = frog ? 0 : on ? 0.3 * Math.max(0, k - 0.7) / 0.3 * (1 - hpEase((k - 0.94) / 0.06)) : 0, hop = frog && on && k < 0.8 ? Math.abs(Math.sin(t * 9)) * 0.06 : 0;
        P.p.set(x, y + 0.045 + C.h.y + hop, z);
        if (frog) P.q.setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)); else P.q.setFromEuler(new THREE.Euler(Math.sin(t * 7) * lean, 0, Math.cos(t * 7) * lean)).multiply(_hpQ.setFromAxisAngle(hpV(0, 1, 0), turn));
        P.r = hpV(x + 0.03 + 0.34 * away, y + 0.05 + (frog ? C.h.y : 2 * C.h.y) + (frog ? 0.02 : 0.05) - 0.12 * away, z + (frog ? -0.02 : 0)); P.gr = 0.75 - 0.4 * away; P.nr = null;
      };
    }
// Across him, its neck to his left: one hand on the strings, the other round the neck, going from place to place on it
function hpStrings(C) {
      const long = C.h.y > C.h.x, L = 2 * Math.max(C.h.x, C.h.y), deep = long ? C.h.z : C.h.y, N = hpV(Math.cos(0.3), Math.sin(0.3), 0), F = hpV(0, 0.12, 0.99).normalize(), U = hpV().crossVectors(F, N), big = L > 1.2;
      const strum = big ? -0.27 : -0.2, fret = big ? 0.1 : 0.17, mid = hpV(-0.1, 1.2, 0.31 + deep).addScaledVector(N, -strum * L), at = [0, 0.09, 0.05, 0.12];
      return (t, P) => {
        const b = t / 1.5, i = Math.floor(b), k = hpEase((b - i) / 0.18), f = fret + at[(i + 3) % 4] * (1 - k) + at[i % 4] * k, hit = Math.cos(t * 2 * Math.PI * 1.55);
        P.p.copy(mid); if (long) hpTurn(P.q, 'y', N, 'z', F); else hpTurn(P.q, 'x', N, 'y', F);
        P.l = mid.clone().addScaledVector(N, strum * L).addScaledVector(F, deep + 0.03).addScaledVector(U, 0.075 * hit); P.nl = F.clone(); P.gl = 0.3;
        P.r = mid.clone().addScaledVector(N, f * L).addScaledVector(F, deep - (big ? 0.06 : 0.03)); P.ar = N; P.gr = 0.72;
      };
    }
// The violin: on his shoulder under his chin, its neck out ahead in one hand, the bow in the other, drawn to and fro over the strings before the bridge
const HP_BOW = { long: 0.95, mid: 0.42, draw: 0.24, pace: 2.4 };
function hpViolin(C) {
      const L = 2 * C.h.y, N = hpV(0.45, -0.04, 0.89).normalize(), F = hpV(-0.12, 0.99, 0.05), B = hpV().crossVectors(N, F).normalize(), chin = hpV(0.17, 1.58, 0.2), mid = chin.clone().addScaledVector(N, L / 2), on = chin.clone().addScaledVector(N, 0.2 * L).addScaledVector(F, 0.055 * L / 1.035 + 0.004), at = [0, 0.05, 0.02, 0.07];
      const bow = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.45 }), part = (g, m, x, y) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, 0); o.castShadow = true; bow.add(o); };   // (from his fist along -x of its own, the hair under the stick)
      const len = HP_BOW.long; part(new THREE.CylinderGeometry(0.007, 0.01, len, 8).rotateZ(-Math.PI / 2), wood, -len / 2, 0.035); part(new THREE.BoxGeometry(len - 0.09, 0.003, 0.014), new THREE.MeshStandardMaterial({ color: 0xf5f0e1, roughness: 0.9 }), -len / 2, 0.002); part(new THREE.BoxGeometry(0.06, 0.036, 0.016), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.5 }), -0.04, 0.018); part(new THREE.BoxGeometry(0.02, 0.045, 0.014), wood, -len + 0.01, 0.018);
      bow.name = 'violin bow'; C.more.add(bow); C.more.visible = false; hpTurn(bow.quaternion, 'x', B, 'y', F);
      return (t, P) => {
        const b = t / 1.3, i = Math.floor(b), k = hpEase((b - i) / 0.2), f = 0.53 + at[(i + 3) % 4] * (1 - k) + at[i % 4] * k, d = HP_BOW.mid + HP_BOW.draw * Math.sin(t * HP_BOW.pace); C.more.visible = P.k > 0.98;
        P.p.copy(mid); hpTurn(P.q, 'y', N, 'z', F); bow.position.copy(on).addScaledVector(B, d); P.l = bow.position.clone().addScaledVector(B, -0.03).addScaledVector(F, 0.03); P.al = B; P.gl = 0.8;
        P.r = chin.clone().addScaledVector(N, f * L).addScaledVector(F, C.h.z * 0.4); P.ar = N; P.gr = 0.7;
      };
    }
// At his mouth between both hands, to and fro along it; a flute across him, his lips at its plate; a pipe straight down ahead of him
function hpBlow(C) {
      const L = 2 * C.h.x, name = String(C.name), flute = /flute|piccolo/.test(name) && !/pan/.test(name), pipe = !flute && L > 0.4 && C.h.x > 3 * C.h.z, M = hpV(), F = hpV(), X = hpV(), Y = hpV(0, 1, 0);
      return (t, P) => {
        hpFace(keloMouth, M); hpAhead(F); hpAhead(X, 1, 0, 0); hpAhead(Y, 0, 1, 0); const play = Math.sin(t * 2.1) * 0.6 + Math.sin(t * 3.7) * 0.4;
        if (flute) {
          const A = X.clone().addScaledVector(Y, 0.16).addScaledVector(F, -0.08).normalize(), on = (d, up) => M.clone().addScaledVector(A, d).addScaledVector(F, 0.03).addScaledVector(Y, -0.02 + up);   // (the way to its lip end: to his left)
          P.p.copy(on(-0.38 * L, 0)); hpTurn(P.q, 'x', A, 'y', Y); P.r = on(-0.1 * L - 0.02, 0.012 * play); P.l = on(-0.42 * L, -0.012 * play); P.al = P.ar = A; P.gl = 0.6 + 0.1 * play; P.gr = 0.6 - 0.1 * play;
        } else if (pipe) {
          const A = F.clone().multiplyScalar(-0.62).addScaledVector(Y, 0.78).normalize(), on = d => M.clone().addScaledVector(F, 0.02).addScaledVector(A, -d);
          P.p.copy(on(L / 2)); hpTurn(P.q, 'x', A, 'y', F); P.l = on(0.32 * L).addScaledVector(X, -0.02); P.r = on(Math.min(0.62 * L, 0.45)).addScaledVector(X, 0.02); P.al = P.ar = A; P.gl = 0.62 + 0.1 * play; P.gr = 0.62 - 0.1 * play;
        } else {
          const side = 0.03 * play, w = C.h.x + 0.012, z = C.h.z + 0.012;
          P.p.copy(M).addScaledVector(F, z).addScaledVector(X, side).addScaledVector(Y, -0.03); hpTurn(P.q, 'z', F.clone().negate(), 'y', Y);
          P.l = P.p.clone().addScaledVector(X, -w).addScaledVector(F, 0.03).addScaledVector(Y, -0.01); P.r = P.p.clone().addScaledVector(X, w).addScaledVector(F, 0.03).addScaledVector(Y, -0.01); P.nl = X.clone().negate().addScaledVector(F, 0.5).normalize(); P.nr = X.clone().addScaledVector(F, 0.5).normalize(); P.gl = P.gr = 0.45;
        }
      };
    }
// Before his belly on a strap round his neck, both hands on top of it in turn: a drum, bongos, a keyboard
function hpDrum(C) {
      const keys = C.h.x > 2 * C.h.z, z = 0.33 + C.h.z, y = keys ? 1.16 : 1.2 - C.h.y, top = y + C.h.y, w = C.h.x * 0.97;
      const strap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([keys ? hpV(-0.2, top - 0.02, z - C.h.z + 0.02) : hpV(-w, top - 0.03, z), hpV(keys ? -0.19 : -0.24, 1.5, 0.27), hpV(-0.17, 1.73, 0.06), hpV(0, 1.73, -0.1), hpV(0.17, 1.73, 0.06), hpV(keys ? 0.19 : 0.24, 1.5, 0.27), keys ? hpV(0.2, top - 0.02, z - C.h.z + 0.02) : hpV(w, top - 0.03, z)]), 36, 0.013, 6), new THREE.MeshStandardMaterial({ color: 0x3f2a1a, roughness: 0.85 }));
      strap.name = 'instrument strap'; C.more.add(strap); C.more.visible = false;
      return (t, P) => {
        C.more.visible = P.k > 0.98; P.p.set(0, y, z); P.q.identity(); if (keys) P.q.set(0, 1, 0, 0); /* (the keys to him, not away) */ const beat = t * 2.6, hit = h => Math.max(0, Math.sin(Math.PI * (beat + h))) ** 2, x = keys ? 0.5 * C.h.x : 0.4 * C.h.x, drift = keys ? 0.12 * Math.sin(t * 0.9) : 0;
        P.l = hpV(-x + drift, top + 0.035 + (keys ? 0.04 : 0.13) * hit(0), z - 0.02); P.r = hpV(x + drift, top + 0.035 + (keys ? 0.04 : 0.13) * hit(1), z - 0.02); P.nl = hpV(0, 1, 0); P.nr = hpV(0, 1, 0); P.gl = P.gr = keys ? 0.3 : 0.1;
      };
    }
// Held up by its rim in one hand and patted with the other (a tambourine)
function hpTambourine(C) {
      return (t, P) => {
        const s = Math.max(0, Math.sin(t * 2 * Math.PI * 1.5)) ** 2, shake = 0.12 * Math.sin(t * 2 * Math.PI * 3) * s; P.p.set(0.14, 1.32, 0.52); P.q.setFromEuler(new THREE.Euler(0, shake, Math.PI / 2)); 
        P.r = hpV(0.14, 1.32 - C.h.x * 0.93, 0.52); P.ar = hpV(0, 0, 1); P.gr = 0.8; P.l = hpV(0.14 - C.h.y - 0.03 - 0.16 * (1 - s), 1.32, 0.54); P.nl = hpV(-1, 0, 0); P.gl = 0.1;
      };
    }
// Drawn apart and pressed together between his hands (an accordion)
function hpSqueeze(C) {
      return (t, P) => { const k = 1 + 0.16 * Math.sin(t * 1.9); C.g.scale.x = 1 + (k - 1) * P.k; P.p.set(0, 1.18, 0.33 + C.h.z); P.q.identity(); const w = C.h.x * C.g.scale.x; P.l = hpV(-w, 1.18, P.p.z); P.r = hpV(w, 1.18, P.p.z); P.nl = hpV(-1, 0, 0); P.nr = hpV(1, 0, 0); P.gl = P.gr = 0.3; };
    }
// At his eyes for a while, down again to see where to look next: binoculars, a camera held in the hands; a kaleidoscope at one eye, turned
function hpLook(C) {
      const one = /kaleidoscope|spyglass/.test(C.name), axis = C.h.x >= C.h.z && !/camera|polaroid/.test(C.name) ? 'x' : 'z', far = axis === 'x' ? C.h.x : C.h.z, wide = axis === 'x' ? C.h.z : C.h.x, E = hpV(), E2 = hpV(), F = hpV(), X = hpV(), Y = hpV();
      return (t, P) => {
        const s = t % 7, up = hpEase(s / 0.8) * (1 - hpEase((s - 5.6) / 0.8)), cam = axis === 'z'; hpAhead(F); hpAhead(X, 1, 0, 0); hpAhead(Y, 0, 1, 0);
        hpFace(keloLeftEye, E); if (!one) E.add(hpFace(keloRightEye, E2)).multiplyScalar(0.5);
        const at = E.clone().addScaledVector(F, far + 0.02).addScaledVector(Y, cam ? -0.01 : 0), low = hpV(one ? -0.12 : 0, 1.36, 0.5 + (one ? 0.05 : 0)); P.p.lerpVectors(low, at, up);
        const look = hpV(0, 0, 1).lerp(F, up), upY = hpV(0, 1, 0).lerp(Y, up), side = hpV(1, 0, 0).lerp(X, up).normalize(); hpTurn(P.q, axis, look, 'y', upY);
        if (one) { P.q.multiply(_hpQ.setFromAxisAngle(axis === 'x' ? hpV(1, 0, 0) : hpV(0, 0, 1), 0.7 * Math.sin(t * 1.3))); P.l = P.p.clone().addScaledVector(look, -0.15 * far); P.al = look; P.gl = 0.78; return; }
        P.l = P.p.clone().addScaledVector(side, -wide - 0.012); P.r = P.p.clone().addScaledVector(side, wide + 0.012); P.nl = side.clone().negate(); P.nr = side.clone(); P.gl = P.gr = 0.42;
      };
    }
// A camera on its own legs: stood on the ground before him, one hand at its side, the other goes to the focus and back
function hpPlateCamera(C) {
      const box = new THREE.Box3(); C.g.updateMatrixWorld(true); C.u.traverse(o => { if (o.isMesh && /camera/.test(o.name + ' ' + ((o.material && o.material.name) || ''))) box.expandByObject(o); }); if (box.isEmpty()) box.set(hpV(-0.2, 0.6 * C.h.y, -0.2), hpV(0.2, C.h.y, 0.2));
      // (the model's x is the way it looks: his z; the model's z then runs to his right)
      const z = 0.44 - box.min.x, x = (box.min.z + box.max.z) / 2, wide = (box.max.z - box.min.z) / 2, dy = () => { const a = keloGroup.localToWorld(hpV(x, 0, z)); return (typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(a.x, a.z) : keloGroup.position.y) - keloGroup.position.y; }, low = dy();
      // (the camera itself above its legs: his hands low on its back at either side, his face behind its glass)
      const top = C.h.y + box.min.y + 0.35 * (box.max.y - box.min.y);
      return (t, P) => {
        P.p.set(x, C.h.y + low, z); hpTurn(P.q, 'x', hpV(0, 0, 1), 'y', hpV(0, 1, 0)); const f = hpEase(((t % 5) - 1) / 0.6) * (1 - hpEase(((t % 5) - 3.2) / 0.6)), s = wide + 0.02;
        P.l = hpV(-s, low + top, 0.52); P.r = hpV(s, low + top - 0.02, 0.5 + 0.1 * f); P.nl = hpV(-1, 0, 0); P.nr = hpV(1, 0, 0); P.gl = 0.3; P.gr = 0.3 + 0.35 * f;
      };
    }
// Held out by its handle towards what is to be heard, from one side to the other
function hpListen(C) {
      return (t, P) => {
        const a = 0.35 * Math.sin(t * 0.6), F = hpV(Math.sin(a), 0.12, Math.cos(a)).normalize(); hpTurn(P.q, 'x', F, 'y', hpV(0, 1, 0)); const G = hpV(-0.7 * C.h.x, -0.45 * C.h.y, 0).applyQuaternion(P.q); P.r = hpV(0.22, 1.38, 0.46); P.p.copy(P.r).sub(G); P.ar = hpV(0, 1, 0).applyQuaternion(P.q); P.gr = 0.82;
      };
    }
// Turned over between his palms a quarter at a time, looked at from every side (a puzzle, and whatever else is small enough)
function hpTurnOver(C) {
      return (t, P) => {
        const b = t / 1.3, i = Math.floor(b), a = (i + hpEase((b - i) / 0.5)) * Math.PI / 2, y = 1.3, z = 0.36 + Math.hypot(C.h.y, C.h.z), w = C.h.x + 0.01, n = 0.02 * Math.sin(Math.PI * Math.min(1, (b - i) / 0.5));
        P.p.set(0, y, z); P.q.setFromEuler(new THREE.Euler(a, 0, 0)); P.l = hpV(-w, y + n, z - n); P.r = hpV(w, y - n, z + n); P.nl = hpV(-1, 0, 0); P.nr = hpV(1, 0, 0); P.gl = P.gr = 0.3;
      };
    }
// The skateboard: down on the ground, a foot on it, rolled to and fro under the ball of his foot, his arms out for balance
function hpSkate(C) {
      const at = z => { const a = keloGroup.localToWorld(hpV(0.14, 0, z)); return (typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(a.x, a.z) : keloGroup.position.y) - keloGroup.position.y; }, foot = hpV();
      const fn = () => foot.set(0.14, C.g.position.y - C.h.y + 0.1 * 1.6, 0.34 + 0.12 * Math.sin(C.t * 2.2)) && keloGroup.localToWorld(foot); let on = false;
      C.end = () => { if (typeof keloFootOn !== 'undefined' && keloFootOn.fn === fn) keloFootOn.fn = null; };
      return (t, P) => {
        C.t = t; const z = 0.42 + 0.12 * Math.sin(t * 2.2), put = P.k > 0.98; P.p.set(0.14, at(z) + C.h.y, z); hpTurn(P.q, 'x', hpV(0, 0, 1), 'y', hpV(0, 1, 0)); 
        if (put && !on && typeof keloFootOn !== 'undefined') { on = true; keloFootOn.fn = fn; } if (P.out && on) { C.end(); }
        const down = 1 - hpEase((P.k - 0.6) / 0.4), b = 0.05 * Math.sin(t * 2.2 + 0.6); P.l = hpV(-0.72 + 0.4 * down, 1.24 + b - 0.4 * down, 0.2 + 0.25 * down); P.r = hpV(0.74 - 0.4 * down, 1.24 - b - 0.4 * down, 0.2 + 0.25 * down); P.gl = P.gr = 0.15;
      };
    }

const HOBBY_PLAYS = [
  [/yo-?yo/, hpYoyo], [/skate ?board/, hpSkate], [/spinning top|\btop\b|wind-?up|clockwork/, hpOnPalm], [/frisbee|flying disc/, hpDisc], [/\bball\b/, hpToss],
  [/tambourine/, hpTambourine], [/accordion|concertina/, hpSqueeze], [/\bdrums?\b|bongos?|piano|keyboard|xylophone/, hpDrum], [/violin|viola|fiddle/, hpViolin], [/guitar|ukulele|banjo|mandolin/, hpStrings],
  [/harmonica|flute|piccolo|recorder|clarinet|ocarina|kazoo|whistle|pan ?pipes?/, hpBlow], [/microphone/, hpListen], [/binoculars|spyglass|kaleidoscope|polaroid|camera(?!.*(film|drone|bag|strap))/, hpLook], [/puzzle|rubik|kalimba|slinky|marbles/, hpTurnOver]
];
function hobbyPlayOf(tool) { const t = String(tool || '').toLowerCase(), hit = HOBBY_PLAYS.find(q => q[0].test(t)); return hit ? hit[1] : null; }

// He begins with what he has in his hands. False: nothing of his is known to be played with (the old pose stays)
function startHobbyPlay(hobby) {
      const obj = typeof carriedObject !== 'undefined' ? carriedObject : null; if (!obj || !keloGroup || !keloLeftHand || !keloHead || typeof setKeloReach !== 'function') return false;
      const name = String(obj.userData.itemName || hobby.tool || '').toLowerCase(); let make = hobbyPlayOf(name) || hobbyPlayOf(hobby.tool); if (!make) return false;
      const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), g = new THREE.Group(), more = new THREE.Group(), c = hpV(), h = hpV(), box = new THREE.Box3();
      hobbyTakeAway(); obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.updateMatrixWorld(true); box.setFromObject(obj); box.getCenter(c); box.getSize(h).multiplyScalar(0.5); obj.position.copy(c).negate(); g.add(obj); g.name = 'hobby thing'; p0.add(c.applyQuaternion(q0));
      if (make === hpLook && h.y > 0.6) make = hpPlateCamera;
      const C = { h, u: obj, g, more, name, end: null }, ran = keloClock(), P = { p: hpV(), q: new THREE.Quaternion(), k: 0, out: false }; const play = make(C); keloGroup.add(g, more); let ending = null;   // (made while it stands at the origin: its parts are measured in its own frame)
      if (state.proceduralMotion) Object.assign(state.proceduralMotion, { headPitch: make === hpBlow || make === hpLook ? 0 : 0.16, headYawSpeed: 0.35, headTiltAmp: 0.04, armWaveAmp: 0, armRaiseOffset: 0, bodyBounceAmp: 0.008, clip: null });
      // (once a frame, before his arms are set: they ask for the same moment)
      const side = hpV(h.x, 0, 0), pose = () => {
        const s = ran() / 1000; P.out = Boolean(ending); P.k = Math.min(hpEase(s / HP_IN), ending ? 1 - hpEase(ending() / 1000 / HP_OUT) : 1); P.l = P.r = P.gl = P.gr = P.al = P.ar = P.nl = P.nr = null;
        play(Math.max(0, s - HP_IN), P);
        if (P.k < 1) { const e = P.k; P.p.lerpVectors(p0, hpV().copy(P.p), e); P.q.copy(_hpQ.copy(q0).slerp(P.q, e)); for (const [w, u] of [['l', -1], ['r', 1]]) { const hold = hpV().copy(side).multiplyScalar(u).applyQuaternion(q0).add(p0); hold.x = u * Math.min(0.4, Math.max(0.03, u * hold.x)); if (P[w]) P[w].lerpVectors(hold, P[w].clone(), e); } }
        g.position.copy(P.p); g.quaternion.copy(P.q);
      };
      const reach = () => {
        keloGroup.updateMatrixWorld(true); const R = { own: true }, w = v => keloGroup.localToWorld(v), d = v => v.clone().applyQuaternion(keloGroup.quaternion);
        R.l = P.l ? w(P.l) : null; R.r = P.r ? w(P.r) : null; if (P.gl !== null) R.gl = P.gl; if (P.gr !== null) R.gr = P.gr;
        if (P.k > 0.5) for (const n of ['al', 'ar', 'nl', 'nr']) if (P[n]) R[n] = d(P[n]); return R;
      };
      setKeloReach(reach, 20 * 60000, { held: true });
      hobbyAway.stop = () => { clearKeloReach(reach); if (C.end) C.end(); if (g.parent) g.parent.remove(g); g.remove(obj); if (more.parent) more.parent.remove(more); more.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); obj.position.copy(p0).sub(c); obj.quaternion.copy(q0); };
      hobbyProps.userData.land = () => { ending = keloClock(); return new Promise(r => setTimeout(r, HP_OUT * 1000 + 60)); };
      pose(); hobbyPropUpdate = pose;
      return true;
    }

const _hpS = new THREE.Vector3(), _hpS2 = new THREE.Vector3();
// --- The skateboard, ridden: on a paved place, pushed twice, knees bent as it rolls, braked, turned round under him, and back --------------------------------------------
// He looks where he rolls: whoever or whatever comes onto his way (his dog, a ball, a scooter, somebody) he brakes for, steps off beside the board and waits;
// is it still there after a while he turns round and rolls the other way.
const HP_SKATE = { push: 1.8, top: 2.5, slow: 2.27, hard: 6.8, turn: 1.1, half: 0.62, low: 0.25, wide: 0.5, wideMover: 0.9, calm: 0.8, patience: 6 };
// One step of it. S: L, how long his run is; d, how far along it he is; v; does: 'wait' (off the board), 'go', 'brake', 'turn'; t: how long he has done that.
// room: how far he may roll before he must stand, because of what is on his way (Infinity: nothing is)
function hpSkateNew(L) { return { L, d: 0, v: 0, does: 'wait', t: HP_SKATE.calm, dir: 1, idle: 0 }; }
function hpSkateStep(S, dt, room) {
      const K = HP_SKATE, end = S.L - S.d, left = Math.max(0, Math.min(end, room)), say = w => { S.does = w; S.t = 0; }; S.t += dt;
      if (S.does === 'wait') {
        S.v = 0; if (room < 1.2 && end > 1.2) { S.calm = 0; if (S.t > K.patience && S.idle < 1 && S.d > 1.2) { S.idle++; say('turn'); } return S; }
        S.calm = (S.calm === undefined ? K.calm : S.calm) + dt; if (S.calm >= K.calm) say(end > 1.2 ? 'go' : 'turn'); return S;
      }
      if (S.does === 'turn') { if (S.t >= K.turn) { S.dir = -S.dir; S.d = S.L - S.d; S.calm = K.calm; say('wait'); } return S; }
      const v = S.v; if (S.does === 'go') { S.v = Math.min(K.top, v + K.top / K.push * dt); if (S.v * S.v / (2 * K.slow) + S.v * dt >= left) S.does = 'brake'; }
      if (S.does === 'brake') S.v = Math.max(0, v - Math.min(K.hard, Math.max(K.slow, left > 1e-3 ? v * v / (2 * left) : K.hard)) * dt);
      const go = Math.min((v + S.v) / 2 * dt, end); S.d += go; if (go > 0) S.idle = Math.max(0, S.idle - go);
      if (S.does === 'brake' && S.v < 0.06) { S.v = 0; if (S.L - S.d < 0.3) say('turn'); else { S.calm = 0; say('wait'); } }
      return S;
    }
// What is on his way from p along yaw, up to `far` u: how far he may roll, and what it is. Everything drawn that is not his own, and who has no still shape: his dog, his robot friend, the ball
const _hpWay = { room: Infinity, what: null };
// What was only just put down here, or a vehicle that came a moment ago, is not in the index before its round comes by (js/solid.js, seconds): too late for one who rolls. They are looked at at once
const _hpNews = { last: null, n: 0, at: new Map() };
function hobbySkateNews(p) {
      const N = _hpNews, kids = scene.children, look = o => o.traverseVisible(q => { if (q.isMesh && !q.isInstancedMesh && solidThing(q)) { q.updateWorldMatrix(true, false); solidLookAll(q); } });
      if (N.last !== kids[kids.length - 1] || N.n !== kids.length) { for (let i = kids.length - 1; i >= Math.max(0, kids.length - 12); i--) { const o = kids[i]; if (o !== keloGroup && !o.userData.solidLiving && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 8) look(o); } N.last = kids[kids.length - 1]; N.n = kids.length; }
      if (typeof vehicleMeshes !== 'undefined') for (const id in vehicleMeshes) {
        const m = vehicleMeshes[id]; if (!m || !m.parent || Math.hypot(m.position.x - p.x, m.position.z - p.z) > 12) { N.at.delete(id); continue; }
        const w = N.at.get(id), k = m.position.x + 1e4 * m.position.z + m.rotation.y; if (w !== k) { N.at.set(id, k); look(m); }
      }
    }
function hobbySkateRoom(p, yaw, far, own) {
      const K = HP_SKATE, W = _hpWay; W.room = Infinity; W.what = null; if (typeof solidNear !== 'function' || typeof solidRoom !== 'function') return W; hobbySkateNews(p);
      const sx = Math.sin(yaw), sz = Math.cos(yaw), y = keloFloorAt(p.x, p.z), r = K.wideMover, ex = p.x + sx * far, ez = p.z + sz * far, mx = (p.x + ex) / 2, mz = (p.z + ez) / 2, reach = far / 2 + r;
      const all = solidNear(Math.min(p.x, ex) - r, y + 0.1, Math.min(p.z, ez) - r, Math.max(p.x, ex) + r, y + SOLID.TOP, Math.max(p.z, ez) + r, [...solidOwn(), ...own]), still = [], movers = [];
      for (const q of all) (solid.frames - q.moved < 90 || solidVehicle(q.o) ? movers : still).push(q);
      const put = (o, x, z, k, y0, y1, to = movers) => { if (Math.hypot(x - mx, z - mz) < reach + k && y0 < y + SOLID.TOP && y1 > y + 0.1) to.push({ o, i: -1, round: k, x, z, b: [x - k, y0, z - k, x + k, y1, z + k], moved: solid.frames }); };
      for (const give of solid.living) give(mx, mz, reach, put);
      // (his dog and his robot friend: one that stands beside his way is passed, one that runs is given room)
      for (const c of [typeof companionPet !== 'undefined' && companionPet, typeof companionBot !== 'undefined' && companionBot]) if (c && c.pos && c.group && c.group.visible) {
        const w = _hpNews.at.get(c) || { x: c.pos.x, z: c.pos.z, f: -1e9 }; if (Math.hypot(c.pos.x - w.x, c.pos.z - w.z) > 0.08) { w.x = c.pos.x; w.z = c.pos.z; w.f = solid.frames; } _hpNews.at.set(c, w);
        put(c.group, c.pos.x, c.pos.z, 0.32, y, y + 1, solid.frames - w.f < 30 ? movers : still);
      }
      const F = typeof companionFetch !== 'undefined' && companionFetch, b = F && F.ball; if (b && b.state !== 'kelo') put(companionPet && companionPet.ball, b.x, b.z, 0.12, b.y - 0.12, b.y + 0.12);
      if (!still.length && !movers.length) return W;
      // (a kerb or a shop's step beside him is in the way of the board only, what is higher than that of his body as well)
      const foot = solid.foot, looks = [[still, K.low, 0.1], [still, K.wide, SOLID.FOOT], [movers, r, 0.1]].filter(q => q[0].length);
      for (let s = 0.2; s <= far && W.room === Infinity; s += 0.2) {
        const x = p.x + sx * s, z = p.z + sz * s, h = keloFloorAt(x, z);
        for (const [list, w, low] of looks) { solid.foot = low; const H = solidRoom(list, x, z, h, w); if (H.r) { W.room = Math.max(0, s - K.half - 0.1); W.what = H.r.o; break; } }
      }
      solid.foot = foot; return W;
    }
// The longest free stretch of the Shore Promenade, a paved footpath no vehicle comes on: { x, z, yaw, L } from its middle, or null
function hobbyPavedRun() {
      const r = typeof KELO_ROADS !== 'undefined' && typeof obstacleClearAt === 'function' ? KELO_ROADS.find(q => q.id === 'shore_promenade') : null; if (!r) return null;
      const [ax, az] = r.pts[0], [bx, bz] = r.pts[r.pts.length - 1], D = Math.hypot(bx - ax, bz - az), sx = (bx - ax) / D, sz = (bz - az) / D; let from = null, best = null;
      for (let d = 1; d <= D - 1; d += 0.5) {
        const x = ax + sx * d, z = az + sz * d, free = d < D - 1 && obstacleClearAt(x, z, 0.6); if (free && from === null) from = d;
        if ((!free || d + 0.5 > D - 1) && from !== null) { const L = d - from - 2 * HP_SKATE.half; if (L >= 5 && (!best || L > best.L)) best = { x: ax + sx * (from + d) / 2, z: az + sz * (from + d) / 2, yaw: Math.atan2(sx, sz), L }; from = null; }
      }
      if (best) best.L = Math.min(best.L, 10); return best;
    }
let hobbyRolls = false;   // (he is on the skateboard: his dog and his robot friend make way for him as they do when he walks, js/companions.js)
// Off the board: to the side where there is more room (the shop's wall is close on one)
function hobbySkateSide(p, yaw) {
      const room = s => { const x = p.x + Math.cos(yaw) * s, z = p.z - Math.sin(yaw) * s, y = keloFloorAt(x, z); return typeof solidRoom === 'function' ? solidRoom(solidStill(x, z, y, 0.8), x, z, y, 0.7).d : 0.7; };
      return room(-0.62) > room(0.62) + 0.02 ? -0.62 : 0.62;
    }
function startSkating(run) {
      const board = typeof carriedObject !== 'undefined' ? carriedObject : null; if (!run || !board || typeof keloHandoffSettled !== 'function') return false;
      const at0 = { x: state.botPos.x, z: state.botPos.z }, step = { x: Math.sin(run.yaw), z: Math.cos(run.yaw) }, q = new THREE.Quaternion(), ax = hpV(); S = hpSkateNew(run.L); let ran = null, was = 0, here = null, end = null, ended = false, side = 0, said = false, by = 0;
      const start = d => ({ x: run.x + step.x * d, z: run.z + step.z * d }), put = (p, yaw, up) => { const y = keloFloorAt(p.x, p.z); hpTurn(q, 'x', ax.set(Math.sin(yaw), up, Math.cos(yaw)), 'y', hpV(0, 1, 0)); board.quaternion.copy(q); board.position.set(p.x, y + Math.abs(up) * 0.3, p.z); };
      const does = c => { state.proceduralMotion = c ? { clip: c } : { headPitch: 0.1, headYawSpeed: 0.4, headTiltAmp: 0.05, armWaveAmp: 0, armRaiseOffset: 0, bodyBounceAmp: 0, spinSpeed: 0, crouchOffset: 0, sparkBurst: false, clip: null }; };
      // (set down right before him along the way he will go; he steps onto it)
      const lay = async () => {
        state.botRotY = run.yaw; await new Promise(r => setTimeout(r, 500)); const f = 0.75, x = at0.x + step.x * f, z = at0.z + step.z * f;
        await new Promise(done => { setCarriedObject(null, 0, { to: new THREE.Vector3(x, keloFloorAt(x, z), z), placed: () => done() }); setTimeout(done, 4000); }); await keloHandoffSettled(); if (ended) return;
        if (board.parent !== scene) scene.attach(board); const p0 = board.position.clone(), q0 = board.quaternion.clone(); hobbyAway = { obj: board, stop: () => { ended = true; hobbyRolls = false; does(null); if (board.parent) board.parent.remove(board); } };
        const c = keloClock(), from = { x: state.botPos.x, z: state.botPos.z }, to = start(-run.L / 2); for (let k = 0; k < 1 && !ended;) { k = Math.min(1, c() / 900); const e = hpEase(k); put({ x: p0.x + (to.x - p0.x) * e, z: p0.z + (to.z - p0.z) * e }, run.yaw, 0); q.copy(q0).slerp(board.quaternion, e); board.quaternion.copy(q); if (k > 0.5) { const g = hpEase((k - 0.5) * 2); state.botPos = { x: from.x + (to.x - from.x) * g, z: from.z + (to.z - from.z) * g }; state.targetPos = { ...state.botPos }; does('skateRide'); } await keloNextFrame(); }
        ran = keloClock(); was = 0; };
      lay();
      hobbyPropUpdate = () => {
        if (!ran || ended) return; if (here) put(here.p, here.yaw, here.up);   // (the board where he is drawn this frame)
        const now = ran() / 1000, dt = Math.min(0.1, now - was); was = now; const face = run.yaw + (S.dir < 0 ? Math.PI : 0), at = () => start(S.dir * (S.d - run.L / 2)), W = S.does === 'turn' ? null : hobbySkateRoom(at(), face, Math.min(4, S.L - S.d + 1), [board]);
        hpSkateStep(S, dt, W ? W.room : Infinity); if (S.does === 'wait' && end) { ended = true; end(); return; }
        const p = at(), w = S.does === 'turn' ? Math.min(1, S.t / HP_SKATE.turn) : 0, yaw = run.yaw + (S.dir < 0 ? Math.PI : 0) + Math.PI * hpEase(w), up = w > 0 && w < 1 ? 0.22 * Math.sin(Math.PI * w) : 0, off = S.does === 'wait' && S.t > 0.15 && S.d > 0 && W && W.room < 1.2;
        if (off && !said) { said = true; state.speechBubble = 'Something is in my way. I wait until it is past.'; renderAllUI(); } if (said && (S.does === 'go' || S.does === 'turn')) { said = false; state.speechBubble = S.does === 'go' ? 'My way is free again.' : 'It is still there. I roll the other way.'; renderAllUI(); }
        const pushes = S.does === 'go' && S.t < 1.6, to = off ? (by = by || hobbySkateSide(p, yaw)) : pushes ? 0.13 : 0; side += (to - side) * Math.min(1, dt * (off ? 5 : 9));   // (one foot on the middle of it: he stands so far beside it; and off it, both feet on the ground)
        if (!off) by = 0; hobbyRolls = true; does(Math.abs(side) > 0.3 ? null : pushes && S.t < 1.5 ? 'skatePush' : 'skateRide'); here = { p, yaw, up }; state.botRotY = yaw; state.botPos = { x: p.x + Math.cos(yaw) * side, z: p.z - Math.sin(yaw) * side }; state.targetPos = { ...state.botPos };
      };
      // (the run under way to its end, off it, and the board up from the ground again)
      hobbyProps.userData.land = async () => {
        if (ran && !ended) await Promise.race([new Promise(r => { end = r; }), new Promise(r => setTimeout(r, 12000))]); ended = true; hobbyRolls = false; hobbyPropUpdate = null; does(null); if (!board.parent) return;
        const c = keloClock(), a = { ...state.botPos }, y = state.botRotY, o = here ? here.p : a, b = { x: o.x - Math.sin(y) * 0.8, z: o.z - Math.cos(y) * 0.8 }; for (let k = 0; k < 1;) { k = Math.min(1, c() / 700); const e = hpEase(k); state.botPos = { x: a.x + (b.x - a.x) * e, z: a.z + (b.z - a.z) * e }; state.targetPos = { ...state.botPos }; await keloNextFrame(); }
        hobbyAway = null; if (!carriedObject) { setCarriedObject(board, 0, { lies: true }); await keloHandoffSettled(); }
      };
      return true;
    }

// --- The mural: a canvas on an easel before him, his can with its cap off, and the painting there where he has sprayed ---------------------------------------------------
const HP_SPRAY = { rows: 5, off: 0.24, w: 0.96, h: 0.72, brush: 74 };   // rows of strokes, how far the nozzle is off the canvas (u), its size, how wide a stroke is (px of the canvas)
// Where on the canvas he sprays at k (0 to 1 of the whole job): from the top row down, to and fro; u, v from 0 to 1
function hpSprayAt(k) { const S = HP_SPRAY, r = Math.min(S.rows - 1e-6, Math.max(0, k) * S.rows), i = Math.floor(r), f = r - i; return { u: 0.5 + (i % 2 ? -1 : 1) * (hpEase(f) - 0.5) * 0.9, v: 0.12 + (i + hpEase((f - 0.85) / 0.15)) / S.rows * 0.95 }; }
function startSpraying(mural, ms) {
      const can = typeof carriedObject !== 'undefined' ? carriedObject : null; if (!can || !keloRightHand || typeof placePaintEasel !== 'function') return false;
      const easel = placePaintEasel({ x: state.botPos.x, z: state.botPos.z, face: state.botRotY }, 'spray'); if (!easel) return false;
      const done = paintMuralCanvas(mural), live = paintLiveCanvas.getContext('2d'), ran = keloClock(), face = easel.userData.face, caps = [], at = hpV(), to = hpV(), dir = hpV(), hand = hpV(), up = hpV(0, 1, 0), q = new THREE.Quaternion(), S = HP_SPRAY;
      const stamp = (u, v, r) => { live.save(); live.beginPath(); live.arc(u * ART_W, v * ART_H, r, 0, Math.PI * 2); live.clip(); live.drawImage(done, 0, 0, ART_W, ART_H); live.restore(); paintEaselTexture.needsUpdate = true; };
      hobbyTakeAway(); can.position.set(0, 0, 0); can.quaternion.identity(); can.updateMatrixWorld(true); const tall = new THREE.Box3().setFromObject(can).getSize(hpV()).y;
      can.traverse(o => { if (o.isMesh && /cap/.test((o.material && o.material.name) || '')) caps.push(o); }); caps.forEach(o => { o.visible = false; });
      const mist = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: mural.palette[0], transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })); mist.name = 'spray mist'; hobbyProps.add(can, mist);
      if (state.proceduralMotion) Object.assign(state.proceduralMotion, { headPitch: 0.02, headYawSpeed: 0.3, headTiltAmp: 0.05, armWaveAmp: 0, armRaiseOffset: 0, bodyBounceAmp: 0.008, clip: null });
      let last = 0, k = 0, spraying = false;
      const reach = () => ({ l: null, r: hand, gr: 0.72, ar: up, own: true });
      const step = () => {
        const s = ran(); k = Math.min(1, s / ms); const w = hpSprayAt(k), f = k * S.rows % 1; spraying = k < 1 && s > 900 && f > 0.04 && f < 0.88; easel.updateMatrixWorld(true);
        // (the canvas's own x runs to his right as he looks at it. The lowest row he sprays from above, no lower than his arm goes, and more on the side of the hand that has the can)
        face.localToWorld(to.set((w.u - 0.5) * S.w, (0.5 - w.v) * S.h, 0)); face.localToWorld(at.set((w.u - 0.5) * S.w * 0.5 - 0.1, (0.5 - w.v) * S.h, S.off)); at.y = Math.max(at.y, keloGroup.position.y + 1.2); dir.copy(to).sub(at);
        hand.copy(at); hand.y -= tall * 0.42; can.position.copy(at); can.position.y -= tall * 0.8;
        const e = hpEase(s / 900); if (e < 1) { keloGroup.localToWorld(_hpS.set(0.33, 1.15, 0.45)); hand.lerpVectors(_hpS, _hpS2.copy(hand), e); can.position.copy(hand); can.position.y -= tall * 0.38; }
        mist.visible = spraying; if (spraying) { const L = dir.length(); mist.position.copy(at).addScaledVector(dir, 0.5); mist.scale.set(1, L, 1); mist.quaternion.copy(q.setFromUnitVectors(up, _hpS.copy(dir).multiplyScalar(-1 / L))); }
        if (spraying && s - last > 90) { last = s; mist.material.color.set(mural.palette[Math.floor(k * S.rows) % mural.palette.length]); stamp(w.u, w.v, S.brush); }
        if (k >= 1 && last !== -1) { last = -1; stamp(0.5, 0.5, ART_W); }
      };
      setKeloReach(reach, 20 * 60000, { held: true }); step();
      hobbyPropUpdate = step;
      hobbyAway.stop = () => { clearKeloReach(reach); caps.forEach(o => { o.visible = true; }); if (can.parent) can.parent.remove(can); mist.geometry.dispose(); mist.material.dispose(); };
      return true;
    }
// Done: the cap on, the can into the pack; the canvas comes off the easel into his hands as he takes it to the Museum (js/basements.js carryIntoMuseum)
async function sprayingOver() {
      hobbyGiveBack(); hobbyPropUpdate = null; if (hobbyProps) hobbyProps.visible = false;
      if (typeof setCarriedObject === 'function' && carriedObject) { setCarriedObject(null, 0, { pack: true }); if (typeof keloHandoffSettled === 'function') await keloHandoffSettled(); }
      if (typeof removePaintEasel === 'function') removePaintEasel();
    }
