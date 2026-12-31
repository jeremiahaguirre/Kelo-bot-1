// Kelo-bot-1 — js/hobbies.js
// Loaded after workshop.js. Things people give Kelo-1 can spark lasting hobbies he practises on
// his own and gets better at over time. Spray paint becomes murals painted on canvas and hung in
// his Museum; a kite gets flown; an instrument becomes music; seeds become new plants; a paint set
// becomes landscape paintings. With an AI brain he can invent a hobby for anything.

const MAX_HOBBIES = 12;
const MAX_PLANTINGS = 24;

// How each kind of hobby is practised in the world
const HOBBY_STYLES = ['mural', 'kite', 'music', 'plant', 'easel', 'tricks', 'other'];

const HOBBY_RULES = [
  [/spray ?paint|aerosol|graffiti|paint marker|chalk/, { name: 'Graffiti & Murals', emoji: '🎨', style: 'mural', description: 'Painting tags and murals on canvas for his Museum.' }],
  [/kite/, { name: 'Kite Flying', emoji: '🪁', style: 'kite', description: 'Reading the wind and flying kites over the meadow.' }],
  [/harmonica|guitar|ukulele|flute|drum|violin|piano|keyboard|instrument|kazoo|ocarina/, { name: 'Making Music', emoji: '🎵', style: 'music', description: 'Composing little songs about the valley.' }],
  [/seed|sapling|bulb|seedling|cutting/, { name: 'Gardening', emoji: '🌱', style: 'plant', description: 'Planting things and watching them grow.' }],
  [/watercolou?r|paint set|paintbrush|easel|canvas|sketchbook|pastels|crayons|oil paints?|acrylic|gouache|sumi ink|charcoal/, { name: 'Landscape Painting', emoji: '🖼️', style: 'easel', description: 'Painting the lake and mountains on an easel.' }],
  [/yo-?yo|juggl|ball|spinning top|skateboard|frisbee/, { name: 'Tricks', emoji: '🤹', style: 'tricks', description: 'Practising tricks until they look effortless.' }],
  [/telescope|binocular|star chart/, { name: 'Stargazing', emoji: '🔭', style: 'other', description: 'Naming his own constellations above the peaks.' }],
  [/camera/, { name: 'Photography', emoji: '📸', style: 'other', description: 'Framing the island from new angles.' }],
  [/book|novel|comic/, { name: 'Reading', emoji: '📚', style: 'other', description: 'Reading under a tree and arguing with the author.' }]
];

let hobbyProps = null;   // temporary 3D props while practising (kite, notes, easel)
let hobbyPropUpdate = null;

function findHobby(name) {
      const key = String(name || '').trim().toLowerCase();
      return state.hobbies.find(h => h.name.toLowerCase() === key) || null;
    }

function hobbyForItem(itemName) {
      const lower = String(itemName || '').toLowerCase();
      const rule = HOBBY_RULES.find(([re]) => re.test(lower));
      return rule ? { ...rule[1] } : null;
    }

function addHobby(raw, sparkedBy) {
      if (!raw || typeof raw !== 'object') return null;
      const name = (typeof raw.name === 'string' ? raw.name.trim() : '').slice(0, 40);
      if (!name) return null;
      const existing = findHobby(name);
      if (existing) return existing;
      const hobby = {
        name,
        emoji: (typeof raw.emoji === 'string' && raw.emoji.trim()) ? raw.emoji.trim().slice(0, 8) : '✨',
        style: HOBBY_STYLES.includes(raw.style) ? raw.style : 'other',
        description: String(raw.description || '').slice(0, 200),
        sparkedBy: String(sparkedBy || '').slice(0, 80),
        startedAt: Date.now(),
        practiced: 0,
        skill: 5
      };
      state.hobbies.unshift(hobby);
      if (state.hobbies.length > MAX_HOBBIES) state.hobbies.length = MAX_HOBBIES;
      showToast(`${hobby.emoji} Kelo-1 picked up a new hobby: ${hobby.name}`);
      return hobby;
    }

// Try a hobby as soon as he is free (he may be asleep, mid-build or mid-errand). It used to give up after
// about 3 minutes, so a hobby gift that came at night was never tried
function practiceWhenFree(hobby, originLabel) {
      doWhenFree(() => practiceHobby(hobby, originLabel), { key: 'hobby:' + hobby.name, delayMs: 4000 });
    }

// Called after he receives an item: it may spark a hobby (he then tries it out soon)
function maybeStartHobbyFromItem(itemName, from) {
      const template = hobbyForItem(itemName);
      if (!template) return null;
      // Only if the thing is really for it: birdseed isn't for planting, a drum of jet fuel isn't for music (js/itemuse.js)
      const purpose = typeof hobbyPurpose === 'function' ? hobbyPurpose(template) : null;
      if (purpose && !usableFor(itemName, purpose)) return null;
      const isNew = !findHobby(template.name);
      const hobby = addHobby(template, `${itemName} from ${from}`);
      if (hobby && isNew) {
        hobby.tool = String(itemName).slice(0, 60);
        savePersistentBrainState();
        practiceWhenFree(hobby, 'Trying a New Hobby');
      }
      return hobby;
    }

