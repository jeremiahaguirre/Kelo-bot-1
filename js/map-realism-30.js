// Kelo-bot-1 — js/map-realism-30.js
// 30 map- & building-specific graphics, animation, and realism improvements
// across Homeworld (Kelowna Valley 1-15) and LA Expansion (16-30).

(function initMapRealism30() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let porchGlow = null, espressoSteam = null, hangarStrobe = null;
  let bonfireEmbers = null, emberData = [];
  let laSpotBeam = null;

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
    for (let i = 0; i < 3; i++) {
      const m = steamPuff(0.07);
      m.userData.phase = i / 3;
      espressoSteam.add(m);
    }
    espressoSteam.position.set(hx + 2.4, 1.5, hz - 1.2);
    scene.add(espressoSteam);

    // (3-4, 6-7, 10-11 and 15 are gone: the weld studio's own rig draws the arc and sparks, the Workshop's
    // roof vents spin, the cafe has its umbrellas, the Post Office already flies its flag (js/scene.js), the railway's own level crossings flash only while the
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

  // LA (16-30): Sound Stage 2's door already has its red ON AIR lamp, the Hollywood shops their neon, the
  // pier its string lights and the food trucks their lit serving windows (js/lastudio.js, lahollywood.js,
  // lacoast.js, ladowntown.js), so the premiere searchlight is added: on Sound Stage 2's roof,
  // sweeping the night sky, built into the LA world's own group (disposed with it)
  let laSpotFor = null;
  function ensureLaBuilt() {
    const W = typeof laWorld !== 'undefined' ? laWorld : null;
    if (!W || !W.group) { laSpotFor = null; laSpotBeam = null; return; }
    if (laSpotFor === W && laSpotBeam) return;
    const st2 = W.studio && W.studio.stage;
    if (!st2 || !st2.g || typeof laShopToLocal !== 'function') return;
    laSpotFor = W;
    laSpotBeam = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 14), new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.6, roughness: 0.4 }));
    drum.rotation.x = Math.PI / 2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.6), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 }));
    base.position.y = -0.9;
    // (light in the haze: brightest at the lamp, thinner with every metre, soft at its sides. It was a stiff pale cone with a rim, cut off after 25 m)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 0.7, 110, 24, 1, true).translate(0, 55, 0),
      new THREE.ShaderMaterial({
        uniforms: { opacity: { value: 0 }, color: { value: new THREE.Color(0xdfeeff) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying float vUp; varying vec3 vN; varying vec3 vV; void main() { vUp = position.y / 110.0; vec4 v = modelViewMatrix * vec4( position, 1.0 ); vN = normalMatrix * normal; vV = - v.xyz; gl_Position = projectionMatrix * v; }',
        fragmentShader: 'uniform float opacity; uniform vec3 color; varying float vUp; varying vec3 vN; varying vec3 vV; void main() { float side = abs( dot( normalize( vN ), normalize( vV ) ) ); float far = pow( max( 1.0 - vUp, 0.0 ), 2.2 ) / ( 1.0 + 5.0 * vUp ); gl_FragColor = vec4( color, opacity * side * side * far ); }'
      })
    );
    const head = new THREE.Group();
    head.add(drum, beam);
    laSpotBeam.add(base, head);
    laSpotBeam.userData.head = head;
    laSpotBeam.userData.beam = beam;
    const at = laShopToLocal(st2, -st2.w / 2 + 4, -4);
    laSpotBeam.position.set(at.x, st2.H + 1.4, at.z);
    W.group.add(laSpotBeam);
    if (typeof laOnLayers === 'function') laOnLayers(laSpotBeam);   // (the LA camera draws only the LA layer)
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
          steamPuffAt(c, 0.6 + u * 1.3, 0.36 * steamFade(u));
        });
      }
    }

    if (hangarStrobe) {
      hangarStrobe.visible = !inLA;
      const heavyBusy = !inLA && typeof workshopJobRunning !== 'undefined' && Boolean(workshopJobRunning);
      hangarStrobe.userData.lamp.material.opacity = heavyBusy && Math.sin(t * 7) > 0 ? 0.95 : 0.15;
    }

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

    // LA updates: the searchlight sweeps the sky at night (not while he is inside the stage, whose
    // roof hides then)
    if (inLA) ensureLaBuilt();
    if (laSpotBeam) {
      const inside = typeof indoorTrip !== 'undefined' && indoorTrip.active;
      laSpotBeam.visible = inLA && !inside;
      laSpotBeam.userData.beam.visible = dark > 0.2; laSpotBeam.userData.beam.material.uniforms.opacity.value = 0.34 * Math.min(1, Math.max(0, (dark - 0.2) / 0.6));
      const h = laSpotBeam.userData.head;
      h.rotation.x = -0.35 + Math.sin(t * 0.4) * 0.25;
      h.rotation.z = Math.sin(t * 0.65) * 0.45;
    }
  });
})();
