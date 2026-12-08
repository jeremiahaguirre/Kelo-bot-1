// Kelo-bot-1 — js/nextgen-world.js
// Realism-grade 3D visuals & animations for #1-#42:
// Water shimmer, golden-hour shafts, rain ripples, cloud shadows, shoreline bonfire,
// RC drone, coastal owl, workshop sorting arm & solar panels, beehives, orchard,
// quarry cavern arch, outer islet, butterflies/birds, snowman/sandcastle, and LA props.

(function initKeloNextGenWorld() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let cloudShadow = null, bonfire = null, fireGlow = null, rcDrone = null, owl = null;
  let solarArray = null, sortArm = null, hives = null, orchard = null, cavernArch = null;
  let isletBuoy = null, butterflies = null, butterflyData = [], birds = null;
  let snowman = null, sandcastle = null, rainRipple = null, laConvertible = null, laRedCarpet = null;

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

    // 2. Shoreline Bonfire (#5)
    bonfire = new THREE.Group();
    const logMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.92 });
    for (let i = 0; i < 3; i++) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 6).rotateZ(Math.PI / 2), logMat);
      lg.rotation.y = (i * Math.PI) / 3;
      lg.position.y = 0.08;
      bonfire.add(lg);
    }
    fireGlow = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.55, 7),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
    );
    fireGlow.position.y = 0.34;
    bonfire.add(fireGlow);
    bonfire.position.set(-4.5, 0.05, 6.2);
    scene.add(bonfire);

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

    // 5. Workshop Solar Array (#25) & Sorting Arm (#23)
    solarArray = new THREE.Group();
    const solMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.75, roughness: 0.18 });
    for (let i = 0; i < 3; i++) {
      const pan = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.4), solMat);
      pan.position.set(i * 2.8, 0, 0);
      pan.rotation.x = 0.25;
      solarArray.add(pan);
    }
    solarArray.position.set(16, 6.2, -16);
    scene.add(solarArray);

    sortArm = new THREE.Group();
    const armCol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.2, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.35 }));
    armCol.position.y = 0.6;
    const armBoom = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 }));
    armBoom.position.set(0.5, 1.15, 0);
    sortArm.add(armCol, armBoom);
    sortArm.position.set(15.5, 0, -13);
    scene.add(sortArm);

    // 6. Beehives (#30) & Okanagan Orchard Trees (#31)
    hives = new THREE.Group();
    const hiveMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.85 });
    [0, 1.2].forEach(dx => {
      const hb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.68, 0.55), hiveMat);
      hb.position.set(dx, 0.34, 0);
      hives.add(hb);
    });
    hives.position.set(-18, 0, -1.5);
    scene.add(hives);

    orchard = new THREE.Group();
    const trMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
    for (let i = 0; i < 3; i++) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.5, 7), trMat);
      tr.position.set(i * 3.4, 0.75, 0);
      const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), leafMat);
      cr.position.set(i * 3.4, 1.85, 0);
      orchard.add(tr, cr);
    }
    orchard.position.set(-22, 0, -7.5);
    scene.add(orchard);

    // 7. Quarry Cavern Arch (#32) & Outer Islet Buoy (#33)
    cavernArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.75, 7, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 })
    );
    cavernArch.position.set(-184, 0.2, -198);
    scene.add(cavernArch);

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

    // 9. Seasonal Snowman & Sandcastle (#35) & Rain Ripple (#3)
    snowman = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), snowMat); s1.position.y = 0.42;
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), snowMat); s2.position.y = 1.02;
    const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), snowMat); s3.position.y = 1.44;
    snowman.add(s1, s2, s3);
    snowman.position.set(-6.5, 0, -4.5);
    snowman.visible = false;
    scene.add(snowman);

    sandcastle = new THREE.Group();
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe7d3a3, roughness: 0.95 });
    const scBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), sandMat); scBase.position.y = 0.18;
    const scTower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.65, 8), sandMat); scTower.position.y = 0.45;
    sandcastle.add(scBase, scTower);
    sandcastle.position.set(3.5, 0.05, 6.8);
    sandcastle.visible = false;
    scene.add(sandcastle);

    rainRipple = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.52, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    rainRipple.position.set(0, -0.14, 11);
    scene.add(rainRipple);

    // 11. 3D Garage Hydraulic Lift (#27)
    const garageLift = new THREE.Group();
    const liftMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, metalness: 0.5, roughness: 0.4 });
    [-1.4, 1.4].forEach(lx => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 0.24), liftMat);
      post.position.set(lx, 1.3, 0);
      garageLift.add(post);
    });
    const liftBar = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 0.28), liftMat);
    liftBar.position.y = 2.55;
    garageLift.add(liftBar);
    garageLift.position.set(27.5, 0, -4.5);
    scene.add(garageLift);
    scene.userData.keloGarageLift = garageLift;
  }

  let builtLA = false;
  function ensureLaBuilt() {
    if (builtLA || typeof scene === 'undefined' || !scene || typeof LA_ORIGIN === 'undefined') return;
    builtLA = true;
    const setLayer = (obj) => {
      if (typeof LA_LAYER === 'number') obj.traverse(o => { if (o.layers) o.layers.set(LA_LAYER); });
    };
    // 10. LA Classic Convertible, Red Carpet & Walk-In LA Beach Loft Interior (#37, #38, #40)
    const laOx = LA_ORIGIN.x;
    const laOz = LA_ORIGIN.z;
    laRedCarpet = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 14).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 })
    );
    laRedCarpet.position.set(laOx + 16, 0.16, laOz + 14);
    laRedCarpet.visible = false;
    setLayer(laRedCarpet);
    scene.add(laRedCarpet);

    laConvertible = new THREE.Group();
    const convBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.85, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.55, roughness: 0.25 })
    );
    convBody.position.y = 0.55;
    laConvertible.add(convBody);
    laConvertible.position.set(laOx - 12, 0.15, laOz + 16);
    laConvertible.visible = false;
    setLayer(laConvertible);
    scene.add(laConvertible);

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
    setLayer(laLoftRoom);
    scene.add(laLoftRoom);
    scene.userData.keloLaLoftRoom = laLoftRoom;
  }

  let cachedNg = null, lastNgPoll = -9999;
  keloEveryFrame((now) => {
    ensureBuilt();
    ensureLaBuilt();
    if (!cloudShadow) return;

    const t = now * 0.001;
    const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
    const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
    const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
    const raining = typeof state !== 'undefined' && state.weather === 'rain';
    const reduced = Boolean(window.keloReducedMotion);

    if (!cachedNg || now - lastNgPoll > 1000) {
      lastNgPoll = now;
      const api = globalThis.keloNextGenApi;
      cachedNg = api ? api.loadNextGen(typeof window !== 'undefined' ? window.localStorage : null) : null;
    }
    const ng = cachedNg;

    if (cloudShadow) {
      cloudShadow.visible = !inLA && !reduced && dark < 0.5;
      if (cloudShadow.visible) cloudShadow.position.x = Math.sin(t * 0.06) * 32;
    }

    if (bonfire) {
      bonfire.visible = !inLA;
      if (fireGlow) {
        fireGlow.visible = dark > 0.2;
        if (fireGlow.visible) fireGlow.scale.setScalar(0.9 + Math.sin(t * 9) * 0.15);
      }
    }

    if (rcDrone) {
      rcDrone.visible = !inLA && !reduced;
      if (rcDrone.visible) {
        rcDrone.position.set(Math.cos(t * 0.35) * 16, 8.5 + Math.sin(t * 1.4) * 0.6, -12 + Math.sin(t * 0.35) * 12);
        rcDrone.rotation.y = -t * 0.35;
      }
    }

    if (owl) owl.visible = !inLA && Boolean(ng && ng.secondPet);
    if (sortArm && !inLA) sortArm.rotation.y = Math.sin(t * 0.9) * 0.65;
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

    if (snowman) snowman.visible = !inLA && season === 'Winter';
    if (sandcastle) sandcastle.visible = !inLA && season === 'Summer';

    if (rainRipple) {
      rainRipple.visible = !inLA && !reduced && raining;
      if (rainRipple.visible) {
        const u = (t * 1.4) % 1;
        rainRipple.scale.setScalar(0.5 + u * 2.2);
        rainRipple.material.opacity = (1 - u) * 0.45;
      }
    }

    if (laRedCarpet) laRedCarpet.visible = Boolean(inLA && ng && ng.premiereAttended);
    if (laConvertible) laConvertible.visible = Boolean(inLA && ng && ng.convertibleUnlocked);
    const ltApi = globalThis.keloLongTermApi;
    const lt = ltApi ? ltApi.loadLongTerm(typeof window !== 'undefined' ? window.localStorage : null) : null;
    if (scene.userData.keloGarageLift) scene.userData.keloGarageLift.visible = !inLA;
    if (scene.userData.keloLaLoftRoom) scene.userData.keloLaLoftRoom.visible = Boolean(inLA && lt && lt.laLoftUnlocked);
  });
})();
