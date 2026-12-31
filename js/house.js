// Kelo-bot-1 — js/house.js
// Loaded after weldstudio.js. Kelo-1's home: a cosy gabled cottage sized for a 2.8-unit robot
// (3.0 m storey, a standard 2.1 m door). It has glass windows, a front door that swings open
// when he walks up, a porch with steps and a railing, a stone chimney, flower boxes and a stepping
// stone path. Inside are his bed and couch (at TOWN_LOCATIONS 'bed' and 'couch' in agent.js), a desk,
// lamps, a rug, a bookshelf and his charging dock. The lights come on at night (worldNow().isNight).
// The roof goes see-through with the "Roofs: Cutaway" toggle (cutawayRoofMeshes), and so does the
// front wall, so you can look in on him from the House camera.

// Centre of the house walls in world space; the house faces south (+z) toward town
// Real size at 1.6 units a metre (Jeremiah, 2026-12-14): a 3.0 m storey (wallH 4.8) and a 2.1 m door (doorH 3.36,
// the standard door height; 1.125 m wide as a pair of sliding leaves). The plan (w x d = 5.25 m x 3.94 m) is unchanged.
const HOUSE = { x: MAP_LAYOUT.house.x, z: MAP_LAYOUT.house.z, w: 8.4, d: 6.3, wallH: 4.8, floorY: 0.70, doorW: 1.8, doorH: 3.36 };
// The floor stands 0.70 units over the ground at the foot of the porch steps (about -0.14 there, measured
// with getAnalyticalGroundHeight): three real steps of about 0.175 m rise and 0.28 m tread up to the deck.
// The solar panel on the roof, house-local (its middle `up` over the walls; clear of the clerestory beside it)
const HOUSE_SOLAR = { x: 2.7, z: -1.2, up: 0.47, w: 1.8, d: 1.4, tilt: 0.22 };
const HOUSE_FOOT_Y = -0.2;   // the plinth, deck, steps and chimney go down to here (below the ground all round)
let houseLights = null;
let houseFrontWall = null;   // { root, mat }: for js/roomsight.js

// A straight wall along local x, with rectangular holes cut for windows and doors.
// openings: [{ x, w, y0, y1 }] measured from the wall's centre and its foot.
function houseWallWithOpenings(len, h, t, openings, mat) {
      const wall = new THREE.Group();
      const piece = (x0, x1, y0, y1) => {
        if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
        const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, t), mat);
        m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
        m.castShadow = true;
        m.receiveShadow = true;
        wall.add(m);
      };
      const sorted = [...openings].sort((a, b) => a.x - b.x);
      let cursor = -len / 2;
      sorted.forEach(o => {
        piece(cursor, o.x - o.w / 2, 0, h);
        piece(o.x - o.w / 2, o.x + o.w / 2, 0, o.y0);
        piece(o.x - o.w / 2, o.x + o.w / 2, o.y1, h);
        cursor = o.x + o.w / 2;
      });
      piece(cursor, len / 2, 0, h);
      return wall;
    }

// A glazed window: frame, two panes with a cross bar, and a sill
function houseWindow(w, h, frameMat, glassMat) {
      const win = new THREE.Group();
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), glassMat);
      win.add(glass);
      const bar = 0.09;
      [[0, h / 2, w + bar, bar], [0, -h / 2, w + bar, bar], [-w / 2, 0, bar, h], [w / 2, 0, bar, h], [0, 0, 0.06, h], [0, 0, w, 0.06]].forEach(([x, y, bw, bh]) => {
        const f = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.26), frameMat);
        f.position.set(x, y, 0);
        win.add(f);
      });
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.08, 0.42), frameMat);
      sill.position.set(0, -h / 2 - 0.06, 0.08);
      win.add(sill);
      return win;
    }

// A planter of little flowers to hang under a window
function houseFlowerBox(w, woodMat) {
      const box = new THREE.Group();
      const trough = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, 0.32), woodMat);
      trough.castShadow = true;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.04, 0.24), new THREE.MeshStandardMaterial({ color: 0x4a2f1b }));
      soil.position.y = 0.14;
      box.add(trough, soil);
      const petals = [0xf472b6, 0xfacc15, 0xf87171, 0xc084fc, 0xfb923c];
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f9b46 });
      const n = Math.round(w / 0.22);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.14 + (i * (w - 0.28)) / Math.max(1, n - 1);
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), leafMat);
        leaf.position.set(x, 0.2, (i % 2 ? 0.05 : -0.05));
        const bloom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ color: petals[i % petals.length], roughness: 0.6 }));
        bloom.position.set(x, 0.32 + (i % 3) * 0.04, (i % 2 ? 0.05 : -0.05));
        box.add(leaf, bloom);
      }
      return box;
    }

