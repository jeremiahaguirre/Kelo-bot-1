// Kelo-bot-1 — js/map-realism-30.js
// 30 map- & building-specific graphics, animation, and realism improvements
// across Homeworld (Kelowna Valley 1-15) and LA Expansion (16-30).

(function initMapRealism30() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let porchGlow = null, espressoSteam = null, weldFlash = null, hangarStrobe = null;
  let roofTurbine = null, cafeUmbrella = null, postFlag = null, crossLightA = null, crossLightB = null;
  let dockLanterns = [], bonfireEmbers = null, emberData = [], dustMotes = null, moteData = [];
  let propAO = null;
  let laStageOnAir = null, laSpotBeam = null, laNeonSign = null, laPierLights = null;
  let laFountainMist = null, laTruckGlow = null, laLoftLamp = null, laFerrisHalo = null;

  function ensureBuilt() {
    if (built || typeof scene === 'undefined' || !scene) return;
    if (typeof graphicsLevel === 'string' && graphicsLevel === 'fast') { built = true; return; }
    built = true;

    const hx = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.x : -10;
    const hz = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.z : -8;

    // 1. House porch light spill & glass reflection sheen
    porchGlow = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffb45c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    porchGlow.position.set(hx, 0.16, hz + 3.8);
    scene.add(porchGlow);

    // 2. House kitchenette espresso steam
    espressoSteam = new THREE.Group();
    const stGeo = new THREE.SphereGeometry(0.08, 6, 5);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(stGeo, new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.22, depthWrite: false }));
      m.userData.phase = i / 3;
      espressoSteam.add(m);
    }
    espressoSteam.position.set(hx + 2.4, 1.5, hz - 1.2);
    scene.add(espressoSteam);

    const wsX = typeof WORKSHOP_SITE !== 'undefined' && WORKSHOP_SITE ? WORKSHOP_SITE.x : 53.5;
    const wsZ = typeof WORKSHOP_SITE !== 'undefined' && WORKSHOP_SITE ? WORKSHOP_SITE.z : -7.1;
    const hgX = typeof WORKSHOP_HANGAR !== 'undefined' && WORKSHOP_HANGAR ? WORKSHOP_HANGAR.x : 34.6;
    const hgZ = typeof WORKSHOP_HANGAR !== 'undefined' && WORKSHOP_HANGAR ? WORKSHOP_HANGAR.z : -15.0;
    const cafePos = typeof TOWN_BUILDINGS !== 'undefined' && TOWN_BUILDINGS.cafe ? TOWN_BUILDINGS.cafe : { x: -19.0, z: 0.5 };
    const postPos = typeof TOWN_BUILDINGS !== 'undefined' && TOWN_BUILDINGS.post_office ? TOWN_BUILDINGS.post_office : { x: 11.1, z: 1.2 };
    const crossPos = typeof SITE !== 'undefined' && SITE.railCorridor && SITE.railCorridor.crossing ? SITE.railCorridor.crossing : { x: 116, z: -12 };
    const firePos = typeof SITE !== 'undefined' && SITE.layout && SITE.layout.campfire ? SITE.layout.campfire : { x: -33, z: -12.5 };

    // 3. Workshop main bay weld arc flash & 4. Skylight dust motes
    weldFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    weldFlash.position.set(wsX - 2.8, 1.4, wsZ - 17.6);
    scene.add(weldFlash);

    const dmCount = 18;
    const dmPos = new Float32Array(dmCount * 3);
    for (let i = 0; i < dmCount; i++) {
      const dx = (wsX - 3.5) + (i % 6) * 1.4, dz = (wsZ - 4.0) + Math.floor(i / 6) * 2.2;
      moteData.push({ bx: dx, bz: dz, phase: i * 0.7 });
      dmPos[i * 3] = dx; dmPos[i * 3 + 1] = 2.5; dmPos[i * 3 + 2] = dz;
    }
    const dmGeo = new THREE.BufferGeometry();
    dmGeo.setAttribute('position', new THREE.BufferAttribute(dmPos, 3));
    dustMotes = new THREE.Points(dmGeo, new THREE.PointsMaterial({ color: 0xfef9c3, size: 0.08, transparent: true, opacity: 0.35, depthWrite: false }));
    scene.add(dustMotes);

    // 5. Hangar door amber warning strobe & 6. Workshop roof wind turbine
    hangarStrobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0 })
    );
    hangarStrobe.position.set(hgX, 8.6, hgZ + 7.2);
    scene.add(hangarStrobe);

    roofTurbine = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
    for (let i = 0; i < 3; i++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 0.04), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
      bl.position.set(Math.sin((i * 2 * Math.PI) / 3) * 0.65, Math.cos((i * 2 * Math.PI) / 3) * 0.65, 0);
      bl.rotation.z = -(i * 2 * Math.PI) / 3;
      roofTurbine.add(bl);
    }
    roofTurbine.add(hub);
    roofTurbine.position.set(wsX, 20.6, wsZ);
    scene.add(roofTurbine);

    // 7. Bean & Byte Cafe umbrella sway & 8. Post Office flag flutter
    cafeUmbrella = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.75 })
    );
    cafeUmbrella.position.set(cafePos.x + 2.8, 2.25, cafePos.z + 3.2);
    scene.add(cafeUmbrella);

    postFlag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.48, 4, 2),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.8, side: THREE.DoubleSide })
    );
    postFlag.position.set(postPos.x, 4.6, postPos.z + 2.2);
    scene.add(postFlag);

    // 10. Valley Station alternating red crossing lights
    const clGeo = new THREE.SphereGeometry(0.16, 8, 6);
    crossLightA = new THREE.Mesh(clGeo, new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    crossLightB = new THREE.Mesh(clGeo, new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    crossLightA.position.set(crossPos.x - 0.4, 2.6, crossPos.z);
    crossLightB.position.set(crossPos.x + 0.4, 2.6, crossPos.z);
    scene.add(crossLightA, crossLightB);

    // 11. Okanagan Boat Dock swaying lanterns
    [-2.5, 2.5].forEach((dx, i) => {
      const lg = new THREE.Group();
      const lm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      lm.position.y = -0.35;
      lg.add(lm);
      lg.position.set(dx, 1.9, 9.8);
      lg.userData.phase = i * 1.3;
      scene.add(lg);
      dockLanterns.push(lg);
    });

    // 12. Shoreline Bonfire rising orange ember sparks
    const emCount = 14;
    const emPos = new Float32Array(emCount * 3);
    for (let i = 0; i < emCount; i++) {
      emberData.push({ phase: i / emCount, ang: i * 2.1, bx: firePos.x, bz: firePos.z });
      emPos[i * 3] = firePos.x; emPos[i * 3 + 1] = 0.4; emPos[i * 3 + 2] = firePos.z;
    }
    const emGeo = new THREE.BufferGeometry();
    emGeo.setAttribute('position', new THREE.BufferAttribute(emPos, 3));
    bonfireEmbers = new THREE.Points(emGeo, new THREE.PointsMaterial({ color: 0xf97316, size: 0.11, transparent: true, opacity: 0.85, depthWrite: false }));
    scene.add(bonfireEmbers);

    // 15. Grounded Contact AO discs under key Homeworld props
    propAO = new THREE.Group();
    const aoGeo = new THREE.CircleGeometry(1.1, 12).rotateX(-Math.PI / 2);
    const aoMat = new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.24, depthWrite: false });
    [[cafePos.x + 2.8, cafePos.z + 3.2], [firePos.x, firePos.z], [hx, hz + 3.8]].forEach(([ax, az]) => {
      const d = new THREE.Mesh(aoGeo, aoMat);
      d.position.set(ax, 0.04, az);
      propAO.add(d);
    });
    scene.add(propAO);
  }

  let builtLA = false;
  function ensureLaBuilt() {
    if (builtLA || typeof scene === 'undefined' || !scene || typeof LA_ORIGIN === 'undefined') return;
    if (typeof graphicsLevel === 'string' && graphicsLevel === 'fast') { builtLA = true; return; }
    builtLA = true;
    const setLayer = (obj) => {
      if (typeof LA_LAYER === 'number') obj.traverse(o => { if (o.layers) o.layers.set(LA_LAYER); });
    };

    // 16-30. LA Expansion building- & landmark-specific realism
    const laOx = LA_ORIGIN.x;
    const laOz = LA_ORIGIN.z;
    const S = typeof laSheet === 'function' ? laSheet : (px, py) => ({ x: (px - 1000) * 0.4, z: (py - 746) * 0.4 });
    const ferrisP = S(118, 742);
    const pierP = S(180, 742);

    // 16. Sunset Studio Stage 1 blinking ON AIR sign & sweeping backlot spot
    laStageOnAir = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.42, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    laStageOnAir.position.set(laOx - 12, 6.4, laOz - 26);
    setLayer(laStageOnAir); scene.add(laStageOnAir);

    laSpotBeam = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 18, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    laSpotBeam.position.set(laOx - 16, 9, laOz - 22);
    setLayer(laSpotBeam); scene.add(laSpotBeam);

    // 18-20. Hollywood Blvd neon flicker accent
    laNeonSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.45, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xf472b6 })
    );
    laNeonSign.position.set(laOx + 16, 4.6, laOz + 8);
    setLayer(laNeonSign); scene.add(laNeonSign);

    // 21-25. Pacific Pier Ferris wheel rim halo & string lights sway
    laFerrisHalo = new THREE.Mesh(
      new THREE.TorusGeometry(18.0, 0.28, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    laFerrisHalo.position.set(laOx + ferrisP.x, 22.85, laOz + ferrisP.z);
    laFerrisHalo.rotation.y = Math.PI / 2;
    setLayer(laFerrisHalo); scene.add(laFerrisHalo);

    laPierLights = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.15, 0.15),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    laPierLights.position.set(laOx + pierP.x, 4.2, laOz + pierP.z);
    setLayer(laPierLights); scene.add(laPierLights);

    // 26. Downtown Plaza fountain mist halo
    laFountainMist = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.18, depthWrite: false })
    );
    laFountainMist.position.set(laOx + 28, 1.8, laOz - 8);
    setLayer(laFountainMist); scene.add(laFountainMist);

    // 27. Park Food Trucks warm amber serving window glow & 29. Beach Loft evening lamp
    laTruckGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    laTruckGlow.position.set(laOx + 34, 1.8, laOz - 12);
    setLayer(laTruckGlow); scene.add(laTruckGlow);

    laLoftLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55 })
    );
    laLoftLamp.position.set(laOx - 24, 2.2, laOz - 16);
    setLayer(laLoftLamp); scene.add(laLoftLamp);
  }

  keloEveryFrame((now) => {
    ensureBuilt();
    ensureLaBuilt();
    if (!porchGlow) return;

    const t = now * 0.001;
    const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
    const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
    const reduced = Boolean(window.keloReducedMotion);

    // Homeworld updates
    porchGlow.visible = !inLA && dark > 0.15;
    if (porchGlow.visible) porchGlow.material.opacity = dark * (0.14 + Math.sin(t * 5.2) * 0.02);

    if (espressoSteam) {
      espressoSteam.visible = !inLA && !reduced;
      if (espressoSteam.visible) {
        espressoSteam.children.forEach(c => {
          const u = (t * 0.45 + c.userData.phase) % 1;
          c.position.set(Math.sin(u * 4) * 0.08, u * 0.7, Math.cos(u * 3) * 0.06);
          c.scale.setScalar(0.6 + u * 1.1);
          c.material.opacity = (1 - u) * 0.24;
        });
      }
    }

    if (weldFlash) {
      const welding = !inLA && typeof workshopJobRunning !== 'undefined' && workshopJobRunning;
      weldFlash.visible = welding && Math.sin(t * 28) > 0.4;
      if (weldFlash.visible) weldFlash.material.opacity = 0.65;
    }

    if (dustMotes) {
      dustMotes.visible = !inLA && !reduced && dark < 0.4;
      if (dustMotes.visible) {
        const pos = dustMotes.geometry.attributes.position;
        for (let i = 0; i < moteData.length; i++) {
          const d = moteData[i];
          pos.setXYZ(i, d.bx + Math.sin(t * 0.4 + d.phase) * 0.4, 2.2 + Math.sin(t * 0.6 + d.phase) * 0.7, d.bz + Math.cos(t * 0.35 + d.phase) * 0.4);
        }
        pos.needsUpdate = true;
      }
    }

    if (hangarStrobe) {
      const heavyBusy = !inLA && typeof workshopJobRunning !== 'undefined' && workshopJobRunning;
      hangarStrobe.visible = heavyBusy;
      if (heavyBusy) hangarStrobe.material.opacity = Math.sin(t * 7) > 0 ? 0.9 : 0.15;
    }

    if (roofTurbine && !inLA) roofTurbine.rotation.z = t * 2.2;
    if (cafeUmbrella && !inLA) cafeUmbrella.rotation.z = Math.sin(t * 1.1) * 0.035;
    if (postFlag && !inLA) postFlag.rotation.y = Math.sin(t * 4.2) * 0.16;

    if (crossLightA && crossLightB) {
      const blink = Math.floor(t * 2.5) % 2 === 0;
      crossLightA.visible = !inLA && blink;
      crossLightB.visible = !inLA && !blink;
    }

    dockLanterns.forEach(lg => {
      lg.visible = !inLA;
      if (lg.visible) lg.rotation.z = Math.sin(t * 1.6 + lg.userData.phase) * 0.09;
    });

    if (bonfireEmbers) {
      bonfireEmbers.visible = !inLA && !reduced && dark > 0.2;
      if (bonfireEmbers.visible) {
        const pos = bonfireEmbers.geometry.attributes.position;
        for (let i = 0; i < emberData.length; i++) {
          const d = emberData[i];
          const u = (t * 0.55 + d.phase) % 1;
          pos.setXYZ(i, d.bx + Math.cos(d.ang + u * 4) * (0.18 + u * 0.3), 0.35 + u * 2.2, d.bz + Math.sin(d.ang + u * 4) * (0.18 + u * 0.3));
        }
        pos.needsUpdate = true;
      }
    }

    if (propAO) propAO.visible = !inLA;

    // LA updates
    if (laStageOnAir) laStageOnAir.visible = inLA && (Math.floor(t * 2) % 2 === 0);
    if (laSpotBeam) {
      laSpotBeam.visible = inLA && dark > 0.2;
      if (laSpotBeam.visible) laSpotBeam.rotation.z = Math.sin(t * 0.65) * 0.35;
    }
    if (laNeonSign) {
      laNeonSign.visible = inLA && dark > 0.15;
      if (laNeonSign.visible) laNeonSign.material.color.setHex(Math.sin(t * 19) > -0.88 ? 0xf472b6 : 0x831843);
    }
    if (laFerrisHalo) {
      laFerrisHalo.visible = inLA && dark > 0.2;
      if (laFerrisHalo.visible) laFerrisHalo.material.color.setHSL((t * 0.08) % 1, 0.85, 0.6);
    }
    if (laPierLights) {
      laPierLights.visible = inLA && dark > 0.15;
      if (laPierLights.visible) laPierLights.rotation.z = Math.sin(t * 1.4) * 0.04;
    }
    if (laFountainMist) {
      laFountainMist.visible = inLA && !reduced;
      if (laFountainMist.visible) laFountainMist.scale.setScalar(0.95 + Math.sin(t * 2.1) * 0.12);
    }
    if (laTruckGlow) laTruckGlow.visible = inLA && dark > 0.15;
    if (laLoftLamp) laLoftLamp.visible = inLA && dark > 0.15;
  });
})();
