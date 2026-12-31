// Kelo-bot-1 — js/pastimes.js
// Loaded after companions.js. The rest of the built-in code wishes, each one a feature in
// js/wishfeatures.js that only runs once his human has switched it on:
// - fishing: a rod off the end of the dock, real Okanagan Lake fish, eaten or let go
// - cooking: a little wood stove beside his house that turns garden food (and fish) into meals
// - music: real sounds (WebAudio) when he practises a music hobby, with a mute button
// - swimming: after a lesson he floats and swims at the surface instead of sinking
// - campfire: a fire ring by his house, lit at night, that he sits beside
// - stars: named constellations drawn in the night sky when he looks up (or uses his telescope)

const PASTIME_SPOTS = { dock: { x: -8.5, z: 8.75 }, stove: { x: MAP_LAYOUT.stove.x, z: MAP_LAYOUT.stove.z }, campfire: { x: MAP_LAYOUT.campfire.x, z: MAP_LAYOUT.campfire.z }, beach: { x: -6, z: 8.4 } };

// --- Small shared helpers -------------------------------------------------------------------
function pastimeBusy() {
      return state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail;
    }

const pastimeWait = sleep;

function pastimeFace(x, z) {
      state.botRotY = Math.atan2(x - state.botPos.x, z - state.botPos.z);
      if (typeof keloGroup !== 'undefined' && keloGroup) keloGroup.rotation.y = state.botRotY;
    }

function pastimeIsNight() {
      return typeof worldNow === 'function' && worldNow().isNight;
    }

function pastimeDisposeGroup(root) {
      if (!root) return;
      root.traverse(obj => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
        mats.forEach(mat => {
          if (mat.map && typeof mat.map.dispose === 'function') mat.map.dispose();
          if (typeof mat.dispose === 'function') mat.dispose();
        });
      });
    }

// --- Fishing ----------------------------------------------------------------------------------
// Each fish: weight range (kg), length from weight by W = a·L³ (W in g, L in cm; a is a typical
// length-weight coefficient for the species, recall, not checked against a source), and its colours
const LAKE_FISH = [
  { name: 'rainbow trout', weight: [0.4, 2.5], lw: 0.0119, look: { back: 0x5b6b4e, side: 0xc8c9bf, stripe: 0xd9667a, spots: true }, fact: 'Rainbow trout have a pink stripe down their sides. The big ones in Okanagan Lake can live for years and eat kokanee.' },
  { name: 'kokanee salmon', weight: [0.2, 0.8], lw: 0.0105, look: { back: 0x3e5f7a, side: 0xd8dde2 }, fact: 'Kokanee are sockeye salmon that never go to the sea. In autumn they turn bright red and swim up the creeks to spawn.' },
  { name: 'lake whitefish', weight: [0.5, 2.0], lw: 0.0095, look: { back: 0x6f7c84, side: 0xe6e9ea }, fact: 'Lake whitefish have small mouths under their snouts and feed along the bottom on tiny insects and snails.' },
  { name: 'yellow perch', weight: [0.1, 0.4], lw: 0.0115, look: { back: 0x5d6a2c, side: 0xd9b54a, bars: true, deep: true }, fact: 'Yellow perch have dark bars down their golden sides and swim in schools near weedy shallows.' },
  { name: 'smallmouth bass', weight: [0.3, 2.0], lw: 0.0135, look: { back: 0x5a4a2c, side: 0xa58a56, bars: true, deep: true }, fact: 'Smallmouth bass like rocky shores. The males guard their nests and the young fish until they can fend for themselves.' },
  { name: 'burbot', weight: [0.8, 3.0], lw: 0.005, look: { back: 0x4b4232, side: 0x8a7c5c, long: true, spots: true }, fact: 'The burbot is the only freshwater member of the cod family. It feeds at night and spawns under the ice in mid-winter.' }
];

function pastimeRod() {
      const rod = new THREE.Group();
      const blankMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45, metalness: 0.25 });
      const guideMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 1.45, 7), blankMat);
      lower.position.y = 0.725;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 }));
      grip.position.y = 0.18;
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8, roughness: 0.3 }));
      reel.rotation.z = Math.PI / 2;
      reel.position.set(0.06, 0.4, 0);
      // Articulated upper blank that flexes forward under fish tension
      const tipPivot = new THREE.Group();
      tipPivot.position.set(0, 1.45, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 1.18, 6), blankMat);
      upper.position.y = 0.59;
      tipPivot.add(upper);
      [0.35, 0.75, 1.12].forEach(gy => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 5, 10), guideMat);
        ring.position.set(0, gy, 0.018);
        tipPivot.add(ring);
      });
      const tipAnchor = new THREE.Object3D();
      tipAnchor.position.set(0, 1.18, 0);
      tipPivot.add(tipAnchor);
      rod.add(lower, grip, reel, tipPivot);
      rod.userData.tipPivot = tipPivot;
      rod.userData.tipAnchor = tipAnchor;
      rod.userData.tip = new THREE.Vector3(0, 2.63, 0);
      return rod;
    }

// How long a fish of this weight is (metres), from the species' length-weight relation
function pastimeFishLength(fish, kg) {
      return Math.cbrt(kg * 1000 / (fish.lw || 0.0115)) / 100;
    }

// A fish of this species at its real length (1.6 units = 1 m): the body runs along +x, nose forward
function pastimeFishMesh(fish = LAKE_FISH[0], kg = 1) {
      const L = pastimeFishLength(fish, kg) * 1.6, look = fish.look || {};
      const depth = look.long ? 0.13 : look.deep ? 0.3 : 0.22, width = look.long ? 0.12 : 0.14;
      const g = new THREE.Group();
      const mat = (c, r = 0.4) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.15 });
      const side = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), mat(look.side || 0xc0c4c8, 0.32));
      side.scale.set(1, depth, width);
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), mat(look.back || 0x475569));
      back.scale.set(0.98, depth * 1.04, width * 1.04);
      g.add(side, back);
      if (look.stripe) {
        const st = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8), mat(look.stripe, 0.35));
        st.scale.set(0.86, depth * 0.28, width * 1.02);
        g.add(st);
      }
      if (look.bars) for (let i = 0; i < 5; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, depth * 0.85, width * 1.03), mat(look.back));
        bar.position.x = -0.22 + i * 0.1;
        g.add(bar);
      }
      const finMat = mat(look.back || 0x64748b, 0.5);
      finMat.side = THREE.DoubleSide;
      const tailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.16, depth * 0.55), new THREE.Vector2(-0.12, 0), new THREE.Vector2(-0.16, -depth * 0.55)]);
      const tail = new THREE.Mesh(new THREE.ShapeGeometry(tailShape), finMat);
      tail.position.x = -0.48;
      const dorsal = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(look.long ? 0.45 : 0.16, 0), new THREE.Vector2(-0.04, depth * 0.35)])), finMat);
      dorsal.position.set(look.long ? -0.25 : -0.06, depth * 0.46, 0);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mat(0x111827, 0.2));
      eye.position.set(0.38, depth * 0.12, width * 0.36);
      const eye2 = eye.clone(); eye2.position.z = -eye.position.z;
      g.add(tail, dorsal, eye, eye2);
      g.scale.setScalar(L);
      g.userData.lengthM = L / 1.6;
      return g;
    }

function pastimeBobberMesh() {
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }));
      stem.position.y = 0.04;
      g.add(top, bot, stem);
      return g;
    }

function pastimeUpdateFishingLine(line, a, b, sag) {
      const pos = line.geometry.attributes.position;
      const n = pos.count - 1;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const x = a.x + (b.x - a.x) * u;
        const z = a.z + (b.z - a.z) * u;
        const y = a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * sag;
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
      line.geometry.computeBoundingSphere();
    }

// Run a short animation over `ms`: step(u) with u from 0 to 1 on each drawn frame (js/scene.js keloTween: a slow frame
// doesn't throw it on, and in a hidden tab a timer carries it to its end). The outing never hangs on it: if a step
// fails, it is over.
async function pastimeAnimate(ms, step) {
      try { await keloTween(ms, step); } catch (e) { console.warn(e); }
    }

// The rod's place: a steel stand at the lake edge, beside where he fishes. It is there all the time; he takes it out and puts it back
const ROD_STAND = { x: 0.6, z: 0.3, h: 0.72, lean: 0.25 };   // (from his spot, facing the water)
let pastimeRodStand = null;
function buildRodStand3D() {
      if (pastimeRodStand || typeof scene === 'undefined' || !scene) return pastimeRodStand;
      const x = PASTIME_SPOTS.dock.x + ROD_STAND.x, z = PASTIME_SPOTS.dock.z + ROD_STAND.z, g = new THREE.Group();
      const steel = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.8, roughness: 0.4 });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, ROD_STAND.h, 8), steel), cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.2, 10, 1, true), steel);
      post.position.y = ROD_STAND.h / 2;
      cup.position.y = ROD_STAND.h + 0.06;
      cup.rotation.x = ROD_STAND.lean;
      steel.side = THREE.DoubleSide;
      const rod = pastimeRod();
      rod.position.set(0, ROD_STAND.h, 0);
      rod.rotation.x = ROD_STAND.lean;
      [post, cup].forEach(o => { o.castShadow = o.receiveShadow = true; });
      g.name = 'Rod stand';
      g.add(post, cup, rod);
      g.position.set(x, getIslandGroundHeight(x, z), z);
      scene.add(g);
      g.userData = { rod };
      pastimeRodStand = g;
      return g;
    }
// The rod from the stand to his hip or back, his hand on it all the way
async function pastimeRodMove(rod, to, pos, rot) {
      to.attach(rod);
      const p0 = rod.position.clone(), q0 = rod.quaternion.clone(), p1 = new THREE.Vector3(...pos), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot, 0, 0));
      await pastimeAnimate(800, u => { const e = u * u * (3 - 2 * u); rod.position.lerpVectors(p0, p1, e); rod.quaternion.slerpQuaternions(q0, q1, e); });
      rod.position.copy(p1);
      rod.quaternion.copy(q1);
    }

