// Kelo-bot-1 — js/softitems.js
// Loaded after itemmodels.js. Real-size models of soft, thin and folded things that had none of their own (they came out
// as a plain stone on a stand, or as a sheet of plywood): aprons, belts, wallets, rags, hides, tarps, hammocks, flags,
// newspapers, maps, cardboard boxes, sheet metal and mats. Same kit as js/itemmodels.js: metres, standing on y = 0,
// front towards +z. What they are made of comes from js/surfaces.js, how they bend from js/softness.js.

// A strip (a belt, a strap) standing on its edge along a path of [x, z] points: `h` wide, `t` thick
function softStripGeometry(path, h, t) {
      const pos = [], idx = [], n = path.length;
      path.forEach(([x, z], i) => {
        const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * t / 2, nz = dx / l * t / 2;
        pos.push(x + nx, 0, z + nz, x + nx, h, z + nz, x - nx, h, z - nz, x - nx, 0, z - nz);
        if (i) for (let k = 0; k < 4; k++) { const p = (i - 1) * 4 + k, q = (i - 1) * 4 + (k + 1) % 4; idx.push(p, q, p + 4, q, q + 4, p + 4); }
      });
      const e = (n - 1) * 4; idx.push(0, 2, 1, 0, 3, 2, e, e + 1, e + 2, e, e + 2, e + 3);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
      const f = g.toNonIndexed(); f.computeVertexNormals(); f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2)); g.dispose();
      return f;
    }

const softPrints = {};
// Printed paper: a newspaper's front page, or a map (drawn once, shared)
function softPrint(kind) {
      if (softPrints[kind]) return softPrints[kind];
      const W = 256, H = 320, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      if (kind === 'news') {
        g.fillStyle = '#e4e0d4'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a2a2a'; g.font = 'bold 26px Georgia, serif'; g.textAlign = 'center'; g.fillText('VALLEY NEWS', W / 2, 32);
        g.fillRect(12, 40, W - 24, 1.5); g.fillRect(12, 50, W - 24, 7); g.fillRect(12, 62, 150, 7); g.fillStyle = '#8d8a82'; g.fillRect(96, 78, 146, 90);
        g.fillStyle = '#5b5953'; for (let c = 0; c < 3; c++) for (let y = 78; y < H - 14; y += 5) { if (c && y < 176) continue; g.fillRect(12 + c * 81, y, 60 + r() * 12, 1.8); }
      } else {
        g.fillStyle = '#e9e4cf'; g.fillRect(0, 0, W, H); g.fillStyle = '#c4d8ae'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 40, 14 + r() * 30, r() * 3, 0, 7); g.fill(); }
        g.fillStyle = '#9cc3dc'; g.beginPath(); g.moveTo(110, 0); g.bezierCurveTo(70, 90, 170, 160, 120, H); g.lineTo(158, H); g.bezierCurveTo(205, 160, 110, 90, 150, 0); g.fill();
        const line = (col, w, n) => { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(r() * W, 0); g.bezierCurveTo(r() * W, H * 0.3, r() * W, H * 0.6, r() * W, H); g.stroke(); } };
        line('#c0a878', 1, 9); line('#d9683c', 3, 2); line('#7c7a72', 1.5, 3); g.strokeStyle = 'rgba(60,80,120,0.25)'; g.lineWidth = 1; for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      }
      const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -1 });
      m.userData.surfaceKey = 'paper'; m.userData.ownUVs = true; m.userData.lookWear = true; m.userData.keepLook = true;
      return softPrints[kind] = m;
    }

const SOFT_RECT = (w, d, wob = 0) => { const o = []; [[-1, -1, 1, 0], [1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1]].forEach(([x, y, dx, dy], c) => { for (let i = 0; i < 4; i++) { const k = i / 2, j = wob * Math.sin(c * 2.3 + i * 1.9); o.push([(x + dx * k) * w / 2 + (dy ? j : 0), (y + dy * k) * d / 2 + (dx ? j : 0)]); } }); return o; };

