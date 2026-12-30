// Kelo-bot-1 — js/laclip.js
// His acting roles play back in the Museum. A role's poster (js/lastudio.js) carries only replay data
// (state.la.roles[i].clip = { v, role, takes, skin }: a few bytes, so saves stay small); the scene itself
// comes from LA_ROLES (the set, his marks, beats and lines) and is rebuilt only when the viewer presses
// Play: a small player builds its own little scene (the set, lights, a stand-in Kelo-1 in his skin), draws
// it with the game's renderer into an offscreen target ~15 times a second, and shows the lines as
// subtitles. Pause, replay and close; closing throws the scene away again. Nothing of a clip is built or
// drawn before Play. Why replay data and not a recorded video: no recording cost during the shoot, a few
// bytes instead of megabytes, works the same in the browser, Electron and the phone apps, and needs no
// change to the Content-Security-Policy.
//
// Play from: the poster in the Museum (click it), or the "His films" list in the LA Expansion card.

const LA_CLIP_W = 480, LA_CLIP_H = 270, LA_CLIP_FPS = 15;
const laClip = { open: null, loopHooked: false };
let _laClipNdc = null, _laClipRay = null;

// The timeline of one take: walk to each mark, play the beat, hold; times in seconds
function laClipTimeline(role) {
      const marks = [{ x: -3.5, z: -11.5 }, { x: 0.5, z: -14.5 }, { x: 4.0, z: -12.5 }], out = [];
      const beats = Array.isArray(role.beats) && role.beats.length ? role.beats : [{ mark: 0, act: 'greet', line: '' }];
      let t = 1.2, at = marks[beats[0].mark] || marks[0];
      out.push({ t0: 0, t1: t, kind: 'slate' });
      beats.forEach((b, i) => {
        const m = marks[b.mark] || marks[0];
        if (i > 0) {
          // (round what stands in the set, as he did: js/lastudio.js LA_SETS)
          const from = marks.indexOf(at), to = marks.indexOf(m), V = typeof LA_SETS !== 'undefined' && LA_SETS[role.set] && LA_SETS[role.set].via, v = V && from !== to && (from !== 1 && to !== 1 ? V[2] : V[(from === 1 ? to : from) === 0 ? 0 : 1]), ways = v ? [{ x: v[0], z: v[1] }, m] : [m];
          for (const w of ways) { const dur = Math.hypot(w.x - at.x, w.z - at.z) / 1.6; out.push({ t0: t, t1: t + dur, kind: 'walk', from: at, to: w }); t += dur; at = w; }
        }
        out.push({ t0: t, t1: t + 3.2, kind: 'beat', at: m, mark: marks.includes(marks[b.mark]) ? b.mark : 0, act: b.act, line: b.line });
        t += 3.2;
      });
      out.push({ t0: t, t1: t + 1.2, kind: 'end', at });
      return { parts: out, len: t + 1.2, start: marks[beats[0].mark] || marks[0] };
    }

// Single frame-loop tick (hooks keloEveryFrame; falls back to rAF only when keloEveryFrame is absent)
function laClipTick(now) {
      const C = laClip.open;
      if (!C || C.wait) return;
      if ((C.paused || C.t >= C.tl.len) && !C.dirty) return;
      if (!C.dirty && C.last && now - C.last < 1000 / LA_CLIP_FPS) return;
      const dt = C.last ? Math.min(0.2, (now - C.last) / 1000) : 0;
      C.last = now;
      if (!C.paused) {
        C.t = Math.min(C.tl.len, C.t + dt);
        if (C.t >= C.tl.len) {
          C.paused = true;
          const dlg = typeof document !== 'undefined' && document.getElementById('laClipDialog');
          const btn = dlg && typeof dlg.querySelector === 'function' ? dlg.querySelector('[data-clip-play]') : null;
          if (btn) btn.textContent = 'Play';
        }
      }
      C.dirty = false;
      try { laClipFrame(C, dt); } catch (e) { console.warn('LA clip', e); }
    }