function buildKeloHouse3D() {
      const { w, d, wallH, floorY, doorW, doorH } = HOUSE;
      const house = new THREE.Group();
      house.position.set(HOUSE.x, 0, HOUSE.z);
      house.name = 'Kelo-1 House';
      // Local helpers: (x, z) inside the house -> world space
      const wx = x => HOUSE.x + x, wz = z => HOUSE.z + z;
      const mesh = (geo, mat, x, y, z, parent = house) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      const box = (bw, bh, bd, mat, x, y, z, parent) => mesh(new THREE.BoxGeometry(bw, bh, bd), mat, x, y, z, parent);

      // Modern minimalist palette: crisp white stucco, matte charcoal steel, warm cedar, architectural concrete
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 });
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.65 });
      const lightWood = new THREE.MeshStandardMaterial({ color: 0xc28550, roughness: 0.6 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.36, emissive: 0xffb45c, emissiveIntensity: 0 });
      // (lit from within it glows for one who stands outside; from his bed the panes were bright cream sheets at night, and no night behind them)
      const glassMid = new THREE.Vector2(wx(0), wz(0));
      glassMat.onBeforeCompile = sh => {
        sh.uniforms.glassMid = { value: glassMid };
        sh.vertexShader = 'varying vec3 vGlassAt; varying vec3 vGlassN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvGlassAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vGlassN = mat3( modelMatrix ) * objectNormal;');
        sh.fragmentShader = 'uniform vec2 glassMid; varying vec3 vGlassAt; varying vec3 vGlassN;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\t{ vec3 n = normalize( vGlassN ); totalEmissiveRadiance *= abs( n.y ) > 0.7 ? 1.0 : smoothstep( - 0.02, 0.02, dot( n.xz, normalize( vGlassAt.xz - glassMid ) ) ); }');
      };
      glassMat.customProgramCacheKey = () => 'house glass';
      // Bedding, covers, rugs (js/surfaces.js), and the soft shapes they are on (js/softness.js)
      const fabricMat = (color, cloth = 'cotton') => surfaceMaterial(cloth, color); // (one material per cloth and colour)
      const cushion = (bw, bh, bd, mat, x, y, z, opts) => mesh(softBoxGeometry(bw, bh, bd, opts), mat, x, y, z);

      // --- Floor: architectural concrete plinth with wide-plank oak/walnut floor on top
      const ground = new THREE.Group();
      const plinthH = floorY - 0.06 - HOUSE_FOOT_Y;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, plinthH, d + 0.3), stoneMat);
      plinth.position.set(wx(0), HOUSE_FOOT_Y + plinthH / 2, wz(0));
      plinth.receiveShadow = true;
      const boards = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.12, d - 0.1), floorMaterial('wideoak', { at: [HOUSE.x - w / 2, HOUSE.z - d / 2] }));
      boards.position.set(wx(0), floorY - 0.06, wz(0));
      boards.receiveShadow = true;
      ground.add(plinth, boards);

      const hsWalls = house.children.length; // (the shell the Blender model replaces: js/buildingmodels.js)
      // --- Walls (thickness 0.2) with large modern architectural window openings
      const t = 0.2;
      const sill = 0.45, head = 3.36; // window heads in line with the door head (2.1 m)
      const frontOpenings = [{ x: 0, w: doorW, y0: 0, y1: doorH }, { x: -2.85, w: 2.0, y0: sill, y1: head }, { x: 2.85, w: 2.0, y0: sill, y1: head }];
      const backOpenings = [{ x: -2.1, w: 1.8, y0: 1.85, y1: 3.1 }, { x: 3.1, w: 1.2, y0: 1.95, y1: 3.1 }];
      const sideOpenings = { west: [{ x: 1.2, w: 1.8, y0: sill, y1: head }], east: [{ x: -1.6, w: 1.8, y0: sill, y1: head }] };
      // The front wall fades with the roof in cutaway mode so the House camera can see in
      const frontWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78, transparent: true, opacity: 1 });
      const front = houseWallWithOpenings(w, wallH, t, frontOpenings, frontWallMat);
      front.position.set(0, floorY, d / 2 - t / 2);
      const back = houseWallWithOpenings(w, wallH, t, backOpenings, wallMat);
      back.position.set(0, floorY, -d / 2 + t / 2);
      const west = houseWallWithOpenings(d - 2 * t, wallH, t, sideOpenings.west, wallMat);
      west.rotation.y = -Math.PI / 2;
      west.position.set(-w / 2 + t / 2, floorY, 0);
      const east = houseWallWithOpenings(d - 2 * t, wallH, t, sideOpenings.east, wallMat);
      east.rotation.y = Math.PI / 2;
      east.position.set(w / 2 - t / 2, floorY, 0);
      house.add(front, back, west, east);
      if (typeof sightWall === 'function') {   // (js/roomsight.js; the side walls are turned: the west one's x is the house's z, the east one's the other way)
        const holes = (list, s) => list.map(o => ({ c: s * o.x, w: o.w, y0: o.y0, h: o.y1 - o.y0 })), at = { isGroup: true, position: { x: 0, y: floorY, z: 0 }, parent: house };
        sightWall(at, 'x', d / 2 - t / 2, -w / 2, w / 2, wallH, holes(frontOpenings, 1));
        sightWall(at, 'x', -d / 2 + t / 2, -w / 2, w / 2, wallH, holes(backOpenings, 1));
        sightWall(at, 'z', -w / 2 + t / 2, -d / 2, d / 2, wallH, holes(sideOpenings.west, 1));
        sightWall(at, 'z', w / 2 - t / 2, -d / 2, d / 2, wallH, holes(sideOpenings.east, -1));
        houseFrontWall = { root: house, mat: frontWallMat };
      }
      // Warm cedar accent cladding panels flanking the front entrance & modern charcoal steel corner frames
      [-1.35, 1.35].forEach(cx => box(0.75, wallH, 0.05, lightWood, cx, floorY + wallH / 2, d / 2 + 0.025));
      box(w - 2 * t, 0.1, 0.02, trimMat, 0, floorY + 0.05, -d / 2 + t + 0.01);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => box(0.24, wallH, 0.24, trimMat, sx * (w / 2), floorY + wallH / 2, sz * (d / 2)));
      box(w + 0.1, 0.16, 0.06, trimMat, 0, floorY + wallH - 0.08, -d / 2 - 0.03);
      const frontBand = box(w + 0.1, 0.16, 0.06, frontWallMat, 0, floorY + wallH - 0.08, d / 2 + 0.03);

      // Modern slim-mullion architectural windows
      const addWindow = (wWin, hWin, x, y, z, rotY) => {
        const win = new THREE.Group();
        const gl = new THREE.Mesh(new THREE.BoxGeometry(wWin, hWin, 0.04), glassMat);
        win.add(gl);
        const f = 0.07;
        [[0, hWin / 2, wWin + f, f], [0, -hWin / 2, wWin + f, f], [-wWin / 2, 0, f, hWin], [wWin / 2, 0, f, hWin]].forEach(([bx, by, bw, bh]) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.24), trimMat);
          m.position.set(bx, by, 0);
          win.add(m);
        });
        if (wWin >= 1.6) {
          const mul = new THREE.Mesh(new THREE.BoxGeometry(0.04, hWin, 0.22), trimMat);
          win.add(mul);
        }
        const sillM = new THREE.Mesh(new THREE.BoxGeometry(wWin + 0.16, 0.06, 0.34), trimMat);
        sillM.position.set(0, -hWin / 2 - 0.04, 0.05);
        win.add(sillM);
        win.position.set(x, floorY + y, z);
        win.rotation.y = rotY;
        house.add(win);
        return win;
      };
      addWindow(2.0, head - sill, -2.85, (sill + head) / 2, d / 2 - t / 2, 0);
      addWindow(2.0, head - sill, 2.85, (sill + head) / 2, d / 2 - t / 2, 0);
      addWindow(1.8, 1.25, -2.1, 2.48, -d / 2 + t / 2, Math.PI);
      addWindow(1.2, 1.15, 3.1, 2.52, -d / 2 + t / 2, Math.PI);
      addWindow(1.8, head - sill, -w / 2 + t / 2, (sill + head) / 2, 1.2, -Math.PI / 2);
      addWindow(1.8, head - sill, w / 2 - t / 2, (sill + head) / 2, 1.6, Math.PI / 2);

      // Modern concrete architectural planters with ornamental grasses under the front windows
      [[-2.85, d / 2 + 0.32], [2.85, d / 2 + 0.32]].forEach(([px, pz]) => {
        box(1.9, floorY + 0.36 - HOUSE_FOOT_Y, 0.38, stoneMat, px, (floorY + 0.36 + HOUSE_FOOT_Y) / 2, pz);   // raised beds from the ground
        for (let k = -3; k <= 3; k++) {
          const grass = mesh(new THREE.ConeGeometry(0.09, 0.45 + (Math.abs(k) % 2) * 0.14, 5), new THREE.MeshStandardMaterial({ color: 0x3f8f4b, roughness: 0.85 }), px + k * 0.24, floorY + 0.56, pz);
          grass.castShadow = false;
        }
      });

      const hsWallsEnd = house.children.length;
      // --- Modern frameless-style charcoal & full-glass sliding double doors
      const doorFrame = new THREE.Group();
      box(0.1, doorH + 0.06, 0.28, trimMat, -doorW / 2 - 0.05, floorY + (doorH + 0.06) / 2, d / 2 - t / 2, doorFrame);
      box(0.1, doorH + 0.06, 0.28, trimMat, doorW / 2 + 0.05, floorY + (doorH + 0.06) / 2, d / 2 - t / 2, doorFrame);
      box(doorW + 0.24, 0.12, 0.3, trimMat, 0, floorY + doorH + 0.06, d / 2 - t / 2, doorFrame);
      box(doorW, 0.03, 0.28, trimMat, 0, floorY + 0.015, d / 2 - t / 2, doorFrame);
      house.add(doorFrame);
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
      const leafW = doorW / 2;
      const leaves = [-1, 1].map(side => {
        const leaf = new THREE.Group();
        leaf.userData.side = side;
        leaf.userData.solidDoor = true;
        box(leafW - 0.02, 0.14, 0.07, doorMat, 0, 0.07, 0, leaf);
        box(leafW - 0.02, 0.1, 0.07, doorMat, 0, doorH - 0.09, 0, leaf);
        box(0.08, doorH - 0.04, 0.07, doorMat, -side * (leafW / 2 - 0.04), (doorH - 0.04) / 2, 0, leaf);
        box(0.08, doorH - 0.04, 0.07, doorMat, side * (leafW / 2 - 0.04), (doorH - 0.04) / 2, 0, leaf);
        box(leafW - 0.16, doorH - 0.26, 0.03, glassMat, 0, doorH / 2, 0, leaf).castShadow = false;
        [-1, 1].forEach(face => {
          box(0.035, 0.65, 0.04, brassMat, -side * (leafW / 2 - 0.14), 1.4, face * 0.06, leaf).castShadow = false;
        });
        leaf.position.set(side * leafW / 2, floorY, d / 2 - t / 2);
        house.add(leaf);
        return leaf;
      });
      HOUSE.doorLeaf = leaves[0];   // (what hangs on the door goes with it: js/longterm-world.js)
      // Open while he is close by (and not asleep), eased every frame
      // (by the real time since it was last drawn, so it swings at the same pace at any frame rate and
      // however many passes draw it in one frame)
      let doorOpen = 0, doorLastMs = null;
      const doorFrame1 = () => {
        const p = state.botPos || { x: 999, z: 999 };
        const near = (typeof fcamInDoorway === 'function' && fcamInDoorway({ x: wx(0), z: wz(d / 2) })) || Math.hypot(p.x - wx(0), p.z - wz(d / 2)) < 2.8 && (state.currentLocKey !== 'bed' || (typeof keloSim !== 'undefined' && keloSim.walking));   // (on his way to bed it stands open still: it shut on him in the doorway)
        const now = performance.now(), dt = doorLastMs === null ? 1 / 60 : Math.min(0.1, (now - doorLastMs) / 1000);
        doorLastMs = now;
        doorOpen = doorEase(doorOpen, near ? 1 : 0, 5 * dt);
        leaves.forEach(l => { l.position.x = l.userData.side * (leafW / 2 + doorOpen * (leafW - 0.06)); });
      };
      // (every frame, not only when the camera has the door in view: it is solid to him while it is shut, js/solid.js)
      if (typeof keloEveryFrame === 'function') keloEveryFrame(doorFrame1);

      // --- Modern two-tier cantilevered flat roof with cedar soffit, charcoal fascia, and frosted skylight
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.45, transparent: true, opacity: state.roofCutaway ? 0.16 : 0.96, side: THREE.DoubleSide });
      const roofTrim = new THREE.MeshStandardMaterial({ color: 0xc28550, roughness: 0.65, transparent: true, opacity: state.roofCutaway ? 0.16 : 0.96, side: THREE.DoubleSide });
      const skyMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.2, transparent: true, opacity: state.roofCutaway ? 0.12 : 0.55 });
      const ridgeY = floorY + wallH;
      const roofParts = [];
      // Main cantilevered flat slab + warm cedar soffit underside
      const mainRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.3, 0.24, d + 1.4), roofMat);
      mainRoof.position.set(0, ridgeY + 0.12, 0.1);
      const soffit = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.04, d + 1.2), roofTrim);
      soffit.position.set(0, ridgeY - 0.01, 0.1);
      // Raised modern clerestory monitor with skylight & rooftop solar panels
      const clerestory = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.42, d * 0.52), roofMat);
      clerestory.position.set(-0.6, ridgeY + 0.45, -0.3);
      const skylight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.06, d * 0.34), skyMat);
      skylight.position.set(-0.6, ridgeY + 0.67, -0.3);
      const solarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2, transparent: true, opacity: state.roofCutaway ? 0.16 : 0.96 });
      const solar1 = new THREE.Mesh(new THREE.BoxGeometry(HOUSE_SOLAR.w, 0.06, HOUSE_SOLAR.d), solarMat);
      solar1.position.set(HOUSE_SOLAR.x, ridgeY + HOUSE_SOLAR.up, HOUSE_SOLAR.z); solar1.rotation.x = HOUSE_SOLAR.tilt;
      roofParts.push(mainRoof, soffit, clerestory, skylight, solar1);
      roofParts.forEach(r => { r.castShadow = false; house.add(r); cutawayRoofMeshes.push(r); });

      const hsChim = house.children.length;
      // --- Modern board-formed concrete & matte-steel chimney monolith on the west end
      const chimX = -w / 2 - 0.42, chimZ = -1.6;
      box(0.82, ridgeY + 1.25 - HOUSE_FOOT_Y, 0.92, stoneMat, chimX, (ridgeY + 1.25 + HOUSE_FOOT_Y) / 2, chimZ);
      box(0.9, 0.12, 1.0, trimMat, chimX, ridgeY + 1.3, chimZ);
      box(0.24, 0.28, 0.24, trimMat, chimX, ridgeY + 1.48, chimZ);
      const hsChimEnd = house.children.length;
      const smokeGroup = new THREE.Group();
      smokeGroup.userData.popOk = 'chimney smoke';   // (scripts/pop-page.js)
      smokeGroup.position.set(chimX, ridgeY + 1.66, chimZ);
      const smokePuffs = [0, 1, 2, 3].map(i => {
        const sm = steamPuff(0.17, 0xd5dae0);
        sm.userData.phase = i / 4;
        smokeGroup.add(sm);
        return sm;
      });
      // (animated from the frame loop: three.js never calls onBeforeRender for a Group)
      // (the season and hour are read once a second; nothing runs in LA or with the camera far off)
      let smokeSeasonOn = false, smokeCheckAt = 0;
      if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
        if (typeof laTrip !== 'undefined' && laTrip.inLA) return;
        if (typeof camera !== 'undefined' && camera) {
          const dx = camera.position.x - HOUSE.x, dz = camera.position.z - HOUSE.z;
          if (dx * dx + dz * dz > 160 * 160) return;
        }
        const nowMs = performance.now();
        if (nowMs > smokeCheckAt) {
          smokeCheckAt = nowMs + 1000;
          const wn = typeof worldNow === 'function' ? worldNow() : null;
          const season = wn ? String(wn.season || '').toLowerCase() : '';
          const hr = wn ? wn.hour : 12;
          smokeSeasonOn = season === 'autumn' || season === 'winter' || hr < 8 || hr > 18;
        }
        const active = smokeSeasonOn || (typeof state !== 'undefined' && state.isSleeping);
        const now = nowMs * 0.001;
        for (let i = 0; i < smokePuffs.length; i++) {
          const p = smokePuffs[i];
          if (!active) { p.visible = false; continue; }
          p.visible = true;
          const u = (now * 0.32 + p.userData.phase) % 1;
          p.position.set(Math.sin(u * 4 + p.userData.phase * 6) * 0.22 + u * 0.35, u * 2.4, Math.cos(u * 3) * 0.14);
          steamPuffAt(p, 0.75 + u * 1.9, 0.42 * steamFade(u));
        }
      });
      house.add(smokeGroup);

      // --- Modern floating timber deck porch with glass balustrade & steel pergola canopy
      const porchD = 1.6, porchW = 4.2;
      const deckH = floorY - HOUSE_FOOT_Y;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(porchW, deckH, porchD), floorMaterial('deckboards', { color: 0xa8794f }));
      deck.position.set(wx(0), HOUSE_FOOT_Y + deckH / 2, wz(d / 2 + porchD / 2));
      deck.receiveShadow = true;
      deck.castShadow = true;
      // Three equal rises from the deck to the ground at the foot of the steps, two treads of 0.45 units
      // (0.28 m); the rise is about 0.28 units (0.175 m) on this ground
      const footY = getAnalyticalGroundHeight(wx(0), wz(d / 2 + porchD + 1.1)), rise = (floorY - footY) / 3, tread = 0.45;
      const stepAt = k => { const top = floorY - k * rise, h = top - HOUSE_FOOT_Y, s = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, tread), floorMaterial('concrete', { size: null, color: 0xa8a49b })); s.position.set(wx(0), HOUSE_FOOT_Y + h / 2, wz(d / 2 + porchD + (k - 0.5) * tread)); return s; };
      const step1 = stepAt(1), step2 = stepAt(2);
      HOUSE.steps = { rise, tread, footY };
      [step1, step2].forEach(s => { s.receiveShadow = true; s.castShadow = true; });
      ground.add(deck, step1, step2);
      for (let i = -2; i <= 2; i++) box(porchW - 0.1, 0.005, 0.02, darkWood, i * 0.42, floorY + 0.003, d / 2 + porchD / 2).castShadow = false;
      const hsPorch = house.children.length;
      const railH = 1.7, pz0 = d / 2, pz1 = d / 2 + porchD - 0.06;
      const postAt = (x, z) => box(0.1, railH + 0.06, 0.1, trimMat, x, floorY + (railH + 0.06) / 2, z);
      const glassRailRun = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
        const top = box(0.08, 0.05, len, trimMat, (x0 + x1) / 2, floorY + railH, (z0 + z1) / 2);
        top.rotation.y = ang;
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.03, railH - 0.14, Math.max(0.1, len - 0.1)), glassMat);
        pane.position.set((x0 + x1) / 2, floorY + railH / 2, (z0 + z1) / 2);
        pane.rotation.y = ang;
        house.add(pane);
      };
      const half = porchW / 2 - 0.07, gap = 0.95;
      [[-half, pz0 + 0.07], [-half, pz1], [-gap, pz1], [gap, pz1], [half, pz1], [half, pz0 + 0.07]].forEach(([x, z]) => postAt(x, z));
      glassRailRun(-half, pz0 + 0.07, -half, pz1);
      glassRailRun(half, pz0 + 0.07, half, pz1);
      glassRailRun(-half, pz1, -gap, pz1);
      glassRailRun(gap, pz1, half, pz1);
      // Modern steel pergola canopy over the floating deck (fades with roof cutaway)
      const pergH = floorY + wallH - 0.12;
      [-half, half].forEach(px => box(0.12, pergH - (floorY + railH), 0.12, trimMat, px, floorY + railH + (pergH - (floorY + railH)) / 2, pz1));
      const pergBeam = box(porchW + 0.3, 0.14, 0.14, roofMat, 0, pergH + 0.04, pz1);
      const pergParts = [pergBeam];
      for (let lx = -porchW / 2 + 0.25; lx <= porchW / 2 - 0.25; lx += 0.46) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, porchD + 0.25), roofTrim);
        slat.position.set(lx, pergH + 0.06, d / 2 + porchD / 2);
        pergParts.push(slat);
      }
      pergParts.forEach(r => { r.castShadow = false; house.add(r); cutawayRoofMeshes.push(r); });
      const hsPorchEnd = house.children.length;
      // Clear glass on the slats keeps the rain and snow off the porch (js/matterstate.js: it stays dry under it)
      const pergGlass = box(porchW + 0.2, 0.02, porchD + 0.2, glassMat, 0, pergH + 0.12, d / 2 + porchD / 2 + 0.02);
      pergGlass.castShadow = false; pergGlass.name = 'porchGlass';
      // Modern recessed LED porch sconce & sleek dark welcome mat
      box(1.3, 0.02, 0.6, fabricMat(0x334155, 'knit'), 0, floorY + 0.01, d / 2 + 0.45).castShadow = false;
      const lanternGlow = new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffb347, emissiveIntensity: 0.1 });
      box(0.1, 0.42, 0.08, trimMat, doorW / 2 + 0.42, floorY + 2.9, d / 2 + 0.05);
      box(0.06, 0.32, 0.04, lanternGlow, doorW / 2 + 0.42, floorY + 2.9, d / 2 + 0.1).castShadow = false;
      // Modern deck fascia
      box(porchW + 0.06, 0.2, 0.05, trimMat, 0, floorY - 0.12, d / 2 + porchD + 0.02);
      [-1, 1].forEach(sx => box(0.05, 0.2, porchD, trimMat, sx * (porchW / 2 + 0.02), floorY - 0.12, d / 2 + porchD / 2));

      // --- Inside ---------------------------------------------------------------------------
      // Bed: Kelo-1 lies at the bed pin (house-local -2.1, -0.1; TOWN_LOCATIONS.bed) with his head toward the back wall
      const bedX = -2.1, bedFoot = 0.3, bedHead = -d / 2 + t + 0.06;
      const bedLen = bedFoot - bedHead, bedMid = (bedFoot + bedHead) / 2, bedW = 1.8;
      box(bedW + 0.1, 0.3, bedLen, darkWood, bedX, floorY + 0.3, bedMid);
      [[-1, bedHead + 0.1], [1, bedHead + 0.1], [-1, bedFoot - 0.1], [1, bedFoot - 0.1]].forEach(([s, z]) => box(0.12, 0.2, 0.12, darkWood, bedX + s * (bedW / 2 - 0.02), floorY + 0.1, z));
      const mattress = cushion(bedW - 0.06, 0.18, bedLen - 0.1, fabricMat(0xf8fafc), bedX, floorY + 0.54, bedMid, { round: [0.06, 0.06, 0.06], rumple: 0.01 });
      // Quilt over the lower two thirds, folded back at the top
      const quiltLen = bedLen * 0.66;
      // (one cloth across the bed: it lies on the mattress and its loose sides hang down over the edge)
      const quilt = (long, thick, mat, y, z, seed) => {
        const flat = softSheetGeometry([[-1.12, -long / 2], [1.12, -long / 2], [1.12, long / 2], [-1.12, long / 2]], thick, { round: 0.04, rumple: 0.55, wave: 0.34, seed, edge: 0.075 });
        const g = softBentGeometry(flat, -bedW / 2 + 0.05, bedW / 2 - 0.05, SURFACES.cotton.soft * 1.6); flat.dispose();
        return mesh(g, mat, bedX, y, z);
      };
      const quilt1 = quilt(quiltLen, 0.06, fabricMat(0x10b981), floorY + 0.62, bedFoot - quiltLen / 2 + 0.02, 1);
      const quilt2 = quilt(0.24, 0.05, fabricMat(0xd1fae5), floorY + 0.662, bedFoot - quiltLen + 0.12, 2);
      const bedPillow = cushion(1.2, 0.2, 0.45, fabricMat(0xfff7ed), bedX, floorY + 0.72, bedHead + 0.35, { round: [0.2, 0.1, 0.14], rumple: 0.03, edge: 0.05 });
      // It all gives under him (js/softrest.js)
      if (typeof softRestPlace === 'function') (softRestPlace('bed', house, [mattress, quilt1, quilt2, bedPillow], 0.24, () => !state.isWalking && (state.currentLocKey === 'bed' || keloClipHolds()) && Math.hypot(keloGroup.position.x - TOWN_LOCATIONS.bed.x, keloGroup.position.z - TOWN_LOCATIONS.bed.z) < 1.6)).pillow = bedPillow;
      // where his hips are as he lies, sits on its edge and gets up beside it (js/kelo-clips.js keloBedPose)
      HOUSE.bedLie = { x: HOUSE.x + bedX, edge: HOUSE.x + bedX + bedW / 2 - 0.03, y: floorY + 0.84, sit: floorY + 0.79, floor: floorY, hipZ: TOWN_LOCATIONS.bed.z - KELO_LEG_Y, head: HOUSE.z + bedHead + 0.06 };   // (head: the front of the headboard's rail)
      HOUSE.bedSide = { x: HOUSE.x + bedX + bedW / 2 + 0.42, z: HOUSE.z + bedFoot - 1.5 };   // where he stands before he gets in: beside it, so far up that his legs swing in clear of the footboard (js/scene.js walkGoalFor)
      // Headboard with a rounded top rail
      box(bedW + 0.2, 1.3, 0.1, darkWood, bedX, floorY + 0.65, bedHead - 0.02);
      const headRail = mesh(new THREE.CylinderGeometry(0.08, 0.08, bedW + 0.24, 12), lightWood, bedX, floorY + 1.32, bedHead - 0.02);
      headRail.rotation.z = Math.PI / 2;
      box(bedW + 0.1, 0.55, 0.08, darkWood, bedX, floorY + 0.55, bedFoot + 0.02);

      // Nightstand with a little lamp
      const nsX = -w / 2 + t + 0.4, nsZ = bedHead + 0.45;
      box(0.62, 0.62, 0.56, lightWood, nsX, floorY + 0.31, nsZ);
      box(0.5, 0.02, 0.02, darkWood, nsX, floorY + 0.42, nsZ + 0.29);
      box(0.14, 0.04, 0.14, darkWood, nsX, floorY + 0.64, nsZ);
      box(0.04, 0.32, 0.04, darkWood, nsX, floorY + 0.8, nsZ);
      const shadeMat = new THREE.MeshStandardMaterial({ color: 0xfde7b0, emissive: 0xffb04a, emissiveIntensity: 0.05, side: THREE.DoubleSide });
      mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.24, 14, 1, true), shadeMat, nsX, floorY + 1.02, nsZ).castShadow = false;
      // A stack of books on the nightstand
      [0x2563eb, 0xdc2626].forEach((c, i) => box(0.3, 0.05, 0.22, fabricMat(c, 'canvas'), nsX + 0.1, floorY + 0.65 + i * 0.05, nsZ + 0.12));

      // Bookshelf against the back wall
      const bsX = 0.35, bsZ = -d / 2 + t + 0.22, bsW = 1.6, bsH = 2.7;
      box(bsW, bsH, 0.06, darkWood, bsX, floorY + bsH / 2, bsZ - 0.18);
      [-1, 1].forEach(s => box(0.08, bsH, 0.44, darkWood, bsX + s * (bsW / 2 - 0.04), floorY + bsH / 2, bsZ));
      const bookColors = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0x8b5cf6, 0xec4899, 0x14b8a6, 0xfacc15, 0x64748b];
      for (let s = 0; s < 5; s++) {
        const y = 0.06 + s * 0.62;
        box(bsW - 0.12, 0.05, 0.42, darkWood, bsX, floorY + y, bsZ);
        if (s === 4) break;
        let x = bsX - bsW / 2 + 0.12;
        let k = s * 3;
        while (x < bsX + bsW / 2 - 0.2) {
          const bw = 0.07 + ((k * 7) % 5) * 0.015, bh = 0.34 + ((k * 5) % 4) * 0.04;
          if ((k + s) % 9 === 4) { x += 0.12; k++; continue; } // a gap now and then
          const book = box(bw, bh, 0.3, fabricMat(bookColors[k % bookColors.length], 'canvas'), x + bw / 2, floorY + y + 0.025 + bh / 2, bsZ + 0.02);
          if ((k + s) % 11 === 6) book.rotation.z = 0.2;
          x += bw + 0.01;
          k++;
        }
      }
      // A little potted plant on top of the shelf
      mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xc2410c }), bsX + 0.45, floorY + bsH + 0.11, bsZ);
      mesh(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0x3f9b46, flatShading: true }), bsX + 0.45, floorY + bsH + 0.36, bsZ);

      // Desk in the back-right corner with a monitor, keyboard, desk lamp and a stool
      const dkX = 2.85, dkZ = -d / 2 + t + 0.42, dkW = 1.9, dkY = 0.18; // desk top 1.18 + 0.04 = 0.76 m (a real desk, 0.74-0.76 m)
      box(dkW, 0.08, 0.8, lightWood, dkX, floorY + 1.0 + dkY, dkZ);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.07, 0.96 + dkY, 0.07, darkWood, dkX + sx * (dkW / 2 - 0.08), floorY + (0.96 + dkY) / 2, dkZ + sz * 0.32));
      box(0.5, 0.5, 0.7, lightWood, dkX + dkW / 2 - 0.3, floorY + 0.7 + dkY, dkZ);
      const scrC = document.createElement('canvas'); scrC.width = 256; scrC.height = 144;
      const sx = scrC.getContext('2d');
      sx.fillStyle = '#091526'; sx.fillRect(0, 0, 256, 144);
      sx.fillStyle = '#1e293b'; sx.fillRect(8, 8, 240, 22);
      sx.fillStyle = '#38bdf8'; sx.font = 'bold 13px monospace'; sx.fillText('KELO-OS // HOME NODE', 16, 23);
      sx.fillStyle = '#22c55e'; sx.fillRect(16, 42, 92, 12);
      sx.fillStyle = '#94a3b8'; sx.font = '11px monospace'; sx.fillText('POWER: OPTIMAL', 16, 72); sx.fillText('LOCAL TEMP: 21C', 16, 90);
      sx.strokeStyle = '#38bdf8'; sx.lineWidth = 2; sx.strokeRect(136, 40, 102, 84);
      sx.beginPath(); sx.moveTo(144, 102); sx.lineTo(168, 82); sx.lineTo(192, 90); sx.lineTo(226, 56); sx.stroke();
      const scrTex = new THREE.CanvasTexture(scrC);
      const screenMat = new THREE.MeshStandardMaterial({ map: scrTex, emissive: 0xffffff, emissiveMap: scrTex, emissiveIntensity: 0.7 });
      box(0.9, 0.55, 0.05, new THREE.MeshStandardMaterial({ color: 0x1f2937 }), dkX - 0.2, floorY + 1.45 + dkY, dkZ - 0.22);
      box(0.82, 0.47, 0.01, screenMat, dkX - 0.2, floorY + 1.45 + dkY, dkZ - 0.19).castShadow = false;
      box(0.08, 0.3, 0.08, new THREE.MeshStandardMaterial({ color: 0x1f2937 }), dkX - 0.2, floorY + 1.15 + dkY, dkZ - 0.25);
      box(0.6, 0.03, 0.2, new THREE.MeshStandardMaterial({ color: 0xe5e7eb }), dkX - 0.2, floorY + 1.055 + dkY, dkZ + 0.12);
      box(0.06, 0.4, 0.06, darkWood, dkX + 0.65, floorY + 1.24 + dkY, dkZ - 0.15);
      mesh(new THREE.ConeGeometry(0.16, 0.2, 12, 1, true), shadeMat, dkX + 0.65, floorY + 1.5 + dkY, dkZ - 0.15).castShadow = false;
      mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 16), fabricMat(0xf97316), dkX - 0.2, floorY + 0.72, dkZ + 0.75);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.68, 8), darkWood, dkX - 0.2, floorY + 0.34, dkZ + 0.75);

      // Cozy hearth & glowing ember stove between the bookshelf and desk
      const hX = 1.48, hZ = -d / 2 + t + 0.32;
      box(0.96, 0.12, 0.68, stoneMat, hX, floorY + 0.06, hZ);
      box(0.66, 0.78, 0.46, new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.6, roughness: 0.4 }), hX, floorY + 0.51, hZ);
      const emberMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xff5a1f, emissiveIntensity: 0.8 });
      box(0.38, 0.28, 0.04, emberMat, hX, floorY + 0.44, hZ + 0.22).castShadow = false;
      mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 10), new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.6 }), hX, floorY + 1.85, hZ - 0.05);

      // Earned 3D keepsakes inside/on Kelo's house (unlocked by real milestones)
      const keepsakeSurf = new THREE.Group();
      const surfBoard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.35, 0.06), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35 }));
      const surfStripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 0.07), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 }));
      keepsakeSurf.add(surfBoard, surfStripe);
      keepsakeSurf.position.set(-1.65, floorY + 0.72, d / 2 + 0.24);
      keepsakeSurf.rotation.set(-0.22, 0.2, 0.12);
      keepsakeSurf.visible = false;
      house.add(keepsakeSurf);

      const keepsakeClapper = new THREE.Group();
      const clapBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.03), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }));
      const clapBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.035), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
      clapBar.position.y = 0.11; clapBar.rotation.z = 0.18;
      keepsakeClapper.add(clapBody, clapBar);
      keepsakeClapper.position.set(dkX + 0.52, floorY + 1.13, dkZ + 0.15);
      keepsakeClapper.rotation.y = -0.35;
      keepsakeClapper.visible = false;
      house.add(keepsakeClapper);

      const keepsakeCraft = new THREE.Mesh(
        new THREE.TorusGeometry(0.1, 0.035, 8, 12),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 })
      );
      keepsakeCraft.position.set(hX + 0.18, floorY + 0.99, hZ + 0.08);
      keepsakeCraft.rotation.y = 0.4;
      keepsakeCraft.visible = false;
      house.add(keepsakeCraft);
      window.keloHouseKeepsakes = { surf: keepsakeSurf, clapper: keepsakeClapper, craft: keepsakeCraft };

      // A framed mountain picture between the back window and the bookshelf
      const art = new THREE.Group();
      box(0.95, 0.7, 0.04, trimMat, 0, 0, 0, art);
      box(0.8, 0.55, 0.02, new THREE.MeshStandardMaterial({ color: 0x93c5fd }), 0, 0, 0.02, art);
      const peak = mesh(new THREE.ConeGeometry(0.22, 0.3, 3), new THREE.MeshStandardMaterial({ color: 0x475569 }), -0.12, -0.1, 0.03, art);
      peak.scale.z = 0.1;
      const peak2 = mesh(new THREE.ConeGeometry(0.18, 0.24, 3), new THREE.MeshStandardMaterial({ color: 0x64748b }), 0.16, -0.13, 0.03, art);
      peak2.scale.z = 0.1;
      art.position.set(-0.85 - 0.1, floorY + 2.2, -d / 2 + t + 0.03);
      house.add(art);

      // Robot charging dock on the east wall: a glowing pad on the floor and a wall unit with a cable + smart-home panel
      const dockX = w / 2 - t - 0.6, dockZ = -0.75;
      const dockGlow = new THREE.MeshStandardMaterial({ color: 0x5eead4, emissive: 0x2dd4bf, emissiveIntensity: 0.8 });
      const dockBody = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
      mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.08, 28), dockBody, dockX - 0.1, floorY + 0.04, dockZ);
      const ring = mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 32), dockGlow, dockX - 0.1, floorY + 0.09, dockZ);
      ring.rotation.x = Math.PI / 2;
      ring.castShadow = false;
      box(0.18, 2.0, 0.9, dockBody, w / 2 - t - 0.09, floorY + 1.0, dockZ);
      box(0.02, 1.6, 0.1, dockGlow, w / 2 - t - 0.19, floorY + 1.0, dockZ - 0.25).castShadow = false;
      box(0.02, 1.6, 0.1, dockGlow, w / 2 - t - 0.19, floorY + 1.0, dockZ + 0.25).castShadow = false;
      // Smart-home wall thermostat / charge telemetry panel beside dock
      box(0.06, 0.42, 0.32, dockBody, w / 2 - t - 0.04, floorY + 1.55, dockZ - 0.72);
      box(0.02, 0.32, 0.24, screenMat, w / 2 - t - 0.075, floorY + 1.55, dockZ - 0.72).castShadow = false;
      // Lightning bolt badge
      const bolt = new THREE.Shape([new THREE.Vector2(0.05, 0.2), new THREE.Vector2(-0.08, -0.02), new THREE.Vector2(0.0, -0.02), new THREE.Vector2(-0.05, -0.2), new THREE.Vector2(0.09, 0.04), new THREE.Vector2(0.01, 0.04)]);
      const boltMesh = new THREE.Mesh(new THREE.ShapeGeometry(bolt), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.9, side: THREE.DoubleSide }));
      boltMesh.position.set(w / 2 - t - 0.19, floorY + 1.55, dockZ);
      boltMesh.rotation.y = -Math.PI / 2;
      boltMesh.scale.setScalar(1.3);
      house.add(boltMesh);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(w / 2 - t - 0.2, floorY + 0.7, dockZ + 0.1), new THREE.Vector3(w / 2 - t - 0.5, floorY + 0.45, dockZ + 0.3),
        new THREE.Vector3(w / 2 - t - 0.75, floorY + 0.75, dockZ + 0.45), new THREE.Vector3(w / 2 - t - 0.45, floorY + 0.95, dockZ + 0.15)
      ]), 24, 0.03, 6), new THREE.MeshStandardMaterial({ color: 0x111827 }));
      house.add(cable);
      box(0.12, 0.2, 0.1, dockGlow, w / 2 - t - 0.45, floorY + 1.0, dockZ + 0.15).castShadow = false;
      // The ring breathes faster and brighter while he is at home recharging
      ring.onBeforeRender = () => {
        const home = state.currentLocKey === 'bed' || state.currentLocKey === 'couch';
        const spd = home ? 260 : 600;
        dockGlow.emissiveIntensity = (home ? 1.25 : 0.55) + Math.sin(performance.now() / spd) * 0.35;
      };

      // Couch: he stands at the couch pin (house-local 2.0, 1.9), just in front of the seat, looking out the front windows
      const cX = 2.0, cZ = 0.9, cW = 2.4;
      const couchMat = fabricMat(0xf59e0b, 'wool'), cushionMat = fabricMat(0xfbbf24, 'wool');
      const arm = { round: [0.09, 0.09, 0.09], rumple: 0.004 }, seat = { round: [0.09, 0.07, 0.09], rumple: 0.02 };
      cushion(cW, 0.42, 0.95, couchMat, cX, floorY + 0.33, cZ, { round: [0.04, 0.04, 0.04], rumple: 0 });
      cushion(cW, 0.75, 0.25, couchMat, cX, floorY + 0.8, cZ - 0.37, arm);
      [-1, 1].forEach(s => cushion(0.24, 0.65, 0.95, couchMat, cX + s * (cW / 2 - 0.12), floorY + 0.45, cZ, arm));
      const seats = [-1, 1].map(s => cushion(cW / 2 - 0.26, 0.14, 0.7, cushionMat, cX + s * (cW / 4 - 0.06), floorY + 0.6, cZ + 0.08, seat));
      [-1, 1].forEach(s => cushion(cW / 2 - 0.3, 0.5, 0.14, cushionMat, cX + s * (cW / 4 - 0.06), floorY + 0.9, cZ - 0.2, { round: [0.1, 0.1, 0.07], rumple: 0.008 }));
      // He sits on the near cushion's middle (js/scene.js); it gives under him, and the frame's padding under it a little
      HOUSE.sofaSeat = { x: HOUSE.x + cX + (cW / 4 - 0.06), z: HOUSE.z + cZ + 0.28, h: floorY + 0.67 - 0.05 };
      HOUSE.sofaSide = { x: HOUSE.sofaSeat.x, z: HOUSE.z + cZ + 1.15 };   // straight before it, between it and the low table: where he stands before he sits down (js/scene.js walkGoalFor); from the pin he rose sideways over the cushions
      if (typeof softRestPlace === 'function') softRestPlace('sofa', house, [seats[1]], 0.12, () => !state.isWalking && (state.currentLocKey === 'couch' || keloClipHolds()) && Math.hypot(keloGroup.position.x - HOUSE.sofaSeat.x, keloGroup.position.z - HOUSE.sofaSeat.z) < 1.2);
      const pillow = cushion(0.38, 0.32, 0.12, fabricMat(0x0ea5e9), cX - cW / 2 + 0.45, floorY + 0.85, cZ - 0.08, { round: [0.12, 0.12, 0.06], rumple: 0.01, edge: 0.03 });
      pillow.rotation.z = 0.25;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(0.08, 0.12, 0.08, darkWood, cX + sx * (cW / 2 - 0.1), floorY + 0.06, cZ + sz * 0.38));
      // Rug in front of the couch, where he stands
      box(3.0, 0.02, 1.7, fabricMat(0xb45309, 'knit'), cX, floorY + 0.01, cZ + 1.1).castShadow = false;
      box(2.6, 0.022, 1.3, fabricMat(0xfcd34d, 'knit'), cX, floorY + 0.012, cZ + 1.1).castShadow = false;
      box(2.2, 0.024, 0.9, fabricMat(0xb45309, 'knit'), cX, floorY + 0.014, cZ + 1.1).castShadow = false;
      // Side table with a mug, and a floor lamp at the other end
      const stX = cX - cW / 2 - 0.4;
      mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 18), lightWood, stX, floorY + 0.62, cZ);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), darkWood, stX, floorY + 0.3, cZ);
      mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.13, 12), new THREE.MeshStandardMaterial({ color: 0xffffff }), stX + 0.08, floorY + 0.71, cZ + 0.05);
      const flX = cX + cW / 2 + 0.45, flZ = cZ + 0.1;
      mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 16), darkWood, flX, floorY + 0.03, flZ);
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 8), darkWood, flX, floorY + 0.98, flZ);
      mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.4, 16, 1, true), shadeMat, flX, floorY + 2.05, flZ).castShadow = false;

      // A full-length mirror on the wall between the front window and the door (Blender: tools/blender/buildings/wall_mirror.py)
      const mirrorAt = { x: HOUSE_MIRROR.x, y: floorY + HOUSE_MIRROR.y, z: d / 2 - t, ry: Math.PI };
      if (typeof buildingPropModel === 'function') buildingPropModel('wall-mirror.glb', house, [mirrorAt]);
      houseMirrorBuild(house, mirrorAt);

      // A round rug by the bed and a tall plant in the front-left corner
      const roundRug = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.02, 28), fabricMat(0x60a5fa, 'knit'), bedX + 1.0, floorY + 0.01, bedFoot + 0.9);
      roundRug.castShadow = false;
      mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.45, 12), new THREE.MeshStandardMaterial({ color: 0xe7e5e4 }), -w / 2 + t + 0.4, floorY + 0.23, d / 2 - t - 0.4);
      [0.75, 1.05, 1.3].forEach((y, i) => mesh(new THREE.IcosahedronGeometry(0.34 - i * 0.07, 0), new THREE.MeshStandardMaterial({ color: 0x2f8f46, flatShading: true }), -w / 2 + t + 0.4, floorY + y, d / 2 - t - 0.4));

      // Ceiling lamp: a modern linear pendant over the living space
      box(0.03, 1.1, 0.03, darkWood, 0, floorY + wallH + 0.5, 0);
      mesh(new THREE.ConeGeometry(0.36, 0.3, 18, 1, true), shadeMat, 0, floorY + wallH - 0.1, 0).castShadow = false;
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff7e0, emissive: 0xffc46b, emissiveIntensity: 0.1 });
      mesh(new THREE.SphereGeometry(0.11, 12, 10), bulbMat, 0, floorY + wallH - 0.22, 0).castShadow = false;

      // Modern kitchenette espresso bar on the east wall (front of charging dock)
      const kbX = w / 2 - t - 0.36, kbZ = -2.1, kbY = 0.48; // worktop 0.965 + 0.48 = 1.445 units = 0.90 m (a kitchen counter)
      box(0.65, 0.92 + kbY, 1.05, darkWood, kbX, floorY + (0.92 + kbY) / 2, kbZ);
      box(0.7, 0.05, 1.1, new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }), kbX, floorY + 0.94 + kbY, kbZ);
      box(0.28, 0.34, 0.3, trimMat, kbX + 0.08, floorY + 1.13 + kbY, kbZ);
      box(0.04, 0.06, 0.04, new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.0 }), kbX - 0.06, floorY + 1.2 + kbY, kbZ).castShadow = false;
      mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }), kbX - 0.06, floorY + 1.01 + kbY, kbZ + 0.24);

      // Companion pet bed & food/water bowls beside the round rug
      const pbX = -1.25, pbZ = 1.65;
      mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 18), fabricMat(0x475569, 'knit'), pbX, floorY + 0.04, pbZ).castShadow = false;
      mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 18), fabricMat(0xf59e0b, 'knit'), pbX, floorY + 0.07, pbZ).castShadow = false;
      [-0.14, 0.14].forEach((dz, i) => {
        mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.06, 12), trimMat, pbX - 0.56, floorY + 0.03, pbZ + dz);
        mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), new THREE.MeshStandardMaterial({ color: i ? 0x38bdf8 : 0x92400e }), pbX - 0.56, floorY + 0.055, pbZ + dz);
      });

      // Digital photo wall frame + LA souvenir display shelf on the west wall
      const dfX = -w / 2 + t + 0.03, dfZ = -0.35;
      box(0.04, 0.62, 0.88, trimMat, dfX, floorY + 2.0, dfZ);
      const dfGlow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45 });
      box(0.02, 0.5, 0.76, dfGlow, dfX + 0.02, floorY + 2.0, dfZ).castShadow = false;
      box(0.24, 0.05, 1.1, lightWood, dfX + 0.12, floorY + 1.38, dfZ);
      [[-0.3, 0xfbbf24], [0.0, 0x38bdf8], [0.3, 0xf472b6]].forEach(([dz, col]) => {
        mesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ color: col, metalness: 0.4, roughness: 0.3 }), dfX + 0.12, floorY + 1.48, dfZ + dz);
      });

      // Seasonal winter snow cap on the flat roof (visible only in Winter)
      const snowCap = new THREE.Mesh(new THREE.BoxGeometry(w + 1.25, 0.08, d + 1.35), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, transparent: true, opacity: state.roofCutaway ? 0.12 : 0.95 }));
      snowCap.position.set(0, ridgeY + 0.27, 0.1);
      // (the season shows or hides its material: the object's own visibility belongs to the roof
      // cutaway, and an onBeforeRender on a hidden mesh would never run to bring it back)
      const snowSeason = () => { snowCap.material.visible = typeof currentSeason === 'function' && currentSeason() === 'Winter'; };
      snowSeason();
      if (typeof perfEvery === 'function') perfEvery(5000, snowSeason);
      house.add(snowCap); cutawayRoofMeshes.push(snowCap);

      // Smooth architectural stucco, matte steel, concrete and warm cedar at real size (js/materials.js)
      if (typeof dressBuilding === 'function') dressBuilding(house, [[wallMat, 'concretefloor', 1.6], [frontWallMat, 'concretefloor', 1.6], [stoneMat, 'stone', 1.2], [trimMat, 'paintedwood'], [darkWood, 'wood'], [lightWood, 'wood']]);
      scene.add(house);
      terrainSwapGroup.add(ground);
      // Its few hundred static boards, bricks and trims draw as one mesh per material (js/perf.js); the
      // roof stays separate for the cutaway
      if (typeof mergeStaticMeshesSoon === 'function') mergeStaticMeshesSoon(house, () => cutawayRoofMeshes);
      // The foothill firs (scattered at random from z -11 northward) mustn't grow through the back
      // wall: any that landed on the house or tight behind it are moved back a little
      const backZ = HOUSE.z - d / 2 - 1.5;
      scene.children.forEach(o => {
        const isFir = o.isGroup && o.children.some(c => c.material && c.material.userData && c.material.userData.seasonal === 'needle');
        if (!isFir || Math.abs(o.position.x - HOUSE.x) > w / 2 + 1.3 || o.position.z < backZ) return;
        const obstacle = worldObstacles.find(ob => ob.x === o.position.x && ob.z === o.position.z);
        o.position.z = backZ - Math.random() * 1.5;
        o.position.y = getAnalyticalGroundHeight(o.position.x, o.position.z);
        if (obstacle) obstacle.z = o.position.z;
      });

      // --- Warm lights for the evening: one over the room, one at the porch
      const roomLight = new THREE.PointLight(0xffb866, 0, 11, 1.6);
      roomLight.position.set(wx(0), floorY + wallH - 0.7, wz(-0.3));
      const porchLight = new THREE.PointLight(0xffb347, 0, 6, 1.8);
      porchLight.position.set(wx(doorW / 2 + 0.45), floorY + 2.9, wz(d / 2 + 0.6));
      scene.add(roomLight, porchLight);
      houseLights = { roomLight, porchLight, glassMat, shadeMat, lanternGlow, bulbMat, emberMat, level: 0 };

      // Front wall (and porch details on it) fade along with the roof in cutaway mode
      let fadeLastMs = null;
      const fadeFront = () => {
        const target = state.roofCutaway ? 0.22 : 1;
        // Real time since the last call (it runs for every front-wall part, every pass): same pace at any fps
        const now = performance.now(), dt = fadeLastMs === null ? 1 / 60 : Math.min(0.1, (now - fadeLastMs) / 1000);
        fadeLastMs = now;
        frontWallMat.opacity += (target - frontWallMat.opacity) * (1 - Math.exp(-9.75 * dt));
        frontWallMat.depthWrite = frontWallMat.opacity > 0.9;
      };
      front.children.forEach(m => { m.onBeforeRender = fadeFront; });
      frontBand.onBeforeRender = fadeFront;
      // The Blender model (tools/blender/buildings/house.py) takes the walls', windows', chimney's, porch
      // rails' and roof's place once it loads, in the house's own materials, so the roof cutaway, the
      // front-wall fade and the night glow carry on; the doors, deck, rooms and obstacles stay as drawn
      if (typeof buildingModelAttach === 'function') {
        const kids = house.children;
        buildingModelAttach('house', house, { body: house, roof: house }, leaves, {
          only: [...kids.slice(hsWalls, hsWallsEnd), doorFrame, ...roofParts, ...kids.slice(hsChim, hsChimEnd), ...kids.slice(hsPorch, hsPorchEnd)],
          mats: {
            'house:wall': [wallMat, 1.0], 'house:frontWall': [frontWallMat, 1.0], 'house:trim': [trimMat, 0.625],
            'house:lightWood': [lightWood, 0.625], 'house:darkWood': [darkWood, 0.625], 'house:stone': [stoneMat, 0.75],
            'house:glass': [glassMat], 'house:roof': [roofMat], 'house:roofTrim': [roofTrim], 'house:sky': [skyMat], 'house:solar': [solarMat]
          },
          hooks: { 'house:frontWall': fadeFront },
          mergeSkip: () => cutawayRoofMeshes,
          onPart: (part, node) => { if (part === 'roof') { node.traverse(o => { if (o.isMesh) o.castShadow = false; }); cutawayRoofMeshes.push(node); } }
        });
      }

      // --- Stepping-stone path from the porch steps down to the lane by the welding studio
      const pathMat = floorMaterial('flags', { size: null, color: 0xc9bfae });
      const pathPts = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wx(0), 0, wz(d / 2 + porchD + 1.1)), new THREE.Vector3(wx(0.3), 0, wz(d / 2 + porchD + 2.6)),
        new THREE.Vector3(wx(2.0), 0, wz(d / 2 + porchD + 3.6)), new THREE.Vector3(wx(4.2), 0, wz(d / 2 + porchD + 4.1)),
        new THREE.Vector3(-3.6, 0, wz(d / 2 + porchD + 4.4))
      ]);
      const stones = 14;
      for (let i = 0; i <= stones; i++) {
        const p = pathPts.getPoint(i / stones);
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.36 + (i % 3) * 0.04, 0.4, 0.08, 7), pathMat);
        s.position.set(p.x + ((i * 37) % 5 - 2) * 0.04, getAnalyticalGroundHeight(p.x, p.z) + 0.02, p.z);
        s.rotation.y = i * 1.3;
        s.receiveShadow = true;
        scene.add(s);
      }

      // --- Where he can't walk: posts along the walls (with a gap for the door) and the porch rails.
      // Circles must leave at least two path cells (0.75 apart) free through the doorway and steps.
      const walls = [];
      // Posts 0.42 apart (radius 0.32): they overlap, so there is no gap to slip through between them
      // (at 0.84 apart they left 0.2-unit gaps, and once he was seen crossing the front wall at a window)
      for (let x = -w / 2; x <= w / 2 + 0.01; x += 0.42) {
        walls.push([x, -d / 2]);
        if (Math.abs(x) > doorW / 2 + 0.5) walls.push([x, d / 2]);
      }
      for (let z = -d / 2 + 0.45; z < d / 2 - 0.1; z += 0.45) walls.push([-w / 2, z], [w / 2, z]);
      walls.push([chimX, chimZ]);
      [[-half, pz0 + 0.65], [-half, pz1], [half, pz0 + 0.65], [half, pz1], [-gap - 0.6, pz1], [gap + 0.6, pz1]].forEach(p => walls.push(p));
      // (the bookshelf is 1.6 wide and 0.44 deep: three circles along it, so he can stand close enough to take a book)
      const furniture = [[bsX - 0.55, bsZ, 0.25], [bsX, bsZ, 0.25], [bsX + 0.55, bsZ, 0.25], [2.85, -d / 2 + 0.6, 0.5], [3.4, -d / 2 + 0.6, 0.45], [nsX, nsZ, 0.3]];
      // (the porch rail as a line of thin posts too. A round post that a spot lies close behind is left out of the way there, js/scene.js
      // obstacleHoldsTarget, as a tree he walks up to is: for his snow shovel's place all three of that side were, his way led straight through
      // the rail, and he stood before it and gave up, BUG-368. These are thinner than any spot behind the rail is near it)
      const rail = [];
      [-1, 1].forEach(sx => {
        for (let z = pz0 + 0.2; z < pz1; z += 0.25) rail.push([sx * half, z]);
        for (let x = half; x > gap + 0.1; x -= 0.25) rail.push([sx * x, pz1]);
        // (and the upper step's sides, half a unit high: from beside it his way led slanting over them)
        for (const z of [0.05, 0.25, 0.45]) rail.push([sx * 0.95, d / 2 + porchD + z]);
      });
      HOUSE.obstacles = walls.map(([x, z]) => ({ x: wx(x), z: wz(z), r: 0.32 }))
        .concat(furniture.map(([x, z, r]) => ({ x: wx(x), z: wz(z), r })), rail.map(([x, z]) => ({ x: wx(x), z: wz(z), r: -0.2 })));
      // Added once the rest of the scene is built, so the seeded valley trees keep their old spots and ids
      queueMicrotask(() => worldObstacles.push(...HOUSE.obstacles));

      updateHouseLights(true);
      if (typeof perfEvery === 'function') perfEvery(500, () => updateHouseLights(false));
      else setInterval(() => updateHouseLights(false), 500);
    }

