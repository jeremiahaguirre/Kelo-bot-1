// Kelo-bot-1 — js/laboulevard.js
// The beach boulevards as sheet L-102 draws them: Beachfront Boulevard and Ocean Avenue divided by planted medians
// with palms. Real sizes at LA_U 1.6 units a metre: a raised median 1.19 m wide (1.9 units) down the centre line, on a
// 15 cm kerb like the sidewalks', grass and low shrubs on it, a palm every 12 m. It stops short of each crossing
// (the crossing's box, its zebras and a metre more), so the corners, the turns and the zebras stay open, and 2 units
// short of a street's end. Traffic keeps to its inner lane (LA_LANE_INNER 2.8 units from the centre line): the
// widest car (the pickup, 2.03 m) passes 0.14 m clear of the kerb.

const LA_MEDIAN = { half: 0.95, palmEvery: 19.2, shrubEvery: 3.2, streets: ['Beachfront Boulevard', 'Ocean Avenue'] };

// The medians' pieces, LA-local: [{ z, x0, x1 }] along each boulevard, between its crossings
function laMedianPlan(W) {
      const out = [], H = LA_ROAD_HALF, gap = H + LA_WALK_W + 1.0;
      const crossings = (W.streets && W.streets.crossings) || [];
      (W.streets ? W.streets.hs : []).forEach(s => {
        if (!LA_MEDIAN.streets.includes(s.name)) return;
        const cuts = crossings.filter(c => Math.abs(c.z - s.z) < 0.8 && c.x > s.a - 1 && c.x < s.b + 1).map(c => c.x).sort((p, q) => p - q);
        let x0 = s.a + 2;
        cuts.forEach(cx => { if (cx - gap - x0 > 4) out.push({ z: s.z, x0, x1: cx - gap }); x0 = Math.max(x0, cx + gap); });
        if (s.b - 2 - x0 > 4) out.push({ z: s.z, x0, x1: s.b - 2 });
      });
      return out;
    }

function laBuildMedians(W) {
      const plan = laMedianPlan(W);
      if (!plan.length) return;
      const M = laMaterials(), g = new THREE.Group(), C = LA_CURB, w = LA_MEDIAN.half * 2;
      g.name = 'la-medians';
      const grass = new THREE.MeshStandardMaterial({ color: 0x5f8a3c, roughness: 0.95 }), shrub = new THREE.MeshStandardMaterial({ color: 0x3f6b2e, roughness: 0.9 });
      const palms = [];
      plan.forEach(p => {
        const l = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2;
        laBox(g, l, C, w, M.concrete, cx, C / 2, p.z);                          // the kerb
        laBox(g, l - 0.3, 0.04, w - 0.3, grass, cx, C + 0.02, p.z, { shadow: false });
        for (let x = p.x0 + 1.6; x < p.x1 - 1.0; x += LA_MEDIAN.shrubEvery) laBox(g, 0.9, 0.55, 0.9, shrub, x, C + 0.28, p.z);
        const n = Math.max(1, Math.floor(l / LA_MEDIAN.palmEvery));
        for (let i = 0; i < n; i++) palms.push({ x: p.x0 + (i + 0.5) * l / n, z: p.z });
      });
      laMergeStatic(g);
      W.group.add(g);
      if (palms.length && typeof laPalms === 'function') laPalms(W, palms);
      W.medians = plan;
    }

LA_BUILDERS.push(function laBoulevardMedians(W) { laBuildMedians(W); });