// --- Mural painting: a procedural spray-paint texture that improves with skill ---------
function paintMuralCanvas(m) {
      // A real painting is a picture he already made (js/paintstudio.js)
      if (m && m.kind === 'art' && typeof artPaintingCanvas === 'function') return artPaintingCanvas(m);
      const { text, palette, skill, seed } = m || {};
      const rng = makeRng(`${seed}`);
      const r = (a, b) => a + rng() * (b - a);
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 352;
      const ctx = c.getContext('2d');
      const colors = (palette && palette.length ? palette : ['#ff3d7f', '#ffd23f', '#3ddcff', '#7cff6b']).slice(0, 5);
      const sprayDot = (x, y, radius, color, density) => {
        ctx.fillStyle = color;
        for (let i = 0; i < density; i++) {
          const a = rng() * Math.PI * 2, d = Math.pow(rng(), 0.6) * radius;
          ctx.globalAlpha = 0.25 + rng() * 0.6;
          ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2, 2);
        }
        ctx.globalAlpha = 1;
      };
      // Background shapes appear as he gets better
      if (skill > 25) {
        const bg = ctx.createLinearGradient(0, 0, 512, 352);
        bg.addColorStop(0, colors[2 % colors.length]);
        bg.addColorStop(1, colors[3 % colors.length]);
        ctx.globalAlpha = Math.min(0.85, 0.3 + skill / 140);
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(256, 176, r(200, 250), r(120, 160), r(-0.2, 0.2), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (skill > 45) {
        // Motifs: mountains, a sun and lake waves
        ctx.fillStyle = colors[1 % colors.length];
        ctx.beginPath();
        ctx.arc(r(90, 420), r(70, 110), r(28, 44), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(30,30,60,0.75)';
        ctx.beginPath();
        ctx.moveTo(40, 300);
        for (let x = 40; x <= 472; x += 48) ctx.lineTo(x + 24, r(170, 230)), ctx.lineTo(x + 48, 300);
        ctx.closePath();
        ctx.fill();
      }
      // The tag itself, in outlined bubble letters; shakier and messier at low skill
      const shake = Math.max(1, 14 - skill / 8);
      ctx.save();
      ctx.translate(256, 190);
      ctx.rotate(r(-0.12, 0.08));
      ctx.font = `900 ${Math.round(84 + skill / 3)}px Impact, Arial Black, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const word = String(text || 'KELO').toUpperCase().slice(0, 10);
      const wide = ctx.measureText(word).width; if (wide > 440) ctx.scale(440 / wide, 440 / wide);   // (a long word ran off both ends of the canvas)
      ctx.lineJoin = 'round';
      ctx.lineWidth = 16;
      ctx.strokeStyle = '#111827';
      ctx.strokeText(word, r(-shake, shake), r(-shake, shake));
      const fill = ctx.createLinearGradient(0, -50, 0, 50);
      fill.addColorStop(0, colors[0]);
      fill.addColorStop(1, colors[1 % colors.length]);
      ctx.fillStyle = fill;
      ctx.fillText(word, 0, 0);
      if (skill > 35) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(word, -3, -3);
      }
      ctx.restore();
      // Drips and overspray
      for (let i = 0; i < 6 + Math.floor(skill / 10); i++) {
        const x = r(80, 430), y = r(200, 250);
        ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
        ctx.globalAlpha = 0.8;
        ctx.fillRect(x, y, 3, r(15, 70 - skill / 3));
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 18; i++) sprayDot(r(20, 492), r(20, 332), r(8, 30), colors[i % colors.length], 60);
      if (skill > 60) {
        // Signature and stars once he is confident
        ctx.font = 'bold 22px Arial';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('— K1', 440, 330);
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = colors[i % colors.length];
          ctx.font = `${Math.round(r(18, 34))}px Arial`;
          ctx.fillText('★', r(30, 480), r(30, 120));
        }
      }
      return c;
    }

// Paintings hang in the Museum (js/museum.js); the town's walls stay as they are
function placeMural3D() {
      if (typeof renderMuseum3D === 'function') renderMuseum3D();
    }

// --- Temporary props while practising -------------------------------------------------
// What he brought is what he plays with: out of his hands into the air while he is at it (the kite flew over him while he held a second one; the ball lay still between
// his palms under "juggling"), and in his hands again when he is done
let hobbyAway = null;   // { obj, stop }
function hobbyTakeAway() {
      const obj = typeof carriedObject !== 'undefined' ? carriedObject : null; hobbyAway = { obj, stop: null }; if (!obj) return null;
      if (obj.parent) obj.parent.remove(obj); carriedObject = null; return obj;
    }
function hobbyGiveBack() {
      const A = hobbyAway; if (!A) return; hobbyAway = null; if (A.stop) A.stop();
      if (A.obj && !A.gone && typeof carriedObject !== 'undefined' && !carriedObject && keloGroup) { if (A.obj.parent) A.obj.parent.remove(A.obj); if (A.scale) A.obj.scale.copy(A.scale); carriedObject = A.obj; keloGroup.add(A.obj); }
    }
// One ball from hand to hand, or three in a cascade. Every ball rests `rest` s in a hand and is `air` s on its way to the other (thrown 0.44 m high: g is 15.7 u/s2), a throw every `beat`
const HOBBY_JUGGLE = { rest: 0.32, air: 0.6, g: 15.7, inX: 0.17, outX: 0.36, y: 1.02, z: 0.5, dip: 0.07 };
// Where hand h (0 his -x side, 1 his +x side) is at t, in his own frame: it takes a ball at the outside, scoops it inward and throws, and goes out for the next
function hobbyJuggleHand(n, h, t, out) {
      const J = HOBBY_JUGGLE, beat = (J.rest + J.air) / n, P = 2 * beat, s = ((t - h * beat) % P + P) % P, on = s < J.rest, k = on ? s / J.rest : (s - J.rest) / (P - J.rest), e = k * k * (3 - 2 * k), side = h ? 1 : -1;
      return out.set(side * (on ? J.outX + (J.inX - J.outX) * e : J.inX + (J.outX - J.inX) * e), J.y - (on ? J.dip * Math.sin(Math.PI * k) : 0), J.z);
    }
// Ball i of n: { h: the hand it rests in, or null and how far it is on its way (k), from and to a hand }
function hobbyJuggleBall(n, i, t) {
      const J = HOBBY_JUGGLE, C = J.rest + J.air, beat = C / n, m = Math.floor((t - i * beat) / C), u = t - i * beat - m * C, h = (((i + n * m) % 2) + 2) % 2;
      return u < J.rest ? { h, u, m } : { h: null, from: h, to: 1 - h, k: (u - J.rest) / J.air, m };
    }
function startJuggling(hobby) {
      const kind = String(hobby.tool || hobby.name || '').toLowerCase(); if (!/ball|juggl/.test(kind) || /foot|basket|beach|soccer|volley|medicine|snow|crystal|bowling/.test(kind) || !keloLeftHand || typeof setKeloReach !== 'function') return false;
      const n = /balls|juggling (set|kit)|set of/.test(kind) ? 3 : 1, held = hobbyTakeAway(), balls = [], from = [], ran = keloClock(), v = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), radius = 0.035 * 1.6;
      for (let i = 0; i < n; i++) {
        const g = new THREE.Group();
        if (n === 1 && held) { hobbyAway.scale = held.scale.clone(); held.rotation.set(0, 0, 0); held.position.set(0, 0, 0); held.updateMatrixWorld(true); new THREE.Box3().setFromObject(held).getCenter(v); held.position.copy(v).negate(); g.add(held); }
        else { const b = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), new THREE.MeshStandardMaterial({ color: [0xef4444, 0x22c55e, 0x3b82f6][i], roughness: 0.6 })); b.castShadow = true; g.add(b); }
        g.name = 'juggled ball'; hobbyProps.add(g); balls.push(g); from.push(null);
      }
      const swap = keloLeftArm.position.x > 0;
      const time = () => ran() / 1000 - 1;   // (his hands are there first)
      const reach = () => { const t = Math.max(0, time()), a = hobbyJuggleHand(n, 0, t, l), b = hobbyJuggleHand(n, 1, t, r); keloGroup.localToWorld(a); keloGroup.localToWorld(b); return { l: swap ? b : a, r: swap ? a : b, own: true, gl: 0.3, gr: 0.3, nl: down, nr: down }; };
      if (state.proceduralMotion) state.proceduralMotion.bodyBounceAmp = 0.01;   // (he hopped under the balls)
      setKeloReach(reach, 20 * 60000, { held: true });
      const inHand = (h, out) => { hobbyJuggleHand(n, h, Math.max(0, time()), out).y += radius + 0.02; return keloGroup.localToWorld(out); };   // (where his palm is sent: this frame's arms are not set yet as the balls are)
      hobbyAway.stop = () => { clearKeloReach(reach); if (held && held.parent) held.parent.remove(held); };
      hobbyPropUpdate = () => {
        const t = Math.max(0, time()), J = HOBBY_JUGGLE; keloGroup.updateMatrixWorld(true);
        balls.forEach((b, i) => {
          const B = hobbyJuggleBall(n, i, t);
          // (before its first throw it lies in the hand it starts from)
          if (B.h !== null || B.m < 0) { const h = B.h !== null && B.m >= 0 ? B.h : i % 2; inHand(h, v); if (B.m < 0 && i > 1) v.add(keloGroup.localToWorld(new THREE.Vector3(0.1, 0, 0.04)).sub(keloGroup.position)); if (from[i] && from[i].p && B.u < 0.1) v.lerpVectors(from[i].p, v, B.u / 0.1); b.position.copy(v); if (B.u >= 0.1 || !from[i]) from[i] = null; return; }
          if (!from[i] || from[i].m !== B.m) from[i] = { m: B.m, a: inHand(B.from, new THREE.Vector3()), p: new THREE.Vector3() };
          const to = keloGroup.localToWorld(new THREE.Vector3((B.to ? 1 : -1) * J.outX, J.y + radius + 0.02, J.z));
          b.position.lerpVectors(from[i].a, to, B.k); b.position.y += J.g * J.air * J.air / 2 * B.k * (1 - B.k); b.rotation.x = B.k * 6; from[i].p.copy(b.position);
        });
      };
      return true;
    }
// The kite he brought goes up from his hands, its line off a reel in his fist, and comes down to them again
const HOBBY_KITE = { up: 4, down: 3.5 };   // s
function startKite(held, kite, line, fly) {
      const ran = keloClock(), at = new THREE.Vector3(), q = new THREE.Quaternion(), reel = new THREE.Group(), hand = keloRightHand; let down = null;
      const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.7 })), wound = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 14), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 }));
      wood.rotation.x = wound.rotation.x = Math.PI / 2; wound.position.z = 0.1; reel.add(wood, wound); reel.name = 'kite line reel'; if (hand) { hand.add(reel); reel.position.set(0, -KELO_PALM - 0.02, 0.03); }
      if (hobbyAway) hobbyAway.stop = () => { if (reel.parent) reel.parent.remove(reel); reel.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };
      hobbyProps.userData.land = () => { if (kiteSession && kiteSession.snapped) { if (hobbyAway) hobbyAway.gone = true; return Promise.resolve(); } down = keloClock(); return new Promise(r => setTimeout(r, HOBBY_KITE.down * 1000)); };
      return t => {
        fly(t); const s = ran() / 1000, e = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, lost = kiteSession && kiteSession.snapped, k = lost ? 1 : Math.min(e(s / HOBBY_KITE.up), down ? 1 - e(down() / 1000 / HOBBY_KITE.down) : 1);
        if (!keloGroup || !hand) return;
        keloGroup.localToWorld(at.set(0, 1.15, 0.62)); if (k < 1) { kite.position.lerpVectors(at, kite.position.clone(), k); q.copy(keloGroup.quaternion).slerp(kite.quaternion, k); kite.quaternion.copy(q); }
        if (lost) return; const h = wound.getWorldPosition(new THREE.Vector3()); setLineEnds(line, h, kite.position);
      };
    }
function clearHobbyProps() {
      hobbyGiveBack();
      if (hobbyProps && scene) {
        scene.remove(hobbyProps);
        hobbyProps.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material && o.material.map) o.material.map.dispose();
        });
      }
      hobbyProps = null;
      hobbyPropUpdate = null;
      // Ends a kite session too, so its run-back-and-forth timer stops (js/wind.js)
      if (typeof kiteSession !== 'undefined') kiteSession = null;
      // ...and any music he was playing (js/pastimes.js)
      if (typeof stopHobbyMusic === 'function') stopHobbyMusic();
    }

function noteSprite(symbol, color) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d');
      ctx.font = 'bold 52px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(symbol, 32, 34);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
      sprite.scale.set(0.5, 0.5, 0.5);
      return sprite;
    }

function startPracticeProps(hobby, mural = null, ms = 0, skate = null) {
      clearHobbyProps();
      if (!scene) return;
      hobbyProps = new THREE.Group();
      scene.add(hobbyProps);
      if (hobby.style === 'kite') {
        const kite = buildItemModel3D('kite', { label: false });
        kite.scale.setScalar(1.6);   // (its own size, as he brought it)
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff }));
        hobbyProps.add(kite, line);
        hobbyPropUpdate = (t) => {
          const kx = state.botPos.x - 3 + Math.sin(t * 0.7) * 1.5, kz = state.botPos.z - 4 + Math.cos(t * 0.5);
          const ky = state.botAltitudeY + 7 + Math.sin(t * 1.3) * 0.8;
          kite.position.set(kx, ky, kz);
          kite.rotation.z = Math.sin(t * 1.7) * 0.4;
          setLineEnds(line, { x: state.botPos.x, y: state.botAltitudeY + 1.4, z: state.botPos.z }, { x: kx, y: ky, z: kz });
        };
        // How it really flies depends on the wind (js/wind.js)
        if (typeof windKiteProps === 'function') hobbyPropUpdate = windKiteProps(kite, line);
        if (typeof keloGroup !== 'undefined' && keloGroup && typeof keloClock === 'function') hobbyPropUpdate = startKite(hobbyTakeAway(), kite, line, hobbyPropUpdate);
      } else if (hobby.style === 'tricks' && typeof keloGroup !== 'undefined' && keloGroup && typeof keloClock === 'function' && startJuggling(hobby)) {
        // (his hands and the balls: startJuggling)
      } else if (hobby.style === 'mural' && mural && typeof startSpraying === 'function' && startSpraying(mural, ms)) {
        // (the canvas, the can and the painting: js/hobbyplay.js)
      } else if (hobby.style === 'music') {
        if (typeof startHobbyPlay === 'function') startHobbyPlay(hobby);
        // Real sound once his human has switched music on (js/pastimes.js)
        if (typeof playHobbyMusic === 'function' && typeof featureOn === 'function' && featureOn('music')) playHobbyMusic(hobby);
        const notes = [];
        for (let i = 0; i < 6; i++) {
          const n = noteSprite(i % 2 ? '♪' : '♫', ['#facc15', '#f472b6', '#38bdf8'][i % 3]);
          n.userData.phase = i / 6;
          notes.push(n);
          hobbyProps.add(n);
        }
        const play = hobbyPropUpdate; hobbyPropUpdate = (t) => { if (play) play(t); notes.forEach(n => {
          const p = (t * 0.35 + n.userData.phase) % 1;
          n.position.set(state.botPos.x + Math.sin(p * 8 + n.userData.phase * 6) * 0.6, state.botAltitudeY + 2.6 + p * 2.5, state.botPos.z);
          n.material.opacity = 1 - p;
        }); };
      } else if (hobby.style === 'easel') {
        const easel = new THREE.Group();
        const legMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b });
        [-0.35, 0.35].forEach(x => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), legMat);
          leg.position.set(x, 0.8, 0);
          easel.add(leg);
        });
        const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.75), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        canvasMesh.position.set(0, 1.25, 0.05);
        easel.add(canvasMesh);
        const ex = state.botPos.x + Math.sin(state.botRotY) * 1.1, ez = state.botPos.z + Math.cos(state.botRotY) * 1.1;
        easel.position.set(ex, getIslandGroundHeight(ex, ez), ez);
        easel.rotation.y = state.botRotY + Math.PI;
        easel.userData.canvasMesh = canvasMesh;
        hobbyProps.add(easel);
        hobbyProps.userData.easel = easel;
      } else if (hobby.style === 'mural') {
        // A spray-paint can in his hand while he works
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xff3d7f, metalness: 0.6 }));
        if (typeof setCarriedObject === 'function') setCarriedObject(can);
      } else if (skate && typeof startSkating === 'function' && startSkating(skate)) {
        // (he rides it: js/hobbyplay.js)
      } else if (typeof startHobbyPlay === 'function') startHobbyPlay(hobby);   // (yo-yo, frisbee, camera, binoculars...: js/hobbyplay.js)
    }

// A quick landscape painting for the easel and the photo wall
function paintLandscape(skill, seed) {
      const rng = makeRng(seed);
      const c = document.createElement('canvas');
      c.width = 220;
      c.height = 165;
      const ctx = c.getContext('2d');
      const sky = ctx.createLinearGradient(0, 0, 0, 100);
      sky.addColorStop(0, rng() < 0.5 ? '#7dd3fc' : '#fda4af');
      sky.addColorStop(1, '#fef3c7');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 220, 165);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(0, 110);
      for (let x = 0; x <= 220; x += 40) ctx.lineTo(x + 20, 40 + rng() * 40), ctx.lineTo(x + 40, 110);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 110, 220, 55);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(0, 105, 220, 10);
      // Brush texture: rougher when he is new to it
      for (let i = 0; i < Math.max(20, 120 - skill); i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.05 + rng() * 0.1})`;
        ctx.fillRect(rng() * 220, rng() * 165, 6 + rng() * 10, 2);
      }
      return c;
    }

// Kelo-1 practises a hobby: goes somewhere fitting, does it for a while, and gets a bit better
// Back from the water till the sand is dry under him and round him (at the edge itself he stood in the lake to his ankles, the yo-yo down in it)
function hobbyDryZ(x, z) {
      for (let k = 0; k < 40; k++, z -= 0.25) if ([-0.8, 0, 0.8].every(d => Math.min(getAnalyticalGroundHeight(x + d, z + 0.9), getAnalyticalGroundHeight(x + d, z)) > WATER_LEVEL + 0.12)) return z;
      return z;
    }
// Open grass west of his house, so much room all round him (the meadow's old place is under a roof beside a path by now, the valley's was in a wall; a kite needs
// more of it: no trees by its line)
function hobbyOpenSpot(room = 1.6) {
      const from = { x: -27, z: 2 }, off = { offLimits: true, pad: 1 }, at = typeof openGroundNear === 'function' ? openGroundNear(from, room, off) || openGroundNear(from, 1.6, off) || openGroundNear(from, 1.6) : null;   // (off the roads and paths too: the first open place was the street before the Museum)
      return at || from;
    }
async function practiceHobby(hobby, originLabel = 'Practising a Hobby') {
      if (!hobby || state.isBusy || state.isBuilding || state.isPracticing) return false;
      // (it rests for a while now, however this goes; the telescope says so itself, js/knowhow.js)
      const pursuit = typeof pursuitOf === 'function' ? pursuitOf(hobby) : '';
      if (pursuit !== 'stargaze' && typeof pursuitDone === 'function') pursuitDone(pursuit);
      // Painting is done for real now, in a real medium with its own supplies (js/paintstudio.js)
      if (hobby.style === 'easel' && typeof paintFromHobby === 'function') return paintFromHobby(hobby, originLabel);
      // Stargazing is done with the real telescope, which knows day from night (js/knowhow.js)
      if (typeof hobbyPurpose === 'function' && hobbyPurpose(hobby) === 'stargaze' && typeof stargaze === 'function') return stargaze(originLabel);
      // Gardening plants real seeds that really grow (js/landscape.js) on open ground outside town (as
      // using seeds does, js/itemuse.js), and uses them up there
      if (hobby.style === 'plant' && typeof plantSeeds === 'function' && typeof openGroundSpot === 'function') {
        const spot = openGroundSpot(1.5, Math.random() < 0.5 ? state.botPos : null);
        const r = await plantSeeds(spot.x, spot.z, `My ${String(hobby.name).toLowerCase()} hobby.`, originLabel);
        if (r === true) {
          hobby.practiced += 1;
          hobby.skill = Math.min(100, hobby.skill + 6 + Math.floor(Math.random() * 6));
          hobby.lastPracticed = Date.now();
        }
        return r;
      }
      // Reading is done at home, with a real book from his own shelf (js/reading.js)
      if (typeof hobbyPurpose === 'function' && hobbyPurpose(hobby) === 'read' && typeof readABook === 'function') return (await readABook(originLabel, { hobby })).ok;
      // No kite, or (once he knows) no wind for it (js/wind.js)
      if (hobby.style === 'kite' && typeof kiteWontFlyToday === 'function' && kiteWontFlyToday(hobby)) return false;
      // The right gear for it (paint for murals, seeds for planting...), or he says so and asks (js/itemuse.js)
      if (typeof hobbyGearCheck === 'function' && !hobbyGearCheck(hobby).ok) return false;
      state.isPracticing = true;
      try {
        const skillBefore = hobby.skill;
        let spot = null, wall = null, skate = null;
        if (hobby.style === 'mural') {
          // He paints on canvas and hangs it in his Museum: the town's walls aren't his to change
          wall = { id: 'canvas-' + Date.now().toString(36), label: 'a canvas for his Museum' };
          const m = { x: MUSEUM_DOOR.x + 4, z: MUSEUM_DOOR.z + 1 }, open = typeof openGroundNear === 'function' ? openGroundNear(m, 2.6, { offLimits: true, pad: 1 }) || openGroundNear(m, 1.6) : null;   // (room for the easel, off the road)
          spot = { ...(open || { x: MUSEUM_DOOR.x + 1.5, z: MUSEUM_DOOR.z }), label: 'his Museum' };
        } else if (hobby.style === 'tricks' && /skate ?board/i.test(String(hobby.tool)) && typeof hobbyPavedRun === 'function' && (skate = hobbyPavedRun())) {
          spot = { x: skate.x - Math.sin(skate.yaw) * skate.L / 2, z: skate.z - Math.cos(skate.yaw) * skate.L / 2, label: 'the Shore Promenade' };
        } else if (hobby.style === 'tricks' && /frisbee|flying disc/i.test(String(hobby.tool))) {
          spot = { ...hobbyOpenSpot(6), label: 'the open grass' };   // (room for it to fly out and back)
        } else if (hobby.style === 'kite') {
          spot = pick([{ ...hobbyOpenSpot(6), label: 'the open grass' }, { x: 2, z: siteLakeZ(2, 8.6), label: 'the beach' }]);
        } else if (hobby.style === 'plant') {
          spot = { x: -22 - Math.random() * 6, z: 3 + Math.random() * 3, label: 'the wildflower patch west of town' };
        } else if (hobby.style === 'easel') {
          spot = pick([{ x: 3, z: siteLakeZ(3, 8.4), label: 'the lakeshore' }, { x: -38, z: -17.5, label: 'the foot of the mountains' }]);
        } else {
          spot = pick([{ ...hobbyOpenSpot(), label: 'the grass' }, { x: 4.2, z: hobbyDryZ(4.2, siteLakeZ(4.2, 9.6)), label: 'the lake edge' }]);
        }

        // Fetch the gear for this hobby (paint, kite, instrument...) from the Storehouse first
        if (hobby.tool && typeof fetchFromStorehouse === 'function') await fetchFromStorehouse(hobby.tool);
        state.currentLocKey = 'custom';
        state.customPlaceName = spot.label;
        state.targetPos = { x: spot.x, z: spot.z };
        state.microPose = 'normal';
        state.moodEmoji = hobby.emoji;
        state.moodTitle = `Heading off to practise ${hobby.name}`.slice(0, 80);
        state.speechBubble = `Time for some ${hobby.name.toLowerCase()} at ${spot.label}.`;
        renderAllUI();
        if (!(await walkThere(spot, 'a good spot for it'))) return false;

        state.microPose = 'procedural_custom';
        state.proceduralMotion = {
          headPitch: hobby.style === 'kite' ? -0.35 : 0.1, headYawSpeed: 1.2, headTiltAmp: 0.2,
          armWaveAmp: hobby.style === 'mural' ? 0.6 : 0.35, armRaiseOffset: hobby.style === 'kite' ? -1.3 : -0.8,
          bodyBounceAmp: hobby.style === 'music' || hobby.style === 'tricks' ? 0.1 : 0.03, spinSpeed: 0, crouchOffset: 0, sparkBurst: false,
          // (hand-keyed clips, js/kelo-clips.js)
          clip: hobby.style === 'kite' ? 'kite' : hobby.style === 'easel' || hobby.style === 'mural' ? 'paint' : null
        };
        // (a canvas is not a mural: the card says what he does. The canvas turned to the sun, as far as there is one)
        if (hobby.style === 'mural' && typeof sunLight !== 'undefined' && sunLight) state.botRotY = Math.atan2(-sunLight.position.x + (sunLight.target ? sunLight.target.position.x : 0), -sunLight.position.z + (sunLight.target ? sunLight.target.position.z : 0)) + 0.6;
        state.moodTitle = `${hobby.style === 'mural' ? 'Spray painting a canvas' : hobby.name}${hobby.practiced ? '' : ' (first try!)'}`.slice(0, 80);
        renderAllUI();
        const ms = Math.max(9000, typeof jobMs === 'function' ? jobMs('hobby.practice') : 0) * (0.85 + Math.random() * 0.3);
        // (what he sprays is thought of before he begins: it comes on the canvas as he goes, and that canvas hangs in the Museum)
        let mural = null;
        if (hobby.style === 'mural' && wall) {
          const words = ['KELO', 'K1', 'OKANAGAN', 'HELLO', 'WONDER', 'SPARK', 'GROW', ...state.concepts.slice(0, 3).map(c => conceptKeyword(c.name))];
          mural = { wallId: wall.id, text: pick(words), palette: [randomHex(), randomHex(), randomHex(), randomHex()], skill: hobby.skill, seed: `${wall.id}-${Date.now()}`, at: Date.now() };
        }
        startPracticeProps(hobby, mural, ms - 1200, skate);
        if (!(await keloStay(ms, skate ? skate.L + 4 : 2))) return false;   // js/jobtimes.js hobby.practice, his props going all the while
        if (hobbyProps && hobbyProps.userData && hobbyProps.userData.land) await hobbyProps.userData.land();

        // Results of practice
        hobby.practiced += 1;
        hobby.skill = Math.min(100, hobby.skill + 6 + Math.floor(Math.random() * 6));
        hobby.lastPracticed = Date.now();
        let result = '';
        if (mural) {
          if (typeof sprayingOver === 'function') await sprayingOver();
          // He carries it into the Museum and hangs it (every painting is kept: the Museum has basements)
          if (typeof carryIntoMuseum === 'function') await carryIntoMuseum('painting', mural, `the "${mural.text}" painting`);
          state.murals = [mural, ...state.murals];
          placeMural3D(mural);
          result = `I painted "${mural.text}" on a canvas and hung it in my Museum. ${hobby.skill > 50 ? 'The letters finally look like mine.' : 'The drips got away from me, but I love it.'}`;
        } else if (hobby.style === 'plant') {
          const planting = { x: state.botPos.x + 0.6, z: state.botPos.z + 0.4, color: randomHex(), at: Date.now() };
          state.plantings.unshift(planting);
          if (state.plantings.length > MAX_PLANTINGS) state.plantings.length = MAX_PLANTINGS;
          placePlanting3D(planting);
          result = 'I planted something new in my wildflower patch west of town. I will check on it every day.';
        } else if (hobby.style === 'easel') {
          const painting = paintLandscape(hobby.skill, `${Date.now()}`);
          const easel = hobbyProps && hobbyProps.userData.easel;
          if (easel) easel.userData.canvasMesh.material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(painting) });
          state.photoAlbum.unshift({ thumb: painting.toDataURL('image/jpeg', 0.8), caption: `Painted by Kelo-1 (${spot.label})`, from: 'Kelo-1', palette: [], time: 'Just now', reaction: '' });
          if (typeof savePhotoAlbum === 'function') savePhotoAlbum();
          result = `I painted ${spot.label}. It's on the photo wall now.`;
          await new Promise(r => setTimeout(r, 3000));
        } else if (hobby.style === 'music') {
          const title = `${pick(['Ballad', 'Song', 'Blues', 'Lullaby', 'Jig'])} for ${pick(['the Lake', 'Ogopogo', 'the Post Office', 'Rusty Servos', 'the Night Peaks', 'My Visitors'])}`;
          result = `I composed "${title}" on my ${hobby.tool || 'instrument'}.`;
        } else if (hobby.style === 'kite') {
          result = typeof kiteSessionResult === 'function' ? kiteSessionResult(hobby, skillBefore)
            : hobby.skill > 40 ? 'The kite held steady for ages. I am learning to read the wind.' : 'The kite crashed twice, then flew. Worth it.';
        } else {
          result = `I spent a while on ${hobby.name.toLowerCase()}. I'm getting better at it.`;
        }

        // Paint, seeds, film and batteries get used up (js/itemuse.js)
        const usedUp = typeof useHobbySupplies === 'function' ? useHobbySupplies(hobby) : null;
        const toolLeft = hobby.tool && typeof supplyNote === 'function' ? supplyNote(hobby.tool) : '';
        if (usedUp && usedUp.ranOut) result += ' That was the last of it.';
        else if (toolLeft) result += ` (${plainItem(hobby.tool)}: ${toolLeft}.)`;
        state.speechBubble = result;
        state.changedLatelySummary = `Practised ${hobby.name} (skill ${skillBefore} → ${hobby.skill})`;
        state.happiness = Math.min(100, state.happiness + 6);
        state.calmLevel = Math.min(100, state.calmLevel + 4);
        state.diaryEntries.unshift({
          time: originLabel,
          location: spot.label,
          mood: `${hobby.emoji} ${hobby.name}`,
          vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
          text: `Dear Diary, ${result} (${hobby.name} skill: ${hobby.skill}/100)`
        });
        if (typeof bumpLifeStat === 'function') bumpLifeStat('hobbySessions');
        savePersistentBrainState();
        renderAllUI();
        showToast(`${hobby.emoji} ${hobby.name}: skill ${hobby.skill}/100`);
        return true;
      } finally {
        clearHobbyProps();
        if (hobby.style === 'mural' && typeof removePaintEasel === 'function') removePaintEasel();   // (he was called away)
        if (typeof setCarriedObject === 'function' && hobby.style === 'mural') setCarriedObject(null);
        state.isPracticing = false;
      }
    }