if (typeof keloEveryFrame === 'function') {
  keloEveryFrame(laClipTick);
  laClip.loopHooked = true;
}

// The player: a dialog with a canvas, Play/Pause, Replay, Close
function laClipOpen(roleRec) {
      const baseRole = LA_ROLES.find(r => r.id === (roleRec.clip ? roleRec.clip.role : roleRec.id));
      if (!baseRole) return false;
      const clip = roleRec.clip || {};
      const beats = Array.isArray(clip.beats) && clip.beats.length ? clip.beats
        : (baseRole.scripts && baseRole.scripts[clip.scriptIdx]) || baseRole.beats;
      const costume = clip.costume || (baseRole.costumes && (baseRole.costumes[clip.costumeIdx] || baseRole.costumes[0])) || null;
      const role = { ...baseRole, beats, costume };
      laClipClose();
      let dlg = document.getElementById('laClipDialog');
      if (!dlg) {
        dlg = document.createElement('div');
        dlg.id = 'laClipDialog';
        dlg.className = 'ui-dialog';
        dlg.setAttribute('role', 'dialog');
        dlg.setAttribute('aria-modal', 'true');
        dlg.setAttribute('aria-labelledby', 'laClipTitle');
        dlg.innerHTML = `<div class="ui-dialog-panel max-w-xl">
          <div class="ui-dialog-head"><h3 id="laClipTitle" class="ui-dialog-title">Film</h3>
          <button type="button" class="ui-icon-btn" data-clip-close aria-label="Close"><i class="ph-bold ph-x" data-hud-emoji="✕" aria-hidden="true"></i></button></div>
          <div style="position:relative"><canvas id="laClipCanvas" width="${LA_CLIP_W}" height="${LA_CLIP_H}" style="width:100%;border-radius:12px;background:#000;display:block" role="img" aria-label="Kelo-1's scene playing"></canvas>
          <div id="laClipSub" style="position:absolute;left:0;right:0;bottom:8px;text-align:center;color:#fff;font:600 14px Inter,Arial,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none"></div></div>
          <div class="ui-dialog-foot"><button type="button" class="ui-btn ui-btn-primary" data-clip-play>Pause</button><button type="button" class="ui-btn" data-clip-replay>Replay</button></div></div>`;
        document.body.appendChild(dlg);
        dlg.addEventListener('click', e => {
          const b = e.target.closest('button');
          if (e.target === dlg || (b && b.hasAttribute('data-clip-close'))) laClipClose();
          else if (b && b.hasAttribute('data-clip-play') && laClip.open) {
            if (laClip.open.t >= laClip.open.tl.len) {
              laClip.open.t = 0;
              laClip.open.paused = false;
            } else {
              laClip.open.paused = !laClip.open.paused;
            }
            laClip.open.last = 0;
            laClip.open.dirty = true;
            b.textContent = laClip.open.paused ? 'Play' : 'Pause';
          } else if (b && b.hasAttribute('data-clip-replay') && laClip.open) {
            laClip.open.t = 0;
            laClip.open.paused = false;
            laClip.open.last = 0;
            laClip.open.dirty = true;
            dlg.querySelector('[data-clip-play]').textContent = 'Pause';
          }
        });
        dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); laClipClose(); } });
      }
      const venueTag = role.location === 'backlot' ? ' · Backlot' : '';
      document.getElementById('laClipTitle').textContent = `${role.title} · ${role.genre}${venueTag} · starring Kelo-1`;
      dlg.querySelector('[data-clip-play]').textContent = 'Pause';
      dlg.classList.remove('hidden');
      // build the little scene now (and only now — never before Play is pressed)
      const P = laClipBuild(role, clip.skin, costume);
      laClip.open = { ...P, role, t: 0, paused: false, dirty: true, last: 0, raf: 0, tl: laClipTimeline(role) };
      laClip.builds = (laClip.builds || 0) + 1;
      if (!laClip.loopHooked && typeof keloEveryFrame === 'function') {
        keloEveryFrame(laClipTick);
        laClip.loopHooked = true;
      }
      if (!laClip.loopHooked && typeof requestAnimationFrame === 'function') {
        const rafTick = now => {
          const C = laClip.open;
          if (!C) return;
          C.raf = requestAnimationFrame(rafTick);
          laClipTick(now);
        };
        laClip.open.raf = requestAnimationFrame(rafTick);
      }
      dlg.querySelector('[data-clip-play]').focus();
      return true;
    }

