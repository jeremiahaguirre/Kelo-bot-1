// Kelo-bot-1 — js/longterm-world.js
// 3D world evolution & atmospheric landmarks for multi-year play:
// Mega-project 3D landmarks (lighthouse, observatory, ferry pier), seasonal porch wreath,
// heirloom garden tree, winter aurora borealis, meteor streaks, and LA film posters.

(function initKeloLongTermWorld() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let lighthouse = null, lhBeam = null, observatory = null, ferryPier = null;
  let porchWreath = null, heirloomTree = null, aurora = null, meteor = null;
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

    // 4. Seasonal Porch Wreath on House (Home Decor #9)
    porchWreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.06, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 })
    );
    const hx = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.x : -10;
    const hz = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.z : -8;
    porchWreath.position.set(hx + 0.05, 2.25, hz + 3.05);
    scene.add(porchWreath);

    // 5. Heirloom Garden Tree (#12)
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

    // 6. Winter Aurora Borealis Ribbon (#42)
    const auGeo = new THREE.PlaneGeometry(140, 22, 18, 2);
    const auMat = new THREE.MeshBasicMaterial({
      color: 0x34d399, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    aurora = new THREE.Mesh(auGeo, auMat);
    aurora.position.set(0, 44, -95);
    aurora.rotation.x = 0.22;
    aurora.visible = false;
    scene.add(aurora);

    // 7. Night Meteor Streak (#43)
    const metGeo = new THREE.BoxGeometry(0.1, 0.1, 4.5);
    const metMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0, depthWrite: false });
    meteor = new THREE.Mesh(metGeo, metMat);
    meteor.visible = false;
    scene.add(meteor);
  }

  keloEveryFrame((now) => {
    ensureBuilt();
    if (!lighthouse) return;
    const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
    const api = globalThis.keloLongTermApi;
    const lt = api ? api.loadLongTerm(typeof window !== 'undefined' ? window.localStorage : null) : null;
    const completed = lt && Array.isArray(lt.megaCompleted) ? lt.megaCompleted : [];

    lighthouse.visible = !inLA && completed.includes('lighthouse');
    if (lighthouse.visible && lhBeam) {
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      lhBeam.visible = dark > 0.2;
      if (lhBeam.visible) lhBeam.rotation.y = now * 0.0009;
    }

    observatory.visible = !inLA && completed.includes('observatory');
    ferryPier.visible = !inLA && completed.includes('ferry_pier');

    if (porchWreath) {
      porchWreath.visible = !inLA;
      const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
      const wColors = { Spring: 0xf472b6, Summer: 0xfacc15, Autumn: 0xea580c, Winter: 0x16a34a };
      porchWreath.material.color.setHex(wColors[season] || 0x16a34a);
    }

    if (heirloomTree) {
      heirloomTree.visible = !inLA;
      const sc = lt ? Math.min(1.8, 0.85 + (lt.soilRichness || 1) * 0.15) : 1;
      heirloomTree.scale.setScalar(sc);
      const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
      heirloomTree.userData.crown.material.color.setHex(
        season === 'Spring' ? 0xf9a8d4 : season === 'Autumn' ? 0xf97316 : season === 'Winter' ? 0xcbd5e1 : 0x22c55e
      );
    }

    const t = now * 0.001;
    const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
    const season = typeof worldNow === 'function' ? String(worldNow().season || '') : '';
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