async function goFishing(originLabel = 'Gone Fishing') {
      if (pastimeBusy()) return false;
      // A frozen lake has no open water: no cast onto the ice (fishing through the ice would need a hole
      // cut with an auger, which he can't do yet)
      if (typeof lakeFrozen === 'function' && lakeFrozen()) {
        state.speechBubble = 'The lake is frozen over, so there is no open water to cast into. The rod waits for the thaw.';
        renderAllUI();
        return false;
      }
      state.isPracticing = true;
      const props = new THREE.Group();
      let rod = null, fishReach = null, caught = '';
      try {
        const spot = PASTIME_SPOTS.dock;
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the lake edge'; // (scene.js reads his words to pick a tool)
        state.microPose = 'normal';
        state.targetPos = { ...spot };
        state.moodEmoji = '🎣';
        state.moodTitle = 'Heading to the lake with a fishing rod';
        state.speechBubble = 'I wonder what is down there today.';
        renderAllUI();
        if (!(await walkThere(spot, 'the lake edge'))) return false;
        pastimeFace(spot.x, spot.z + 5);
        // The rod out of its stand beside him, then it rides with him before his hip, where both his hands reach it (at his side the left one stayed 23 cm short); the fishing clips swing it (cast, wait, reel) and
        // his hands hold its grip (js/kelo-clips.js, the hand IK in js/kelo-ik.js)
        const stand = buildRodStand3D();
        rod = stand ? stand.userData.rod : pastimeRod();
        const rodHands = { l: new THREE.Vector3(), r: new THREE.Vector3() };
        // (the fish by its lip in the hand at his -x side, the rod in the other: it hung in the air before him, on no line and in no hand)
        let lip = null; const lipAt = new THREE.Vector3(), lipHold = out => keloGroup.localToWorld(out.set(-0.4, 1.46, 0.5));
        let both = null; fishReach = () => (!rod.parent ? null : both ? both : lip ? { r: rod.localToWorld(rodHands.r.set(0, 0.1, 0)), l: lipAt.copy(lip), own: true, gl: 0.75 } : { r: rod.localToWorld(rodHands.r.set(0, 0.1, 0)), l: rod.localToWorld(rodHands.l.set(0, 0.34, 0)) });
        if (typeof setKeloReach === 'function') setKeloReach(fishReach);
        const rodBack = async () => {   // (back in its stand; the line in, the clips let go of it first)
          if (!stand || rod.parent !== keloGroup) return;
          if (typeof keloDoing === 'function') keloDoing(null);
          await pastimeRodMove(rod, stand, [0, ROD_STAND.h, 0], ROD_STAND.lean);
        };
        if (stand) { state.moodTitle = 'Taking the rod out of its stand'; renderAllUI(); await pastimeWait(900); }   // (his hands on it before it moves)
        await pastimeRodMove(rod, keloGroup, [0.2, 1.0, 0.28], 0.55);
        if (typeof keloDoing === 'function') keloDoing('fish', { rod });
        scene.add(props);
        const bobber = pastimeBobberMesh();
        const linePts = Array.from({ length: 13 }, () => new THREE.Vector3());
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 }));
        const rippleMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
        const ripple = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.17, 24).rotateX(-Math.PI / 2), rippleMat);
        props.add(bobber, line, ripple);

        const castTarget = { x: spot.x + randRange(-1.4, 1.4), z: spot.z + randRange(3.6, 5.2) };
        const castStart = new THREE.Vector3();
        let phase = 'cast'; // 'cast' | 'wait' | 'nibble' | 'fight' | 'landing' | 'done'
        const ran = keloClock(), fishT = () => ran() / 1000;   // (seconds, a slow frame counted as a tenth: js/scene.js)
        let phaseT = fishT();
        let rippleT = -10;
        let rodFlex = 0;
        const bobPos = new THREE.Vector3(spot.x, WATER_LEVEL + 1.2, spot.z + 0.5);
        const tipScratch = new THREE.Vector3();

        const tick = () => {
          if (!props.parent) return;
          const tt = fishT();
          const elapsed = tt - phaseT;
          rod.userData.tipAnchor.getWorldPosition(tipScratch);
          let sag = 0.22;
          let targetFlex = 0;

          if (phase === 'cast') {
            // Wait ~0.65s for windup, then launch bobber in a parabolic arc to the water
            const fly = Math.max(0, Math.min(1, (elapsed - 0.65) / 0.8));
            if (elapsed < 0.65) {
              bobPos.copy(tipScratch);
              bobPos.y -= 0.15;
              sag = 0.02;
            } else {
              if (castStart.lengthSq() === 0) castStart.copy(tipScratch);
              bobPos.x = castStart.x + (castTarget.x - castStart.x) * fly;
              bobPos.z = castStart.z + (castTarget.z - castStart.z) * fly;
              const baseY = castStart.y + (WATER_LEVEL + 0.02 - castStart.y) * fly;
              bobPos.y = baseY + Math.sin(fly * Math.PI) * 1.45;
              sag = 0.06;
              if (fly >= 1) {
                phase = 'wait';
                phaseT = tt;
                rippleT = tt;
              }
            }
            bobber.rotation.set(0, 0, 0);
          } else if (phase === 'wait') {
            const driftX = Math.sin(tt * 0.7) * 0.08;
            const driftZ = Math.cos(tt * 0.55) * 0.06;
            const wave = Math.sin(tt * 2.1) * 0.022 + Math.sin(tt * 3.7) * 0.008;
            bobPos.set(castTarget.x + driftX, WATER_LEVEL + 0.02 + wave, castTarget.z + driftZ);
            bobber.rotation.set(Math.sin(tt * 1.8) * 0.08, 0, Math.cos(tt * 1.5) * 0.08);
            sag = 0.24 + Math.sin(tt * 1.3) * 0.03;
            targetFlex = 0.04;
          } else if (phase === 'nibble') {
            const twitch = Math.max(0, Math.sin(tt * 11)) * 0.075;
            if (twitch > 0.06 && tt - rippleT > 0.45) rippleT = tt;
            bobPos.set(castTarget.x + Math.sin(tt * 8) * 0.05, WATER_LEVEL + 0.015 - twitch, castTarget.z);
            bobber.rotation.set(0.28 * Math.sin(tt * 12), 0, 0.22 * Math.cos(tt * 10));
            sag = 0.14;
            targetFlex = 0.14 + twitch * 1.2;
          } else if (phase === 'fight') {
            // Fish pulls the bobber under, darts side-to-side, and is reeled in toward the dock
            const u = Math.min(1, elapsed / 2.6);
            const pull = Math.sin(tt * 7.5) * (1 - u * 0.65) * 0.65;
            const rx = castTarget.x + (spot.x - castTarget.x) * u * 0.78 + pull;
            const rz = castTarget.z + (spot.z + 1.0 - castTarget.z) * u * 0.78;
            const emerge = u > 0.82 ? (u - 0.82) / 0.18 * 0.45 : -0.11 - Math.abs(Math.sin(tt * 9)) * 0.08;
            bobPos.set(rx, WATER_LEVEL + emerge, rz);
            bobber.rotation.set(0.45, 0, Math.sin(tt * 14) * 0.35);
            if (tt - rippleT > 0.35 && u < 0.85) rippleT = tt;
            sag = 0.02; // taut line under fish tension
            targetFlex = 0.42 + Math.abs(Math.sin(tt * 8)) * 0.22;
          }

          rodFlex += (targetFlex - rodFlex) * 0.18;
          if (phase === 'done') targetFlex = 0;
          rod.userData.tipPivot.rotation.x = rodFlex;
          if (phase === 'landing') targetFlex = 0.35; // the fish's weight on the line as he lifts it in
          if (phase !== 'landing' && phase !== 'done') {
            bobber.position.copy(bobPos);
            pastimeUpdateFishingLine(line, tipScratch, bobPos, sag);
          }

          // Expanding water ripple ring on splash / nibbles / fight
          const rAge = tt - rippleT;
          if (rAge >= 0 && rAge < 1.2) {
            const k = rAge / 1.2;
            ripple.position.set(bobPos.x, WATER_LEVEL + 0.015, bobPos.z);
            ripple.scale.setScalar(1 + k * 4.2);
            rippleMat.opacity = (1 - k) * 0.55;
          } else {
            rippleMat.opacity = 0;
          }
          requestAnimationFrame(tick);
        };
        tick();

        state.moodTitle = 'Fishing at the lake';
        state.speechBubble = 'Cast... and now we wait. Fishing is mostly waiting.';
        renderAllUI();
        if (!(await keloStay(Math.max(4800 + Math.random() * 3500, typeof jobMs === 'function' ? jobMs('pastime.fishing') : 0) * (0.7 + Math.random() * 0.25)))) return false;   // js/jobtimes.js: mostly waiting, the bobber on the water
        const bite = Math.random() < 0.82;
        if (!bite) {
          state.speechBubble = 'Nothing is biting today. That\'s alright. The lake was nice to look at.';
          wishDiary(originLabel, '🎣 No bites', 'Dear Diary, I fished from the lake shore and nothing bit. I watched the bobber for a long time, and the water, and the light on it.', 'the lake edge');
          state.calmLevel = Math.min(100, state.calmLevel + 8);
          savePersistentBrainState();
          renderAllUI();
          await pastimeWait(2000);
          props.visible = false;
          await rodBack();
          return true;
        }

        // Nibble preview before the full strike
        phase = 'nibble';
        phaseT = fishT();
        state.speechBubble = 'Wait... something is nibbling the line!';
        renderAllUI();
        await pastimeWait(1500 + Math.random() * 900);

        phase = 'fight';
        phaseT = fishT();
        state.speechBubble = 'The bobber went under! Reel, reel, reel!';
        if (typeof keloDoing === 'function') keloDoing('fishReel', { rod });
        renderAllUI();
        await pastimeAnimate(2600, () => {});   // (as long as the reeling in takes, by the same clock)

        const fish = pick(LAKE_FISH);
        const kg = Math.round(randRange(fish.weight[0], fish.weight[1]) * 10) / 10;
        // The fish comes up out of the water on the line and he lifts it in to hold it up
        const fishMesh = pastimeFishMesh(fish, kg);
        const lenM = Math.round(fishMesh.userData.lengthM * 100);
        fishMesh.position.copy(bobPos);
        // (hung by its lip: head up, its side to him; its middle half its length under the lip)
        const hung = 0.48 * fishMesh.scale.x, mouth = new THREE.Vector3(), hold = new THREE.Vector3(); fishMesh.rotation.set(0, state.botRotY, Math.PI / 2, 'YXZ');
        props.add(fishMesh);
        bobber.visible = false;
        phase = 'landing';
        const liftFrom = bobPos.clone();
        await pastimeAnimate(1100, u => {
          if (!props.parent) return;
          const e = u * u * (3 - 2 * u);
          mouth.lerpVectors(liftFrom, lipHold(hold), e); mouth.y += Math.sin(u * Math.PI) * 0.25;
          fishMesh.position.copy(mouth); fishMesh.position.y -= hung; if (u > 0.45) lip = mouth;
          fishMesh.rotation.x = Math.sin(u * 1100 / 60) * 0.25 * (1 - u); // it thrashes on the line
          rod.userData.tipAnchor.getWorldPosition(tipScratch);
          pastimeUpdateFishingLine(line, tipScratch, mouth, 0.01);
        });
        fishMesh.rotation.x = 0;
        line.visible = false;
        phase = 'done';
        state.moodEmoji = '🐟';
        state.moodTitle = `Caught a ${fish.name}!`;
        if (typeof keloDoing === 'function') keloDoing('fishShow', { rod });
        state.speechBubble = `A ${fish.name}! About ${kg} kilograms and ${lenM} centimetres long. ${fish.fact.split('. ')[0]}.`;
        renderAllUI();
        await pastimeWait(3500);
        const hungry = state.knownNeeds && state.knownNeeds.food && state.fullness < 60;
        const keep = hungry || (featureOn('cooking') && Math.random() < 0.5);
        if (!Array.isArray(state.fishLog)) state.fishLog = [];
        let what;
        if (keep && hungry && !featureOn('cooking')) {
          const taste = typeof tasteFood === 'function' ? tasteFood(fish.name) : { text: `The ${fish.name} tastes rich and flaky.` };
          state.fullness = Math.min(100, state.fullness + 25);
          what = `I was hungry, so I ate some of it right there on the dock. The rest is in my pack. ${taste.text}`;
          state.fishLog.unshift({ fish: fish.name, kg, at: Date.now(), fate: 'eaten' });
        } else if (keep) {
          what = 'I kept it for the stove, to cook a proper meal. Into my pack with it.';
          state.fishLog.unshift({ fish: fish.name, kg, at: Date.now(), fate: 'kept' });
        } else {
          what = 'I wasn\'t hungry, so I slipped it back into the water and watched it swim away.';
          state.fishLog.unshift({ fish: fish.name, kg, at: Date.now(), fate: 'released' });
          // He lowers it to the water at the dock edge and it swims off, down out of sight
          const from = fishMesh.position.clone(), edge = new THREE.Vector3(spot.x, WATER_LEVEL - 0.02, spot.z + 1.1);
          await pastimeAnimate(2600, u => {
            if (u < 0.4) { const k = u / 0.4; fishMesh.position.lerpVectors(from, edge, k * k * (3 - 2 * k)); fishMesh.rotation.z = Math.PI / 2 * (1 - Math.max(0, (k - 0.5) * 2)); if (k < 0.3) { mouth.copy(fishMesh.position); mouth.y += hung; } else lip = null; }   // (let go over the water)
            else {
              const k = (u - 0.4) / 0.6;
              fishMesh.position.set(edge.x + Math.sin(k * 4) * 0.1, WATER_LEVEL - 0.02 - k * 0.9, edge.z + k * 3.2);
              fishMesh.rotation.y = -Math.PI / 2 + Math.sin(k * 18) * 0.25; // swimming away from the dock
            }
            if (u >= 1) fishMesh.visible = false;
          });
        }
        if (state.fishLog.length > 30) state.fishLog.length = 30;
        state.speechBubble = keep && hungry && !featureOn('cooking') ? 'I am hungry. This one is my dinner.' : what;
        state.happiness = Math.min(100, state.happiness + 8);
        state.wonderLevel = Math.min(100, state.wonderLevel + 6);
        wishDiary(originLabel, `🎣 Caught a ${fish.name}`, `Dear Diary, I went fishing at the lake and caught a ${fish.name}, about ${kg} kilograms and ${lenM} centimetres long. ${fish.fact} ${what}`, 'the lake edge');
        if (typeof bumpLifeStat === 'function') bumpLifeStat('fishCaught');
        showToast(`🎣 Kelo-1 caught a ${fish.name}`);
        savePersistentBrainState();
        renderAllUI();
        await pastimeWait(2500);
        // (kept, it hangs from his free hand while the other puts the rod back, then he takes it in both and it goes into his pack, or he eats it: it was gone with the rod)
        const mine = keep && fishMesh.visible && typeof setCarriedObject === 'function';
        await rodBack();
        if (mine) {
          const eats = hungry && !featureOn('cooking');
          if (eats) {   // (across him in both hands, up to his mouth for a bite and down again, three times)
            state.moodTitle = `Eating the ${fish.name} on the dock`.slice(0, 80); renderAllUI();
            const p0 = fishMesh.position.clone(), q0 = fishMesh.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, state.botRotY, 0)), at = new THREE.Vector3(), up = new THREE.Vector3(), axis = new THREE.Vector3(Math.cos(state.botRotY), 0, -Math.sin(state.botRotY)), l = new THREE.Vector3(), r = new THREE.Vector3(), S = 7200;
            await pastimeAnimate(S, u => {
              const t = u * S / 1000, e = smoothstep(t / 0.9), bite = t < 1 ? 0 : 0.5 - 0.5 * Math.cos((t - 1) / 2 * Math.PI * 2);
              keloGroup.localToWorld(at.set(0, 1.3, 0.55)); keloMouth.getWorldPosition(up); up.x += Math.sin(state.botRotY) * 0.05; up.z += Math.cos(state.botRotY) * 0.05; up.y -= 0.04;
              fishMesh.position.lerpVectors(p0, at.lerp(up, bite), e); fishMesh.quaternion.copy(q0).slerp(q1, e);
              l.copy(fishMesh.position).addScaledVector(axis, -0.55 * hung); r.copy(fishMesh.position).addScaledVector(axis, 0.55 * hung); if (t < 0.6) l.lerp(mouth, 1 - smoothstep(t / 0.6)); both = { l, r, gl: 0.5, gr: 0.5, al: axis, ar: axis, own: true };
            });
            state.speechBubble = what; renderAllUI();
          }
          fishMesh.userData.itemName = caught = `A ${fish.name}`; if (typeof clearKeloReach === 'function') clearKeloReach(fishReach); lip = both = null;
          setCarriedObject(fishMesh, 0, { lies: true }); await keloHandoffSettled();
          state.moodTitle = `The ${eats ? 'rest of the ' : ''}${fish.name} into his pack`.slice(0, 80); renderAllUI(); setCarriedObject(null, 0, { pack: true });
          await keloHandoffSettled();
        }
        return true;
      } finally {
        // (broken off: the rod is back in its stand all the same)
        if (pastimeRodStand && rod === pastimeRodStand.userData.rod) {
          if (rod.parent !== pastimeRodStand) pastimeRodStand.add(rod);
          rod.position.set(0, ROD_STAND.h, 0);
          rod.rotation.set(ROD_STAND.lean, 0, 0);
          rod.userData.tipPivot.rotation.x = 0;
        } else if (rod) { if (rod.parent) rod.parent.remove(rod); pastimeDisposeGroup(rod); }
        if (typeof keloDoing === 'function') keloDoing(null);
        if (fishReach && typeof clearKeloReach === 'function') clearKeloReach(fishReach);
        if (typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.itemName === caught) setCarriedObject(null, 0, { stow: true });   // (called away with the fish in his hands)
        scene.remove(props);
        pastimeDisposeGroup(props);
        state.isPracticing = false;
      }
    }

