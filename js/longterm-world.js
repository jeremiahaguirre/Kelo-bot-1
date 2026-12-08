// Kelo-bot-1 — js/longterm-world.js
// 3D world evolution & atmospheric landmarks for multi-year play:
// Mega-project 3D landmarks (lighthouse, observatory, ferry pier, footbridge, boathouse),
// workshop hall-of-fame pedestal, porch wreath/anniversary banner/radio, heirloom tree,
// spring wildflowers, winter aurora, meteor streaks, and LA Hollywood star/poster/loft.

(function initKeloLongTermWorld() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let lighthouse = null, lhBeam = null, observatory = null, ferryPier = null;
  let footbridge = null, boathouse = null, hallPedestal = null, annivBanner = null, porchRadio = null;
  let porchWreath = null, heirloomTree = null, wildflowerGroup = null, aurora = null, meteor = null;
  let laStar = null, laPoster = null, laLoftSign = null;
  let meteorNextAt = 0, meteorStartAt = 0;

  function ensureBuilt() {
    if (built || typeof scene === 'undefined' || !scene) return;
    if (typeof graphicsLevel === 'string' && graphicsLevel === 'fast') { built = true; return; }
    built = true;

    // 1. Island Lighthouse (Mega-Project #1)
    lighthouse = new THREE.Group();
    const lhTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 1.05, 7.5, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    );
    lhTower.position.y = 3.75;
    const lhBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.86, 1.8, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
    );
    lhBand.position.y = 5.2;
    const lhLantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.9, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lhLantern.position.y = 7.9;
    lhBeam = new THREE.Mesh(
      new THREE.ConeGeometry(2.4, 16, 12, 1, true).rotateZ(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    lhBeam.position.set(8, 7.9, 0);
    lighthouse.add(lhTower, lhBand, lhLantern, lhBeam);
    lighthouse.position.set(-23, 0, 7.2);
    lighthouse.visible = false;
    scene.add(lighthouse);

    // 2. Hilltop Solar Observatory (Mega-Project #2)
    observatory = new THREE.Group();
    const obsBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.3, 2.4, 14),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 })
    );
    obsBase.position.y = 1.2;
    const obsDome = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.28 })
    );
    obsDome.position.y = 2.4;
    observatory.add(obsBase, obsDome);
    observatory.position.set(-28, 2.6, -32);
    observatory.visible = false;
    scene.add(observatory);

    // 3. Expanded Ferry Pier (Mega-Project #3)
    ferryPier = new THREE.Group();
    const pierDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.22, 8.5),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 })
    );
    pierDeck.position.y = 0.28;
    const pierPostMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    [[-1.3, 3.8], [1.3, 3.8], [-1.3, -3.5], [1.3, -3.5]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 8), pierPostMat);
      post.position.set(px, 0.55, pz);
      ferryPier.add(post);
    });
    ferryPier.add(pierDeck);
    ferryPier.position.set(10.5, 0, 12.2);
    ferryPier.visible = false;
    scene.add(ferryPier);

    // 4. Foothill Scenic Footbridge (#4)
    footbridge = new THREE.Group();
    const fbDeck = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.2, 6.5),
      new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.86 })
    );
    fbDeck.position.y = 0.55;
    [-1.0, 1.0].forEach(rx => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 6.5), pierPostMat);
      rail.position.set(rx, 0.95, 0);
      footbridge.add(rail);
    });
    footbridge.add(fbDeck);
    footbridge.position.set(-8, 0.2, -24);
    footbridge.visible = false;
    scene.add(footbridge);

    // 5. Restored Shoreline Boathouse (#6)
    boathouse = new THREE.Group();
    const bhBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 2.4, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 })
    );
    bhBody.position.y = 1.2;
    const bhRoof = new THREE.Mesh(
      new THREE.ConeGeometry(3.0, 1.4, 4).rotateY(Math.PI / 4),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 })
    );
    bhRoof.position.y = 3.05;
    boathouse.add(bhBody, bhRoof);
    boathouse.position.set(18, 0, 8.2);
    boathouse.visible = false;
    scene.add(boathouse);

    // 6. Workshop Hall of Fame Pedestal (#8)
    hallPedestal = new THREE.Group();
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 1.1, 12),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 })
    );
    pedBase.position.y = 0.55;
    const pedTrophy = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
    );
    pedTrophy.position.y = 1.45;
    hallPedestal.add(pedBase, pedTrophy);
    hallPedestal.userData.trophy = pedTrophy;
    hallPedestal.position.set(14.5, 0, -14.5);
    hallPedestal.visible = false;
    scene.add(hallPedestal);

    // 7. House Porch Wreath (#9), Anniversary Banner (#9) & Porch Radio (#13)
    const hx = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.x : -10;
    const hz = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.z : -8;
    porchWreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.06, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 })
    );
    porchWreath.position.set(hx + 0.05, 2.25, hz + 3.05);
    scene.add(porchWreath);

    annivBanner = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.32, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 })
    );
    annivBanner.position.set(hx, 3.35, hz + 3.85);
    annivBanner.visible = false;
    scene.add(annivBanner);

    porchRadio = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.22, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    porchRadio.position.set(hx + 1.45, 0.86, hz + 3.35);
    scene.add(porchRadio);

    // 8. Heirloom Garden Tree (#12) & Spring Wildflowers (#45)
    heirloomTree = new THREE.Group();
    const hTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    hTrunk.position.y = 0.9;
    const hCrown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.05, 1),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 })
    );
    hCrown.position.y = 2.2;
    heirloomTree.add(hTrunk, hCrown);
    heirloomTree.userData.crown = hCrown;
    heirloomTree.position.set(-15.5, 0, -2.5);
    scene.add(heirloomTree);

    wildflowerGroup = new THREE.Group();
    const wfGeo = new THREE.SphereGeometry(0.12, 6, 5);
    const wfCols = [0xf472b6, 0xfacc15, 0xa855f7, 0x38bdf8];
    for (let i = 0; i < 14; i++) {
      const fm = new THREE.Mesh(wfGeo, new THREE.MeshStandardMaterial({ color: wfCols[i % wfCols.length], roughness: 0.8 }));
      fm.position.set(-16 + (i % 7) * 4.5, 0.12, -1 + Math.floor(i / 7) * 4.5);
      wildflowerGroup.add(fm);
    }
    wildflowerGroup.visible = false;
    scene.add(wildflowerGroup);

    // 9. Winter Aurora Borealis Ribbon (#42) & Night Meteor Streak (#43)
    const auGeo = new THREE.PlaneGeometry(140, 22, 18, 2);
    const auMat = new THREE.MeshBasicMaterial({
      color: 0x34d399, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    aurora = new THREE.Mesh(auGeo, auMat);
    aurora.position.set(0, 44, -95);
    aurora.rotation.x = 0.22;
    aurora.visible = false;
    scene.add(aurora);

    meteor = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 4.5),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0, depthWrite: false })
    );
    meteor.visible = false;
    scene.add(meteor);
  }

  let builtLA = false;
  function ensureLaBuilt() {
    if (builtLA || typeof scene === 'undefined' || !scene || typeof LA_ORIGIN === 'undefined') return;
    builtLA = true;
    const setLayer = (obj) => {
      if (typeof LA_LAYER === 'number') obj.traverse(o => { if (o.layers) o.layers.set(LA_LAYER); });
    };
    // 10. LA Hollywood Walk Star, Film Poster & Beach Loft Sign (#35, #36)
    const laOx = LA_ORIGIN.x;
    const laOz = LA_ORIGIN.z;
    laStar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 0.04, 5),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 })
    );
    laStar.position.set(laOx + 18, 0.16, laOz + 12);
    laStar.visible = false;
    setLayer(laStar);
    scene.add(laStar);

    laPoster = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.2, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.35 })
    );
    laPoster.position.set(laOx + 22, 2.6, laOz + 10);
    laPoster.visible = false;
    setLayer(laPoster);
    scene.add(laPoster);

    laLoftSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.9, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45 })
    );
    laLoftSign.position.set(laOx - 24, 3.6, laOz - 16);
    laLoftSign.visible = false;
    setLayer(laLoftSign);
    scene.add(laLoftSign);
  }

  let cachedLt = null, lastLtPoll = -9999;
  keloEveryFrame((now) => {
    ensureBuilt();
    ensureLaBuilt();
    if (!lighthouse) return;
    const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
    if (!cachedLt || now - lastLtPoll > 1000) {
      lastLtPoll = now;
      const api = globalThis.keloLongTermApi;
      cachedLt = api ? api.loadLongTerm(typeof window !== 'undefined' ? window.localStorage : null) : null;
    }
    const lt = cachedLt;
    const completed = lt && Array.isArray(lt.megaCompleted) ? lt.megaCompleted : [];
    const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
    const year = typeof worldNow === 'function' ? (worldNow().year || 1) : 1;

    lighthouse.visible = !inLA && completed.includes('lighthouse');
    if (lighthouse.visible && lhBeam) {
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      lhBeam.visible = dark > 0.2;
      if (lhBeam.visible) lhBeam.rotation.y = now * 0.0009;
    }

    observatory.visible = !inLA && completed.includes('observatory');
    ferryPier.visible = !inLA && completed.includes('ferry_pier');
    footbridge.visible = !inLA && completed.includes('foothill_bridge');
    boathouse.visible = !inLA && completed.includes('boathouse_restore');

    if (hallPedestal) {
      hallPedestal.visible = !inLA && Boolean(lt && (lt.masterworks > 0 || (typeof state !== 'undefined' && state.workshopDone > 0)));
      if (hallPedestal.visible && hallPedestal.userData.trophy) hallPedestal.userData.trophy.rotation.y = now * 0.0012;
    }

    if (porchWreath) {
      porchWreath.visible = !inLA;
      const wColors = { Spring: 0xf472b6, Summer: 0xfacc15, Autumn: 0xea580c, Winter: 0x16a34a };
      porchWreath.material.color.setHex(wColors[season] || 0x16a34a);
    }

    if (annivBanner) annivBanner.visible = !inLA && year >= 2;
    if (porchRadio) porchRadio.visible = !inLA;
    if (wildflowerGroup) wildflowerGroup.visible = !inLA && season === 'Spring';

    if (heirloomTree) {
      heirloomTree.visible = !inLA;
      const sc = lt ? Math.min(1.8, 0.85 + (lt.soilRichness || 1) * 0.15) : 1;
      heirloomTree.scale.setScalar(sc);
      heirloomTree.userData.crown.material.color.setHex(
        season === 'Spring' ? 0xf9a8d4 : season === 'Autumn' ? 0xf97316 : season === 'Winter' ? 0xcbd5e1 : 0x22c55e
      );
    }

    if (laStar) laStar.visible = Boolean(inLA && lt && lt.laGigs > 0);
    if (laPoster) laPoster.visible = Boolean(inLA && lt && lt.laFilms && lt.laFilms.length > 0);
    if (laLoftSign) laLoftSign.visible = Boolean(inLA && lt && lt.laLoftUnlocked);

    const t = now * 0.001;
    const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
    const reduced = Boolean(window.keloReducedMotion);

    if (aurora) {
      const showAurora = !inLA && !reduced && season === 'Winter' && dark > 0.55;
      aurora.material.opacity += ((showAurora ? (0.14 + 0.08 * Math.sin(t * 0.7)) : 0) - aurora.material.opacity) * 0.03;
      aurora.visible = aurora.material.opacity > 0.01;
      if (aurora.visible) {
        aurora.position.x = Math.sin(t * 0.15) * 14;
        if (api && lt && !lt.fieldGuide.aurora) {
          api.recordFieldSighting(lt, 'aurora');
          api.saveLongTerm(lt, window.localStorage);
        }
      }
    }

    if (meteor && !reduced) {
      if (dark > 0.5 && now > meteorNextAt) {
        meteorNextAt = now + 22000 + Math.random() * 25000;
        meteorStartAt = now;
        meteor.position.set(-45 + Math.random() * 90, 48, -60 - Math.random() * 35);
        meteor.rotation.set(-0.35, 0.4, 0.25);
        meteor.visible = true;
      }
      if (meteor.visible) {
        const u = (now - meteorStartAt) / 1100;
        if (u >= 1) {
          meteor.visible = false;
        } else {
          meteor.position.x += 0.65;
          meteor.position.y -= 0.28;
          meteor.material.opacity = Math.sin(u * Math.PI) * 0.85;
        }
      }
    }
  });
})();