// Lamps on after dark: the room light, window glow, lamp shades and the porch lantern ease up and down
function updateHouseLights(instant) {
      if (!houseLights) return;
      // Lamps go on once it's getting dark outside (the real sky in js/realism.js), or at night by the clock
      const night = typeof skyDarkness === 'function' && typeof skyMesh !== 'undefined' && skyMesh ? skyDarkness() > 0.6 : (typeof worldNow === 'function' && worldNow().isNight);
      const L = houseLights;
      const target = night ? 1 : 0;
      L.level = instant ? target : L.level + (target - L.level) * 0.35;
      if (Math.abs(L.level - target) < 0.02) L.level = target;
      // Physically based lights need real-world strengths: a warm room lamp and a porch lantern (js/lighting.js)
      L.roomLight.intensity = KELO_LIGHTING.lamps.houseRoom * L.level * (state.roofCutaway ? 0.68 : 1);
      L.porchLight.intensity = KELO_LIGHTING.lamps.housePorch * L.level;
      L.glassMat.emissiveIntensity = 0.75 * L.level;
      L.shadeMat.emissiveIntensity = 0.05 + 0.9 * L.level;
      L.lanternGlow.emissiveIntensity = 0.1 + 1.4 * L.level;
      L.bulbMat.emissiveIntensity = 0.1 + 1.6 * L.level;
      if (L.emberMat) {
        const nowS = performance.now() * 0.001;
        const flicker = L.level > 0.05 ? (Math.sin(nowS * 5.3) * 0.14 + Math.sin(nowS * 8.7) * 0.08) * L.level : 0;
        L.emberMat.emissiveIntensity = Math.max(0.2, 0.35 + 1.15 * L.level + flicker);
      }
    }