// --- Cooking ----------------------------------------------------------------------------------
let pastimeStoveGroup = null;

function buildStove3D() {
      if (pastimeStoveGroup || typeof scene === 'undefined' || !scene) return;
      const s = PASTIME_SPOTS.stove;
      const g = new THREE.Group();
      g.name = 'Wood stove';
      const iron = new THREE.MeshStandardMaterial({ color: 0x2b2b2e, metalness: 0.6, roughness: 0.55 });
      const brick = new THREE.MeshStandardMaterial({ color: 0x9a4a32, roughness: 0.95 });
      const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
      add(new THREE.BoxGeometry(1.7, 0.18, 1.3), brick, 0, 0.09, 0);
      add(new THREE.BoxGeometry(1.2, 0.9, 0.8), iron, 0, 0.65, 0);
      add(new THREE.BoxGeometry(1.32, 0.06, 0.92), iron, 0, 1.12, 0);
      [-0.3, 0.3].forEach(x => add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7 }), x, 1.16, 0));
      const door = add(new THREE.BoxGeometry(0.5, 0.36, 0.03), iron, 0, 0.6, 0.41);
      door.userData.glow = add(new THREE.BoxGeometry(0.4, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: 0x431407, emissive: 0xf97316, emissiveIntensity: 0.2 }), 0, 0.46, 0.43);
      add(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 10), iron, 0.4, 1.95, -0.25);
      // A cast-iron pan that sits on the hob while he cooks
      const pan = new THREE.Group();
      const panBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.07, 18), iron);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.05), iron);
      handle.position.set(0.36, 0.02, 0);
      const food = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 14), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 }));
      food.position.y = 0.035;
      pan.add(panBody, handle, food);
      pan.position.set(-0.3, 1.2, 0.2);
      pan.rotation.y = -1.0;   // (its handle towards him)
      const spoon = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xb9884f, roughness: 0.8 });
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.5, 8), wood), bowl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), wood);
      stick.position.y = 0.27; bowl.scale.set(1, 0.9, 0.35); bowl.position.y = 0.03; spoon.add(stick, bowl); spoon.visible = false; g.add(spoon);
      food.visible = false;   // (the pan stands on the hob for good, empty: it was there and gone again in one frame, before his eyes)
      g.add(pan);
      const steam = [];
      for (let i = 0; i < 5; i++) {
        const puff = steamPuff(0.07);
        puff.visible = false;
        g.add(puff);
        steam.push(puff);
      }
      const light = new THREE.PointLight(0xf97316, 0, 3, 2);
      light.position.set(0, 0.6, 0.7);
      g.add(light);
      g.position.set(s.x, getAnalyticalGroundHeight(s.x, s.z), s.z);
      g.rotation.y = Math.PI / 2; // the door faces east, where he stands to cook
      g.userData = { pan, food, spoon, steam, light, doorGlow: door.userData.glow, cooking: false };
      scene.add(g);
      worldObstacles.push({ x: s.x, z: s.z, r: 0.8 });
      pastimeStoveGroup = g;
      stovePrepBuild();
    }
// The little table beside the stove (Blender, tools/blender/items/models/prep-table.py: 0.60 x 0.42 m, 0.80 m high) with the glass jug and its long
// spoon: what he drinks cold is mixed there, not in the frying pan (Hands #10). It comes with the stove and stays. jug, spoon: metres from its middle
const PREP_TABLE = { dx: 0.1, dz: 1.62, file: { file: 'items/prep-table.glb', metres: 1.03 }, jug: [-0.15, 0.8, 0.11], inside: 0.8125, rim: 1.03, handle: [-0.243, 0.945, 0.11], full: 0.8 };
let stovePrep = null;
function stovePrepBuild() {
      if (stovePrep || typeof loadRealModelFile !== 'function' || typeof copyRealModel !== 'function') return;
      const s = PASTIME_SPOTS.stove, g = new THREE.Group(), at = { x: s.x + PREP_TABLE.dx, z: s.z + PREP_TABLE.dz };
      g.name = 'Prep table'; g.scale.setScalar(1.6); g.position.set(at.x, getAnalyticalGroundHeight(at.x, at.z), at.z); g.rotation.y = Math.PI / 2;   // (its long side to him, who stands east of it, as at the stove)
      stovePrep = { g, at, jug: null, juice: null, spoon: null, level: 0 }; scene.add(g);
      // (its corners lie 0.59 from its middle; a circle at either end, so he comes up close to its long side)
      const o = [-0.3, 0.3].map(d => ({ x: at.x, z: at.z + d, r: 0.3 })); if (typeof addObstacle === 'function') addObstacle(o); else worldObstacles.push(...o);
      stovePrep.ready = loadRealModelFile(PREP_TABLE.file).then(m => {
        if (!m) return; g.add(copyRealModel(m)); const P = stovePrep, part = n => { let q = null; g.traverse(c => { if (!q && c.name === n) q = c; }); return q; };
        P.jug = part('jug'); P.juice = part('juice'); P.spoon = part('spoon'); if (P.spoon) P.home = { p: P.spoon.position.clone(), q: P.spoon.quaternion.clone() };
        if (P.juice) P.juice.traverse(c => { if (c.isMesh) c.material = c.material.clone(); }); stovePrepLevel(0);
      });
    }
function stovePrepLevel(k, color = null) {
      const P = stovePrep; if (!P || !P.juice) return; P.level = k; P.juice.visible = k > 0.01; P.juice.scale.y = Math.max(0.01, k);
      if (color !== null) P.juice.traverse(c => { if (c.isMesh) c.material.color.setHex(color); });
    }