function laClipClose() {
      const C = laClip.open;
      const dlg = document.getElementById('laClipDialog');
      if (dlg) dlg.classList.add('hidden');
      if (!C) return;
      if (C.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(C.raf);
      // Dispose the stand-in figure first (owns its own textures & geometries)
      if (C.fig && typeof disposeKeloFigure === 'function') {
        try { disposeKeloFigure(C.fig); } catch (e) {}
      }
      // Dispose every geometry, non-shared material, and texture built for the clip
      if (typeof laDisposeObject === 'function') {
        laDisposeObject(C.scene);
      } else {
        const sharedMats = new Set(typeof laMaterials === 'function' ? Object.values(laMaterials()) : []);
        const mats = new Set(), texs = new Set();
        const mapKeys = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'alphaMap', 'aoMap', 'lightMap'];
        C.scene.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
            if (!m || sharedMats.has(m)) return;
            mats.add(m);
            mapKeys.forEach(k => { if (m[k]) texs.add(m[k]); });
          });
        });
        texs.forEach(t => { try { t.dispose(); } catch (e) {} });
        mats.forEach(m => { try { m.dispose(); } catch (e) {} });
      }
      C.rt.dispose();
      laClip.open = null;
      laClip.closes = (laClip.closes || 0) + 1;
    }

