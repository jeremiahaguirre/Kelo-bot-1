// Kelo-bot-1 — js/lapenthouseuse.js
// What he does in each room of the LA penthouse, and how he walks there: a small net of ways over both floors, the drum and the shaded
// deck. Metres in the P-frame (js/lapenthouserooms.js), y over the main floor. tests/la-penthouse-use.test.js walks every one of them.

// The net: name -> [x, z, y]; the ways between: straight lines. The stairs are js/lapenthouseway.js's own points
const LA_PH_NODES = {
  hall: [14.0, 14.8, 0], a: [9.25, 14.95, 0], b: [9.0, 9.6, 0], c: [1.3, 9.6, 0], d: [1.2, 6.6, 0], piano: [1.75, 5.4, 0], e: [6.72, 8.9, 0], f: [6.68, 6.75, 0], f2: [6.12, 6.55, 0], hearth: [6.12, 5.6, 0],
  h1: [14.35, 13.2, 0], h2: [14.3, 11.2, 0], h3: [13.6, 10.2, 0], dine: [13.1, 7.8, 0], ck: [14.2, 16.6, 0], cook: [14.55, 18.8, 0], h4: [16.65, 14.6, 0], h5: [16.65, 8.0, 0], bar1: [17.6, 7.3, 0], bar2: [17.4, 5.0, 0], bar3: [15.62, 4.6, 0], bar4: [15.62, 2.0, 0], bar: [17.9, 2.45, 0],
  fam1: [21.7, 7.75, 0], fam2: [21.7, 6.4, 0], fam3: [21.65, 4.9, 0], fam4: [23.0, 4.65, 0], fam5: [23.92, 4.62, 0], family: [23.92, 3.5, 0], l1: [17.85, 15.4, 0], l2: [22.0, 14.75, 0], spa1: [24.3, 14.55, 0], spa2: [26.45, 13.9, 0], spa3: [26.75, 10.62, 0], couch: [28.0, 10.62, 0],
  st1: [22.6, 15.4, 0], st2: [22.95, 15.98, 0], st3: [24.2, 15.98, 0], st4: [25.35, 17.6, 0], study: [25.55, 19.75, 0], sc1: [16.65, 15.6, 0], sc2: [16.53, 17.2, 0], scullery: [16.53, 19.35, 0], w1: [17.9, 16.6, 0], w2: [18.75, 17.4, 0], w3: [18.95, 19.85, 0], w4: [20.0, 19.85, 0], w5: [20.35, 19.2, 0], wine: [22.35, 19.2, 0],
  u1: [13.75, 10.2, 3.8], u2: [16.8, 10.2, 3.8], u3: [16.8, 14.6, 3.8], u4: [22.6, 14.7, 3.8], lib1: [13.5, 7.4, 3.8], shelf: [13.95, 3.4, 3.8], read: [10.55, 3.4, 3.8], lib2: [10.55, 5.6, 3.8], lib3: [13.5, 5.6, 3.8], g1: [16.9, 7.5, 3.8], picture: [18.7, 7.75, 3.8], m1: [16.9, 5.6, 3.8], media: [17.05, 3.0, 3.8], gu1: [22.5, 7.5, 3.8], gu2: [22.5, 5.5, 3.8], guest: [22.1, 4.32, 3.8],
  dr1: [17.9, 14.7, 3.8], dr2: [17.9, 16.4, 3.8], dr3: [17.64, 17.1, 3.8], wardrobe: [17.64, 18.7, 3.8], ba1: [17.64, 20.45, 3.8], ba2: [19.5, 20.7, 3.8], ba3: [21.15, 20.7, 3.8], ba4: [21.5, 18.6, 3.8], bath: [21.25, 16.43, 3.8], tub: [22.55, 19.55, 3.8], lo1: [26.1, 14.65, 3.8], lo2: [26.1, 16.4, 3.8], lo3: [28.1, 17.2, 3.8], lo4: [28.1, 22.0, 3.8], scope: [28.25, 23.06, 3.8],
  t1: [21.28, 12.95, 7.92], t2: [21.75, 13.25, 7.92], t5: [23.55, 13.05, 7.92], t3: [23.65, 12.5, 7.92], t4: [23.65, 8.6, 7.92], board: [24.27, 7.16, 7.92], p1: [21.3, 14.9, 7.93], p2: [27.0, 15.05, 7.93], p3: [27.15, 12.35, 7.93], p4: [28.2, 12.15, 7.93], p5: [29.15, 11.9, 7.93], deck: [29.1, 9.25, 7.93]
};
const LA_PH_LINKS = ['hall a b c d piano', 'b e f f2 hearth', 'hall h1 h2 h3 dine', 'hall ck cook', 'hall h4 h5 bar1 bar2 bar3 bar4 bar', 'h5 fam1 fam2 fam3 fam4 fam5 family', 'h4 l1 l2 spa1 spa2 spa3 couch', 'l2 st1 st2 st3 st4 study', 'h4 sc1 sc2 scullery', 'l1 w1 w2 w3 w4 w5 wine',
  'u1 lib1 shelf', 'lib1 lib3 lib2 read', 'u1 u2 g1 picture gu1 gu2 guest', 'g1 m1 media', 'u2 u3 dr1 dr2 dr3 wardrobe ba1 ba2 ba3 ba4 bath', 'ba4 tub', 'dr1 u4 lo1 lo2 lo3 lo4 scope', 't1 t2 t5 t3 t4 board', 't1 p1 p2 p3 p4 p5 deck'];