// A point of the table (metres from its middle, its foot on y = 0) in the world
function stovePrepPt(p, out) { stovePrep.g.updateWorldMatrix(true, false); return stovePrep.g.localToWorld(out.set(p[0], p[1], p[2])); }
function stoveSmooth(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
// What the card names, in his hands: out of the pack on his back, over the pot (at: a world point, its rim) and in, and what is left of it back into the
// pack. One by one what is counted (tomatoes, onions), lemons cut on the board and pressed, what comes in a bottle, box or bag tipped. The thing goes where
// the step says and his hands are on it, frame by frame: it was tipped within what he carried and his hands stayed where that was, so bottle, basket and
// sugar hung in the air (BUG-744). grow(k), 0 to 1: as it goes in. False: nothing could be held (then he waits the time out as before)
const STOVE_PIECES = /tomato|onion|potato|lemon|lime|orange|apple|pear|plum|peach|carrot|\beggs?\b|garlic|beet|radish|bell pepper|mushroom/, STOVE_NOT_PIECES = /sauce|juice|paste|soup|powder|\bcan\b|\bjar\b|bottle|canned|pie|jam|starter|seed/;
const STOVE_PACK = [-0.13, 1.0, -0.2], STOVE_LEMON = { file: 'items/lemon-press.glb', metres: 0.15 };
async function stoveModel(name) {
      const o = buildItemModel3D(name, { label: false }); if (!o) return null;
      if (o.userData.realModelPending) await Promise.race([o.userData.realModelPending, new Promise(q => setTimeout(q, 4000))]);
      const g = new THREE.Group(), b = new THREE.Box3(), c = new THREE.Vector3(); o.updateMatrixWorld(true); b.setFromObject(o); b.getCenter(c); o.position.sub(c); g.add(o); g.userData.size = b.getSize(new THREE.Vector3()); g.userData.itemName = name; return g;   // (its middle on its own origin)
    }
// His free hand (his own right) from the pack to p and back. A thing in it: g, its middle in his fist or, wide, between both palms
function stoveOwn(x, y, z, out) { const f = keloGroup.rotation.y, c = Math.cos(f), n = Math.sin(f), k = keloGroup.position; return out.set(k.x + (x * c + z * n) * 1.6, k.y + y * 1.6, k.z + (-x * n + z * c) * 1.6); }
async function stoveHeldWork(ms, frame) {
      const clock = keloClock(), fn = () => frame(Math.min(ms, clock()));
      setKeloReach(fn, ms + 20000, { held: true }); try { while (clock() < ms) await keloNextFrame(); } finally { clearKeloReach(fn); }
    }
async function stoveTipIn(name, at, grow = null, ms = 4200) {
      const put = k => { if (grow) grow(k); }, dull = async () => { await new Promise(q => setTimeout(q, 2200)); put(1); return false; };
      if (typeof buildItemModel3D !== 'function' || typeof setKeloReach !== 'function' || typeof keloGroup === 'undefined' || !keloGroup || (typeof carriedObject !== 'undefined' && carriedObject)) return dull();
      const low = String(name).toLowerCase(), many = STOVE_PIECES.test(low) && !STOVE_NOT_PIECES.test(low), jug = typeof stovePrep !== 'undefined' && stovePrep && stovePrep.jug && Math.hypot(at.x - stovePrep.at.x, at.z - stovePrep.at.z) < 1 ? stovePrep : null;
      if (many && jug && /lemon|lime|orange/.test(low)) { const done = await stoveLemonsIn(low, at, put); if (done) return true; }
      const word = many ? (low.match(STOVE_PIECES) || ['tomato'])[0] : '', g = await stoveModel(many ? `${/^[aeo]/.test(word) ? 'An' : 'A'} ${word.replace(/s$/, '')}` : name); if (!g) return dull();
      const col = (STOVE_BITS.find(e => e[0].test(low)) || [null, 0xe7d8b0])[1], mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }), geo = new THREE.SphereGeometry(0.012, 8, 6), bits = [], S = g.userData.size;
      const l = new THREE.Vector3(), r = new THREE.Vector3(), pack = new THREE.Vector3(), over = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
      const wide = !many && Math.min(S.x, S.z) > 0.24, half = Math.min(S.x, 0.7) / 2, handle = jug ? stovePrepPt(PREP_TABLE.handle, new THREE.Vector3()) : null;
      if (!many) for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(geo, mat); m.visible = false; scene.add(m); bits.push(m); }
      g.userData.solidPass = 'in his hands'; scene.add(g); if (typeof keloHeldTool !== 'undefined') keloHeldTool.obj = g;
      // one trip of the thing: t out of T; lean: how far it is tipped; drop: when his hand lets go of a piece (0: never)
      const trip = (t, T, lean, drop) => {
        const k = stoveSmooth(t / 1000) * (drop ? 1 : stoveSmooth((T - t) / 900)), yaw = keloGroup.rotation.y, tilt = lean * stoveSmooth((t - 700) / 700) * (drop ? 1 : stoveSmooth((T - 700 - t) / 700));
        stoveOwn(...STOVE_PACK, pack); up.set(Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), Math.cos(yaw) * Math.sin(tilt)); over.set(at.x, at.y + (drop ? 0.16 : 0.05 + S.x * 0.2), at.z).addScaledVector(up, drop ? 0 : -S.y / 2);
        g.position.lerpVectors(pack, over, k); g.position.y += Math.sin(Math.PI * k) * 0.14; stoveOwn(-0.3, 1.0, 0.3, mid); g.position.addScaledVector(mid.sub(g.position), 0.45 * Math.sin(Math.PI * k) * (1 - k));
        e.set(tilt, yaw, 0); g.quaternion.setFromEuler(e); g.scale.setScalar(Math.max(0.02, Math.min(1, k / 0.25)));
        side.set(Math.cos(yaw), 0, -Math.sin(yaw)); let gl = many ? 0.62 : Math.max(0.35, 0.9 - 2 * Math.min(S.x, S.z)), free = 0;
        l.copy(g.position).addScaledVector(side, wide ? -half : -Math.max(0, half - 0.03)); if (wide) r.copy(g.position).addScaledVector(side, half);
        if (drop && t > drop) { free = (t - drop) / 1000; g.position.y -= 5 * free * free; if (g.position.y < at.y - 0.12) g.visible = false; gl = 0.1; } else g.visible = true;
        return { own: true, l, r: wide ? r : handle, gl: wide ? 0.25 : gl, gr: wide ? 0.25 : handle ? 0.85 : 0.3, al: wide || many ? null : up };
      };
      try {
        if (many) for (let i = 0; i < 3; i++) await stoveHeldWork(2100, t => { put(stoveSmooth((i + (t > 1500 ? 1 : 0)) / 3)); return trip(t, 2100, 0, 1400); });
        else await stoveHeldWork(ms + 800, t => {
          const from = 1500, span = ms + 800 - from - 1500; bits.forEach((m, i) => { const f = ((t - from) / 260 - i / bits.length) % 1; m.visible = t > from && t < from + span && f > 0; if (m.visible) m.position.set(at.x + ((i * 7) % 5 - 2) * 0.008, at.y + 0.04 - 0.2 * f * f, at.z + ((i * 3) % 5 - 2) * 0.008); });
          put(stoveSmooth((t - from) / span)); return trip(t, ms + 800, 1.9, 0); });
      } finally { bits.forEach(m => scene.remove(m)); geo.dispose(); mat.dispose(); put(1); if (typeof keloHeldTool !== 'undefined' && keloHeldTool.obj === g) keloHeldTool.obj = null; if (g.parent) g.parent.remove(g); keloHandoffDispose(g); }
      return true;
    }
// Lemons into the jug (lemon-press.glb, tools/blender/items/models/lemon-press.py): one laid on the board, cut through with the small knife, and each half
// pressed out over the jug in his fist. Two of them. False: the model is not there
async function stoveLemonsIn(low, at, put) {
      if (typeof loadRealModelFile !== 'function') return false; const m = await loadRealModelFile(STOVE_LEMON.file ? STOVE_LEMON : null).catch(() => null), P = stovePrep; if (!m || !P) return false;
      const src = copyRealModel(m), part = n => { let q = null; src.traverse(c => { if (!q && c.name === n) q = c; }); return q; }, L = part('lemon'), H = part('half'), K = part('knife'); if (!L || !H || !K) return false;
      const G = new THREE.Group(), make = o => { const g = new THREE.Group(), c = o.clone(true); c.position.set(0, 0, 0); g.add(c); g.scale.setScalar(1.6); g.visible = false; G.add(g); return g; }, whole = make(L), A = make(H), B = make(H), knife = make(K); G.name = 'lemons'; G.userData.itemName = 'a lemon'; G.userData.solidPass = 'in his hands'; knife.userData.itemName = 'a kitchen knife'; scene.add(G);
      if (/lime|orange/.test(low)) { const c = /lime/.test(low) ? 0x6aa52b : 0xf28c1a; G.traverse(o => { if (o.isMesh && /rind/.test(o.material.name)) { o.material = o.material.clone(); o.material.color.setHex(c); } }); }
      const l = new THREE.Vector3(), r = new THREE.Vector3(), pack = new THREE.Vector3(), a = new THREE.Vector3(), X = new THREE.Vector3(), board = [0.11, 0.8, -0.06], y0 = 0.816 + 0.029, tb = (x, y, z, out) => stovePrepPt([x, y, z], out), handle = tb(...PREP_TABLE.handle, new THREE.Vector3());
      const yaw = P.g.rotation.y, q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), lie = q0.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))), faceA = lie.clone(), faceB = q0.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2))), down = q0.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0))), cut = q0.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)));
      const mat = new THREE.MeshStandardMaterial({ color: 0xf6e27a, roughness: 0.25 }), geo = new THREE.SphereGeometry(0.009, 8, 6), drops = Array.from({ length: 6 }, () => { const d = new THREE.Mesh(geo, mat); d.visible = false; G.add(d); return d; }), tool = o => { if (typeof keloHeldTool !== 'undefined') keloHeldTool.obj = o; };
      try {
        for (let n = 0; n < 2; n++) {
          whole.visible = true; whole.quaternion.copy(lie); tool(whole);   // out of the pack onto the board
          await stoveHeldWork(1500, t => { const k = stoveSmooth(t / 1300); whole.position.lerpVectors(stoveOwn(...STOVE_PACK, pack), tb(board[0], y0, board[2], a), k); whole.position.y += Math.sin(Math.PI * k) * 0.3; whole.scale.setScalar(1.6 * Math.max(0.02, Math.min(1, k / 0.25))); return { own: true, l: l.copy(whole.position).setY(whole.position.y + 0.03), r: r.copy(handle), gl: 0.6, gr: 0.85 }; });
          knife.visible = true; knife.quaternion.copy(cut); tool(knife);   // the knife down through it, the other hand holding its end
          await stoveHeldWork(2200, t => { const k = stoveSmooth(t / 700), d = stoveSmooth((t - 800) / 900), s = Math.sin(t / 90) * 0.012 * (d > 0 && d < 1 ? 1 : 0), out = stoveSmooth((t - 1850) / 350); tb(board[0], y0 + 0.055 - 0.066 * d + 0.09 * out, board[2] + 0.098 + s, a); knife.position.lerpVectors(stoveOwn(...STOVE_PACK, pack), a, k); knife.position.y += Math.sin(Math.PI * k) * 0.2; knife.scale.setScalar(1.6 * Math.max(0.02, Math.min(1, k / 0.3)));
            if (d > 0.9 && whole.visible) { whole.visible = false; A.visible = B.visible = true; } if (A.visible) { const g = 0.004 + 0.02 * out; tb(board[0] + g, y0, board[2], A.position); tb(board[0] - g, y0, board[2], B.position); A.quaternion.copy(faceA); B.quaternion.copy(faceB); A.scale.setScalar(1.6); B.scale.setScalar(1.6); }
            X.set(1, 0, 0).applyQuaternion(knife.quaternion); return { own: true, l: l.copy(knife.position), r: tb(board[0] - 0.045, y0 + 0.024, board[2], r), gl: 0.9, gr: 0.45, al: X }; });
          knife.visible = false;
          for (const [i, h] of [[0, A], [1, B]]) {   // each half over the jug, its cut face down, and pressed
            tool(h); const p0 = h.position.clone(), qh = h.quaternion.clone();
            await stoveHeldWork(2600, t => { const k = stoveSmooth(t / 800) * stoveSmooth((2600 - t) / 600), press = stoveSmooth((t - 900) / 300) * stoveSmooth((2100 - t) / 200), back = t > 1900; h.position.lerpVectors(back ? stoveOwn(...STOVE_PACK, pack) : p0, a.set(at.x, at.y + 0.075, at.z), k); h.position.y += Math.sin(Math.PI * k) * 0.12; h.quaternion.copy(qh).slerp(down, back ? 1 : k); h.scale.set(1.6, 1.6 * (1 - 0.25 * press), 1.6); if (back) h.scale.multiplyScalar(Math.max(0.02, Math.min(1, k / 0.25)));
              drops.forEach((d, j) => { const f = (t / 330 + j / drops.length) % 1; d.visible = press > 0.5; d.position.set(at.x + ((j * 7) % 5 - 2) * 0.006, at.y + 0.06 - 0.22 * f * f, at.z + ((j * 3) % 5 - 2) * 0.006); });
              put((n * 2 + i + stoveSmooth((t - 900) / 1100)) / 4); return { own: true, l: l.copy(h.position).setY(h.position.y + 0.03), r: r.copy(handle), gl: 0.5 + 0.3 * press, gr: 0.85 }; });
            h.visible = false; drops.forEach(d => { d.visible = false; });
          }
        }
      } finally { tool(null); scene.remove(G); geo.dispose(); mat.dispose(); put(1); }
      return true;
    }