// --- The mirror (LOOK-4) ----------------------------------------------------------------------------------------------
// It shows the room and Kelo as they are: the world drawn again from the eye behind the glass, through the glass's own rectangle and
// no wider. Only while the camera is in front of it, near, and has it in view; otherwise nothing is drawn and it costs nothing.
const HOUSE_MIRROR = { x: -1.375, y: 1.68, w: 0.8, h: 2.4, out: 0.0195, near: 9, far: 40 };   // the glass 0.50 x 1.50 m, its foot 0.30 m over the floor
const HOUSE_MIRROR_LEVELS = { high: { px: 1024, every: 2 }, balanced: { px: 640, every: 3 }, fast: { px: 384, every: 4 } };
const houseMirror = { mesh: null, rt: null, cam: null, n: 0, rest: 0, all: false, draws: 0, at: new THREE.Vector3(), eye: new THREE.Vector3(), m: new THREE.Matrix4(), view: new THREE.Frustum(), ball: new THREE.Sphere() };
function houseMirrorBuild(house, at) {
      const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: null } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = vec2( 1.0 - uv.x, uv.y ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
        fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = vec4( texture2D( map, vUv ).rgb * HOUSE_MIRROR_TINT, 1.0 );\n#ifndef HOUSE_MIRROR_SHOWN\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#endif\n}',
        defines: { HOUSE_MIRROR_TINT: 'vec3( 0.93, 0.95, 0.94 )' } });
      const m = houseMirror.mesh = new THREE.Mesh(new THREE.PlaneGeometry(HOUSE_MIRROR.w, HOUSE_MIRROR.h), mat);
      m.position.set(at.x, at.y, at.z - HOUSE_MIRROR.out - 0.004); m.rotation.y = Math.PI;
      m.name = 'house mirror'; m.visible = false; m.castShadow = m.receiveShadow = false;
      Object.assign(m.userData, { noShadow: true, castLocked: true, keepLook: true });
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      house.add(m);
      return m;
    }
