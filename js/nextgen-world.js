// Kelo-bot-1 — js/nextgen-world.js
// Realism-grade 3D visuals & animations for #1-#42:
// Water shimmer, golden-hour shafts, rain ripples, cloud shadows, RC drone, coastal owl,
// solar panels on the Workshop roof, beehives by the farm's orchard, the quarry's old adit,
// outer islet, butterflies/birds, a summer sandcastle on the beach, and LA props.
// (His campfire is js/pastimes.js, the orchard is the farm's own (js/farm2view.js) and the garage
// lift is the Workshop's, so none of them are drawn again here.)

(function initKeloNextGenWorld() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let cloudShadow = null, rcDrone = null, owl = null;
  let solarArray = null, hives = null, hivesPlaced = false, cavernArch = null, cavernAt = -1;
  let isletBuoy = null, butterflies = null, butterflyData = [], birds = null;
  let sandcastle = null, rainRipple = null, laConvertible = null, laRedCarpet = null, laPropsFor = null;

  function ensureBuilt() {
    if (built || typeof scene === 'undefined' || !scene) return;
    if (typeof graphicsLevel === 'string' && graphicsLevel === 'fast') { built = true; return; }
    built = true;

    // 1. Drifting cloud shadow (#4)
    cloudShadow = new THREE.Mesh(
      new THREE.CircleGeometry(22, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.08, depthWrite: false })
    );
    cloudShadow.position.set(0, 0.06, -12);
    scene.add(cloudShadow);

    // 3. Flying 3D RC Drone (#11)
    rcDrone = new THREE.Group();
    const dBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.1, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6, roughness: 0.3 })
    );
    const dLight = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    dLight.position.y = -0.07;
    rcDrone.add(dBody, dLight);
    rcDrone.position.set(0, 8, -10);
    scene.add(rcDrone);

    // 4. Coastal Owl Companion (#20)
    owl = new THREE.Group();
    const oBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 }));
    oBody.scale.set(0.85, 1.25, 0.85);
    const oHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 7), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 }));
    oHead.position.y = 0.22;
    owl.add(oBody, oHead);
    const hx = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.x : -10;
    const hz = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.z : -8;
    owl.position.set(hx - 2.4, 3.35, hz + 3.6);
    owl.visible = false;
    scene.add(owl);

    // 5. Workshop Solar Array (#25): built onto the Workshop's roof once the Workshop is there (buildSolarRoof)
    // 6. Beehives (#30): two Langstroth hives on a stand (about 0.5 x 0.4 m, 0.9 m tall), set by the
    // farm's orchard once he has planted it (placeHives)
    hives = new THREE.Group();
    const hiveMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.85 });
    const hiveLid = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.4 });
    const standMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const stand = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.9), standMat);
    stand.position.y = 0.48;
    hives.add(stand);
    [-0.6, 0.6].forEach(dx => {
      [-1, 1].forEach(sz => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.08), standMat); leg.position.set(dx + sz * 0.5, 0.22, 0); hives.add(leg); });
      const hb = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.65), hiveMat);
      hb.position.set(dx, 1.02, 0);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.75), hiveLid);
      lid.position.set(dx, 1.56, 0);
      hives.add(hb, lid);
    });
    hives.visible = false;
    scene.add(hives);

    // 7. Quarry Cavern (#32): an old adit in the back face of the pit, about 2.3 m high, which only
    // shows once he has cut the benches (quarry producing); placed by placeCavern
    cavernArch = new THREE.Group();
    const archRock = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.6, 7, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95, flatShading: true }));
    const archDark = new THREE.Mesh(new THREE.CircleGeometry(3.4, 14, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x0c0a09 }));
    archDark.position.z = -0.35;
    cavernArch.add(archRock, archDark);
    cavernArch.visible = false;
    scene.add(cavernArch);

    // Outer Islet Buoy (#33)

    isletBuoy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.45, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
    );
    isletBuoy.position.set(-14, 0.1, 24);
    scene.add(isletBuoy);

    // 8. Butterflies (#34) & Migrating Birds (#34)
    const bfCount = 12;
    const bfPos = new Float32Array(bfCount * 3);
    for (let i = 0; i < bfCount; i++) {
      butterflyData.push({ bx: -14 + (i % 4) * 3.5, bz: -4 + Math.floor(i / 4) * 3, phase: i * 1.1 });
      bfPos[i * 3] = -14; bfPos[i * 3 + 1] = 1; bfPos[i * 3 + 2] = -4;
    }
    const bfGeo = new THREE.BufferGeometry();
    bfGeo.setAttribute('position', new THREE.BufferAttribute(bfPos, 3));
    butterflies = new THREE.Points(bfGeo, new THREE.PointsMaterial({ color: 0xf472b6, size: 0.16, transparent: true, opacity: 0.85 }));
    scene.add(butterflies);

    birds = new THREE.Group();
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    for (let i = 0; i < 5; i++) {
      const bm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.16), birdMat);
      bm.position.set(Math.abs(i - 2) * 1.6, 0, (i - 2) * 1.4);
      birds.add(bm);
    }
    birds.position.set(-40, 26, -30);
    scene.add(birds);

    // 9. Summer Sandcastle (#35) & Rain Ripple (#3)
    // (the winter snowman is the one he builds himself: js/weather.js)
    sandcastle = new THREE.Group();
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe7d3a3, roughness: 0.95 });
    const scBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), sandMat); scBase.position.y = 0.18;
    const scTower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.65, 8), sandMat); scTower.position.y = 0.45;
    sandcastle.add(scBase, scTower);
    sandcastle.position.set(3.5, getIslandGroundHeight(3.5, 8.3), 8.3);
    sandcastle.visible = false;
    scene.add(sandcastle);

    rainRipple = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.52, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    rainRipple.position.set(0, -0.14, 11);
    scene.add(rainRipple);

    // 10. The LA props (#38 premiere carpet, #40 convertible) are built into the LA world when it is
    // built, at the real places they belong (buildLaProps)

    // 11. Walk-In LA Beach Loft Interior (#37)
    const laOx = typeof LA_ORIGIN !== 'undefined' ? LA_ORIGIN.x : 420;
    const laOz = typeof LA_ORIGIN !== 'undefined' ? LA_ORIGIN.z : 0;
    const laLoftRoom = new THREE.Group();
    const loftFloor = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 4.5), new THREE.MeshStandardMaterial({ color: 0xd6b88a, roughness: 0.72 }));
    const loftWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.8, 0.18), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
    loftWall.position.set(0, 1.4, -2.16);
    const loftBed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 2.1), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.85 }));
    loftBed.position.set(-1.3, 0.36, -0.7);
    const loftRug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.9 }));
    loftRug.position.set(1.1, 0.11, 0.4);
    laLoftRoom.add(loftFloor, loftWall, loftBed, loftRug);
    laLoftRoom.position.set(laOx - 24, 0.16, laOz - 16);
    laLoftRoom.visible = false;
    scene.add(laLoftRoom);
    scene.userData.keloLaLoftRoom = laLoftRoom;
  }

  // Real panels (1.7 x 1.0 m) in two rows on the Workshop's south roof slope, lying on the roof and
  // see-through with the roof (cutawayRoofMeshes), so they never float
  function buildSolarRoof() {
    if (solarArray || typeof wsGroup === 'undefined' || !wsGroup || typeof WORKSHOP_SITE === 'undefined' || typeof WS_EAVE === 'undefined') return;
    const hz = WORKSHOP_SITE.d / 2, pitch = Math.atan2(1.1, hz);
    solarArray = new THREE.Group();
    solarArray.position.set(0, WS_EAVE + 0.55 + 0.1, (hz + 0.5) / 2);
    solarArray.rotation.x = pitch;
    const solMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.75, roughness: 0.18, transparent: true, opacity: 0.95 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.95 });
    const panelGeo = new THREE.BoxGeometry(2.72, 0.06, 1.6);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const x = -4.35 + i * 2.9, z = -0.95 + r * 1.75;
      const pan = new THREE.Mesh(panelGeo, solMat);
      pan.position.set(x, 0, z);
      solarArray.add(pan);
    }
    [-1.8, 1.8].forEach(z => { const rail = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.06, 0.08), frameMat); rail.position.set(0, -0.05, z * 0.55); solarArray.add(rail); });
    wsGroup.add(solarArray);
    if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(solarArray);
  }

  // The hives stand just east of the farm's orchard, between it and the pasture, once it is planted
  function placeHives() {
    const F = typeof state !== 'undefined' && state && state.farm;
    const O = F && F.mixed && F.mixed.orchard;
    const planted = O && O.planted ? (O.planted.apple || 0) + (O.planted.cherry || 0) : 0;
    if (!planted || typeof FARM2_LAYOUT === 'undefined' || typeof farmWorld !== 'function') return false;
    const L = FARM2_LAYOUT.orchard, p = farmWorld(L.x1 + 2, L.d0 + 6);
    hives.position.set(p.x, getIslandGroundHeight(p.x, p.z), p.z);
    if (typeof addObstacle === 'function') addObstacle({ x: p.x, z: p.z, r: 1.4 });
    return true;
  }

  // The adit sits at the foot of the pit's back face (toward the first face he opened), facing the mouth
  function placeCavern(Q) {
    if (typeof QUARRY_MOUTH === 'undefined' || typeof quarryReach !== 'function') return;
    const fx = SITE.quarry.face.x - QUARRY_MOUTH.x, fz = SITE.quarry.face.z - QUARRY_MOUTH.z, fl = Math.hypot(fx, fz);
    const d = Math.max(0, quarryReach(Q) - 1.6);
    const x = QUARRY_MOUTH.x + fx / fl * d, z = QUARRY_MOUTH.z + fz / fl * d;
    cavernArch.position.set(x, getIslandGroundHeight(x, z), z);
    cavernArch.rotation.y = Math.atan2(-fx, -fz);
  }

  // LA props live in the LA world's own group (LA-local coordinates; disposed with it when he leaves)
  // and are placed from the real buildings: the premiere carpet out of Sound Stage 2's door, the
  // convertible on Pacific Motors' front display lot
  function buildLaProps() {
    const W = typeof laWorld !== 'undefined' ? laWorld : null;
    if (!W || !W.group) { laPropsFor = null; laRedCarpet = laConvertible = null; return; }
    if (laPropsFor !== W) { laPropsFor = W; laRedCarpet = laConvertible = null; }
    const curb = typeof LA_CURB !== 'undefined' ? LA_CURB : 0.15;
    const st2 = W.studio && W.studio.stage;
    if (!laRedCarpet && st2 && st2.g && typeof laShopToLocal === 'function') {
      // a 1.5 m x 4 m carpet from the stage door across the apron, with brass posts and velvet ropes
      laRedCarpet = new THREE.Group();
      const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 6.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 }));
      carpet.position.set(0, 0.02, 3.2);
      laRedCarpet.add(carpet);
      const brass = new THREE.MeshStandardMaterial({ color: 0xd4a537, metalness: 0.8, roughness: 0.3 });
      const rope = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.7 });
      [-1, 1].forEach(sx => {
        [0.8, 3.2, 5.6].forEach(z => { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.5, 8), brass); post.position.set(sx * 1.6, 0.75, z); laRedCarpet.add(post); });
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.8, 6).rotateX(Math.PI / 2), rope);
        r.position.set(sx * 1.6, 1.3, 3.2);
        laRedCarpet.add(r);
      });
      const at = laShopToLocal(st2, st2.door.x, st2.door.z);
      laRedCarpet.position.set(at.x, curb, at.z);
      laRedCarpet.rotation.y = laShopYaw(st2, 0);
      laRedCarpet.visible = false;
      W.group.add(laRedCarpet);
      if (typeof laOnLayers === 'function') laOnLayers(laRedCarpet);   // (the LA camera draws only the LA layer)
    }
    if (!laConvertible && typeof laMotorsFrame === 'function' && W.done && W.done.motors) {
      // a 4.5 m open two-seater, roof down, on the pink display paving beside the cars on show
      const Fr = laMotorsFrame(W);
      laConvertible = new THREE.Group();
      const paint = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.55, roughness: 0.25 });
      const trim = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.9, roughness: 0.2 });
      const seat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.7 });
      const glass = new THREE.MeshStandardMaterial({ color: 0x1d2a36, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.6 });
      const tyre = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
      const box = (w, h, d, m, x, y, z, rz = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.z = rz; b.castShadow = true; laConvertible.add(b); };
      box(7.2, 0.8, 2.8, paint, 0, 0.95, 0);
      box(2.2, 0.5, 2.6, paint, 2.4, 1.55, 0);          // bonnet
      box(1.6, 0.5, 2.6, paint, -2.8, 1.55, 0);         // boot deck
      box(0.06, 0.8, 2.5, glass, 1.15, 1.95, 0, -0.35); // windscreen
      [-0.6, 0.6].forEach(z => { box(1.0, 0.25, 1.0, seat, -0.6, 1.45, z); box(0.25, 0.9, 1.0, seat, -1.15, 1.8, z); });
      box(7.3, 0.12, 2.9, trim, 0, 0.6, 0);             // bumpers and sill trim
      [[2.4, 1.3], [2.4, -1.3], [-2.4, 1.3], [-2.4, -1.3]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 14).rotateX(Math.PI / 2), tyre); w.position.set(x, 0.55, z); laConvertible.add(w); });
      laConvertible.position.set(Fr.x0 + 25, curb + 0.07, Fr.z0 + 6);
      laConvertible.rotation.y = 0.5;
      laConvertible.visible = false;
      W.group.add(laConvertible);
      if (typeof laOnLayers === 'function') laOnLayers(laConvertible);
    }
  }

  keloEveryFrame((now) => {
    ensureBuilt();
    if (!cloudShadow) return;

    const t = now * 0.001;
    const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
    const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
    const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
    const raining = typeof state !== 'undefined' && state.weather === 'rain';
    const reduced = Boolean(window.keloReducedMotion);

    const api = globalThis.keloNextGenApi;
    // the shared in-memory copies (the panels' own), never a localStorage read per frame
    const ng = api ? api.liveNextGen(window.localStorage) : null;

    if (cloudShadow) {
      cloudShadow.visible = !inLA && !reduced && dark < 0.5;
      if (cloudShadow.visible) cloudShadow.position.x = Math.sin(t * 0.06) * 32;
    }

    if (rcDrone) {
      rcDrone.visible = !inLA && !reduced;
      if (rcDrone.visible) {
        rcDrone.position.set(Math.cos(t * 0.35) * 16, 8.5 + Math.sin(t * 1.4) * 0.6, -12 + Math.sin(t * 0.35) * 12);
        rcDrone.rotation.y = -t * 0.35;
      }
    }

    if (owl) owl.visible = !inLA && Boolean(ng && ng.secondPet);
    if (!solarArray) buildSolarRoof();
    if (hives && !hivesPlaced) hivesPlaced = placeHives();
    if (hives) hives.visible = hivesPlaced && !inLA;
    if (cavernArch) {
      const Q = typeof state !== 'undefined' && state ? state.quarry : null;
      const producing = Boolean(Q && Q.stage >= 5);
      if (producing && Q.face !== cavernAt) { placeCavern(Q); cavernAt = Q.face; }
      cavernArch.visible = producing && !inLA;
    }
    if (isletBuoy && !inLA) isletBuoy.position.y = 0.1 + Math.sin(t * 1.8) * 0.08;

    if (butterflies) {
      butterflies.visible = !inLA && !reduced && (season === 'Spring' || season === 'Summer') && !raining;
      if (butterflies.visible) {
        const pos = butterflies.geometry.attributes.position;
        for (let i = 0; i < butterflyData.length; i++) {
          const d = butterflyData[i];
          pos.setXYZ(i, d.bx + Math.sin(t * 1.3 + d.phase) * 1.2, 0.9 + Math.sin(t * 2.5 + d.phase) * 0.35, d.bz + Math.cos(t * 1.1 + d.phase) * 1.2);
        }
        pos.needsUpdate = true;
      }
    }

    if (birds) {
      birds.visible = !inLA && !reduced && dark < 0.4;
      if (birds.visible) birds.position.x = ((t * 3.5 + 50) % 100) - 50;
    }

    if (sandcastle) sandcastle.visible = !inLA && season === 'Summer';

    if (rainRipple) {
      rainRipple.visible = !inLA && !reduced && raining;
      if (rainRipple.visible) {
        const u = (t * 1.4) % 1;
        rainRipple.scale.setScalar(0.5 + u * 2.2);
        rainRipple.material.opacity = (1 - u) * 0.45;
      }
    }

    if (inLA) buildLaProps();
    if (laRedCarpet) laRedCarpet.visible = Boolean(inLA && ng && ng.premiereAttended);
    if (laConvertible) laConvertible.visible = Boolean(inLA && ng && ng.convertibleUnlocked);
    const ltApi = globalThis.keloLongTermApi;
    const lt = ltApi ? ltApi.liveLongTerm(window.localStorage) : null;
    if (scene.userData.keloLaLoftRoom) scene.userData.keloLaLoftRoom.visible = Boolean(inLA && lt && lt.laLoftUnlocked);
  });
})();