// The little scene: stage floor (or sunny backlot street), the set of the role, key/fill/rim lights, Kelo-1's figure
function laClipBuild(role, skin, costume) {
      const scene2 = new THREE.Scene();
      const isBacklot = role.location === 'backlot';
      const isNightBacklot = isBacklot && role.id === 'boulevard_heist';
      scene2.background = new THREE.Color(isBacklot ? (isNightBacklot ? 0x0f172a : 0x7ec8e8) : 0x0b0b0e);
      scene2.add(new THREE.HemisphereLight(isBacklot && !isNightBacklot ? 0xe0f2fe : 0xfff4e0, isBacklot ? 0x3b3834 : 0x202024, isBacklot && !isNightBacklot ? 1.15 : 0.85));
      const key = new THREE.DirectionalLight(isNightBacklot ? 0xddd6fe : 0xffffff, isBacklot && !isNightBacklot ? 2.8 : 2.4);
      key.position.set(-4, 8, -4); key.target.position.set(0, 1, -13); scene2.add(key, key.target);
      const rim = new THREE.DirectionalLight(0xbfd8ff, 1.0); rim.position.set(5, 6, -20); scene2.add(rim);
      const stage = { F: 0, g: new THREE.Group() };
      scene2.add(stage.g);
      const floorMat = new THREE.MeshStandardMaterial({ color: isBacklot ? 0x52525b : 0x3f3f46, roughness: 0.85 });
      floorMat.userData.laNoShare = true;
      laBox(stage.g, 30, 0.1, 30, floorMat, 0, -0.05, -12);
      // (the set as he played in it comes from its file: the film begins when it is there, at the latest after 8 s)
      const D = typeof LA_SETS !== 'undefined' && LA_SETS[role.set], asked = D ? laSetAsk(role.set) : null, rec = D && laStudioGlbCache.get(D.file), late = Boolean(rec && !rec.scene && !rec.failed);
      const set = late ? new THREE.Group() : laStageSet(stage, role.set);
      set.traverse(o => o.layers.set(0));
      if (late) Promise.race([asked, new Promise(r => setTimeout(r, 8000))]).catch(() => null).then(() => {
        const C = laClip.open; if (!C || C.scene !== scene2) return;
        C.set = laStageSet(stage, role.set); C.set.traverse(o => o.layers.set(0)); C.wait = false; C.last = 0; C.dirty = true;
      });
      // Studio Fresnel light stands flanking the set
      const M = typeof laMaterials === 'function' ? laMaterials() : null;
      const standMat = M ? M.steel : new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.7, roughness: 0.35 });
      const darkMat = M ? M.dark : new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 });
      const lensMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 2.2 });
      lensMat.userData.laNoShare = true;
      (isBacklot ? [] : [-6.8, 6.8]).forEach(lx => {   // (a street has none in the picture)
        const st = new THREE.Group(); st.position.set(lx, 0, -10.0);
        laCyl(st, 0.045, 0.055, 3.6, standMat, 0, 1.8, 0, 8);
        const hd = new THREE.Group(); hd.position.y = 3.7;
        laCyl(hd, 0.34, 0.38, 0.68, darkMat, 0, 0, 0, 10, { rx: Math.PI / 2 });
        laCyl(hd, 0.3, 0.3, 0.04, lensMat, 0, 0, 0.35, 10, { rx: Math.PI / 2, shadow: false });
        st.add(hd);
        hd.lookAt(0, 1.5, -13.5);
        stage.g.add(st);
      });
      // 3D Clapperboard for the opening slate beat
      const slateWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
      slateWhite.userData.laNoShare = true;
      const slate = new THREE.Group();
      laBox(slate, 0.46, 0.34, 0.03, darkMat, 0, 0, 0);
      laBox(slate, 0.38, 0.2, 0.01, slateWhite, 0, -0.04, 0.02, { shadow: false });
      const slateArm = new THREE.Group(); slateArm.position.set(-0.23, 0.17, 0);
      laBox(slateArm, 0.46, 0.07, 0.035, slateWhite, 0.23, 0.035, 0);
      for (let s = 0; s < 4; s++) laBox(slateArm, 0.06, 0.075, 0.04, darkMat, 0.06 + s * 0.11, 0.035, 0);
      slate.add(slateArm); slate.userData.arm = slateArm;
      scene2.add(slate);
      let fig = null;
      try { if (typeof buildKeloFigure === 'function') fig = buildKeloFigure(skin || (typeof keloEquippedSkinId === 'function' ? keloEquippedSkinId() : 'classic')); } catch (e) { fig = null; }
      if (fig) {
        if (costume && Array.isArray(costume.wear) && typeof laWearableMesh === 'function' && fig.head) {
          costume.wear.forEach(w => {
            const wm = laWearableMesh(w);
            if (wm) { wm.traverse(o => o.layers.set(0)); fig.head.add(wm); }
          });
        }
        scene2.add(fig.group);
      }
      const cam = new THREE.PerspectiveCamera(38, LA_CLIP_W / LA_CLIP_H, 0.1, 100);
      const rt = new THREE.WebGLRenderTarget(LA_CLIP_W, LA_CLIP_H);
      const canvas = document.getElementById('laClipCanvas');
      const ctx = canvas.getContext('2d');
      return { scene: scene2, set, wait: late, fig, slate, cam, rt, canvas, ctx, img: ctx.createImageData(LA_CLIP_W, LA_CLIP_H), px: new Uint8Array(LA_CLIP_W * LA_CLIP_H * 4) };
    }

// What he does with the set in a line, as in the shoot (js/lastudio.js LA_SETS): the thing he takes goes its way with his hand on it, what he pours runs, his
// hands are on the keys, the wheel; the parts that move, move
const _laClipV = { a: null };
function laClipAim(F, arm, elbow, hand, to) {
      const T = _laClipV.a ? _laClipV : Object.assign(_laClipV, { a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion(), x: new THREE.Vector3(1, 0, 0) });
      const l1 = elbow.position.length(), l2 = hand.position.length() + (typeof KELO_PALM === 'number' ? KELO_PALM : 0.05), v = T.a.copy(to); arm.parent.updateWorldMatrix(true, false); arm.parent.worldToLocal(v).sub(arm.position);
      const d = Math.min(l1 + l2 - 0.002, Math.max(0.12, v.length())), bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
      elbow.rotation.set(-bend, 0, 0); T.b.set(0, -l2, 0).applyAxisAngle(T.x, -bend).add(elbow.position).normalize(); arm.quaternion.setFromUnitVectors(T.b, v.normalize());
    }