function softItemModel(what, lower) {
      const K = imKit(), tone = (COLOR_WORDS.find(([re]) => re.test(lower)) || [])[1], cloth = { roughness: 0.95 }, parts = [];
      if (what === 'apron') { // laid out flat: bib and skirt, a pocket, neck loop and ties
        const hide = /leather|weld/.test(lower), col = tone ?? (hide ? 0x7a4a26 : 0x5f6b4f), t = hide ? 0.006 : 0.004;
        const body = K.sheet([[-0.3, -0.42], [0.3, -0.42], [0.31, 0.08], [0.13, 0.22], [0.12, 0.42], [-0.12, 0.42], [-0.13, 0.22], [-0.31, 0.08]], t * 2, col, cloth, { round: 0.008, rumple: 0.5, edge: 0.03 });
        const pocket = K.sheet(SOFT_RECT(0.3, 0.17), t, col, cloth, { round: 0.006, edge: 0.04 }); pocket.position.set(0, t * 1.5, 0.12);
        const loop = K.tube([[-0.11, 0.005, -0.41], [-0.1, 0.006, -0.53], [0, 0.006, -0.58], [0.1, 0.006, -0.53], [0.11, 0.005, -0.41]], 0.005, hide ? 0x3f2a18 : col, cloth);
        const ties = [-1, 1].map(s => K.tube([[s * 0.3, 0.005, -0.07], [s * 0.36, 0.004, 0.05], [s * 0.33, 0.004, 0.2], [s * 0.38, 0.004, 0.32]], 0.004, hide ? 0x3f2a18 : col, cloth));
        return K.done(body, pocket, loop, ...ties);
      }
      if (what === 'belt') { // rolled up, 1.05 m of 35 mm strap, its buckle outside
        const path = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 7.4, R = 0.026 + a * 0.00086; path.push([Math.cos(a) * R, Math.sin(a) * R]); }
        const e = path[90], strap = K.of(softStripGeometry(path, 0.035, 0.004), tone ?? 0x4a2c17, cloth), an = Math.atan2(e[1], e[0]);
        const b = K.torus(0.021, 0.0022, 0xb9a06a, e[0] * 1.09, 0.0175, e[1] * 1.09, IM.steel); b.rotation.y = -an + Math.PI / 2; b.scale.y = 0.95;
        return K.done(strap, b);
      }
      if (what === 'wallet') {
        const col = tone ?? 0x4a2c17;
        const lay = [0, 1].map(i => { const s = K.sheet(SOFT_RECT(0.11 - i * 0.002, 0.09 - i * 0.002), 0.009, col, cloth, { round: 0.005, rumple: 0.15, edge: 0.01 }); s.position.y = i * 0.009; return s; });
        const fold = K.cyl(0.0085, 0.0085, 0.088, col, -0.053, 0.0095, 0, cloth, 12); fold.rotation.x = Math.PI / 2;
        return K.done(...lay, fold);
      }
      if (what === 'rag') return K.done(K.sheet(SOFT_RECT(0.34, 0.3, 0.018), 0.026, tone ?? 0xb9b2a3, cloth, { round: 0.05, rumple: 0.85, wave: 0.12 }));
      if (what === 'hide') return K.done(K.sheet([[-0.3, -0.2], [-0.12, -0.24], [0.1, -0.21], [0.29, -0.25], [0.27, -0.02], [0.31, 0.2], [0.12, 0.19], [0, 0.25], [-0.13, 0.2], [-0.28, 0.23], [-0.25, 0]], 0.012, tone ?? 0x7a4a26, cloth, { round: 0.01, rumple: 0.7, edge: 0.022 }));
      if (what === 'tarp') { // folded, 0.44 x 0.34 m, brass eyelets along the edge
        const col = tone ?? 0x1f5fa8;
        for (let i = 0; i < 5; i++) { const s = K.sheet(SOFT_RECT(0.44 - (i % 2) * 0.012, 0.34 - (i % 3) * 0.008), 0.017, col, cloth, { round: 0.012, rumple: 0.35, seed: i + 1, edge: 0.03 }); s.position.y = i * 0.0145; parts.push(s); }
        for (let i = 0; i < 3; i++) { const e = K.torus(0.008, 0.0025, 0xc9a24a, -0.17 + i * 0.17, 0.074, 0.15, { metalness: 0.9, roughness: 0.3 }); e.rotation.x = Math.PI / 2; parts.push(e); }
        return K.done(...parts);
      }
      if (what === 'hammock') { // rolled up between its two spreader bars, its cords bundled
        const col = tone ?? 0xb6a27a, roll = K.cyl(0.075, 0.075, 0.78, col, 0, 0.075, 0, cloth, 28); roll.rotation.z = Math.PI / 2; parts.push(roll);
        [-1, 1].forEach(s => { const bar = K.cyl(0.014, 0.014, 0.86, 0xb88a52, 0, 0.014, s * 0.09, IM.wood, 14); bar.rotation.z = Math.PI / 2; parts.push(bar, K.torus(0.077, 0.005, 0xe7dcc0, s * 0.24, 0.077, 0, { roughness: 0.96 })); });
        parts.slice(-1).concat(parts.filter(p => p.geometry.type === 'TorusGeometry')).forEach(p => { p.rotation.y = Math.PI / 2; });
        return K.done(...parts);
      }
      if (what === 'flag') { // a hand flag: a 0.75 m staff, the cloth falling in folds from it
        const col = tone ?? 0xb91c1c, W = 0.42, H = 0.28, g = new THREE.PlaneGeometry(W, H, 24, 10), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + W / 2) / W, v = p.getY(i); p.setXYZ(i, u * W * 0.86 + 0.008, 0.58 + v - u * u * 0.1, Math.sin(u * 9 + v * 5) * 0.022 * u + Math.sin(u * 4) * 0.02 * u); }
        g.computeVertexNormals();
        const pole = K.cyl(0.008, 0.008, 0.75, 0xb88a52, 0, 0.375, 0, IM.wood, 12), knob = K.ball(0.014, 0xc9a24a, 0, 0.755, 0, { metalness: 0.9, roughness: 0.3 });
        return K.done(K.of(g, col, { roughness: 0.6, side: THREE.DoubleSide }), pole, knob);
      }
      if (what === 'newspaper' || what === 'map') { // folded; a map keeps the zigzag of its folds
        const news = what === 'newspaper', w = news ? 0.29 : 0.23, d = news ? 0.36 : 0.2, t = news ? 0.012 : 0.006;
        const body = K.sheet(SOFT_RECT(w, d), t, 0xe6e2d6, cloth, { round: 0.004, rumple: 0.12, edge: 0.025 });
        const top = new THREE.PlaneGeometry(w - 0.008, d - 0.008, 12, 14), p = top.attributes.position; top.rotateX(-Math.PI / 2);
        for (let i = 0; i < p.count; i++) p.setY(i, t + 0.0006 + (news ? 0 : 0.0016 * Math.abs(((p.getX(i) / 0.0575 + 8) % 2) - 1)));
        top.computeVertexNormals();
        const face = new THREE.Mesh(top, softPrint(news ? 'news' : 'map')); face.castShadow = true;
        return K.done(body, face);
      }
      if (what === 'carton') { // 0.4 x 0.3 x 0.3 m, closed flaps, a strip of tape
        const col = 0xb58a5a, b = K.box(0.4, 0.3, 0.3, col, 0, 0.15, 0, IM.paper);
        const flaps = [-1, 1].map(s => { const f = K.box(0.398, 0.003, 0.148, col, 0, 0.3015, s * 0.0755, IM.paper); f.rotation.x = s * 0.012; return f; });
        return K.done(b, ...flaps, K.box(0.402, 0.001, 0.05, 0xd8bd8a, 0, 0.304, 0, { roughness: 0.3 }), ...[-1, 1].map(s => K.box(0.001, 0.07, 0.05, 0xd8bd8a, s * 0.2008, 0.268, 0, { roughness: 0.3 })));
      }
      if (what === 'plate') { // sheet metal, 0.6 x 0.4 m, 3 mm
        const [col, fin] = /copper/.test(lower) ? [0xc8743a, 'copper'] : /brass|bronze/.test(lower) ? [0xd6ac4a, 'brass'] : /alumin/.test(lower) ? [0xd4d8dd, 'aluminium'] : /galvani|zinc/.test(lower) ? [0xb7bec4, 'galvanised'] : [0xa8b0bb, 'steel'];
        const s = K.box(0.6, 0.003, 0.4, col, 0, 0.0015, 0, { metalness: 0.9, roughness: 0.35 }); s.material.userData.surface = fin; return K.done(s);
      }
      // a rubber mat
      return K.done(K.sheet(SOFT_RECT(0.6, 0.4), 0.009, tone ?? 0x1f2123, IM.rubber, { round: 0.004, rumple: 0.05, edge: 0.04 }));
    }