const STOVE_BITS = [[/tomato/, 0xd62f1f], [/onion/, 0xeadfc4], [/lemon|corn/, 0xf2d52a], [/carrot|orange|pumpkin|squash/, 0xea7d1c], [/water/, 0xbfe3ee], [/sugar|salt|flour|milk|cream/, 0xf8f6ef], [/coffee|cocoa|chocolate/, 0x4a2c17], [/lettuce|basil|herb|spinach|pea|broccoli|\btea\b/, 0x5c8a35], [/berr/, 0x51408f], [/bread|pasta|rice|noodle/, 0xe2c080], [/meat|beef|sausage|bacon/, 0x9c4a3c]];
// Cold drinks: the jug on the table filled, stirred with the long spoon, one hand on the jug's handle
const STOVE_JUICE = [[/orange|mango/, 0xf6a21c], [/smoothie|berr|punch|kombucha/, 0xc9537a], [/shake|milk/, 0xf4ead6], [/apple|cider/, 0xd99a35], [/tea|soda|coffee|latte/, 0x9a5a22]];
function stoveJuice(dish) { const e = STOVE_JUICE.find(q => q[0].test(String(dish || '').toLowerCase())); return e ? e[1] : 0xf8ea9e; }
async function stovePrepStir(ms) {
      const P = stovePrep; if (!P || !P.spoon || typeof setKeloReach !== 'function') { await new Promise(q => setTimeout(q, ms)); return; }
      const clock = keloClock(), S = P.spoon, l = new THREE.Vector3(), r = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), J = PREP_TABLE.jug, a = new THREE.Vector3(), d = new THREE.Vector3(), ax = new THREE.Vector3(), Q = new THREE.Quaternion(), go = 1100;
      const pose = () => {   // (in his right hand off the board, round in the jug, and back)
        const t = clock(), k = stoveSmooth(t / go) * stoveSmooth((ms - t) / go), w = t / 1000 * 4.2, x = S.parent; a.set(J[0] + Math.cos(w) * 0.02, PREP_TABLE.inside + 0.012, J[2] + Math.sin(w) * 0.02);
        d.set(0.2 - Math.cos(w) * 0.05, 1, 0.1 - Math.sin(w) * 0.05).normalize(); x.updateWorldMatrix(true, false); P.g.localToWorld(a); x.worldToLocal(a); Q.setFromUnitVectors(up, d);
        S.position.lerpVectors(P.home.p, a, k); S.position.y += Math.sin(Math.PI * k) * 0.28; S.quaternion.copy(P.home.q).slerp(Q, k); S.updateWorldMatrix(true, false);
        return { l: stovePrepPt(PREP_TABLE.handle, l), r: S.localToWorld(r.set(0, 0.29, 0)), gl: 0.85, gr: 0.88, ar: ax.set(0, 1, 0).transformDirection(S.matrixWorld) };
      };
      setKeloReach(pose, ms + 2000, { held: true }); try { await new Promise(q => setTimeout(q, ms)); } finally { clearKeloReach(pose); S.position.copy(P.home.p); S.quaternion.copy(P.home.q); }
    }
// He takes what he made up, off the hob or the table (from: a world point; gone(): it is no longer there), and into the pack: it is on its way to the Storehouse
async function stoveTakeMade(name, from, gone) {
      if (typeof buildItemModel3D !== 'function' || typeof setCarriedObject !== 'function' || typeof keloHandoffSettled !== 'function' || (typeof carriedObject !== 'undefined' && carriedObject)) { gone(); return; }
      const o = buildItemModel3D(name, { label: false }); if (!o) { gone(); return; } if (o.userData.realModelPending) await Promise.race([o.userData.realModelPending, new Promise(q => setTimeout(q, 4000))]);
      setCarriedObject(o, 0, { from }); gone(); await keloHandoffSettled(); await new Promise(q => setTimeout(q, 1200)); if (carriedObject === o) { setCarriedObject(null, 0, { pack: true }); await keloHandoffSettled(); }
    }

// What he can cook from what's ripe in his garden and what he's caught
function pastimeRecipe() {
      const ripe = (re) => state.gardenPlots.find(p => re.test(p.name) && p.growth >= 50);
      const fish = (state.fishLog || []).find(f => f.fate === 'kept');
      const options = [];
      if (fish) options.push({ meal: `pan-fried ${fish.fish}`, uses: [() => { fish.fate = 'cooked'; }], from: `the ${fish.fish} I caught`, color: 0xf0c08a });
      const peach = ripe(/peach/i), berry = ripe(/blueberr/i), tomato = ripe(/tomato/i), carrot = ripe(/carrot/i);
      if (peach && berry) options.push({ meal: 'peach and blueberry cobbler', uses: [peach, berry], from: 'peaches and blueberries from my garden', color: 0x7c3aed });
      if (tomato && carrot) options.push({ meal: 'tomato and carrot soup', uses: [tomato, carrot], from: 'tomatoes and carrots from my garden', color: 0xdc2626 });
      if (tomato && !carrot) options.push({ meal: 'roasted tomato soup', uses: [tomato], from: 'tomatoes from my garden', color: 0xdc2626 });
      if (carrot && !tomato) options.push({ meal: 'maple-glazed carrots', uses: [carrot], from: 'carrots from my garden', color: 0xea580c });
      if (peach && !berry) options.push({ meal: 'grilled peaches with honey', uses: [peach], from: 'peaches from my garden', color: 0xfb923c });
      return options.length ? pick(options) : null;
    }

// At the hob: one hand on the pan's handle, the other stirs with the wooden spoon (its tip goes round in the food, its handle in his hand). stoveStirEnd: hands off, the spoon put away
function stoveStir() {
      const u = pastimeStoveGroup && pastimeStoveGroup.userData; if (!u || !u.spoon || typeof setKeloReach !== 'function') return;
      const g = pastimeStoveGroup, up = new THREE.Vector3(0, 1, 0), tip = new THREE.Vector3(), top = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3(), up2 = new THREE.Vector3(), ax = new THREE.Vector3(), c = keloClock();
      u.spoon.visible = true;
      setKeloReach(() => {
        const a = c() / 1000 * 1.7, P = u.pan.position; tip.set(P.x + Math.cos(a) * 0.08, P.y + 0.045, P.z + Math.sin(a) * 0.08); top.set(P.x - 0.06 + Math.cos(a) * 0.05, P.y + 0.42, P.z + 0.26 + Math.sin(a) * 0.04);
        u.spoon.position.copy(tip); u.spoon.quaternion.setFromUnitVectors(up, r.copy(top).sub(tip).normalize()); g.updateMatrixWorld();
        return { l: u.pan.localToWorld(l.set(0.45, 0.03, 0)), r: g.localToWorld(r.copy(top)), gl: 0.85, gr: 0.88, al: up2.set(1, 0, 0).transformDirection(u.pan.matrixWorld), ar: ax.set(0, 1, 0).applyQuaternion(u.spoon.quaternion).transformDirection(g.matrixWorld) };
      }, 30 * 60000, { held: true });
    }
function stoveStirEnd() { if (typeof clearKeloReach === 'function') clearKeloReach(); const u = pastimeStoveGroup && pastimeStoveGroup.userData; if (u && u.spoon) u.spoon.visible = false; }
async function cookAMeal(originLabel = 'Cooking') {
      if (pastimeBusy()) return false;
      if (!pastimeStoveGroup) buildStove3D();
      const recipe = pastimeRecipe();
      state.isPracticing = true;
      const u = pastimeStoveGroup.userData;
      try {
        const s = PASTIME_SPOTS.stove;
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the stove by his house';
        state.microPose = 'normal';
        state.targetPos = { x: s.x + 1.3, z: s.z };
        state.moodEmoji = '🍳';
        state.moodTitle = recipe ? `Going to cook ${recipe.meal}` : 'Checking what he could cook';
        renderAllUI();
        if (!(await walkThere({ x: s.x + 1.3, z: s.z }, 'the stove'))) return false;
        pastimeFace(s.x, s.z);
        if (!recipe) {
          state.speechBubble = 'Nothing is ripe in the garden and I have no fish. The stove will have to wait.';
          wishDiary(originLabel, '🍳 Nothing to cook', 'Dear Diary, I lit the stove and then realised I had nothing to cook. Nothing is ripe yet. I\'ll water the garden and try again.', 'his stove');
          savePersistentBrainState();
          renderAllUI();
          return false;
        }
        // Light it, pan on, stir
        u.cooking = true;
        u.food.visible = true;
        u.food.material.color.setHex(recipe.color);
        state.microPose = 'procedural_custom';
        state.proceduralMotion = { headPitch: 0.3, headYawSpeed: 0.8, headTiltAmp: 0.1, armWaveAmp: 0.25, armRaiseOffset: -0.9, bodyBounceAmp: 0.02, spinSpeed: 0, crouchOffset: 0, sparkBurst: false }; stoveStir();
        state.moodTitle = `Cooking ${recipe.meal}`;
        state.speechBubble = `In goes the ${recipe.from.replace(/ from my garden$/, '').replace(/^the /, '')}. It smells amazing already.`;
        renderAllUI();
        if (!(await keloStay(Math.max(9000, typeof jobMs === 'function' ? jobMs('home.cook.meal') : 0)))) return false;   // js/jobtimes.js home.cook.meal
        recipe.uses.forEach(x => { if (typeof x === 'function') x(); else x.growth = Math.max(5, x.growth - 40); });
        const taste = typeof tasteFood === 'function' ? tasteFood(recipe.meal) : { text: `The ${recipe.meal} tastes good.`, liked: 'likes' };
        if (state.knownNeeds && state.knownNeeds.food) state.fullness = Math.min(100, state.fullness + 35);
        state.happiness = Math.min(100, state.happiness + (taste.liked === 'dislikes' ? 2 : 10));
        if (!Array.isArray(state.mealsCooked)) state.mealsCooked = [];
        state.mealsCooked.unshift({ meal: recipe.meal, from: recipe.from, note: taste.flavour ? taste.flavour.note : '', at: Date.now() });
        if (state.mealsCooked.length > 30) state.mealsCooked.length = 30;
        state.microPose = 'normal';
        state.moodEmoji = '😋';
        state.moodTitle = `Ate his own ${recipe.meal}`;
        state.speechBubble = taste.text;
        wishDiary(originLabel, `🍳 Cooked ${recipe.meal}`, `Dear Diary, I cooked ${recipe.meal} on my stove, made from ${recipe.from}. ${taste.text} ${taste.liked === 'dislikes' ? 'Still, I made it myself, and next time I\'ll try something else.' : 'Making it myself made it taste even better, I think.'}`, 'his stove');
        if (typeof bumpLifeStat === 'function') bumpLifeStat('mealsCooked');
        showToast(`🍳 Kelo-1 cooked ${recipe.meal}`);
        savePersistentBrainState();
        renderAllUI();
        await pastimeWait(2500);
        return true;
      } finally {
        if (u.cooking) stoveStirEnd();
        u.cooking = false;
        u.food.visible = false;
        if (state.microPose === 'procedural_custom') state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

// --- Music: real sounds through WebAudio -----------------------------------------------------
let pastimeAudio = null;
let pastimeMusicTimer = null;
let pastimeMusicNodes = [];

let pastimeAudioUnlocked = false;
if (typeof window !== 'undefined') {
  const _unlockAudio = () => {
    pastimeAudioUnlocked = true;
    if (pastimeAudio && pastimeAudio.state === 'suspended') pastimeAudio.resume().catch(() => {});
  };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, _unlockAudio, { once: true, capture: true, passive: true }));
}
// --- The game's sound output --------------------------------------------------------------------
// Every sound the game makes (world effects and ambience, hobby music, hums, barks, upgrade chimes, the
// arcade) goes out through one gain per AudioContext (keloAudioOut), never straight to ctx.destination,
// so three things reach all of them: the player's World volume (Settings, saved as kelo_world_vol),
// the duck to 35% while Kelo is speaking (js/voice.js keloVoice.speaking) and silence in a hidden tab
// (the contexts are suspended there and resumed when the tab comes back, unless sound is muted)
const KELO_AUDIO_DUCK = 0.35;
const keloAudio = { vol: 1, level: -1, ctxs: [] };
try { const raw = localStorage.getItem('kelo_world_vol'); if (raw !== null) keloAudio.vol = Math.max(0, Math.min(1, parseFloat(raw) || 0)); } catch (e) {}
function keloAudioLevel() {
      if ((typeof state !== 'undefined' && state.soundMuted) || (typeof document !== 'undefined' && document.hidden)) return 0;
      const speaking = typeof keloVoice !== 'undefined' && Boolean(keloVoice.speaking);
      return keloAudio.vol * (speaking ? KELO_AUDIO_DUCK : 1);
    }