function laClipWork(C, part, t, dt) {
      const set = C.set, F = C.fig; if (!set || !set.userData.play || typeof laSetKey !== 'function') return null;
      const key = part.kind === 'beat' ? laSetKey(set, part.act, part.mark) : null, Q = key && set.userData.play[key];
      if (C.part !== part) {
        C.part = part; const w = C.work; if (w && w.h) { w.h.position.copy(w.from); w.h.quaternion.copy(w.q0); w.flow.dry(); } if (w && w.H) w.H.at(0); C.work = null;
        if (part.kind === 'slate') { for (const n in set.userData.move) set.userData.move[n].goal = 0; for (const f of C.flows || []) f.empty(); }
        if (part.kind === 'beat') laSetMoves(set, part.act, part.mark);
        const h = key && set.userData.hand[key];
        if (Q && Q.hands) C.work = { H: laSetHands(set, Q.hands) };
        else if (h && Q.pour) { const D = { ry: Q.ry, ...Q.pour }; C.work = { h, D, from: h.position.clone(), q0: h.quaternion.clone(), way: laSetWay(D), flow: laSetStream(set, D) }; (C.flows = C.flows || []).push(C.work.flow); set.traverse(o => o.layers.set(0)); }
      }
      laSetTick(set, dt);
      const w = C.work, e = t - part.t0; if (!w || !F) return Q;
      const G = F.group, P = F.parts, L = [F.lArm, F.lElbow, P.keloLeftHand], R = [F.rArm, F.rElbow, P.keloRightHand], pts = [];
      if (w.H) { const o = w.H.at(e); for (const s in o) pts.push([o[s], null]); } else {
        const W = w.way.at(Math.max(0, Math.min(1.7, e * 1.5, (part.t1 - part.t0 - e) * 2.2)), t, w.from, w.q0); w.h.position.copy(W.p); w.h.quaternion.copy(W.q);
        if (e * 1.5 > 1.4 && part.t1 - t > 0.6) w.flow.run(W, dt); else w.flow.dry();
        pts.push([W.p.clone().applyMatrix4(set.matrixWorld), w.D.arm === 'r' ? R : L]); if (w.D.rest) pts.push([new THREE.Vector3(...w.D.rest).multiplyScalar(LA_U).applyMatrix4(set.matrixWorld), w.D.arm === 'r' ? L : R]);
      }
      // (he bends to what is far)
      G.rotation.order = 'YXZ'; G.rotation.y = Q.turn || 0; G.updateWorldMatrix(true, false); const far = Math.max(...pts.map(p => Math.hypot(p[0].x - G.position.x, p[0].z - G.position.z))); G.rotation.x = Math.max(0, Math.min(0.3, (far - 0.62) * 0.5)); G.updateWorldMatrix(true, true);
      const own = p => G.worldToLocal(p.clone()).x; if (!pts[0][1]) { pts.sort((a, b) => own(a[0]) - own(b[0])); if (pts.length > 1) { pts[0][1] = L; pts[1][1] = R; } else pts[0][1] = own(pts[0][0]) < 0.05 ? L : R; }
      if (L[2] && R[2]) for (const [p, A] of pts) laClipAim(F, ...A, p);
      return Q;
    }