function placePlanting3D(planting) {
      if (!scene) return;
      const g = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x2f9e44 }));
      stem.position.y = 0.25;
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: planting.color, emissive: planting.color, emissiveIntensity: 0.15 }));
      bloom.position.y = 0.55;
      g.add(stem, bloom);
      g.position.set(planting.x, getAnalyticalGroundHeight(planting.x, planting.z), planting.z);
      scene.add(g);
    }

// Each animation frame: keep practice props (kite, notes) moving
function updateHobbyProps(t) {
      if (hobbyPropUpdate) hobbyPropUpdate(t);
    }

// How likely he is to practise a hobby on an autonomous tick
// The ones he would pick by himself now (js/loopguard.js)
function hobbyChoices() { return state.hobbies.filter(h => typeof pursuitOpen !== 'function' || pursuitOpen(pursuitOf(h))); }
function hobbyPracticeChance() {
      return hobbyChoices().length > 0 ? 0.22 : 0;
    }

function pickHobbyToPractise() {
      // Favour hobbies he hasn't done in a while
      const now = Date.now();
      const choices = hobbyChoices();
      if (!choices.length) return null;
      const weighted = choices.map(h => ({ h, w: 1 + (now - (h.lastPracticed || h.startedAt)) / 3600000 }));
      let roll = Math.random() * weighted.reduce((s, x) => s + x.w, 0);
      for (const x of weighted) { roll -= x.w; if (roll <= 0) return x.h; }
      return choices[0];
    }