// The stairs as links with their own points between: spiral (h3 to u1), core (u4 to t1)
function laPhStairLinks() {
      const w = laPhWayUp(), i = w.findIndex(q => q[0] === 13.6), j = w.findIndex(q => q[0] === 13.75), k = w.findIndex(q => q[0] === 22.6), l = w.findIndex(q => q[2] > 7.91 && q[1] === 12.9);
      return [['h3', 'u1', w.slice(i + 1, j)], ['u4', 't1', w.slice(k + 1, l)]];
    }
// The shortest way over the net, as points; null: there is none
function laPhRoute(from, to) {
      const N = LA_PH_NODES, G = {}, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), add = (a, b, mid = []) => { const p = [N[a], ...mid, N[b]]; let d = 0; for (let i = 1; i < p.length; i++) d += len(p[i - 1], p[i]); (G[a] = G[a] || []).push([b, d, mid]); (G[b] = G[b] || []).push([a, d, mid.slice().reverse()]); };
      for (const l of LA_PH_LINKS) { const s = l.split(' '); for (let i = 1; i < s.length; i++) add(s[i - 1], s[i]); }
      for (const [a, b, mid] of laPhStairLinks()) add(a, b, mid);
      const best = { [from]: 0 }, by = {}, open = new Set([from]);
      while (open.size) {
        let n = null; for (const o of open) if (n === null || best[o] < best[n]) n = o;
        open.delete(n); if (n === to) break;
        for (const [m, d, mid] of G[n] || []) if (!(best[m] <= best[n] + d)) { best[m] = best[n] + d; by[m] = [n, mid]; open.add(m); }
      }
      if (best[to] === undefined) return null;
      const out = [N[to]]; for (let n = to; n !== from;) { const [p, mid] = by[n]; out.unshift(N[p], ...mid); n = p; }
      return out;
    }