// Is it looked at? (in front of the glass, within HOUSE_MIRROR.near units, and in the picture)
function houseMirrorSeen() {
      const H = houseMirror, m = H.mesh;
      if (!m || !camera || !scene || (typeof laIsAway === 'function' && laIsAway())) return false;
      m.getWorldPosition(H.at);
      if (camera.position.z > H.at.z - 0.05 || camera.position.distanceToSquared(H.at) > HOUSE_MIRROR.near * HOUSE_MIRROR.near) return false;
      camera.updateMatrixWorld();
      H.view.setFromProjectionMatrix(H.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      H.ball.center.copy(H.at); H.ball.radius = Math.hypot(HOUSE_MIRROR.w, HOUSE_MIRROR.h) / 2;
      return H.view.intersectsSphere(H.ball);
    }
function houseMirrorOwn(o) { for (; o; o = o.parent) if (o === houseMirror.mesh.parent) return true; return false; }
// What the glass can show: his house and what is in it, and of the world outside only what lies behind a window it looks out of. A thing
// stands for itself with all its parts (the scene's own children; a group wider than the house goes by its parts); one not measured yet is drawn.
const HOUSE_MIRROR_WINDOWS = [   // house-local [x0, y0, z0, x1, y1, z1] over the floor: the back wall's two, the west one, the east one (the front wall is behind the glass)
  [-3.0, 1.85, -3.05, -1.2, 3.1, -3.05], [2.5, 1.95, -3.05, 3.7, 3.1, -3.05], [-4.1, 0.45, 0.3, -4.1, 3.36, 2.1], [4.1, 0.45, 0.7, 4.1, 3.36, 2.5]];
const houseMirrorKnown = new WeakMap();   // thing -> { box, lights, turn }
const houseMirrorTmp = { room: new THREE.Box3(), size: new THREE.Vector3(), view: new THREE.Frustum(), turn: 0 };
function houseMirrorMeasure(o) {
      let k = houseMirrorKnown.get(o);
      if (!k) houseMirrorKnown.set(o, k = { box: new THREE.Box3(), lights: null, turn: 0 });
      k.box.setFromObject(o); k.lights = null; k.turn = houseMirrorTmp.turn;
      o.traverse(q => { if (q.isLight) (k.lights || (k.lights = [])).push(q); });
      return k;
    }
// The windows it looks out of now: each the planes from the eye through its four edges, and the wall's own plane
function houseMirrorOpenings(eye) {
      const out = [], V = (x, y, z) => new THREE.Vector3(HOUSE.x + x, HOUSE.floorY + y, HOUSE.z + z), m = 0.12;
      for (const [x0, y0, z0, x1, y1, z1] of HOUSE_MIRROR_WINDOWS) {
        const sx = x0 === x1 ? 0 : m, sz = z0 === z1 ? 0 : m, box = new THREE.Box3(V(x0 - sx, y0 - m, z0 - sz), V(x1 + sx, y1 + m, z1 + sz));
        if (!houseMirrorTmp.view.intersectsBox(box)) continue;
        const c = [V(x0 - sx, y0 - m, z0 - sz), V(x1 + sx, y0 - m, z1 + sz), V(x1 + sx, y1 + m, z1 + sz), V(x0 - sx, y1 + m, z0 - sz)], mid = box.getCenter(new THREE.Vector3());
        const planes = c.map((p, i) => new THREE.Plane().setFromCoplanarPoints(eye, p, c[(i + 1) % 4])), wall = new THREE.Plane().setFromCoplanarPoints(c[0], c[1], c[2]);
        planes.forEach(p => { if (p.distanceToPoint(mid) < 0) p.negate(); });
        if (wall.distanceToPoint(eye) > 0) wall.negate();
        wall.constant += 0.3; out.push([...planes, wall]);
      }
      return out;
    }
function houseMirrorThrough(box, openings) {
      return openings.some(planes => planes.every(p => { const n = p.normal; return n.x * (n.x > 0 ? box.max.x : box.min.x) + n.y * (n.y > 0 ? box.max.y : box.min.y) + n.z * (n.z > 0 ? box.max.z : box.min.z) + p.constant >= 0; }));
    }
function houseMirrorThings(c) {
      const T = houseMirrorTmp, own = houseMirror.mesh.parent, out = []; let left = 12;   // (measured anew a few at a time: things move, a whole round takes about a second)
      T.turn++;
      T.view.setFromProjectionMatrix(houseMirror.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
      T.room.min.set(HOUSE.x - HOUSE.w / 2 - 0.5, HOUSE.floorY - 0.6, HOUSE.z - HOUSE.d / 2 - 0.5); T.room.max.set(HOUSE.x + HOUSE.w / 2 + 0.5, HOUSE.floorY + HOUSE.wallH + 1, HOUSE.z + HOUSE.d / 2 + 0.5);
      const openings = houseMirrorOpenings(c.position);
      const lamps = q => { for (let p = q; p && p !== scene; p = p.parent) if (!p.visible) return; out.push(q); };
      const take = o => {
        if (!o.visible) return;
        if (o === own || o === keloGroup || o.isLight || own && o === own.parent) { out.push(o); return; }
        let k = houseMirrorKnown.get(o);
        if (!k || T.turn - k.turn > 30) { if (left > 0) { left--; k = houseMirrorMeasure(o); } else if (!k) { out.push(o); return; } }
        const b = k.box, indoors = !b.isEmpty() && b.intersectsBox(T.room), wide = !b.isEmpty() && Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > 14;
        if (indoors && wide && !o.isMesh && o.children.length) { o.children.forEach(take); return; }
        // (a wide sheet under the house, the ground or a road, shows through a window only)
        if (b.isEmpty() || indoors && (!wide || !o.isMesh || o.isBatchedMesh || o.isInstancedMesh) || houseMirrorThrough(b, openings)) { out.push(o); return; }
        if (k.lights) k.lights.forEach(lamps);   // (its lamps count: another number of lamps would have every material made anew)
      };
      scene.children.forEach(take);
      return out;
    }
// Does the picture stand still? (the eye where it was and he not in it: a new one now and then is enough)
function houseMirrorStill(c) {
      const H = houseMirror, w = H.was || (H.was = new THREE.Vector3(1e9, 0, 0)), still = w.distanceToSquared(c.position) < 1e-6;
      w.copy(c.position);
      if (!still || typeof keloGroup === 'undefined' || !keloGroup) return false;
      H.ball.center.copy(keloGroup.position); H.ball.center.y += 1.5; H.ball.radius = 3;
      return !H.view.setFromProjectionMatrix(H.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)).intersectsSphere(H.ball);
    }
// It hangs on the inside of the front wall: from out in front of the house (12 u off: nearer, its edge shows
// a hair's breadth slantwise through the window), with that wall whole, nobody sees it, and its four parts are not drawn
function houseMirrorBehindWall() {
      const H = houseMirror; if (!H.frame && H.mesh.parent) H.frame = H.mesh.parent.children.find(o => o.userData.buildingModel === 'wall-mirror.glb');
      if (!H.frame || !camera) return;
      H.mesh.getWorldPosition(H.at);
      H.frame.visible = !(camera.position.z > H.at.z + 1 && camera.position.distanceToSquared(H.at) > 144 && houseFrontWall && houseFrontWall.mat.opacity > 0.995);
    }
// The first time: the shapes and pictures of what it is about to show go to the graphics card first, a few a frame, and shaders on their way are taken up (60 shapes
// and all of it in one frame, 80 ms). Till then, half a second at most, the model's own bright glass hangs there, as it does from afar
function houseMirrorAhead(c) {
      const H = houseMirror; if (H.ahead === true) return true;
      if (typeof shaderWarmShapeOf !== 'function' || window.KELO_SHADER_WARM_OFF || !shaderWarmPlaying() || steadyLightsInTheDark()) return true;
      if (!H.ahead) {
        const first = [], S = shaderWarm; H.ahead = { n: 0, first };
        for (const o of houseMirrorThings(c)) o.traverseVisible(q => { if (!q.isMesh) return; if (S.queued.has(q)) first.push(q); shaderWarmShapeOf(q, true); if (Array.isArray(q.material)) q.material.forEach(m => shaderWarmTexturesOf(m)); else shaderWarmTexturesOf(q.material); });
        if (first.length) { const F = new Set(first); S.queue = [...first, ...S.queue.filter(q => !F.has(q))]; }   // (their shaders before all others)
      }
      if (++H.ahead.n < 30 && (H.ahead.n < 3 || shaderWarmShapes.queue.length || shaderWarmPictures.queue.length || H.ahead.first.some(q => shaderWarm.queued.has(q)) || renderer.info.programs.some(p => !shaderWarmLinked.has(p)))) return false;
      return H.ahead = true;
    }
function houseMirrorFrame() {
      const H = houseMirror, m = H.mesh;
      if (!m || typeof renderer === 'undefined' || !renderer) return;
      houseMirrorBehindWall();
      if (!houseMirrorSeen()) { m.visible = false; H.n = 0; return; }   // (from afar: the model's own bright glass)
      const L = HOUSE_MIRROR_LEVELS[typeof graphicsLevel !== 'undefined' && graphicsLevel] || HOUSE_MIRROR_LEVELS.balanced;
      // (without the post chain, on Low, the world's shaders write the finished colour: asked for a linear picture every one in the room was made anew, 43 of them
      // in the frame of his first look. So the glass takes the finished colour there too, isXRRenderTarget is three.js's word for that, and shows it as it is)
      const plain = !(typeof postComposer !== 'undefined' && postComposer);
      if (!H.rt || H.rt.height !== L.px || H.shown !== plain) {
        if (H.rt) H.rt.dispose();
        H.rt = new THREE.WebGLRenderTarget(Math.round(L.px / 3), L.px, { type: THREE.HalfFloatType, samples: L.px > 400 ? 4 : 0 });
        if (plain) { H.rt.isXRRenderTarget = true; H.rt.texture.colorSpace = renderer.outputColorSpace; }
        if (H.shown !== plain) { m.material.defines = { HOUSE_MIRROR_TINT: plain ? 'vec3( 0.968, 0.977, 0.973 )' : 'vec3( 0.93, 0.95, 0.94 )', ...(plain ? { HOUSE_MIRROR_SHOWN: '' } : {}) }; m.material.needsUpdate = true; }
        H.shown = plain; H.ahead = null;
        if (!H.cam) H.cam = new THREE.PerspectiveCamera();
        H.n = 0;
      }
      m.material.uniforms.map.value = H.rt.texture;   // (each time: the follow camera may have put a copy of the material on it)
      m.visible = true;
      if (H.n++ % L.every) return;
      const settled = H.n > 1;
      // the eye behind the glass, looking out through it: the near plane is the glass itself, so the wall behind is never in the way
      const c = H.cam, d = H.at.z - camera.position.z, ex = camera.position.x - H.at.x, ey = camera.position.y - H.at.y, w = HOUSE_MIRROR.w / 2, h = HOUSE_MIRROR.h / 2;
      c.position.set(camera.position.x, camera.position.y, H.at.z + d); c.quaternion.identity();   // (a camera looks along -z, as the glass does)
      c.projectionMatrix.makePerspective(-w - ex, w - ex, h - ey, -h - ey, d, d + HOUSE_MIRROR.far, c.coordinateSystem);
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      c.updateMatrixWorld(true);
      if (!houseMirrorAhead(c)) { m.visible = false; H.n = 0; return; }
      if (houseMirrorStill(c) && settled && ++H.rest % 8) return; else H.rest = 0;
      const prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, info = renderer.info.autoReset, head = typeof keloHead !== 'undefined' && keloHead, shown = head && head.visible;
      m.visible = false; if (head) head.visible = true;   // (through his own eyes his head is not drawn; in the mirror it is)
      // (nor does the mirror know what the follow camera has faded out of its own way, or the roof taken off for the view)
      const faded = typeof fcamFades !== 'undefined' ? [...fcamFades].filter(([o, f]) => o.material === f.copy) : [], roofs = (typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes : []).filter(o => !o.visible && houseMirrorOwn(o));
      faded.forEach(([o, f]) => { o.material = f.own; }); roofs.forEach(o => { o.visible = true; });
      // (no shadows of its own, and everything where the last frame had it, he where he is now)
      const due = renderer.shadowMap.needsUpdate, all = scene.children, moves = scene.matrixWorldAutoUpdate;
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false; renderer.info.autoReset = false;
      if (typeof keloGroup !== 'undefined' && keloGroup) keloGroup.updateMatrixWorld();
      renderer.setRenderTarget(H.rt);
      try { scene.children = H.all ? all : houseMirrorThings(c); scene.matrixWorldAutoUpdate = false; renderer.render(scene, c); }
      finally { scene.children = all; scene.matrixWorldAutoUpdate = moves; }
      renderer.setRenderTarget(prev);
      renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = due; renderer.info.autoReset = info;
      if (head) head.visible = shown;
      faded.forEach(([o, f]) => { o.material = f.copy; }); roofs.forEach(o => { o.visible = false; });
      m.visible = true; H.draws++;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(houseMirrorFrame);