// One frame: where he is and what he does at time t, the camera, the subtitle
function laClipFrame(C, dt = 0) {
      const t = C.t, part = C.tl.parts.find(p => t >= p.t0 && t < p.t1) || C.tl.parts[C.tl.parts.length - 1];
      let x = C.tl.start.x, z = C.tl.start.z, yaw = 0, sub = '';
      const F = C.fig;
      const k = (t - part.t0) / Math.max(0.001, part.t1 - part.t0);
      if (part.kind === 'walk') { x = part.from.x + (part.to.x - part.from.x) * k; z = part.from.z + (part.to.z - part.from.z) * k; yaw = Math.atan2(part.to.x - part.from.x, part.to.z - part.from.z); }
      else if (part.at) { x = part.at.x; z = part.at.z; }
      if (part.kind === 'slate') sub = k > 0.55 ? `"${C.role.title}" — *clap* — ACTION!` : `"${C.role.title}" — scene 1, take 1`;
      if (part.kind === 'beat') sub = part.line;
      if (part.kind === 'end') sub = 'CUT! That\'s a wrap.';
      if (F) {
        F.group.position.set(x, 0, z);
        F.group.rotation.y = yaw;
        // readable walk and acting poses (arms, elbows, legs, knees, head)
        const s = Math.sin(t * 6);
        F.lArm.rotation.set(0, 0, -0.12); F.rArm.rotation.set(0, 0, 0.12); F.head.rotation.set(0, 0, 0);
        if (F.lElbow) F.lElbow.rotation.set(0, 0, 0);
        if (F.rElbow) F.rElbow.rotation.set(0, 0, 0);
        if (F.lLeg) F.lLeg.rotation.set(0, 0, 0);
        if (F.rLeg) F.rLeg.rotation.set(0, 0, 0);
        if (F.lKnee) F.lKnee.rotation.set(0, 0, 0);
        if (F.rKnee) F.rKnee.rotation.set(0, 0, 0);
        if (part.kind === 'walk') {
          F.lArm.rotation.x = s * 0.5; F.rArm.rotation.x = -s * 0.5;
          if (F.lElbow) F.lElbow.rotation.x = -0.25;
          if (F.rElbow) F.rElbow.rotation.x = -0.25;
          if (F.lLeg) F.lLeg.rotation.x = -s * 0.55;
          if (F.rLeg) F.rLeg.rotation.x = s * 0.55;
          if (F.lKnee) F.lKnee.rotation.x = Math.max(0, s) * 0.5;
          if (F.rKnee) F.rKnee.rotation.x = Math.max(0, -s) * 0.5;
          F.group.position.y = Math.abs(s) * 0.05;
        }
        if (part.kind === 'beat') {
          if (part.act === 'greet') { F.rArm.rotation.z = 2.5 + Math.sin(t * 8) * 0.3; }
          else if (part.act === 'celebrate') { F.lArm.rotation.z = -2.6; F.rArm.rotation.z = 2.6; F.group.position.y = Math.max(0, Math.sin(t * 7)) * 0.25; }
          else if (part.act === 'think') { F.rArm.rotation.x = -1.6; if (F.rElbow) F.rElbow.rotation.x = -1.6; F.head.rotation.x = 0.15; }
          else if (part.act === 'inspect') { F.head.rotation.x = 0.35; F.lArm.rotation.x = -0.8; F.rArm.rotation.x = -0.8; }
          else if (part.act === 'typeStand' || part.act === 'machine') {
            F.lArm.rotation.x = -0.9 + Math.sin(t * 14) * 0.15; F.rArm.rotation.x = -0.9 - Math.sin(t * 14) * 0.15;
            if (F.lElbow) F.lElbow.rotation.x = -0.8;
            if (F.rElbow) F.rElbow.rotation.x = -0.8;
          } else if (part.act === 'twist') {
            F.rArm.rotation.x = -1.1; F.rArm.rotation.y = Math.sin(t * 8) * 0.35;
            if (F.rElbow) F.rElbow.rotation.x = -0.7;
          } else if (part.act === 'water') {
            F.rArm.rotation.x = -1.0; F.rArm.rotation.z = 0.25 + Math.sin(t * 4) * 0.15;
            if (F.rElbow) F.rElbow.rotation.x = -0.6;
          } else if (part.act === 'paint') {
            F.rArm.rotation.x = -1.2 + Math.sin(t * 6) * 0.25; F.rArm.rotation.z = 0.5 + Math.cos(t * 5) * 0.35;
            if (F.rElbow) F.rElbow.rotation.x = -0.4;
          }
        }
        F.group.rotation.x = 0; const Q = laClipWork(C, part, t, dt); if (Q && Q.turn) F.group.rotation.y = Q.turn; if (C.work) F.head.rotation.x = 0.3;
        // buildKeloFigure() binds keloSkinRig into fig.update so callers pass delta seconds (see js/kelo-body.js)
        if (typeof F.update === 'function') try { F.update(dt || 0); } catch (e) {}
      }
      // the camera: a slow push in, a little off his shoulder
      C.cam.position.set(x * 0.4 - 1.5, 2.6 - Math.min(1, t / C.tl.len) * 0.5, z + 7.5 - Math.min(1, t / C.tl.len) * 2.0);
      C.cam.lookAt(x * 0.8, 1.3, z - 1);
      if (C.slate) {
        C.slate.visible = part.kind === 'slate';
        if (C.slate.visible) {
          C.slate.position.set(C.cam.position.x + 0.35, C.cam.position.y - 0.35, C.cam.position.z - 2.2);
          C.slate.lookAt(C.cam.position);
          C.slate.userData.arm.rotation.z = k > 0.55 ? 0 : 0.48;
        }
      }
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(C.rt);
      renderer.render(C.scene, C.cam);
      renderer.readRenderTargetPixels(C.rt, 0, 0, LA_CLIP_W, LA_CLIP_H, C.px);
      renderer.setRenderTarget(prev);
      const d = C.img.data, W = LA_CLIP_W, H = LA_CLIP_H;
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
        const s0 = ((H - 1 - y) * W + xx) * 4, d0 = (y * W + xx) * 4;
        d[d0] = LA_CLIP_GAMMA[C.px[s0]]; d[d0 + 1] = LA_CLIP_GAMMA[C.px[s0 + 1]]; d[d0 + 2] = LA_CLIP_GAMMA[C.px[s0 + 2]]; d[d0 + 3] = 255;
      }
      C.ctx.putImageData(C.img, 0, 0);
      document.getElementById('laClipSub').textContent = sub;
    }