// What he does in each room: at (a node), face [x, z], seat [x, z, over its floor], hands(t): where his two hands are [x, y, z] (y over that floor), or one of the named things
const LA_PH_USES = [
  { id: 'piano', room: 'the great room', at: 'piano', face: [-0.208, -0.978], seat: [2.005, 4.70, 0.5], icon: '🎹', title: 'Playing his grand piano', say: ['Something slow, for the view.', ''], ask: /piano/,
    hands: t => { const f = q => { const s = 2.02 + q * 0.978, z = 4.77 - 0.60 * 0.978; return [s - 0.60 * 0.208, z - q * 0.208]; }, k = Math.floor(t * 2.2), j = n => ((n * 7919) % 13) / 13 - 0.5, up = Math.abs(Math.sin(t * 2.2 * Math.PI)) * 0.035, l = f(-0.2 + 0.18 * j(k)), r = f(0.2 + 0.18 * j(k + 5)); return [[l[0], 0.765 + (k % 2 ? up : 0), l[1]], [r[0], 0.765 + (k % 2 ? 0 : up), r[1]]]; } },
  { id: 'hearth', room: 'the fireside', at: 'hearth', face: [-1, 0], seat: [6.98, 5.5, 0.45], icon: '🔥', title: 'Sitting by the hearth', say: ['The fire is warm on my feet.', ''], ask: /hearth|fireplace/ },
  { id: 'dine', room: 'the dining table', at: 'dine', icon: '🍽️', title: 'At his table for fourteen', say: ['Fourteen chairs, and I take this one.', ''], face: [0, -1], seat: [12.3, 7.4, 0.5], hands: () => [[12.08, 0.765, 6.98], [12.52, 0.765, 6.98]], ask: /dining|\bdine\b|dinner/ },
  { id: 'cook', room: 'his kitchen', at: 'cook', face: [1, 0], icon: '🍳', title: 'Cooking at the range in his kitchen', say: ['Onions first, then everything else.', ''], pan: [15.24, 0.928, 18.72], hands: t => [[15.0, 0.985, 18.98], [15.13 + 0.035 * Math.sin(t * 2.6), 1.055, 18.70 + 0.035 * Math.cos(t * 2.6)]], ask: /\bcook|range|kitchen/ },
  { id: 'bar', room: 'the bar', at: 'bar', face: [0, 1], icon: '🧽', title: 'Wiping down his bar', say: ['Not a ring on the marble.', ''], cloth: [0, 1.082], hands: t => [[17.82 + Math.sin(t * 2.6) * 0.1, 1.085, 2.98 + Math.cos(t * 2.6) * 0.04], [18.12, 1.085, 2.96]], ask: /\bbar\b/ },
  { id: 'family', room: 'the family lounge', at: 'family', face: [-1, 0], seat: [24.78, 3.4, 0.45], icon: '📺', title: 'Watching a film in the family lounge', say: ['Just one film.', ''], screen: 'screentwo', ask: /family lounge/ },
  { id: 'spa', room: 'the spa room', at: 'couch', face: [1, 0], seat: [28.01, 9.7, 0.385], act: 'lounge', icon: '♨️', title: 'Lying on a warm stone couch in his spa', say: ['Warm stone, warm bolts.', ''], ask: /\bspa\b|sauna/ },
  { id: 'study', room: 'the study', at: 'study', face: [1, 0], seat: [26.3, 19.2, 0.5], icon: '💻', title: 'Writing at the desk in his study', say: ['Notes for the next build.', ''], hands: t => [[26.87, 0.775 + 0.015 * Math.abs(Math.sin(t * 9)), 19.08 + 0.03 * Math.sin(t * 5)], [26.87, 0.775 + 0.015 * Math.abs(Math.cos(t * 9)), 19.32 + 0.03 * Math.cos(t * 4)]], ask: /\bstudy\b|desk/ },
  { id: 'scullery', room: 'the scullery', at: 'scullery', face: [1, 0], icon: '🚰', title: 'Washing up in the scullery', say: ['A clean kitchen, a clear head.', ''], water: [17.15, 1.22, 0.72, 19.35], dish: true, hands: t => [[17.09 + 0.02 * Math.sin(t * 5), 0.84, 19.25 + 0.02 * Math.cos(t * 5)], [17.09, 0.835 + 0.01 * Math.sin(t * 5), 19.45]], ask: /scullery|dishes|wash(ing)? up/ },
  { id: 'wine', room: 'the wine room', at: 'wine', face: [1, 0], icon: '🍾', title: 'Turning the bottles in his wine room', say: ['A little turn, now and then.', ''], hands: t => { const r = Math.floor(t / 4) % 3; return [[22.83, 0.80 + r * 0.28, 19.08 + 0.02 * Math.sin(t * 3)], [22.83, 0.80 + r * 0.28, 19.32 + 0.02 * Math.cos(t * 3)]]; }, ask: /wine/ },
  { id: 'library', room: 'the library', at: 'shelf', then: 'read', face: [1, 0], face2: [-1, 0], seat: [11.42, 3.4, 0.45], icon: '📖', title: 'Reading in his library', say: ['This one I have not read yet.', ''], book: [14.62, 1.35, 3.4], ask: /library|\bread\b/ },
  { id: 'picture', room: 'the gallery', at: 'picture', face: [0, -1], icon: '🖼️', title: 'Looking at a painting in his gallery', say: ['Gold hills. I like that one.', ''], ask: /gallery|painting/ },
  { id: 'media', room: 'the media room', at: 'media', face: [-1, 0], seat: [17.9, 3.0, 0.45], icon: '🎬', title: 'Watching a film in his media room', say: ['The best seat in the house. All seven of them.', ''], screen: 'screen', ask: /media room|cinema|movie|film/ },
  { id: 'guest', room: 'a guest suite', at: 'guest', face: [0, -1], icon: '🛏️', title: 'Smoothing the bed in the guest suite', say: ['Ready for a guest.', ''], hands: t => [[21.95 + Math.sin(t * 1.3) * 0.08, 0.69, 3.84], [22.25 + Math.sin(t * 1.3) * 0.08, 0.69, 3.84]], ask: /guest/ },
  { id: 'wardrobe', room: 'the dressing room', at: 'wardrobe', face: [-1, 0], icon: '👔', title: 'Looking through his wardrobe', say: ['Something for the evening...', ''], hands: t => [[17.22, 1.12, 18.65 + 0.08 * Math.sin(t * 0.9)], [17.22, 1.08, 18.35 + 0.08 * Math.sin(t * 0.9 + 1)]], ask: /wardrobe|dressing/ },
  { id: 'bath', room: 'the master bath', at: 'bath', face: [0, -1], icon: '🧼', title: 'Washing his hands in the marble bath', say: ['', ''], water: [21.25, 1.1, 0.88, 15.74], hands: t => [[21.19, 1.0, 15.86 + 0.015 * Math.sin(t * 6)], [21.31, 1.0, 15.86 + 0.015 * Math.cos(t * 6)]], ask: /bathroom|wash (his|your) hands/ },
  { id: 'soak', room: 'the master bath', at: 'tub', face: [0, 1], seat: [22.55, 20.45, 0.13], seatFace: [1, 0], act: 'lounge', icon: '🛁', title: 'Having a bath in his marble bathroom', say: ['Ahh. Warm to the last bolt.', ''], tub: [22.9, 20.45, 0.85, 0.375, 0.135, 0.44], water: [22.8, 0.955, 0.14, 20.795], ask: /\bsoak\b|bathtub|\btub\b|\bbath\b/ },
  { id: 'scope', room: 'the private lounge', at: 'scope', face: [0.766, 0.643], icon: '🔭', title: 'At the telescope in his lounge', say: ['I can count the palms on the ridge.', ''], hands: () => [[28.55, 1.12, 23.31], [28.64, 1.14, 23.39]], ask: /telescope/ },
  { id: 'board', room: 'the drum under the helipad', at: 'board', face: [0.8, -0.6], icon: '🔌', title: 'Checking the helipad\'s switchboard', say: ['Pad lamps, lift, pumps: all green.', ''], hands: t => [[24.62, 1.3, 6.94], [24.66, 1.02 + 0.02 * Math.sin(t), 7.0]], ask: /switchboard/ },
  { id: 'deck', room: 'the shaded deck under the helipad', at: 'deck', face: [1, 0.2], seat: [28.15, 9.0, 0.47], icon: '⛱️', title: 'In the shade under his helipad', say: ['Shade, a breeze, and the hills.', ''], dry: true, ask: /shade|under the (heli)?pad/ }
];
// Asked for one of them in the chat (js/conversation.js): kept for his next round through the rooms, or the pad. Which one; null: none is named
function laPhWish(text) {
      const t = String(text || '').toLowerCase(), u = LA_PH_USES.find(q => q.ask && q.ask.test(t)), id = u ? u.id : /helipad/.test(t) ? 'pad' : null;
      if (id) { laState().phWish = id; if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); }
      return id;
    }