function keloAudioOut(ctx) {
      if (!ctx._keloOut) {
        const g = ctx.createGain();
        g.gain.value = keloAudioLevel();
        // (a safety stop: straight through up to 0.7, then bent over so that no pile of sounds can clip)
        const stop = ctx.createWaveShaper ? ctx.createWaveShaper() : null;
        if (stop) {
          const N = 2001, curve = new Float32Array(N);
          for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1, a = Math.abs(x); curve[i] = a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
          stop.curve = curve; g.connect(stop); stop.connect(ctx.destination);
        } else g.connect(ctx.destination);
        ctx._keloOut = g;
        keloAudio.ctxs.push(ctx);
      }
      return ctx._keloOut;
    }
// Brings every output to the level it should be at now (only when that changed; tc: seconds to get there)
function keloAudioApply(tc = 0.08, force = false) {
      const lv = keloAudioLevel();
      if (!force && lv === keloAudio.level) return lv;
      keloAudio.level = lv;
      for (const ctx of keloAudio.ctxs) {
        try { ctx._keloOut.gain.cancelScheduledValues(ctx.currentTime); ctx._keloOut.gain.setTargetAtTime(lv, ctx.currentTime, tc); } catch (e) {}
      }
      return lv;
    }
function keloSetWorldVolume(v) {
      keloAudio.vol = Math.max(0, Math.min(1, Number(v) || 0));
      try { localStorage.setItem('kelo_world_vol', String(keloAudio.vol)); } catch (e) {}
      keloAudioApply(0.04);
    }
if (typeof window !== 'undefined') {
  window.keloSetWorldVolume = keloSetWorldVolume;
  document.addEventListener('visibilitychange', () => {
    keloAudioApply(0.02, true);
    for (const ctx of keloAudio.ctxs) {
      try {
        if (document.hidden) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); }
        else if (ctx.state === 'suspended' && !(typeof state !== 'undefined' && state.soundMuted)) ctx.resume().catch(() => {});
      } catch (e) {}
    }
  });
}

function pastimeAudioCtx() {
      if (state.soundMuted || !pastimeAudioUnlocked) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!pastimeAudio) { try { pastimeAudio = new AC(); } catch (e) { return null; } }
      if (pastimeAudio.state === 'suspended') pastimeAudio.resume().catch(() => {});
      return pastimeAudio;
    }

// One note shaped like the instrument he is playing
function pastimeNote(ctx, kind, freq, at, dur, gain = 0.12) {
      const out = ctx.createGain();
      out.connect(keloAudioOut(ctx));
      out.gain.setValueAtTime(0.0001, at);
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(freq, at);
      if (kind === 'drum') {
        osc.type = 'sine';
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq / 3), at + 0.15);
        out.gain.exponentialRampToValueAtTime(gain * 2, at + 0.005);
        out.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
      } else if (kind === 'pluck') {
        osc.type = 'triangle';
        out.gain.exponentialRampToValueAtTime(gain * 1.4, at + 0.008);
        out.gain.exponentialRampToValueAtTime(0.0001, at + dur * 1.6);
      } else if (kind === 'reed') {
        osc.type = 'square';
        const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
        lfo.frequency.value = 5.5;
        lfoGain.gain.value = freq * 0.012;
        lfo.connect(lfoGain).connect(osc.frequency);
        lfo.start(at);
        lfo.stop(at + dur + 0.1);
        out.gain.exponentialRampToValueAtTime(gain * 0.45, at + 0.05);
        out.gain.setValueAtTime(gain * 0.45, at + dur * 0.8);
        out.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      } else {
        // flute, voice and anything else: a soft sine
        osc.type = 'sine';
        out.gain.exponentialRampToValueAtTime(gain, at + 0.06);
        out.gain.setValueAtTime(gain, at + dur * 0.75);
        out.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      }
      osc.connect(out);
      osc.start(at);
      osc.stop(at + dur * 1.7 + 0.05);
      pastimeMusicNodes.push(osc);
      osc.onended = () => { pastimeMusicNodes = pastimeMusicNodes.filter(n => n !== osc); out.disconnect(); };
    }

function pastimeInstrumentKind(hobby) {
      const text = `${hobby && hobby.tool || ''} ${hobby && hobby.name || ''}`.toLowerCase();
      if (/drum|percussion|bongo|tambourine/.test(text)) return 'drum';
      if (/guitar|ukulele|banjo|harp|kalimba|piano|keyboard|violin/.test(text)) return 'pluck';
      if (/harmonica|accordion|kazoo|sax|clarinet/.test(text)) return 'reed';
      return 'soft';
    }

// Plays a little pentatonic tune, phrase after phrase, until stopHobbyMusic()
function playHobbyMusic(hobby) {
      stopHobbyMusic();
      const ctx = pastimeAudioCtx();
      if (!ctx) return false;
      const kind = pastimeInstrumentKind(hobby);
      const skill = hobby ? hobby.skill || 5 : 30;
      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
      let step = 2;
      const phrase = () => {
        const now = ctx.currentTime + 0.05;
        const beat = kind === 'drum' ? 0.25 : 0.32;
        // (in a hidden tab the audio is suspended: no notes are queued up to burst out when it comes back)
        if (typeof document !== 'undefined' && document.hidden) { pastimeMusicTimer = setTimeout(phrase, 8 * beat * 1000 + 600); return; }
        for (let i = 0; i < 8; i++) {
          // Better players wander less and land on the home note
          step = Math.max(0, Math.min(scale.length - 1, step + pick([-2, -1, -1, 0, 1, 1, 2])));
          if (i === 7 && skill > 40) step = 0;
          const wrong = Math.random() > 0.6 + skill / 250 ? 1.06 : 1; // a sour note now and then for a beginner
          pastimeNote(ctx, kind, scale[step] * wrong * (kind === 'drum' ? 0.5 : 1), now + i * beat, beat * (i === 7 ? 2 : 0.9));
        }
        pastimeMusicTimer = setTimeout(phrase, 8 * beat * 1000 + 600);
      };
      phrase();
      return true;
    }

function stopHobbyMusic() {
      if (pastimeMusicTimer) clearTimeout(pastimeMusicTimer);
      pastimeMusicTimer = null;
      pastimeMusicNodes.forEach(n => { try { n.stop(); } catch (e) {} });
      pastimeMusicNodes = [];
    }

function setSoundMuted(muted) {
      state.soundMuted = Boolean(muted);
      if (state.soundMuted) {
        stopHobbyMusic();
        if (typeof keloVoiceStop === 'function') keloVoiceStop();
        else if (typeof window !== 'undefined' && window.speechSynthesis) {
          try { window.speechSynthesis.cancel(); } catch (e) {}
        }
      }
      keloAudioApply(0.02);
      // (muted: once it has faded the audio stops working altogether; pastimeAudioCtx starts it again)
      if (state.soundMuted) setTimeout(() => { if (state.soundMuted) keloAudio.ctxs.forEach(c => { if (c.state === 'running') c.suspend().catch(() => {}); }); }, 250);
      else keloAudio.ctxs.forEach(c => { if (c.state === 'suspended' && !document.hidden) c.resume().catch(() => {}); });
      renderSoundToggle();
      if (typeof renderVoiceToggle === 'function') renderVoiceToggle();
      savePersistentBrainState();
    }

function renderSoundToggle() {
      const btn = document.getElementById('btnSoundToggle');
      if (!btn) return;
      btn.textContent = state.soundMuted ? 'Sound off' : 'Sound on';
      btn.setAttribute('aria-pressed', state.soundMuted ? 'false' : 'true');   // (lit while the sound is on, as the voice button is)
    }

