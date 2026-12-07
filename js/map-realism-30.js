// Kelo-bot-1 — js/map-realism-30.js
// 30 map- & building-specific graphics, animation, and realism improvements
// across Homeworld (Kelowna Valley 1-15) and LA Expansion (16-30).

(function initMapRealism30() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let porchGlow = null;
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

    // (2-15, the espresso steam, weld flash, skylight motes, hangar strobe, roof turbine, cafe umbrella, post
    // office flag, crossing lights, dock lanterns, bonfire embers and contact discs, were at the map's old
    // coordinates, floating or away from what they showed, and ran on their own whatever Kelo did: removed.
    // The real ones are with their buildings: chimney smoke and flags js/ambience.js, the campfire
    // js/pastimes.js, welding js/worldsfx.js and the workshop)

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

    // 21-25. Pacific Pier Ferris wheel rim halo & string lights sway
    laFerrisHalo = new THREE.Mesh(
      new THREE.TorusGeometry(9.5, 0.22, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    laFerrisHalo.position.set(laOx - 72, 13.5, laOz + 22);
    laFerrisHalo.rotation.y = Math.PI / 2;
    scene.add(laFerrisHalo);

    laPierLights = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.15, 18),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    laPierLights.position.set(laOx - 56, 4.2, laOz + 16);
    scene.add(laPierLights);

    // 26. Downtown Plaza fountain mist halo
    laFountainMist = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.18, depthWrite: false })
    );
    laFountainMist.position.set(laOx + 28, 1.8, laOz - 8);
    scene.add(laFountainMist);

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