// The two he picks on a visit: the next ones round the list each time, never the roof in the rain; first what he was asked for
function laPhPick(round, wish = null) {
      const n = LA_PH_USES.length, out = [], wet = typeof rainShown !== 'undefined' && rainShown > 0.05, w = LA_PH_USES.find(u => u.id === wish);
      if (w) out.push(w);
      for (let i = 0; out.length < 2 && i < n; i++) { const u = LA_PH_USES[(round * 7 + i * 5) % n]; if (!out.includes(u) && !(u.dry && wet)) out.push(u); }
      return out;
    }

// A film: four pictures of a coast at evening, one after the other; the screen gives its light only while he watches
function laPhFilm(mat, on) {
      if (!mat) return; if (!on) { mat.emissiveIntensity = 0; mat.emissiveMap = null; mat.needsUpdate = true; return; }
      if (!mat.userData.film) {
        mat.userData.film = [0, 1, 2, 3].map(k => laPhPicture(512, 288, x => {
          let s = 91 + k * 37; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = x.createLinearGradient(0, 0, 0, 288), C = [['#2b4a78', '#f0b070', '#24506a'], ['#6fa4cf', '#e8efe8', '#2f7f8c'], ['#1a2348', '#8a5a8a', '#1b2f4a'], ['#7fb2d8', '#f5e2b8', '#5d7a3c']][k];
          g.addColorStop(0, C[0]); g.addColorStop(0.6, C[1]); g.addColorStop(0.61, C[2]); g.addColorStop(1, C[2]); x.fillStyle = g; x.fillRect(0, 0, 512, 288);
          if (k !== 3) { x.fillStyle = 'rgba(255,240,200,0.9)'; x.beginPath(); x.arc(120 + k * 110, 128 - k * 22, 15, 0, 7); x.fill(); }
          x.fillStyle = 'rgba(20,24,30,0.85)'; x.beginPath(); x.moveTo(0, 175); for (let q = 0; q <= 512; q += 32) x.lineTo(q, 172 - 40 * Math.abs(Math.sin(q * 0.011 + k * 2)) - r() * 9); x.lineTo(512, 178); x.fill();
          for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.15})`; x.fillRect(r() * 512, 180 + r() * 106, 20 + r() * 60, 1.5); }
          x.fillStyle = '#000'; x.fillRect(0, 0, 512, 22); x.fillRect(0, 266, 512, 22);
        }));
      }
      const i = Math.floor(performance.now() / 4000) % 4; if (mat.emissiveMap !== mat.userData.film[i]) { const first = !mat.emissiveMap; mat.emissive.setHex(0xffffff); mat.emissiveMap = mat.userData.film[i]; mat.emissiveIntensity = 0.75; if (first) mat.needsUpdate = true; }
    }
// His book at home once more (js/reading.js), off this shelf: carried shut in front of him, open over his lap, its leaves turned, and back. null: its model is not there
function laPhBook(W, shelf) {
      if (typeof readBook === 'undefined' || !readBook.g || !readBook.parts) return null;
      const g = readBook.g.clone(true), H = {}, from = [], P = new THREE.Vector3(), Q = new THREE.Quaternion(), P0 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), l = new THREE.Vector3(), r = new THREE.Vector3(), out = { l, r }, sh = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
      readBook.g.traverse(o => from.push(o)); let i = 0; g.traverse(o => { const s = from[i++]; o.layers.enable(LA_LAYER); for (const k in readBook.parts) if (readBook.parts[k] === s) H[k] = o; });
      let mode = 'shelf', k = 1, open = 0, openTo = 0, turn = 0, next = 0, done = null;
      const pose = (p, q) => { if (mode === 'shelf') { p.copy(shelf); q.copy(sh); } else readBookPose(mode, p, q); };
      const hands = () => {
        g.updateMatrixWorld(true); g.localToWorld(r.set(0, -0.03, -0.004)); out.l = mode === 'shelf' ? null : l; if (open < 0.5) { g.localToWorld(l.set(0, -0.03, 0.146)); return out; }
        H.half_l.localToWorld(r.set(-0.140, -0.06, -0.012)); if (turn > 0.001 && turn < 0.62) H.leaf.localToWorld(l.set(0.136, -0.05, 0.004)); else H.half_r.localToWorld(l.set(0.140, -0.06, -0.012)); return out;
      };
      const tick = (t, dt0) => {
        const dt = Math.min(0.1, dt0 || 0.016); pose(P, Q); if (k < 1) { k = Math.min(1, k + dt / 1.1); const e = k * k * (3 - 2 * k); P.lerpVectors(P0, P, e); Q.copy(Q0.clone().slerp(Q, e)); if (k >= 1 && done) { const d = done; done = null; d(); } }
        g.position.copy(P); g.quaternion.copy(Q); open += Math.max(-dt / 0.9, Math.min(dt / 0.9, openTo - open)); const a = Math.PI / 2 + (0.16 - Math.PI / 2) * open;
        if (open > 0.98 && t > next) { if (!next) next = t + 5; else { turn = Math.min(1, turn + dt / 1.5); if (turn >= 1) { turn = 0; next = t + 8; } } }
        const e = turn * turn * (3 - 2 * turn); H.half_l.rotation.y = a; H.half_r.rotation.y = -a; H.spine.position.z = -0.0015 - 0.0135 * open; H.leaf.visible = open > 0.02; H.leaf.rotation.y = -a + (2 * a - Math.PI) * e;
      };
      pose(P, Q); g.position.copy(P); g.quaternion.copy(Q); g.visible = true; scene.add(g); W.ticks.push(tick); setKeloReach(hands, 10 * 60000, { held: true }); keloReach.walk = true;
      const to = m => { P0.copy(g.position); Q0.copy(g.quaternion); mode = m; k = 0; return new Promise(ok => { done = ok; setTimeout(ok, 5000); }); };
      return { g, to, read: () => { to('read'); openTo = 1; }, shut: () => { openTo = 0; turn = 0; to('carry'); }, gone: () => { clearKeloReach(hands); keloReach.walk = false; const n = W.ticks.indexOf(tick); if (n >= 0) W.ticks.splice(n, 1); scene.remove(g); } };
    }
// The bath's water, a pool of its shape that rises from the tub's floor: [x, z, half its length, half its width, y from, y to]
function laPhTubWater([, , a, b]) {
      const s = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const t = Math.PI * 2 * i / 48, c = Math.cos(t), q = Math.sin(t), e = (Math.abs(c) ** 2.5 + Math.abs(q) ** 2.5) ** (-1 / 2.5), p = [c * e * laM(a), q * e * laM(b)]; if (i) s.lineTo(...p); else s.moveTo(...p); }
      const o = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfe9ea, roughness: 0.04, transparent: true, opacity: 0.55, depthWrite: false })); o.layers.enable(LA_LAYER); scene.add(o); return o;
    }
// A steel pan of 26 cm on the range, its handle to him, onions in it, and the wooden spoon in his hand (the last)
function laPhPan(at) {
      const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness }), P = r => r.map(([x, y]) => new THREE.Vector2(laM(x), laM(y))), out = [];
      const put = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.layers.enable(LA_LAYER); o.position.set(at.x + laM(x), at.y + laM(y), at.z + laM(z)); o.castShadow = true; scene.add(o); out.push(o); return o; };
      put(new THREE.LatheGeometry(P([[0.001, 0], [0.105, 0], [0.13, 0.05], [0.128, 0.051], [0.103, 0.004], [0.001, 0.004]]), 40), mat(0x9a9da0, 0.3, 0.9)).material.side = THREE.DoubleSide;
      const h = put(new THREE.CylinderGeometry(laM(0.010), laM(0.012), laM(0.24), 12).rotateX(Math.PI / 2), mat(0x2a2624, 0.5), -0.20, 0.052, 0.21); h.rotation.y = Math.atan2(-0.17, 0.19);
      put(new THREE.CylinderGeometry(laM(0.096), laM(0.096), laM(0.004), 32), mat(0xd9b061, 0.35), 0, 0.007, 0);
      const c = mat(0xe9d3a0, 0.5); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.088 * Math.sqrt((i + 0.5) / 26), o = put(i ? out[3].geometry : new THREE.TorusGeometry(laM(0.012), laM(0.0032), 6, 12, 4.4), c, Math.cos(a) * q, 0.012, Math.sin(a) * q); o.rotation.set(1.3 + (i % 3) * 0.2, 0, a); }
      const g = new THREE.CylinderGeometry(laM(0.006), laM(0.007), laM(0.22), 10); g.translate(0, laM(-0.015), 0); const o = put(g, mat(0xb98a55, 0.7)); o.rotation.z = 0.28; return out;
    }
// One use from beginning to end: from the node he stands at to its place, what he does there with his hands on it. Gives back the node he ends at
async function laPhUse(W, ph, u, from = 'hall') {
      const fy = LA_PH_NODES[u.at][2], P = q => laPhP(ph, ...q), world = (x, y, z, o = new THREE.Vector3()) => { const p = laPhP(ph, x, z, fy + y); return o.set(p.x + LA_ORIGIN.x, p.y, p.z + LA_ORIGIN.z); }, walk = async (a, b) => { const r = laPhRoute(a, b); await laWalkLocal(r.slice(1).map(P), 1.4); };
      const ms = jobMs('la.penthouse.room', LA_TIME_SCALE), ran = keloClock(), things = [];
      state.moodEmoji = u.icon; state.moodTitle = 'Going to ' + u.room;
      await walk(from, u.at);
      laFace(laPhYaw(...u.face)); state.moodTitle = u.title; state.speechBubble = u.say[0];
      let at = u.at, book = null, hands = null, tick = 0;
      try {
        if (u.book && (book = laPhBook(W, world(...u.book)))) {   // (off the shelf, read in the chair, put back where it stood)
          await book.to('carry'); await walk(u.at, u.then); at = u.then; laFace(laPhYaw(...u.face2));
        }
        if (u.hands) {
          const a = new THREE.Vector3(), b = new THREE.Vector3(), out = { l: a, r: b };
          hands = () => { const h = u.hands(ran() / 1000); world(...h[0], a); world(...h[1], b); return out; };
        }
        if (u.cloth) { const c = new THREE.Mesh(new THREE.BoxGeometry(laM(0.22), laM(0.008), laM(0.16)), new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.95 })); c.layers.enable(LA_LAYER); scene.add(c); things.push(c); u.thing = c; }
        if (u.water) { const [x, y1, y0, z] = u.water, c = new THREE.Mesh(new THREE.CylinderGeometry(laM(0.006), laM(0.005), laM(y1 - y0), 8), new THREE.MeshStandardMaterial({ color: 0xcfe6ee, roughness: 0.05, transparent: true, opacity: 0.6 })); c.layers.enable(LA_LAYER); world(x, (y1 + y0) / 2, z, c.position); scene.add(c); things.push(c); }
        if (u.dish) { const c = new THREE.Mesh(new THREE.CylinderGeometry(laM(0.105), laM(0.07), laM(0.016), 28), new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.25 })); c.layers.enable(LA_LAYER); c.rotation.z = 0.5; scene.add(c); things.push(c); u.thing = c; }   // (a plate between his hands, turned under the tap)
        let full = null; if (u.tub) { full = laPhTubWater(u.tub); things.push(full); }
        let spoon = null; if (u.pan) { for (const o of laPhPan(world(...u.pan))) things.push(o); spoon = things[things.length - 1]; }
        const mats = laPhMaterials(W), live = () => { if (full) { const k = Math.min(1, ran() / (u.runs || 9000)); world(u.tub[0], u.tub[4] + (u.tub[5] - u.tub[4]) * k, u.tub[1], full.position); if (k >= 1) things[things.indexOf(full) - 1].visible = false; } if (spoon && hands) { const h = u.hands(ran() / 1000)[1]; world(h[0], h[1], h[2], spoon.position); } if (u.screen) laPhFilm(mats[u.screen], true); if (u.cloth && hands) { const h = u.hands(ran() / 1000)[0]; world(h[0], u.cloth[1], h[2], u.thing.position); } if (u.dish && hands) { const [a, b] = u.hands(ran() / 1000); world((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, u.thing.position); } };
        tick = setInterval(live, 50); live();
        const go = () => { if (hands) setKeloReach(hands, 10 * 60000, { held: true }); };
        if (book) setTimeout(() => book.read(), 2200);
        if (u.seat && (!u.book || book)) { if (hands) setTimeout(go, 1500); if (u.seatFace) { await laWait(9000 / (LA_TIME_SCALE || 1) > ms / 3 ? ms / 3 : 9000 / (LA_TIME_SCALE || 1)); laFace(laPhYaw(...u.seatFace)); } if (u.tub) indoorTrip.into = true;   /* (over the tub's rim and back: its wall held him in it, js/solid.js solidFree) */ try { await laSitFor(laPhP(ph, u.seat[0], u.seat[1], fy + u.seat[2]), ms / (LA_TIME_SCALE || 1), null, book ? 'read' : u.act || 'sit'); } finally { if (u.tub) indoorTrip.into = false; } }
        else { go(); await laWait(ms / (LA_TIME_SCALE || 1)); }
      } finally {
        clearInterval(tick); if (hands) clearKeloReach(hands); if (u.screen) laPhFilm(laPhMaterials(W)[u.screen], false);
        if (book && laTrip.abort) book.gone();
        for (const o of things) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
      }
      state.speechBubble = '';
      if (book) { book.shut(); await laWait(1000); await walk(at, u.at); at = u.at; laFace(laPhYaw(...u.face)); await laWait(400); await book.to('shelf'); book.gone(); }   // (back in its row, one spine among the others)
      return at;
    }
async function laPhRoomsRound(W, ph, uses) {
      let at = 'hall'; for (const u of uses) { if (laCalledHome()) break; at = await laPhUse(W, ph, u, at); }
      if (at !== 'hall') await laWalkLocal(laPhRoute(at, 'hall').slice(1).map(q => laPhP(ph, ...q)), 1.4);
    }