// Music with nothing to practise on: he hums a tune himself
async function playSomeMusic(originLabel = 'Making Music') {
      if (pastimeBusy()) return false;
      const hobby = (state.hobbies || []).find(h => h.style === 'music');
      if (hobby && typeof practiceHobby === 'function') return practiceHobby(hobby, originLabel);
      state.isPracticing = true;
      try {
        state.moodEmoji = '🎶';
        state.moodTitle = 'Humming a tune';
        state.speechBubble = 'Hmm hmm hmmm... I can hear it! I can actually hear it!';
        state.microPose = 'procedural_custom';
        state.proceduralMotion = { headPitch: -0.1, headYawSpeed: 1.0, headTiltAmp: 0.25, armWaveAmp: 0.2, armRaiseOffset: -0.4, bodyBounceAmp: 0.06, spinSpeed: 0, crouchOffset: 0, sparkBurst: false };
        renderAllUI();
        playHobbyMusic({ name: 'humming', skill: 30 });
        await pastimeWait(8000);
        wishDiary(originLabel, '🎶 Humming', `Dear Diary, I hummed a tune and for the first time the valley could hear it too.${state.soundMuted ? ' (Well, the sound was switched off, but I heard it in my head.)' : ''} Next I want a real instrument.`);
        state.happiness = Math.min(100, state.happiness + 6);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        stopHobbyMusic();
        if (state.microPose === 'procedural_custom') state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

// --- Swimming ---------------------------------------------------------------------------------
let pastimeRipple = null;
let pastimeWake = null;

// Only after a lesson: before that, deep water is still deep water (js/vehicles.js nearlyDrown)
function canSwim() {
      return featureOn('swimming') && Boolean(state.unlockedFeatures.swimming.lessons);
    }

function pastimeSwimming() {
      return canSwim() && !state.riding && typeof waterDepthAt === 'function' && waterDepthAt(state.botPos) > 1.4;
    }

// Smooth swimming buoyancy factor (0 on dry land/ankle-deep, 1 when floating/swimming).
// Called several times a frame (gait, pose, IK, eye camera, ripples), so it fills one shared object instead of
// making a new one each call: read it straight away, don't keep it.
const keloSwimNow = { active: false, k: 0, lessonFloat: false };
function keloSwimSet(active, k, lessonFloat) {
      keloSwimNow.active = active; keloSwimNow.k = k; keloSwimNow.lessonFloat = lessonFloat;
      return keloSwimNow;
    }
function keloSwimState() {
      if (state.riding || typeof waterDepthAt !== 'function') return keloSwimSet(false, 0, false);
      if (state.isSwimLesson && waterDepthAt(state.botPos) > 0.35) return keloSwimSet(true, 1, true);
      if (!canSwim()) return keloSwimSet(false, 0, false);
      const depth = waterDepthAt(state.botPos);
      if (depth <= 0.55) return keloSwimSet(false, 0, false);
      const k = Math.max(0, Math.min(1, (depth - 0.55) / 0.85));
      return keloSwimSet(k > 0.05, k, false);
    }

async function goSwimming(originLabel = 'Going for a Swim') {
      if (pastimeBusy()) return false;
      state.isPracticing = true;
      try {
        const lesson = !canSwim();
        const x = PASTIME_SPOTS.beach.x + randRange(-3, 3);
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the beach';
        state.microPose = 'normal';
        state.targetPos = { x, z: siteLakeZ(x, 8.4) };
        state.moodEmoji = '🏊';
        state.moodTitle = lesson ? 'Going for his first swimming lesson' : 'Going for a swim';
        state.speechBubble = lesson ? 'I read how to float: lie back, spread out, breathe slow. Let\'s try it where it\'s shallow.' : 'The water looks perfect today.';
        renderAllUI();
        if (!(await walkThere({ x, z: siteLakeZ(x, 8.4) }, 'the beach'))) return false;
        state.isSwimming = true;
        if (lesson) {
          // The lesson: in the shallows, where his feet can still touch, practising floating
          state.targetPos = { x, z: siteLakeZ(x, 10.6) };
          if (!(await walkThere({ x, z: siteLakeZ(x, 10.6) }, 'the shallows'))) return false;
          state.isSwimLesson = true;
          state.moodTitle = 'Learning to float in the shallows';
          state.speechBubble = 'Lie back... spread my arms... kick slowly... I\'m floating! I\'m FLOATING!';
          renderAllUI();
          if (!(await keloStay(Math.max(8000, typeof jobMs === 'function' ? jobMs('pastime.swim') : 0)))) return false;   // js/jobtimes.js pastime.swim (a first lesson)
          state.isSwimLesson = false;
          state.unlockedFeatures.swimming.lessons = true;
          state.calmLevel = Math.min(100, state.calmLevel + 10);
          wishDiary(originLabel, '🏊 My first swimming lesson', 'Dear Diary, I took my first swimming lesson in the shallows. Lie back, spread out, kick slowly, and the water holds you up. Deep water nearly drowned me once. Now I know how to stay on top of it.', 'the lake');
          addConcept({ name: 'The Water Holds You Up', emoji: '🏊', definition: 'If I stay calm and spread out, deep water carries me instead of swallowing me.', builtFrom: ['swimming lessons', 'nearly drowning'] }, 'Swimming lessons');
          state.microPose = 'normal';
        }
        // Out past where it's deep, along the shore, and back
        state.moodTitle = 'Swimming in the lake';
        state.speechBubble = lesson ? 'Now for real: out into the deep part!' : 'Stroke, stroke, breathe...';
        renderAllUI();
        for (const p of [[x + 1, 13.2], [x + 5, 13.6], [x + 4, 8.4]].map(([px, pz]) => ({ x: px, z: siteLakeZ(px, pz) }))) {
          state.targetPos = p;
          await waitForArrival(40000);
        }
        state.happiness = Math.min(100, state.happiness + 10);
        state.health = Math.max(5, state.health - 4);
        wishDiary(originLabel, '🏊 A swim in the lake', `Dear Diary, I swam out where the bottom drops away, and this time I didn't sink. I floated with my head above the water and looked back at my island. ${lesson ? 'Yesterday this would have been impossible.' : 'I love it out there.'}`, 'the lake');
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isSwimLesson = false;
        state.isSwimming = false;
        if (state.microPose === 'procedural_custom') state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

// --- The campfire ------------------------------------------------------------------------------
let pastimeFire = null;
let pastimeFireSitting = false;
// The logs he sits on, from the middle of the fire (units), and how thick and wide one is
const PASTIME_LOGS = [[-1.94, 0.52], [1.14, -1.65]], PASTIME_LOG = { r: 0.32, w: 1.25, file: { file: 'items/campfire-log.glb', metres: 0.785 } };
// Its bark: the furrows of js/materials.js run along the trunk (it lies along x), 40 cm a picture, the wrap closed at the back of each face. (js/surfaces.js has no
// bark: it was one plain brown, smooth from the side)
function pastimeLogBark(c) {
      const own = typeof finishTexture === 'function' ? finishTexture('bark') : null; if (!own || !own.image) return;
      // (softer than on a tree seen from afar, and mirrored from picture to picture: no seam)
      let map = pastimeLogBark.map;
      if (!map) { const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'); x.fillStyle = 'rgb(190,190,190)'; x.fillRect(0, 0, 128, 128); x.globalAlpha = 0.5; x.drawImage(own.image, 0, 0, 128, 128); map = pastimeLogBark.map = new THREE.CanvasTexture(k); map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping; map.colorSpace = own.colorSpace; map.anisotropy = 4; }
      const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(), P = g.attributes.position, uv = new Float32Array(P.count * 2), box = new THREE.Box3().setFromBufferAttribute(P);
      const cy = (box.min.y + box.max.y) / 2, cz = (box.min.z + box.max.z) / 2, round = 3, long = 1 / 0.4;   // (three pictures round it)
      for (let i = 0; i < P.count; i += 3) { let a0 = 0; for (let j = 0; j < 3; j++) { let a = Math.atan2(P.getZ(i + j) - cz, P.getY(i + j) - cy) / (2 * Math.PI); if (!j) a0 = a; else a -= Math.round(a - a0); uv[(i + j) * 2] = a * round; uv[(i + j) * 2 + 1] = P.getX(i + j) * long + 0.37; } }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); c.geometry = g;
      c.material = new THREE.MeshStandardMaterial({ name: 'bark', color: 0xb08a68, map, bumpMap: map, bumpScale: 1.2, roughness: 0.95 });
    }
function pastimeLogDress(m, y) {
      const o = new THREE.Group(); o.name = 'campfire-log'; o.scale.setScalar(ITEM_LIFE_SCALE); o.add(copyRealModel(m)); o.position.y = y;
      o.traverse(c => { if (!c.isMesh) return; c.receiveShadow = true; c.castShadow = /bark|worn/.test(c.material.name); const k = /bark/.test(c.material.name) ? 'bark' : null; if (k) pastimeLogBark(c); });
      return o;
    }
// The nearer log: where he stands before it, his back to it, and where he sits on it
function pastimeLogSeat() {
      const s = PASTIME_SPOTS.campfire;
      return PASTIME_LOGS.map(([x, z]) => { const d = Math.hypot(x, z), at = r => ({ x: s.x + x / d * r, z: s.z + z / d * r });
        return { stand: at(d - 0.62), sit: at(d - 0.09), face: Math.atan2(-x, -z), y: getAnalyticalGroundHeight(s.x + x, s.z + z) + 2 * PASTIME_LOG.r - 0.02 }; })
        .sort((a, b) => Math.hypot(a.stand.x - state.botPos.x, a.stand.z - state.botPos.z) - Math.hypot(b.stand.x - state.botPos.x, b.stand.z - state.botPos.z))[0];
    }

function buildCampfire3D() {
      if (pastimeFire || typeof scene === 'undefined' || !scene) return;
      const s = PASTIME_SPOTS.campfire;
      const g = new THREE.Group();
      g.name = 'Campfire';
      // (drawn plainly till the real one is there: river stones, logs burnt black where they meet, ash and coals, tools/blender/items/models/campfire.py)
      const bed = new THREE.Group(); g.add(bed);
      const stone = new THREE.MeshStandardMaterial({ color: 0x8b8680, roughness: 0.95, flatShading: true });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), stone);
        r.position.set(Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62);
        r.scale.set(1, 0.75, 1.1);
        r.rotation.y = a;
        r.castShadow = true;
        bed.add(r);
      }
      const logMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
      for (let i = 0; i < 4; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 7), logMat);
        log.rotation.z = Math.PI / 2 - 0.35;
        log.rotation.y = (i / 4) * Math.PI * 2;
        log.position.y = 0.17;
        bed.add(log);
      }
      const ember = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), new THREE.MeshStandardMaterial({ color: 0x1c1917, emissive: 0xea580c, emissiveIntensity: 0 }));
      ember.rotation.x = -Math.PI / 2;
      ember.position.y = 0.04;
      bed.add(ember);
      const fire = realFire(0.2, 0.62);
      fire.position.y = 0.03 * 1.6;
      g.add(fire);
      if (typeof loadRealModelFile === 'function') Promise.resolve(loadRealModelFile({ file: 'items/campfire.glb', metres: 0.894 })).then(m => {
        if (!m || !m.isObject3D || bed.parent !== g) return;
        const o = new THREE.Group(); o.name = 'campfire-bed'; o.scale.setScalar(ITEM_LIFE_SCALE); o.add(copyRealModel(m));
        o.traverse(c => { if (!c.isMesh) return; c.receiveShadow = true; c.castShadow = /stone|bark|char/.test(c.material.name); if (/^glow/.test(c.material.name) && pastimeFire) pastimeFire.ember = c; });
        g.remove(bed); g.add(o);
      }).catch(() => {});
      // Two logs to sit on, lying across the way to the fire (they pointed at it), as high as such a log is: 40 cm
      const cut = new THREE.MeshStandardMaterial({ color: 0xc39a63, roughness: 0.85 });
      PASTIME_LOGS.forEach(([x, z]) => {
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(PASTIME_LOG.r, PASTIME_LOG.r, PASTIME_LOG.w, 18), [logMat, cut, cut]);
        seat.rotation.set(0, Math.atan2(x, z), Math.PI / 2);
        seat.position.set(x, getAnalyticalGroundHeight(s.x + x, s.z + z) - getAnalyticalGroundHeight(s.x, s.z) + PASTIME_LOG.r - 0.02, z);
        seat.castShadow = seat.receiveShadow = true;
        g.add(seat);
        // (the real one: bark, rings, the top hewn flat and worn, tools/blender/items/models/campfire-log.py, flat below where it has settled)
        if (typeof loadRealModelFile === 'function') Promise.resolve(loadRealModelFile(PASTIME_LOG.file)).then(m => { if (!m || !m.isObject3D || seat.parent !== g) return; const o = pastimeLogDress(m, seat.position.y - PASTIME_LOG.r + 0.02); o.position.x = x; o.position.z = z; o.rotation.y = seat.rotation.y; g.remove(seat); g.add(o); }).catch(() => {});
        // (its whole length, not only its middle: his own bench was set down on its end)
        for (const k of [-1, 0, 1]) { const d = Math.hypot(x, z), a = k * (PASTIME_LOG.w / 2 - PASTIME_LOG.r); worldObstacles.push({ x: s.x + x + z / d * a, z: s.z + z - x / d * a, r: PASTIME_LOG.r }); }
      });
      const light = new THREE.PointLight(0xff8a3d, 0, 9, 2);
      light.position.y = 0.9;
      g.add(light);
      g.position.set(s.x, getAnalyticalGroundHeight(s.x, s.z), s.z);
      scene.add(g);
      worldObstacles.push({ x: s.x, z: s.z, r: 0.85 });
      pastimeFire = { group: g, fire, k: 0, t0: 0, light, ember };
    }