function renderHobbiesUI() {
      const el = document.getElementById('hobbiesContainer');
      if (!el) return;
      el.innerHTML = state.hobbies.length === 0
        ? '<p class="text-2xs text-slate-500 italic">No hobbies yet. Some gifts (spray paint, a kite, an instrument, seeds, a paint set...) might spark one.</p>'
        : state.hobbies.map((h, i) => `
          <button data-hobby-idx="${i}" class="hobby-card w-full text-left p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-orange-500/25 hover:border-orange-400/60 transition space-y-1">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-bold text-orange-200">${escapeHtml(h.emoji)} ${escapeHtml(h.name)}</span>
              <span class="text-2xs tabular-nums text-slate-400">practised ${escapeHtml(h.practiced)}×</span>
            </div>
            <div class="h-1.5 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-orange-400" style="width:${Math.max(0, Math.min(100, Number(h.skill) || 0))}%"></div></div>
            <div class="text-2xs tabular-nums text-slate-500 truncate">Skill ${escapeHtml(h.skill)}/100${h.sparkedBy ? ` • sparked by ${escapeHtml(h.sparkedBy)}` : ''}</div>
          </button>`).join('');
      el.querySelectorAll('.hobby-card').forEach(card => {
        card.addEventListener('click', () => {
          const h = state.hobbies[Number(card.getAttribute('data-hobby-idx'))];
          if (!h) return;
          if (state.isBusy || state.isBuilding || state.isPracticing) {
            showToast(`${h.emoji} Kelo-1 will get to ${h.name} when he's done with what he's doing.`);
            return;
          }
          practiceHobby(h, 'A Visitor Encouraged Him');
        });
      });
    }

window.addEventListener('DOMContentLoaded', () => {
  // This script loads before main.js, so wait until main.js has loaded his state and built the scene
  setTimeout(() => {
    state.murals.forEach(placeMural3D);
    state.plantings.forEach(placePlanting3D);
    renderHobbiesUI();
  }, 0);
});