(function softItemRules() {
      const no = '(?!.*\\b(rack|hook|hanger|kit|stand|holder|clip|buckle|conditioner|pole|stone|sander|conveyor|drive|timing|fan|seat|safety|v-|maker|marker|of (gravel|sand)|parts|cutter|punch|needles?)\\b)';
      const rule = (re, what) => [new RegExp('^' + no + '.*(' + re + ')'), l => softItemModel(what, l)];
      ITEM_MODEL_RULES.unshift(
        rule('\\bapron\\b', 'apron'), rule('leather belt|\\bbelts?\\b$', 'belt'), rule('\\bwallet\\b|billfold', 'wallet'), rule('\\brags?\\b|shop towels?|polishing cloth|cleaning cloth', 'rag'),
        rule('(sheet|piece|scrap|hide|side)s? of (\\w+ )?(leather|suede)|leather (hide|sheet|scrap|piece)s?', 'hide'), rule('\\btarp(aulin)?s?\\b|drop ?cloth|ground ?sheet', 'tarp'), rule('\\bhammock\\b', 'hammock'),
        rule('\\bflags?\\b$', 'flag'), rule('news ?paper\\b', 'newspaper'), rule('\\b(paper|trail|road|treasure|hiking|town|valley|folded) map\\b|^(an? |the )?map( of\\b.*)?$', 'map'),
        rule('cardboard box(es)?|\\bcarton\\b(?! of)', 'carton'), rule('(sheet|plate)s? of (\\w+ )?(steel|alumini?um|copper|brass|galvani[sz]ed|metal)|(steel|alumini?um|copper|brass|metal) (sheet|plate)s?\\b', 'plate'), rule('rubber mat\\b', 'mat')
      );
    })();