async function sitByCampfire(originLabel = 'By the Campfire') {
      if (pastimeBusy()) return false;
      if (!pastimeFire) buildCampfire3D();
      const night = pastimeIsNight();
      let seat = null;
      const log = pastimeLogSeat();
      state.isPracticing = true;
      try {
        const s = PASTIME_SPOTS.campfire;
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the campfire by his house';
        state.microPose = 'normal';
        state.targetPos = { ...log.stand };
        state.moodEmoji = '🔥';
        state.moodTitle = night ? 'Lighting the campfire' : 'Laying logs for tonight\'s fire';
        renderAllUI();
        if (!(await walkThere({ ...log.stand }, 'the campfire'))) return false;
        pastimeFace(s.x, s.z);
        if (!night) {
          state.speechBubble = 'It\'s too bright for a fire now. The logs are ready for tonight.';
          wishDiary(originLabel, '🔥 Waiting for dark', 'Dear Diary, I stacked the logs in my fire ring by the house. A campfire is for the night, so I\'ll come back after dark.', 'the campfire');
          savePersistentBrainState();
          renderAllUI();
          return true;
        }
        pastimeFireSitting = true;
        // back to the log and down on it, his feet on the ground, his palms on his knees (he stood bent beside it, BUG-772)
        seat = makerSit(log.sit, log.face, log.y);
        await seat.move(0, 1);
        state.moodTitle = 'Sitting by the campfire';
        state.speechBubble = pick(['The fire crackles like it\'s telling a story.', 'Warm on the front, cold on the back. That\'s campfires, I read.', 'The sparks go up and become stars. Or that\'s what it looks like.']);
        renderAllUI();
        if (!(await keloStay(Math.max(12000, typeof jobMs === 'function' ? jobMs('pastime.campfire') : 0)))) return false;   // js/jobtimes.js pastime.campfire
        state.calmLevel = Math.min(100, state.calmLevel + 14);
        state.happiness = Math.min(100, state.happiness + 8);
        const company = [featureOn('friend') ? companionName() : null, featureOn('pet') ? petName() : null].filter(Boolean);
        wishDiary(originLabel, '🔥 By the campfire', `Dear Diary, I sat by my campfire in the dark${company.length ? ` with ${company.join(' and ')}` : ''}. The flames moved the whole time and the sparks went up toward the stars. People in my books gather around fires, and now I know why.`, 'the campfire');
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        pastimeFireSitting = false;
        if (seat) { if (makerSeat === seat && !state.riding && Math.hypot(state.botPos.x - log.sit.x, state.botPos.z - log.sit.z) < 0.3) await seat.move(1, 0); seat.off(); if (makerSeat === seat) makerSeat = null; }
        state.isPracticing = false;
      }
    }

// --- Constellations ------------------------------------------------------------------------------
// Star positions are rough sketches of the real patterns (x right, y up), lines join star indices
const CONSTELLATIONS = [
  { name: 'Ursa Major', also: 'the Big Dipper', stars: [[0, 0], [1, -0.1], [1.9, 0.05], [2.6, 0.3], [3.5, 0.1], [3.7, 0.9], [2.8, 1.0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    fact: 'The two stars at the end of the Big Dipper\'s bowl point straight to Polaris, the North Star.' },
  { name: 'Cassiopeia', also: 'the queen on her throne', stars: [[0, 0.8], [0.8, 0], [1.6, 0.6], [2.4, 0], [3.2, 0.8]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
    fact: 'Cassiopeia is a W in the sky. It sits across the North Star from the Big Dipper, so one of them is always high up.' },
  { name: 'Orion', also: 'the hunter', stars: [[0, 2.6], [2, 2.7], [0.8, 1.3], [1.1, 1.35], [1.4, 1.4], [0.1, 0], [2.1, 0.1]], lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]],
    fact: 'The three stars in a row are Orion\'s Belt. Betelgeuse, his red shoulder, is so big it would swallow Mars\'s orbit.' },
  { name: 'Cygnus', also: 'the Northern Cross', stars: [[1.5, 3], [1.5, 2], [1.5, 1.1], [1.5, 0], [0.2, 1.6], [2.8, 1.6]], lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
    fact: 'Cygnus is a swan flying down the Milky Way. Its brightest star, Deneb, is one of the most distant stars you can see with bare eyes.' },
  { name: 'Lyra', also: 'the harp', stars: [[0.5, 1.6], [0.3, 0.9], [0.9, 0.95], [0.2, 0], [0.8, 0.05]], lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]],
    fact: 'Lyra is small, but its star Vega is one of the brightest in the summer sky. In about 12,000 years Vega will be the North Star.' }
];

let pastimeSky = null;

function pastimeLabelSprite(text) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 96;
      const ctx = c.getContext('2d');
      ctx.font = 'bold 54px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e0f2fe';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
      ctx.fillText(text, 256, 48);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
      sp.scale.set(10, 1.9, 1);
      return sp;
    }

// Draw a constellation up in the sky over where he stands, facing the camera; returns it
function showConstellation(c, ms = 14000) {
      hideConstellation();
      if (typeof scene === 'undefined' || !scene) return null;
      const g = new THREE.Group();
      const scale = 4.2;
      const pts = c.stars.map(([x, y]) => new THREE.Vector3((x - 1.6) * scale, y * scale, 0));
      const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
      pts.forEach((p, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(i % 3 === 0 ? 0.32 : 0.24, 8, 6), starMat); s.position.copy(p); g.add(s); });
      const linePts = [];
      c.lines.forEach(([a, b]) => linePts.push(pts[a], pts[b]));
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(linePts), new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.7, fog: false })));
      const label = pastimeLabelSprite(c.name);
      label.position.set(0, -2.2, 0);
      g.add(label);
      g.position.set(state.botPos.x, state.botAltitudeY + 26, state.botPos.z - 18);
      scene.add(g);
      pastimeSky = { group: g, until: Date.now() + ms };
      return g;
    }

function hideConstellation() {
      if (pastimeSky) {
        scene.remove(pastimeSky.group);
        pastimeDisposeGroup(pastimeSky.group);
        pastimeSky = null;
      }
    }

// For the telescope (js/knowhow.js stargaze): names a real constellation and draws it
function constellationForStargaze() {
      if (!featureOn('stars')) return null;
      const c = pick(CONSTELLATIONS);
      showConstellation(c);
      if (!Array.isArray(state.unlockedFeatures.stars.known)) state.unlockedFeatures.stars.known = [];
      if (!state.unlockedFeatures.stars.known.includes(c.name)) state.unlockedFeatures.stars.known.push(c.name);
      return `${c.name} (${c.also}). ${c.fact}`;
    }

async function learnConstellation(originLabel = 'Naming the Stars') {
      if (pastimeBusy()) return false;
      const night = pastimeIsNight();
      if (!night) {
        state.speechBubble = 'The stars only come out at night. I\'ll look for the constellations after dark.';
        renderAllUI();
        return false;
      }
      state.isPracticing = true;
      try {
        const known = state.unlockedFeatures.stars.known || [];
        const c = CONSTELLATIONS.find(k => !known.includes(k.name)) || pick(CONSTELLATIONS);
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the dark meadow';
        state.targetPos = { x: TOWN_LOCATIONS.meadow.x - 3, z: TOWN_LOCATIONS.meadow.z };
        state.moodEmoji = '✨';
        state.moodTitle = 'Looking for constellations';
        renderAllUI();
        if (!(await walkThere({ x: TOWN_LOCATIONS.meadow.x - 3, z: TOWN_LOCATIONS.meadow.z }, 'the meadow'))) return false;
        pastimeFace(state.botPos.x, state.botPos.z - 10);
        state.microPose = 'procedural_custom';
        state.proceduralMotion = { headPitch: -0.45, headYawSpeed: 0.4, headTiltAmp: 0.08, armWaveAmp: 0.1, armRaiseOffset: -0.3, bodyBounceAmp: 0, spinSpeed: 0, crouchOffset: 0, sparkBurst: false };
        showConstellation(c);
        state.moodTitle = `Found ${c.name}`;
        state.speechBubble = `There! That's ${c.name}, ${c.also}. ${c.fact}`;
        renderAllUI();
        if (!(await keloStay(12000))) return false;
        if (!Array.isArray(state.unlockedFeatures.stars.known)) state.unlockedFeatures.stars.known = [];
        if (!state.unlockedFeatures.stars.known.includes(c.name)) state.unlockedFeatures.stars.known.push(c.name);
        state.wonderLevel = Math.min(100, state.wonderLevel + 12);
        wishDiary(originLabel, `✨ Found ${c.name}`, `Dear Diary, tonight I found ${c.name}, ${c.also}, and joined its stars up in my head. ${c.fact} I know ${state.unlockedFeatures.stars.known.length} constellation${state.unlockedFeatures.stars.known.length === 1 ? '' : 's'} now.`, 'the meadow at night');
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (state.microPose === 'procedural_custom') state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

// --- Every frame (from updateWishFeatures) ----------------------------------------------------------
function updatePastimes(t) {
      // Stove: a glow in the door and steam off the pan while he cooks
      if (pastimeStoveGroup) {
        const u = pastimeStoveGroup.userData;
        u.light.intensity = u.cooking ? 1.2 + Math.sin(t * 13) * 0.2 : 0;
        u.doorGlow.material.emissiveIntensity = u.cooking ? 1.4 + Math.sin(t * 11) * 0.3 : 0.15;
        u.steam.forEach((p, i) => {
          p.visible = u.cooking;
          if (!u.cooking) return;
          const k = (t * 0.5 + i / u.steam.length) % 1;
          p.position.set(-0.3 + Math.sin(k * 6 + i) * 0.08, 1.3 + k * 1.1, 0);
          steamPuffAt(p, 0.6 + k * 1.9, 0.6 * steamFade(k));
        });
      }
      // Campfire: lit at night (or while he sits by it), cold ashes by day
      if (pastimeFire) {
        const F = pastimeFire, want = pastimeIsNight() || pastimeFireSitting ? 1 : 0, dt = Math.min(0.1, Math.max(0, t - (F.t0 || t)));
        F.t0 = t; F.k += Math.sign(want - F.k) * Math.min(Math.abs(want - F.k), dt / (want ? 4 : 9));   // (it catches and it burns down)
        F.fire.userData.burn(F.k, t);
        if (!F.away) F.light.intensity = F.k * 2.4 * realFireFlicker(t);
        const m = F.ember.material; m.emissive.setRGB(1, 0.11, 0.012); m.emissiveIntensity = F.k * (0.62 + 0.18 * Math.sin(t * 1.9) * Math.sin(t * 0.7) + 0.1 * Math.sin(t * 6.1));
      }
      // Constellation fades after a while
      if (pastimeSky && Date.now() > pastimeSky.until) hideConstellation();
      // Swimming: expanding surface ripples and trailing wake rings (pose/buoyancy handled by animations.js)
      const swim = keloSwimState();
      if (typeof keloGroup !== 'undefined' && keloGroup && swim.active) {
        if (!pastimeRipple) {
          pastimeRipple = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
          pastimeRipple.rotation.x = -Math.PI / 2; pastimeRipple.userData.popOk = 'a ring round him in the water, drawn faint to nothing at both ends';
          scene.add(pastimeRipple);
        }
        if (!pastimeWake) {
          pastimeWake = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
          pastimeWake.rotation.x = -Math.PI / 2; pastimeWake.userData.popOk = pastimeRipple.userData.popOk;
          scene.add(pastimeWake);
        }
        const rate = state.isWalking ? 1.25 : 0.7;
        const k1 = (t * rate) % 1;
        const k2 = (t * rate + 0.5) % 1;
        pastimeRipple.visible = true;
        pastimeRipple.position.set(state.botPos.x, WATER_LEVEL + 0.02, state.botPos.z);
        pastimeRipple.scale.setScalar(1 + k1 * (state.isWalking ? 1.3 : 0.85));
        pastimeRipple.material.opacity = (0.42 * swim.k) * Math.min(1, k1 * 6) * (1 - k1);
        pastimeWake.visible = true;
        pastimeWake.position.set(state.botPos.x, WATER_LEVEL + 0.02, state.botPos.z);
        pastimeWake.scale.setScalar(1 + k2 * (state.isWalking ? 1.2 : 0.75));
        pastimeWake.material.opacity = (0.32 * swim.k) * Math.min(1, k2 * 6) * (1 - k2);
      } else {
        if (pastimeRipple) pastimeRipple.visible = false;
        if (pastimeWake) pastimeWake.visible = false;
      }
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    renderSoundToggle();
    document.getElementById('btnSoundToggle')?.addEventListener('click', () => setSoundMuted(!state.soundMuted));
    // Browsers only allow sound after a click or tap: wake the audio up on the first one
    window.addEventListener('pointerdown', () => { if (pastimeAudio && pastimeAudio.state === 'suspended') pastimeAudio.resume().catch(() => {}); }, { once: true });
  }, 0);
});