const LA_CLIP_GAMMA = (() => { const a = new Uint8Array(256); for (let i = 0; i < 256; i++) a[i] = Math.round(Math.pow(i / 255, 1 / 2.2) * 255); return a; })();

// Click a poster in the Museum to play it
function laClipMuseumClick(e) {
      if (!laUnlocked() || typeof museumGroup === 'undefined' || !museumGroup || typeof camera === 'undefined') return;
      const el = renderer.domElement, r = el.getBoundingClientRect();
      if (!_laClipNdc) { _laClipNdc = new THREE.Vector2(); _laClipRay = new THREE.Raycaster(); }
      _laClipNdc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      _laClipRay.setFromCamera(_laClipNdc, camera);
      // (what he points at: the first thing that is drawn there; through a wall he does not mean the poster behind it)
      const seen = h => { const m = [].concat(h.object.material)[0]; if (!m || m.visible === false || (m.transparent && m.opacity < 0.5)) return false; for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; };
      const hit = _laClipRay.intersectObject(museumGroup, true).find(seen);
      let o = hit && hit.object; while (o && !(o.userData && o.userData.laPosterAt)) o = o.parent;
      const rec = o && (laState().roles || []).find(x => x.at === o.userData.laPosterAt);
      if (rec) laClipOpen(rec);
    }
laOnReady(() => setTimeout(() => {
      try {
        const el = typeof renderer !== 'undefined' && renderer ? renderer.domElement : null;
        if (!el) return;
        let down = null;
        el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
        el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < (e.pointerType === 'touch' ? 14 : 6)) laClipMuseumClick(e); down = null; });
      } catch (err) {}
    }, 1500));
