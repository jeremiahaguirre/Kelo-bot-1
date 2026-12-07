// Kelo-bot-1 — js/map-realism-30.js
// 30 map- & building-specific graphics, animation, and realism improvements
// across Homeworld (Kelowna Valley 1-15) and LA Expansion (16-30).

(function initMapRealism30() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let porchGlow = null, espressoSteam = null, hangarStrobe = null, postFlag = null;
  let bonfireEmbers = null, emberData = [];
  let laStageOnAir = null, laSpotBeam = null, laNeonSign = null, laPierLights = null;
  let laTruckGlow = null, laLoftLamp = null;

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

    // (3-4, 6-7, 10-11 and 15 are gone: the weld studio's own rig draws the arc and sparks, the Workshop's
    // roof vents spin, the cafe has its umbrellas, the railway's own level crossings flash only while the
    // LA expansion is on, there is no dock to hang lanterns from, and the contact discs sat under nothing)

    // 5. Hangar door amber warning strobe: on a bracket on the hangar's front wall, by the big door
    if (typeof WORKSHOP_HANGAR !== 'undefined') {
      const H = WORKSHOP_HANGAR, fx = H.x + H.door.w / 2 + 0.55, fz = H.z + H.d / 2 + 0.12;
      const fy = (typeof WORKSHOP_PAD_Y !== 'undefined' ? WORKSHOP_PAD_Y : 0) + H.door.h + 0.55;
      hangarStrobe = new THREE.Group();
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.26), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.5 }));
      bracket.position.set(0, -0.2, 0);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.15 })
      );
      hangarStrobe.add(bracket, lamp);
      hangarStrobe.userData.lamp = lamp;
      hangarStrobe.position.set(fx, fy, fz);
      scene.add(hangarStrobe);
    }

    // 8. Post Office flag flutter: a flag on a short pole bracketed to the Post Office's front wall
    if (typeof TOWN_BUILDINGS !== 'undefined' && TOWN_BUILDINGS.post_office) {
      const P = TOWN_BUILDINGS.post_office;
      const wallZ = P.z + P.d / 2 + 0.04, baseX = P.x - P.w / 2 + 0.7, baseY = 6.2;
      const flagPole = new THREE.Group();
      flagPole.position.set(baseX, baseY, wallZ);
      flagPole.rotation.x = 0.75;   // leaning out from the wall
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.6 }));
      pole.position.y = 1.3;
      postFlag = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 0.9, 4, 2),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.8, side: THREE.DoubleSide })
      );
      postFlag.geometry.translate(0.75, 0, 0);   // hung by its edge, so it swings about the pole
      postFlag.rotation.y = -Math.PI / 2;   // its hoist along the pole, the fly hanging down and out
      postFlag.position.set(0, 2.1, 0);
      flagPole.add(pole, postFlag);
      scene.add(flagPole);
    }

    // 12. Rising ember sparks over his campfire (js/pastimes.js), while it burns
    const emCount = 14;
    const emPos = new Float32Array(emCount * 3);
    for (let i = 0; i < emCount; i++) emberData.push({ phase: i / emCount, ang: i * 2.1 });
    const emGeo = new THREE.BufferGeometry();
    emGeo.setAttribute('position', new THREE.BufferAttribute(emPos, 3));
    bonfireEmbers = new THREE.Points(emGeo, new THREE.PointsMaterial({ color: 0xf97316, size: 0.11, transparent: true, opacity: 0.85, depthWrite: false }));
    bonfireEmbers.visible = false;
    bonfireEmbers.frustumCulled = false;   // (its points move to the campfire after the bounds were taken)
    scene.add(bonfireEmbers);
  }

  let builtLA = false;
  function ensureLaBuilt() {
    if (builtLA || typeof scene === 'undefined' || !scene || typeof LA_ORIGIN === 'undefined') return;
    if (typeof graphicsLevel === 'string' && graphicsLevel === 'fast') { builtLA = true; return; }
    builtLA = true;

    // 16-30. LA Expansion building- & landmark-specific realism
    const laOx = LA_ORIGIN.x;
    const laOz = LA_ORIGIN.z;

    // 16. Sunset Studio Stage 1 blinking ON AIR sign & sweeping backlot spot
    laStageOnAir = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.42, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    laStageOnAir.position.set(laOx - 12, 6.4, laOz - 26);
    scene.add(laStageOnAir);

    laSpotBeam = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 18, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    laSpotBeam.position.set(laOx - 16, 9, laOz - 22);
    scene.add(laSpotBeam);

    // 18-20. Hollywood Blvd neon flicker accent
    laNeonSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.45, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xf472b6 })
    );
    laNeonSign.position.set(laOx + 16, 4.6, laOz + 8);
    scene.add(laNeonSign);

    // 21-25. Pier string lights sway (the Ferris wheel's own rim is lit at night: js/lacoast.js)
    laPierLights = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.15, 18),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    laPierLights.position.set(laOx - 56, 4.2, laOz + 16);
    scene.add(laPierLights);

    // (26: the plaza fountain runs on its own: js/ladowntown.js)
    // 27. Park Food Trucks warm amber serving window glow & 29. Beach Loft evening lamp
    laTruckGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    laTruckGlow.position.set(laOx + 34, 1.8, laOz - 12);
    scene.add(laTruckGlow);

    laLoftLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55 })
    );
    laLoftLamp.position.set(laOx - 24, 2.2, laOz - 16);
    scene.add(laLoftLamp);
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

    if (hangarStrobe) {
      const heavyBusy = !inLA && typeof workshopJobRunning !== 'undefined' && Boolean(workshopJobRunning);
      hangarStrobe.userData.lamp.material.opacity = heavyBusy && Math.sin(t * 7) > 0 ? 0.95 : 0.15;
    }

    if (postFlag && !inLA) postFlag.rotation.y = -Math.PI / 2 + Math.sin(t * 4.2) * 0.16;

    if (bonfireEmbers) {
      const fire = typeof pastimeFire !== 'undefined' && pastimeFire ? pastimeFire : null;
      bonfireEmbers.visible = Boolean(fire) && !inLA && !reduced && fire.light.intensity > 0.5;
      if (bonfireEmbers.visible) {
        const fx = fire.group.position.x, fy = fire.group.position.y, fz = fire.group.position.z;
        const pos = bonfireEmbers.geometry.attributes.position;
        for (let i = 0; i < emberData.length; i++) {
          const d = emberData[i];
          const u = (t * 0.55 + d.phase) % 1;
          pos.setXYZ(i, fx + Math.cos(d.ang + u * 4) * (0.18 + u * 0.3), fy + 0.6 + u * 2.2, fz + Math.sin(d.ang + u * 4) * (0.18 + u * 0.3));
        }
        pos.needsUpdate = true;
      }
    }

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
    if (laPierLights) {
      laPierLights.visible = inLA && dark > 0.15;
      if (laPierLights.visible) laPierLights.rotation.z = Math.sin(t * 1.4) * 0.04;
    }
    if (laTruckGlow) laTruckGlow.visible = inLA && dark > 0.15;
    if (laLoftLamp) laLoftLamp.visible = inLA && dark > 0.15;
  });
})();
