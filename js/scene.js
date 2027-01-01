// Kelo-bot-1 — js/scene.js
// Loaded after kelo-body.js. Uses state & TOWN_LOCATIONS from js/agent.js to render the 3D Kelowna world,
// continuous mountain/valley altitude raycasting, 3D mining/welding tools, and Bird's-Eye flight.

let scene, camera, renderer, controls, clock;
let hemiLight, sunLight, forgeArcLight;
let terrainSwapGroup, keloGroup, keloHead, keloLeftEye, keloRightEye, keloLeftArm, keloRightArm, keloLeftLeg, keloRightLeg;
let keloDrillToolGroup, keloDrillBitMesh, keloWeldTorchGroup, keloWeldTipGlow;
let weldingSparks, miningDebrisParticles, emergentCreationsGroup;
let sailboatGroup, ogopogoGroup, birdFlockGroup;
let cutawayRoofMeshes = [], gardenCropGroups = [], pennantFlags = [];
let poiDomElements = {};
// Solid things Kelo-1 should walk around: { x, z, r } circles on the ground
let worldObstacles = [];
// The valley's deciduous trees, by id, so Kelo-1 can chop them (js/landscape.js)
const valleyTrees = [];
let terrainGroundMesh = null;
// Cursor position over the 3D view, used to reveal names on hover
const hoverPointer = { x: 0, y: 0, active: false, touchUntil: 0 };
const downRaycaster = new THREE.Raycaster();
// A ray that comes from no camera goes past the pictures that turn to one (a puff of steam or smoke): three.js threw there, and he left the paving in
// winter as he looked for a place for his snowshoes on the steaming truck
function raysPassSprites(T) {
      const P = T.Sprite && T.Sprite.prototype, hit = P && P.raycast; if (typeof hit !== 'function' || hit.keloSafe) return;
      P.raycast = function (ray, hits) { if (ray.camera) hit.call(this, ray, hits); };
      P.raycast.keloSafe = true;
    }
raysPassSprites(THREE);

// The ground's height at (x, z): the natural valley, foothills, mountains and lake bed of the 2026 map
// (siteNaturalHeight, js/siteterrain.js, laid out by SITE in js/sitedata.js) with everything made of it
// on top (groundAboveNatural: the runway field, the Workshop's pad, his digs, hills, piles and new land)
function getAnalyticalGroundHeight(x, z) {
      return groundAboveNatural(x, z, typeof workshopLevelAt === 'function' && workshopLevelAt(x, z) ? 0 : siteNaturalHeight(x, z));
    }

// What is made of the natural ground: the runway field and the Workshop's levelled land, holes,
// hills, piles and new land
function groundAboveNatural(x, z, natural) {
      // The runway field (RUNWAY_FIELD, js/agent.js) lies level, the hills blending down to it
      if (z < RUNWAY_FIELD.maxZ + RUNWAY_FIELD.blend) natural = runwayFieldLandAt(x, z, natural);
      // The Workshop stands on levelled ground (js/workshopbuilding.js)
      const base = typeof workshopPadAt === 'function' ? workshopPadAt(x, z, natural) : natural;
      // Holes Kelo-1 has dug (js/mining.js) and the Disposal Pit (js/disposal.js) lower the ground;
      // hills he has raised (js/landscape.js) lift it
      // A road he has graded (js/grading.js): cut and filled to grade from the natural ground, with its windrow
      const ground = base + (typeof gradeRaiseAt === 'function' ? gradeRaiseAt(x, z, base) : 0) - groundDugAt(x, z) + (typeof landscapeRaiseAt === 'function' ? landscapeRaiseAt(x, z) : 0)
        + (typeof dirtPileRaiseAt === 'function' ? dirtPileRaiseAt(x, z) : 0);
      // Dirt he has dumped into the lake builds up on the bed below it, and new land meets the old shore (js/landfill.js)
      return typeof landFillRaiseAt === 'function' && z > 4 ? ground + landFillRaiseAt(x, z, ground) : ground;
    }

// The runway field's ground: a plain, gently rolling grass field at RUNWAY_FIELD.y (the swell fades
// out toward the Workshop's apron so the two meet flush); round it the hills blend back in
function runwayFieldLandAt(x, z, base) {
      const f = RUNWAY_FIELD;
      const dx = Math.max(0, f.minX - x, x - f.maxX), dz = Math.max(0, f.minZ - z, z - f.maxZ);
      const swell = 0.22 * Math.sin(x * 0.021 + 0.7) * Math.cos(z * 0.013) * Math.min(1, Math.max(0, (f.maxZ - z) / 40));
      if (!dx && !dz) return f.y + swell;
      const out = Math.hypot(dx, dz);
      if (out >= f.blend) return base;
      const t = out / f.blend, k = t * t * (3 - 2 * t);
      return f.y + swell + (base - f.y - swell) * k;
    }

function groundDugAt(x, z) {
      return (typeof digDepressionAt === 'function' ? digDepressionAt(x, z) : 0)
        + (typeof pitDepressionAt === 'function' ? pitDepressionAt(x, z) : 0);
    }

// Height of the drawn ground mesh at (x, z), read straight from its grid (the same two triangles
// per cell that a raycast would hit), or null off the mesh. Raycasting all ~70k triangles cost
// several milliseconds a call; this is a handful of array reads.
let terrainGrid = null;
function terrainMeshHeightAt(x, z) {
      const mesh = terrainGroundMesh;
      if (!mesh) return null;
      const geo = mesh.geometry, a = geo.attributes.position.array;
      if (!terrainGrid || terrainGrid.geo !== geo) {
        const cols = geo.parameters.widthSegments + 1, rows = geo.parameters.heightSegments + 1;
        // Cell size from the whole span: one float32 cell's difference drifts across 250 cells
        terrainGrid = { geo, cols, rows, x0: a[0], z0: a[2], dx: (a[(cols - 1) * 3] - a[0]) / (cols - 1), dz: (a[(rows - 1) * cols * 3 + 2] - a[2]) / (rows - 1) };
      }
      const g = terrainGrid;
      const fx = (x - mesh.position.x - g.x0) / g.dx, fz = (z - mesh.position.z - g.z0) / g.dz;
      if (!(fx >= 0 && fz >= 0 && fx <= g.cols - 1 && fz <= g.rows - 1)) return null;
      const ix = Math.min(g.cols - 2, Math.floor(fx)), iz = Math.min(g.rows - 2, Math.floor(fz));
      const u = fx - ix, v = fz - iz;
      // PlaneGeometry splits each cell along the a(ix,iz)..c(ix+1,iz+1) square's b-d diagonal
      const ya = a[(ix + g.cols * iz) * 3 + 1], yb = a[(ix + g.cols * (iz + 1)) * 3 + 1];
      const yc = a[(ix + 1 + g.cols * (iz + 1)) * 3 + 1], yd = a[(ix + 1 + g.cols * iz) * 3 + 1];
      const y = u + v <= 1 ? ya + (yd - ya) * u + (yb - ya) * v : yc + (yb - yc) * (1 - u) + (yd - yc) * (1 - v);
      return y + mesh.position.y;
    }

const groundRayFrom = new THREE.Vector3(), groundRayDown = new THREE.Vector3(0, -1, 0);
function getIslandGroundHeight(x, z, fromY) {
      let y = getAnalyticalGroundHeight(x, z);
      // Stand on whatever is drawn if it is higher: the ground mesh (a dig not yet re-shaped)...
      const meshY = terrainMeshHeightAt(x, z);
      if (meshY !== null && meshY > y) y = meshY;
      // ...or the road bridge over the railway and its ramps (LA expansion only, js/railbridge.js); under its
      // open spans only what comes from its road level stands on it (fromY: the height a thing comes from)
      if (typeof railBridgeSurfaceAt === 'function') { const b = railBridgeSurfaceAt(x, z, fromY); if (b !== null && b > y) y = b; }
      // ...or the few other things lying on the ground (the house's floor boards, js/house.js)
      if (terrainSwapGroup && terrainSwapGroup.children.length > 1) {
        downRaycaster.set(groundRayFrom.set(x, 65, z), groundRayDown);
        for (const c of terrainSwapGroup.children) {
          if (c === terrainGroundMesh) continue;
          const hit = downRaycaster.intersectObject(c, true)[0];
          if (hit && hit.point.y > y) y = hit.point.y;
        }
      }
      return y;
    }

// The top of the valley's ground tiles (siteValleyTiles, at the level each shows) at (x, z), or null off
// them: they overlap the main ground mesh, and where one is drawn higher (up to 2 cm, measured) it is the
// surface seen. Read from the tile's own grid, the same two triangles per cell it is drawn with.
function siteTileHeightAt(x, z) {
      let top = null;
      for (const t of siteValleyTiles) {
        if (x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1) continue;
        const m = t.levels[t.shown];
        const G = m && m.visible && m.geometry.userData.siteGrid;
        if (!G) continue;
        const a = m.geometry.attributes.position.array, W = G.W, H = G.H;
        let q = Math.max(0, Math.min(W - 2, Math.floor((x - G.x0) / G.step))), r = Math.max(0, Math.min(H - 2, Math.floor((z - G.z0) / G.step)));
        if (G.xs) { q = W - 2; while (q > 0 && G.xs[q] > x) q--; r = H - 2; while (r > 0 && G.zs[r] > z) r--; }   // (with closer lines where earth was moved: js/groundfine.js)
        // (a line moved onto the home ground's edge, siteTileLines: the cell beside it)
        if (q > 0 && x < a[q * 3]) q--; else if (q < W - 2 && x > a[(q + 1) * 3]) q++;
        if (r > 0 && z < a[r * W * 3 + 2]) r--; else if (r < H - 2 && z > a[(r + 1) * W * 3 + 2]) r++;
        const i00 = r * W + q, i01 = i00 + 1, i10 = i00 + W, i11 = i10 + 1;
        const xa = a[i00 * 3], xb = a[i01 * 3], za = a[i00 * 3 + 2], zb = a[i10 * 3 + 2];
        const u = Math.max(0, Math.min(1, (x - xa) / (xb - xa))), v = Math.max(0, Math.min(1, (z - za) / (zb - za)));
        const y00 = a[i00 * 3 + 1], y01 = a[i01 * 3 + 1], y10 = a[i10 * 3 + 1], y11 = a[i11 * 3 + 1];
        // (cells split along the (q, r+1)-(q+1, r) diagonal, as drawn)
        const y = u + v <= 1 ? y00 + (y01 - y00) * u + (y10 - y00) * v : y11 + (y10 - y11) * (1 - u) + (y01 - y11) * (1 - v);
        if (top === null || y > top) top = y;
      }
      return top;
    }

// What Kelo stands on outdoors: the ground, the ground tiles drawn over it, lake ice that holds him
// (js/weather.js) and the drawn road and path surfaces (js/roads.js roadSurfaceTopAt; before, his soles
// sank on average 3.7 cm into every road and path, 13 cm into a curb). His root and each foot
// (js/kelo-ik.js) use it.
function keloFloorAt(x, z) {
      let y = getIslandGroundHeight(x, z);
      const tile = siteTileHeightAt(x, z);
      if (tile !== null && tile > y) y = tile;
      if (typeof iceFloorAt === 'function') y = Math.max(y, iceFloorAt({ x, z }));
      const road = typeof roadSurfaceTopAt === 'function' ? roadSurfaceTopAt(x, z) : null;
      const dock = typeof dockDeckTopAt === 'function' ? dockDeckTopAt(x, z) : null;
      if (dock !== null && dock > y) y = dock;
      const side = typeof boatClimbFloorAt === 'function' ? boatClimbFloorAt(x, z) : null;   // (over a boat's side: from its bottom boards to the dock, js/vehicles.js)
      if (side !== null && side > y) y = side;
      const hall = typeof hallFloorAt === 'function' ? hallFloorAt(x, z) : null;
      if (hall !== null && hall > y) y = hall;
      const scale = typeof quarryFloorAt === 'function' ? quarryFloorAt(x, z) : null;   // (the quarry's weighbridge, js/quarry.js)
      if (scale !== null && scale > y) y = scale;
      const porch = typeof farmPorchFloorAt === 'function' ? farmPorchFloorAt(x, z) : null;   // (the farmhouse's porch and its step, js/farmmodels.js)
      if (porch !== null && porch > y) y = porch;
      const barn = typeof farmBarnFloorAt === 'function' ? farmBarnFloorAt(x, z) : null;   // (the big barn's slab and stall beds, js/farminside.js)
      if (barn !== null && barn > y) y = barn;
      const line = typeof railFloorAt === 'function' ? railFloorAt(x, z) : null;   // (the railway's bank, js/railway.js)
      if (line !== null && line > y) y = line;
      // (the drawn ground stays under a road, js/roads.js; a hair of the bare ground between the road's own corners is not
      // stood on, but a heap on the road, or the bridge over it, is)
      return road !== null && road > y - 0.05 ? road : y;
    }
// The floor inside the north yard's halls and the north building with its bay (js/workshopnorth.js wnShed: its top 0.12
// over the pad), or null: on an ordinary walk he stood on the ground under it, 8 cm down in the floor (BUG-209)
let hallFloorList = null;
function hallFloorAt(x, z) {
      if (typeof NORTH_BUILDING === 'undefined') return null;   // (no north yard loaded: js/workshopnorth.js)
      if (!hallFloorList) {
        const N = NORTH_BUILDING, Y = N.bay, r = b => [b.x - b.w / 2 + 0.1, b.x + b.w / 2 - 0.1, b.z - b.d / 2 + 0.1, b.z + b.d / 2 - 0.1];
        hallFloorList = [...(typeof WORKSHOP_HANGAR !== 'undefined' ? [r(WORKSHOP_HANGAR)] : []), r(NORTH_HANGAR), r(GARAGE_HALL), r(N), [N.x + Y.x0 + 0.1, N.x + Y.x1 - 0.1, N.z + Y.z0 + 0.1, N.z + Y.z1 + 0.1]];
      }
      for (const b of hallFloorList) if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) return WORKSHOP_PAD_Y + 0.12;
      return null;
    }

function initDiorama3D() {
      const container = document.getElementById('dioramaViewport');
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;

      scene = new THREE.Scene();
      scene.background = new THREE.Color(AMBIANCE_PRESETS[0].bg);
      scene.fog = new THREE.FogExp2(AMBIANCE_PRESETS[0].fog, AMBIANCE_PRESETS[0].fogDensity);

      camera = new THREE.PerspectiveCamera(45, w / h, 0.25, 2400);   // (far 2,400: the 2026 valley and its runway gap) // (near 0.25: the camera never comes closer than 4 units, and 2.5x the depth precision of 0.1 keeps close trims from flickering)
      camera.position.set(0, 18, 24);

      // (powerPreference: asks for the fast graphics card on a computer with two; desktop/main.js asks Windows too)
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      // In a built game, don't make the driver stop and report on every new shader (that waits for it to finish).
      // The separate source files, or window.KELO_DEBUG, keep the reports.
      if (!window.KELO_DEBUG && !document.querySelector('script[src*="js/scene.js"]')) renderer.debug.checkShaderErrors = false;
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap; // soft with shadow.radius (PCFSoftShadowMap left in r186)
      // Real colours, filmic tone mapping, physical light and the Graphics level (js/realism.js)
      if (typeof setupRealisticRenderer === 'function') setupRealisticRenderer();
      container.appendChild(renderer.domElement);
      fadeInWorldWhenReady(renderer.domElement);

      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.minDistance = 4;
      controls.maxDistance = 160;

      clock = keloMakeClock();
      if (typeof signsRestTick === 'function') { if (typeof perfEvery === 'function') perfEvery(1000, signsRestTick); else setInterval(signsRestTick, 1000); }   // (signs hang on what is there: js/signs.js)

      hemiLight = new THREE.HemisphereLight(AMBIANCE_PRESETS[0].hemiSky, AMBIANCE_PRESETS[0].hemiGround, 0.8);
      scene.add(hemiLight);

      sunLight = new THREE.DirectionalLight(AMBIANCE_PRESETS[0].sunColor, AMBIANCE_PRESETS[0].sunInt);
      sunLight.position.set(28, 46, 24);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.left = -62;
      sunLight.shadow.camera.right = 62;
      sunLight.shadow.camera.top = 62;
      sunLight.shadow.camera.bottom = -62;
      sunLight.shadow.bias = -0.0006;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      // The welding arc: blue-white, right above the table
      forgeArcLight = new THREE.PointLight(0xa8d4ff, 0, 9, KELO_LIGHTING.lamps.forgeArc.decay);
      forgeArcLight.position.set(-1.2, 1.35, -8.0);
      scene.add(forgeArcLight);

      buildAlpineTerrainAndMountains3D();
      buildHomesteadAndBuildings3D();
      if (typeof renderPostOfficeParcels3D === 'function') renderPostOfficeParcels3D();
      if (typeof buildStorehouse3D === 'function') buildStorehouse3D();
      if (typeof buildMuseum3D === 'function') buildMuseum3D();
      // Scenery goes last so trees and rocks keep clear of every building
      buildValleyScenery3D();
      buildKelo1Character3D();
      initEmergentCreationsLayer3D();
      createPOILabelsDOM();
      if (typeof finishRealisticWorld === 'function') finishRealisticWorld();

      // Click anywhere on the 3D terrain or mountains to send Kelo-1 exploring!
      // Track the cursor for hover-only name labels (touch: a tap shows names for a few seconds)
      const hoverRaycaster = new THREE.Raycaster();
      const hoverNdc = new THREE.Vector2();
      const clickRaycaster = new THREE.Raycaster();
      const clickNdc = new THREE.Vector2();
      let hoverLastRayAt = 0, hoverLastX = NaN, hoverLastY = NaN;
      const updateHover = (e, isTouch) => {
        const rect = renderer.domElement.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        hoverPointer.x = x;
        hoverPointer.y = y;
        hoverPointer.active = true;
        hoverPointer.touchUntil = isTouch ? Date.now() + 3500 : 0;
        if (typeof setHoveredParcelLabel === 'function' || typeof setHoveredStoreLabel === 'function') {
          const now = performance.now();
          if (!isTouch && (now - hoverLastRayAt < 65 || (Math.abs(x - hoverLastX) < 3 && Math.abs(y - hoverLastY) < 3))) return;
          hoverLastRayAt = now;
          hoverLastX = x;
          hoverLastY = y;
          hoverNdc.set((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1);
          hoverRaycaster.setFromCamera(hoverNdc, camera);
          if (typeof setHoveredParcelLabel === 'function') setHoveredParcelLabel(hoverRaycaster);
          if (typeof setHoveredStoreLabel === 'function') setHoveredStoreLabel(hoverRaycaster);
        }
      };
      renderer.domElement.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') updateHover(e, false); });
      renderer.domElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hoverPointer.active = false; hoverLastX = NaN; hoverLastY = NaN; } });

      let pointerDownPos = { x: 0, y: 0 };
      renderer.domElement.addEventListener('pointerdown', (e) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
        if (e.pointerType !== 'mouse') updateHover(e, true);
      });
      renderer.domElement.addEventListener('pointerup', (e) => {
        if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > (e.pointerType === 'touch' ? 12 : 6)) return;
        // Not the end of a drag, pinch or right-click (js/explore.js)
        if (typeof exploreSwallowClick === 'function' && exploreSwallowClick(e)) return;
        const rect = renderer.domElement.getBoundingClientRect();
        clickNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = clickRaycaster;
        raycaster.setFromCamera(clickNdc, camera);

        // Inside the Workshop as a visitor a click picks a machine; outside, a click on it offers a visit (js/shopvisit.js)
        if (typeof shopVisitClick === 'function' && shopVisitClick(raycaster, e)) return;
        // Clicking the Storehouse or the Museum opens a look at everything inside (js/viewer.js)
        // (a film's poster on the Museum's wall: that film)
        const film = typeof museumFilmAt === 'function' ? museumFilmAt(raycaster) : null;
        if (film) { museumPlayFilm(film); return; }
        const building = typeof buildingAtClick === 'function' ? buildingAtClick(raycaster) : null;
        if (building) {
          openBuildingViewer(building);
          return;
        }
        if (keloGroup) {
          const hitBot = raycaster.intersectObjects(keloGroup.children, true);
          if (hitBot.length > 0) {
            petKelo1Interaction();
            return;
          }
        }
        if (terrainSwapGroup) {
          const hits = raycaster.intersectObjects(terrainSwapGroup.children, true);
          if (hits.length > 0) {
            const pt = hits[0].point;
            const rx = Math.round(pt.x * 10) / 10;
            const rz = Math.round(pt.z * 10) / 10;
            if (rz > siteShoreZ(rx) + 4.5) {
              splashOgopogo();
              return;
            }
            // A click on the ground offers Fly here / Send Kelo-1 here / What's this? (js/explore.js)
            if (typeof showExploreSpotMenu === 'function') return showExploreSpotMenu(e, pt);
            dropLookBeacon(pt.x, pt.z);
          }
        }
      });

      window.addEventListener('resize', () => {
        if (!container) return;
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
        if (typeof resizePostProcessing === 'function') resizePostProcessing();
      });

      // The world's shaders are prepared before the first picture (js/shaderwarm.js shaderWarmHold): the game runs, the
      // canvas is still hidden, and nothing is drawn until they are ready, 6 s at most (10 while the driver is still at them). In the background where the
      // GPU driver can (KHR_parallel_shader_compile), else in slices.
      keloShaderWarmup.t0 = performance.now();
      keloShaderWarmup.parallel = Boolean(renderer.extensions && renderer.extensions.has('KHR_parallel_shader_compile'));
      if (typeof shaderWarmHold === 'function') shaderWarmHold();
      else keloShaderWarmup.frame = renderer.info.render.frame;
      animateDiorama();
    }
const keloShaderWarmup = { t0: 0, ms: null, parallel: null, frame: null };

// The 3D view fades in once its first frames are drawn and the ground textures are in (at most a
// few seconds), instead of popping in half-built over the dark page
function fadeInWorldWhenReady(canvas) {
      canvas.style.opacity = '0';
      canvas.style.transition = 'opacity 0.9s ease-out';
      const start = performance.now();
      let last = start, smooth = 0, drawnAt = 0;
      const check = () => {
        // (counted from the first picture of the world: the sky's reflections are drawn before it)
        const now = performance.now(), frames = renderer && renderer.info && keloShaderWarmup.frame !== null ? renderer.info.render.frame - keloShaderWarmup.frame : 0;
        const tex = typeof TERRAIN_TEXTURES === 'undefined' || Object.values(TERRAIN_TEXTURES).every(x => !x || pictureIsHere(x));
        // (and not while the first pictures still hold the page up: three frames in a row at an even pace, or 2 s of
        // drawing on a computer that is never that quick)
        smooth = drawnAt && now - last < 80 ? smooth + 1 : 0; last = now;
        if (frames >= 3 && !drawnAt) drawnAt = now;
        // (6 s at most without its textures, but never before it has been drawn at an even pace: the shaders may hold the first
        // picture back for 6 s too, and it then fell just after the showing, 0.8 s in one frame. 12 s whatever happens)
        const even = frames >= 3 && (smooth >= 3 || now - drawnAt > 2000);
        if ((even && (tex || now - start > 6000)) || now - start > 12000) canvas.style.opacity = '1';
        else requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    }

function buildAlpineTerrainAndMountains3D() {
      terrainSwapGroup = new THREE.Group();
      scene.add(terrainSwapGroup);

      // Continuous Vertex-Displaced Valley + Alpine Mountain Mesh so Kelo-1 can walk seamlessly up the peaks!
      // Fine enough for dig holes to look round (about 0.6 units a cell); the island runs further east than west
      const islandW = ISLAND_MAX_X - ISLAND_MIN_X;
      const groundGeo = new THREE.PlaneGeometry(islandW, ISLAND_HALF_Z * 2, Math.round(islandW / 0.598), 160);
      groundGeo.rotateX(-Math.PI / 2);
      groundGeo.translate((ISLAND_MIN_X + ISLAND_MAX_X) / 2, 0, 0);
      const pos = groundGeo.attributes.position;
      const colors = [];

      for (let i = 0; i < pos.count; i++) pos.setY(i, getAnalyticalGroundHeight(pos.getX(i), pos.getZ(i)));
      if (typeof roadsCutGround === 'function') roadsCutGround(pos.array, groundGeo.parameters.widthSegments + 1, groundGeo.parameters.heightSegments + 1);   // (the ground stays under the roads: js/roads.js)
      groundGeo.computeVertexNormals();
      const nrm = groundGeo.attributes.normal;
      const rockA = new THREE.Color(), rockB = new THREE.Color(0x5e5b55), snowC = new THREE.Color(0xeef1f5);
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = pos.getY(i);

        // Natural colours by altitude, with gentle variation so the ground doesn't look flat
        // (js/realism.js reads these colours to pick the grass, rock, sand, dirt or snow texture)
        const c = new THREE.Color();
        const wobble = Math.sin(vx * 0.9) * Math.cos(vz * 0.7) * 0.5 + Math.sin(vx * 0.23 + vz * 0.31) * 0.5;
        const dry = Math.max(0, Math.sin(vx * 0.13 - vz * 0.21) * Math.cos(vz * 0.09 + vx * 0.05));
        if (vy > 2.6) {
          // Rocky ridge; snow only settles on the gentler high ground, never on the cliff faces
          rockA.setHex(0x7a766d).lerp(rockB, Math.max(0, wobble));
          c.copy(rockA);
          // Sheer faces a shade darker than the ledges, so the cliffs have some depth
          c.lerp(rockB, (1 - snowHoldsOn(nrm.getY(i) + 0.12)) * 0.45);
          if (vy > 8.5) c.lerp(snowC, snowHoldsOn(nrm.getY(i)) * Math.min(1, (vy - 8.5) / 0.6 + 0.4));
        }
        else if (vz > siteShoreZ(vx) + 0.7) c.setHex(0xc8b48c); // Sandy beach
        else c.setHex(0x5d7d33).lerp(new THREE.Color(0x46662a), Math.max(0, wobble)).lerp(new THREE.Color(0x87884a), dry * 0.55); // Meadow grass, drier in patches
        // Grass thins into bare ground and scree where the slope starts to climb
        if (vy > 1.6 && vy <= 2.6) c.lerp(new THREE.Color(0x76705f), (vy - 1.6) / 1.0 * 0.7);
        const beach = vy < 1 ? siteNewBeach(vx, vz, -3.4, -1.0) : 0;   // (the new land's beach, js/siteterrain.js)
        if (beach > 0) c.lerp(siteBeachSand, beach);
        // His roads and paths (js/roads.js) are worn into the ground
        if (vy < 2.6 && vz < SITE.southShore.maxZ) keloRoadColour(c, vx, vz);
        colors.push(c.r, c.g, c.b);
      }
      groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

      const groundMesh = terrainGroundMesh = new THREE.Mesh(
        groundGeo,
        typeof makeRealisticTerrainMaterial === 'function' ? makeRealisticTerrainMaterial() : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
      );
      groundMesh.receiveShadow = true;
      terrainSwapGroup.add(groundMesh);
      buildOuterLands3D();

      // Conifer Forest (Douglas Firs around the foothills)
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 });
      const needleMat = new THREE.MeshStandardMaterial({ color: 0x1f9a4b, roughness: 0.75 });
      needleMat.userData.seasonal = 'needle'; // js/seasons.js frosts it in winter
      for (let i = 0; i < 38; i++) {
        const tx = (Math.random() - 0.5) * 68;
        const tz = -11 - Math.random() * 24;
        if (Math.hypot(tx - SITE.goldVein.x, tz - SITE.goldVein.z) < 4.0) continue; // Keep gold vein clear
        if (typeof DISPOSAL_PIT !== 'undefined' && Math.hypot(tx - DISPOSAL_PIT.x, tz - DISPOSAL_PIT.z) < DISPOSAL_PIT.r + 1.5) continue; // Keep the pit clear
        // Not on a near-vertical face (the cliffs and the Workshop's cut behind town) and not on the
        // Workshop's or hangar's levelled land and its cut slopes, where a tree would hang in the air
        if (groundTooSteep(tx, tz, 1.2) || (typeof inWorkshopSite === 'function' && inWorkshopSite(tx, tz, 3))) continue;
        // (only on the mountain itself, not on the valley floor behind the town where the north row stands)
        if (tz > valleyFootZ(tx) - 1.5 || inTown(tx, tz)) continue;
        const ty = groundUnderTrunk(tx, tz);
        if (ty > 9.5) continue;
        let tree;
        if (typeof buildNaturalFir === 'function') {
          tree = buildNaturalFir(Math.random, 3.6 + Math.random() * 2.2); // js/realism.js
        } else {
          tree = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.2, 6), trunkMat);
          trunk.position.y = 0.6;
          const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 7), needleMat);
          cone1.position.y = 1.8;
          const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.0, 7), needleMat);
          cone2.position.y = 2.9;
          tree.add(trunk, cone1, cone2);
        }
        tree.position.set(tx, ty, tz);
        scene.add(tree);
        worldObstacles.push({ x: tx, z: tz, r: 0.6 });
      }

      buildSkyAndClouds3D();

      // Sailboat & Ogopogo on Okanagan Lake
      sailboatGroup = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.7), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.9, 3), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
      sail.position.y = 1.1;
      sailboatGroup.add(hull, sail);
      sailboatGroup.position.set(-8, -0.15, 15.5);
      scene.add(sailboatGroup);

      ogopogoGroup = buildSeaDragon3D();
      ogopogoGroup.position.set(6, -0.2, 31);   // (off the end of the ferry pier, and as far from the dock's berths as before the shore moved out: at 27 he swam
      // right before them, and each boat crept past him for two minutes, BUG-348; js/vehicles.js BOAT_OGOPOGO is his water)
      scene.add(ogopogoGroup);

      // Soaring Alpine Bird Flock
      birdFlockGroup = new THREE.Group();
      birdFlockGroup.position.set(-20, 18, -30);
      const wingMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
      for (let b = 0; b < 7; b++) {
        const bird = new THREE.Group();
        const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.16), wingMat);
        lw.position.x = -0.22;
        const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.16), wingMat);
        rw.position.x = 0.22;
        bird.add(lw, rw);
        bird.position.set((b - 3) * 1.4, (b % 2) * 0.6, (b % 3) * 0.9);
        bird.userData = { leftWing: lw, rightWing: rw, speed: 5 + b * 0.4, phase: b };
        birdFlockGroup.add(bird);
      }
      scene.add(birdFlockGroup);
    }

function buildHomesteadAndBuildings3D() {
      // 1. Kelo-1's house, with his bed and couch inside (js/house.js)
      if (typeof buildKeloHouse3D === 'function') buildKeloHouse3D();

      // 2. Outdoor TIG Welding Forge + Spark & Mining Debris Particle Systems
      // A real small fab shop around the welding table (js/weldstudio.js); the old open-air bench otherwise
      if (typeof buildWeldingStudio3D === 'function') buildWeldingStudio3D();
      else {
        const forgeGroup = new THREE.Group();
        const fy = getAnalyticalGroundHeight(MAP_LAYOUT.weld.x, MAP_LAYOUT.weld.z);
        forgeGroup.position.set(MAP_LAYOUT.weld.x, fy, MAP_LAYOUT.weld.z);
        const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.4), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
        bench.position.y = 0.45;
        const argonTank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.6, 12), new THREE.MeshStandardMaterial({ color: 0x0d9488, metalness: 0.6 }));
        argonTank.position.set(1.4, 0.8, 0);
        const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.3), new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.3 }));
        anvil.position.set(-0.6, 1.08, 0);
        const forgeSign = makeSignMesh('WELDING STUDIO', { bg: '#0f172a', fg: '#38bdf8', width: 2.2, height: 0.4 });
        forgeSign.position.set(0, 1.9, -0.75);
        const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), new THREE.MeshStandardMaterial({ color: 0x475569 }));
        signPost.position.set(0, 1.0, -0.8);
        forgeGroup.add(bench, argonTank, anvil, signPost, forgeSign);
        scene.add(forgeGroup);
        worldObstacles.push({ x: MAP_LAYOUT.weld.x, z: MAP_LAYOUT.weld.z, r: 1.5 });
      }

      // Welding Sparks Particle System
      const sparkGeo = new THREE.BufferGeometry();
      const sparkCount = 45;
      const sparkPos = new Float32Array(sparkCount * 3);
      const sparkVels = [];
      for (let i = 0; i < sparkCount; i++) {
        sparkPos[i * 3] = -1.2;
        sparkPos[i * 3 + 1] = 1.3;
        sparkPos[i * 3 + 2] = -8.2;
        sparkVels.push({
          vx: (Math.random() - 0.5) * 0.16,
          vy: 0.08 + Math.random() * 0.14,
          vz: (Math.random() - 0.5) * 0.16,
          life: Math.random()
        });
      }
      sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
      // Hot orange-white sparks that glow on their own
      weldingSparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xffc070, size: 0.07, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      weldingSparks.frustumCulled = false;   // (they go where he works, long after a ball was taken; only shown while he does)
      weldingSparks.userData.vels = sparkVels;
      weldingSparks.visible = false;
      scene.add(weldingSparks);

      // Flying Rock & Gold Ore Debris Particle System when Drilling/Mining
      const debrisGeo = new THREE.BufferGeometry();
      const debrisCount = 36;
      const debrisPos = new Float32Array(debrisCount * 3);
      const debrisVels = [];
      for (let i = 0; i < debrisCount; i++) {
        debrisPos[i * 3] = 0;
        debrisPos[i * 3 + 1] = 0;
        debrisPos[i * 3 + 2] = 0;
        debrisVels.push({
          vx: (Math.random() - 0.5) * 0.22,
          vy: 0.12 + Math.random() * 0.18,
          vz: (Math.random() - 0.5) * 0.22,
          life: Math.random()
        });
      }
      debrisGeo.setAttribute('position', new THREE.BufferAttribute(debrisPos, 3));
      miningDebrisParticles = new THREE.Points(debrisGeo, new THREE.PointsMaterial({ color: 0xfacc15, size: 0.24 }));
      miningDebrisParticles.frustumCulled = false;
      miningDebrisParticles.userData.vels = debrisVels;
      miningDebrisParticles.visible = false;
      scene.add(miningDebrisParticles);

      // 3. 4 Raised Bio-Garden Planters, each growing a crop you can tell apart at a glance
      gardenCropGroups = [];
      const cropBuilders = [buildPeachTree3D, buildTomatoVines3D, buildCarrotRow3D, buildBlueberryBushes3D];
      const cropLabels = ['PEACHES', 'TOMATOES', 'CARROTS', 'BLUEBERRIES'];
      const planterKit = typeof bldKit === 'function' ? bldKit() : null;
      const planterBoxMat = planterKit ? planterKit.wood : new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 });
      const planterSoilMat = planterKit ? planterKit.soil : new THREE.MeshStandardMaterial({ color: 0x3f2a14, roughness: 1 });
      const planterTrimMat = planterKit ? planterKit.trim : new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.65 });
      for (let p = 0; p < 4; p++) {
        const gx = MAP_LAYOUT.garden.x + (p % 2) * 2.4;
        const gz = MAP_LAYOUT.garden.z + Math.floor(p / 2) * 1.8;
        const gy = getAnalyticalGroundHeight(gx, gz);
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 1.2), planterBoxMat);
        box.position.set(gx, gy + 0.22, gz);
        box.castShadow = true;
        box.receiveShadow = true;
        const rim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.06, 1.28), planterTrimMat);
        rim.position.set(gx, gy + 0.44, gz);
        rim.castShadow = true;
        rim.receiveShadow = true;
        const soil = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.05, 1.05), planterSoilMat);
        soil.position.set(gx, gy + 0.46, gz);
        const label = makeSignMesh(cropLabels[p], { bg: '#fef3c7', fg: '#78350f', width: 0.9, height: 0.22 });
        label.position.set(gx, gy + 0.3, gz + 0.61);
        scene.add(box, rim, soil, label);
        worldObstacles.push({ x: gx, z: gz, r: 1.0 });
        const cropCluster = cropBuilders[p]();
        cropCluster.position.set(gx, gy + 0.48, gz);
        scene.add(cropCluster);
        gardenCropGroups.push(cropCluster);
      }

      // 4. Bean & Byte Espresso Cafe & NetNode Internet Cafe
      buildCafe3D();
      buildNetNode3D();

      buildPostOffice3D();
    }

// Re-shape the terrain around a point after digging, colouring freshly dug ground as dirt
function refreshTerrainAround(cx, cz, radius) {
      if (!terrainGroundMesh) return;
      const dirt = new THREE.Color(0x7a4b2a), deep = new THREE.Color(0x4a2c17), loose = new THREE.Color(0x8a5a33);
      // (tint.c: the colour of moved earth there, or false: it keeps its own)
      const tint = (vx, vz) => {
        const dug = groundDugAt(vx, vz);
        if (dug > 0.05) {
          tint.c = dirt.clone().lerp(deep, Math.min(1, dug / 3));
          if (typeof mottleGround === 'function') mottleGround(tint.c, vx, vz);
          return true;
        }
        if (typeof dirtPileRaiseAt !== 'function' || !(dirtPileRaiseAt(vx, vz) > 0.03)) return false;
        // Fresh loose dirt on the piles: a little lighter than the hole
        tint.c = loose.clone();
        if (typeof mottleGround === 'function') mottleGround(tint.c, vx, vz, 0.1);
        return true;
      };
      const box = { minX: cx - radius - 1.5, maxX: cx + radius + 1.5, minZ: cz - radius - 1.5, maxZ: cz + radius + 1.5 };
      // (the roads there lie on the ground as it is now, and the drawn ground stays under them: js/roads.js)
      if (typeof roadsCutGround === 'function') roadsGroundMoved(box);
      if (box.maxX > ISLAND_MIN_X && box.minX < ISLAND_MAX_X && box.maxZ > -ISLAND_HALF_Z && box.minZ < ISLAND_HALF_Z) {
        const geo = terrainGroundMesh.geometry, pos = geo.attributes.position, col = geo.attributes.color;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i), vz = pos.getZ(i);
          if (Math.hypot(vx - cx, vz - cz) > radius) continue;
          pos.setY(i, getAnalyticalGroundHeight(vx, vz));
          if (tint(vx, vz)) col.setXYZ(i, tint.c.r, tint.c.g, tint.c.b);
        }
        if (typeof roadsCutGround === 'function') roadsCutGround(pos.array, geo.parameters.widthSegments + 1, geo.parameters.heightSegments + 1, box);
        pos.needsUpdate = true;
        col.needsUpdate = true;
        geo.computeVertexNormals();
      }
      if (typeof groundRefreshBeyond === 'function') groundRefreshBeyond(cx, cz, radius, tint);   // (past the home ground: js/groundfine.js)
    }

// --- Ogopogo, the Okanagan Lake sea dragon --------------------------------------------------
const DRAGON_LENGTH = 9;
const DRAGON_RINGS = 72;
const DRAGON_SIDES = 12;

// Where the body runs at a point along its length (0 = tail tip, 1 = neck), rising in coils
function dragonSpine(u, t, out = new THREE.Vector3()) {
      const x = (u - 0.5) * DRAGON_LENGTH;
      const wave = Math.sin(u * Math.PI * 3.2 - t * 1.6);
      // The neck lifts high out of the water; the coils break the surface in arches
      const neckLift = Math.pow(Math.max(0, u - 0.82) / 0.18, 1.6) * 2.2;
      return out.set(x, wave * 0.75 + neckLift, Math.sin(u * Math.PI * 2 + t * 0.7) * 0.35);
    }

// Thickest in the middle, tapering to a thin tail and a slimmer neck
function dragonRadius(u) {
      return 0.08 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.36 * (u > 0.8 ? 0.75 : 1);
    }

function buildSeaDragon3D() {
      const dragon = new THREE.Group();
      const skin = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.15, vertexColors: true });
      const bodyGeo = new THREE.BufferGeometry();
      const verts = new Float32Array((DRAGON_RINGS + 1) * (DRAGON_SIDES + 1) * 3);
      const colors = new Float32Array(verts.length);
      const index = [];
      for (let i = 0; i < DRAGON_RINGS; i++) {
        for (let j = 0; j < DRAGON_SIDES; j++) {
          const a = i * (DRAGON_SIDES + 1) + j, b = a + DRAGON_SIDES + 1;
          index.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      // Pale belly, dark green back with a lighter stripe
      for (let i = 0; i <= DRAGON_RINGS; i++) {
        for (let j = 0; j <= DRAGON_SIDES; j++) {
          const ang = (j / DRAGON_SIDES) * Math.PI * 2;
          const c = new THREE.Color(Math.sin(ang) < -0.3 ? 0xd9f99d : (Math.abs(Math.sin(ang * 3)) > 0.9 ? 0x22c55e : 0x166534));
          const k = (i * (DRAGON_SIDES + 1) + j) * 3;
          colors[k] = c.r; colors[k + 1] = c.g; colors[k + 2] = c.b;
        }
      }
      bodyGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      bodyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      bodyGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(verts.length), 3));
      bodyGeo.setIndex(index);
      // A fixed sphere that holds every pose (the body is re-shaped each frame it is seen)
      bodyGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 6.5);
      const body = new THREE.Mesh(bodyGeo, skin);
      body.castShadow = true;
      dragon.add(body);

      // Head: long snout, lower jaw, glowing eyes, swept-back horns and frills
      const head = new THREE.Group();
      const headMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.45, metalness: 0.15 });
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), headMat);
      skull.scale.set(1.2, 0.85, 0.9);
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 0.75, 12), headMat);
      snout.rotation.z = -Math.PI / 2;
      snout.position.set(0.6, -0.04, 0);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.34), new THREE.MeshStandardMaterial({ color: 0xbef264, roughness: 0.6 }));
      jaw.position.set(0.55, -0.24, 0);
      jaw.rotation.z = -0.18;
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.9 });
      [-1, 1].forEach(side => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), eyeMat);
        eye.position.set(0.25, 0.14, side * 0.3);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 }));
        horn.position.set(-0.25, 0.42, side * 0.18);
        horn.rotation.set(side * 0.25, 0, 0.9);
        const frillShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.55, 0.35), new THREE.Vector2(-0.45, 0.05), new THREE.Vector2(-0.6, -0.15)]);
        const frill = new THREE.Mesh(new THREE.ExtrudeGeometry(frillShape, { depth: 0.02, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x0f766e, side: THREE.DoubleSide }));
        frill.position.set(-0.2, 0.0, side * 0.33);
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshStandardMaterial({ color: 0x052e16 }));
        nostril.position.set(0.95, 0.08, side * 0.08);
        head.add(eye, horn, frill, nostril);
      });
      head.add(skull, snout, jaw);
      dragon.add(head);

      // Back spines and a tail fin, placed along the body every frame
      const spineMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 });
      const spines = [];
      for (let k = 0; k < 14; k++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 6), spineMat);
        spike.userData.u = 0.12 + k * 0.05;
        spines.push(spike);
        dragon.add(spike);
      }
      const finShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.7, 0.55), new THREE.Vector2(-0.45, 0), new THREE.Vector2(-0.7, -0.55)]);
      const tailFin = new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: 0.03, bevelEnabled: false }), spineMat);
      dragon.add(tailFin);

      dragon.userData = { body, head, spines, tailFin };
      updateSeaDragon(0, dragon);
      return dragon;
    }

// Re-shape the body each frame so it swims in rolling coils
// Scratch vectors: the body is re-shaped every frame it is seen, so nothing is allocated per frame
const DRAGON_UP = new THREE.Vector3(0, 1, 0);
const dragonTmp = { p: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), side: new THREE.Vector3(), normal: new THREE.Vector3() };
const dragonView = { frustum: new THREE.Frustum(), m: new THREE.Matrix4(), sphere: new THREE.Sphere() };

// Is the swimming dragon anywhere the camera can see? (It is off-screen most of the time.)
function dragonOnScreen(dragon) {
      if (!dragon.visible || typeof camera === 'undefined' || !camera) return dragon.visible;
      const v = dragonView;
      v.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      v.frustum.setFromProjectionMatrix(v.m);
      dragon.getWorldPosition(v.sphere.center);
      v.sphere.center.y += 1;
      v.sphere.radius = DRAGON_LENGTH * 0.6 + 2;
      return v.frustum.intersectsSphere(v.sphere) && camera.position.distanceTo(v.sphere.center) < 220;
    }

function updateSeaDragon(t, dragon = ogopogoGroup) {
      if (!dragon || !dragon.userData.body) return;
      // The lake's own dragon is only re-shaped while it can be seen (a new one is always shaped once)
      if (dragon === ogopogoGroup && !dragonOnScreen(dragon)) return;
      const { body, head, spines, tailFin } = dragon.userData;
      const pos = body.geometry.attributes.position, nrm = body.geometry.attributes.normal;
      const T = dragonTmp;
      for (let i = 0; i <= DRAGON_RINGS; i++) {
        const u = i / DRAGON_RINGS;
        const p = dragonSpine(u, t, T.p);
        const tangent = dragonSpine(Math.min(1, u + 0.01), t, T.a).sub(dragonSpine(Math.max(0, u - 0.01), t, T.b)).normalize();
        const side = T.side.crossVectors(tangent, DRAGON_UP).normalize();
        const normal = T.normal.crossVectors(side, tangent).normalize();
        const r = dragonRadius(u);
        for (let j = 0; j <= DRAGON_SIDES; j++) {
          const ang = (j / DRAGON_SIDES) * Math.PI * 2;
          const k = (i * (DRAGON_SIDES + 1) + j) * 3;
          // The ring's outward direction is the surface normal (no computeVertexNormals each frame)
          const sa = Math.sin(ang), ca = Math.cos(ang);
          const nx = normal.x * sa + side.x * ca, ny = normal.y * sa + side.y * ca, nz = normal.z * sa + side.z * ca;
          pos.array[k] = p.x + nx * r;
          pos.array[k + 1] = p.y + ny * r;
          pos.array[k + 2] = p.z + nz * r;
          nrm.array[k] = nx; nrm.array[k + 1] = ny; nrm.array[k + 2] = nz;
        }
      }
      pos.needsUpdate = true;
      nrm.needsUpdate = true;

      const neck = dragonSpine(1, t, T.p);
      head.position.set(neck.x + 0.25, neck.y + 0.1, neck.z);
      head.rotation.z = Math.sin(t * 0.9) * 0.12 - 0.1;
      head.rotation.y = Math.sin(t * 0.6) * 0.25;
      spines.forEach(s => {
        const p = dragonSpine(s.userData.u, t, T.p);
        s.position.set(p.x, p.y + dragonRadius(s.userData.u) + 0.1, p.z);
        s.rotation.z = 0.35;
      });
      const tail = dragonSpine(0, t, T.p);
      tailFin.position.set(tail.x, tail.y, tail.z);
      tailFin.rotation.z = Math.sin(t * 1.6) * 0.3;
    }

// --- Stylized sky, clouds, round trees, flowers and rocks ---------------------------------------
let skyDome = null;
let cloudGroup = null;

function buildSkyAndClouds3D() {
      // The real sky, clouds, stars and moon (js/realism.js)
      if (typeof buildRealisticSky === 'function') {
        buildRealisticSky();
        buildRealisticClouds();
        return;
      }
      const preset = AMBIANCE_PRESETS[state.lightingIdx] || AMBIANCE_PRESETS[0];
      skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(420, 32, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
          uniforms: { topColor: { value: new THREE.Color(preset.skyTop) }, horizonColor: { value: new THREE.Color(preset.skyHorizon) } },
          vertexShader: 'varying vec3 vPos; void main() { vPos = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
          fragmentShader: 'uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vPos; void main() { float h = clamp(normalize(vPos).y * 1.6 + 0.08, 0.0, 1.0); gl_FragColor = vec4(mix(horizonColor, topColor, pow(h, 0.7)), 1.0); }'
        })
      );
      scene.add(skyDome);

      // Puffy cartoon clouds that drift slowly
      cloudGroup = new THREE.Group();
      const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 });
      for (let i = 0; i < 12; i++) {
        const cloud = new THREE.Group();
        const puffs = 3 + Math.floor(Math.random() * 3);
        for (let k = 0; k < puffs; k++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(1.6 + Math.random() * 1.4, 14, 10), cloudMat);
          puff.position.set(k * 1.9 - puffs, Math.random() * 0.8, Math.random() * 1.2);
          puff.scale.y = 0.7;
          cloud.add(puff);
        }
        cloud.position.set((Math.random() - 0.5) * 140, 26 + Math.random() * 12, -70 + Math.random() * 90);
        cloud.userData.speed = 0.4 + Math.random() * 0.6;
        cloudGroup.add(cloud);
      }
      scene.add(cloudGroup);
    }

// --- The lands around the island, so there is never an edge to fall off -------------------
// The island's own terrain mesh: 4 units past the world bounds (js/agent.js) on the east and west
// (fixed numbers: the world's bounds grew north in task 7b, the island's mesh did not)
const ISLAND_MIN_X = -64, ISLAND_MAX_X = 90, ISLAND_HALF_Z = 48;
// Past the island (task 7b): the north patch is a 1.5-unit mesh over the Workshop's pass and north yard;
// the far lands are a coarse mesh (cells 6 to 60 units, fine only where the field's edges blend) under
// everything else out to FAR_LANDS: the runway field, the hills either side of it and the coast.
const NORTH_PATCH = { minX: -6, maxX: 124, minZ: -180, maxZ: -48, cell: 1.5 };
// The new shore past the island's own fine ground, as fine as it needs to be for a beach (the valley's tiles are 3 to 24 units)
// (its north and east edges on lines every level of the tiles has a row of corners on: no trench beside it)
const SHORE_PATCH = { minX: 90, maxX: 144, minZ: -12, maxZ: 40, cell: 0.75 };
function inGroundPatch(x, z, pad = 0) { return inRectXZ(NORTH_PATCH, x, z, pad) || inRectXZ(SHORE_PATCH, x, z, pad); }
const FAR_LANDS = { minX: SITE.far.minX, maxX: SITE.far.maxX, minZ: SITE.far.minZ, maxZ: 22 };
const OUTER_LANDS_HALF = 170;
// How far the far lands sink where the outer lands, the north patch or the island cover them
const FAR_LANDS_SINK = 80;
function inRectXZ(r, x, z, pad = 0) {
      return x > r.minX + pad && x < r.maxX - pad && z > r.minZ + pad && z < r.maxZ - pad;
    }

// Is this point over the island's terrain mesh (pad shrinks the box)?
function islandContains(x, z, pad = 0) {
      return x > ISLAND_MIN_X + pad && x < ISLAND_MAX_X - pad && Math.abs(z) < ISLAND_HALF_Z - pad;
    }

// Height beyond the main terrain: the mountain's back side falls away into further ranges,
// hills roll off east and west, and south of the shore the land drops into open water
function outerTerrainHeight(x, z) {
      // (map 2026: one ground everywhere, js/siteterrain.js)
      return getAnalyticalGroundHeight(x, z);
    }

function outerNaturalHeight(x, z) {
      const cx = Math.max(ISLAND_MIN_X, Math.min(ISLAND_MAX_X, x));
      const cz = Math.max(-ISLAND_HALF_Z, Math.min(ISLAND_HALF_Z, z));
      const edge = getAnalyticalGroundHeight(cx, cz);
      const d = Math.hypot(x - cx, z - cz);
      if (d === 0) return edge - 0.4; // under the main terrain; never seen
      const t = Math.min(1, d / 28);
      const blend = t * t * (3 - 2 * t);
      if (cz > 6) return edge + (-4 - edge) * blend; // open water south of the shore
      const ridges = 5 + Math.max(0, Math.sin(x * 0.045) * Math.cos(z * 0.04)) * 26
        + Math.abs(Math.sin(x * 0.11 + z * 0.07)) * 6 + Math.max(0, Math.sin(x * 0.021 - 1.3)) * 14;
      const target = z < -20 ? ridges + 4 : ridges * 0.45 + 1.5;
      return edge + (target - edge) * blend;
    }

// Map 2026: the valley's ground (SITE.valley) in 120-unit tiles, each with three levels of detail: fine
// cells near the camera (3 units on High, 4 on Medium, 6 on Low), 12-unit cells further out and 24-unit
// cells far away (the runway gap and the west mountains start at 6). Each tile hides the cracks to its
// neighbours with a skirt, and is culled when off screen. Every level is in world coordinates, so the
// farm, the quarry and the railway can edit any of them (siteValleyMeshes).
const SITE_TILE = 120;
let siteValleyTiles = [], siteValleyMaterial = null;
function siteValleyMeshes() { return siteValleyTiles.flatMap(t => t.levels).filter(Boolean); }
// The lines of a tile's corners, one of them right on each edge of the home ground and the patches that runs through it: between a corner sunk
// under the home ground and the next one out, the tile lay 10 to 20 cm too low for a metre past the edge (a straight step in the snow at x 90)
function siteTileLines(a, b, step, axis) {
      const v = rangeSteps(a, b, step), edges = axis === 'X' ? [ISLAND_MIN_X, ISLAND_MAX_X] : [-ISLAND_HALF_Z, ISLAND_HALF_Z];
      for (const r of [NORTH_PATCH, SHORE_PATCH]) edges.push(r['min' + axis], r['max' + axis]);
      const set = new Set();
      for (const e of edges) {
        if (e <= a || e >= b || v.includes(e)) continue;
        let k = 1; for (let i = 2; i < v.length - 1; i++) if (Math.abs(v[i] - e) < Math.abs(v[k] - e)) k = i;
        if (k < v.length - 1 && !set.has(k) && v[k - 1] < e && v[k + 1] > e) { v[k] = e; set.add(k); }
      }
      return v;
    }
function siteValleyTileGeometry(...a) { const steps = siteValleyTileSteps(...a); let r; do r = steps.next(); while (!r.done); return r.value; }
// (row by row: a near tile took 25 to 90 ms in one frame as he went by)
function* siteValleyTileSteps(x0, x1, z0, z1, step, groundAt, coarseBorder = false) {
      // (coarseBorder: the edge follows the ground sampled every 24 units, straight between, so the medium
      // and far levels of neighbouring tiles meet exactly; the near level keeps its true edge, under skirts)
      const cell = coarseBorder ? 24 : Math.max(3, step), heightAt = (x, z) => groundAt(x, z, cell), B = 24, edgeH = (x, z) => {
        if (x === x0 || x === x1) { const a = Math.floor((z - z0) / B) * B + z0, b = Math.min(z1, a + B), t = b > a ? (z - a) / (b - a) : 0; return heightAt(x, a) + (heightAt(x, b) - heightAt(x, a)) * t; }
        const a = Math.floor((x - x0) / B) * B + x0, b = Math.min(x1, a + B), t = b > a ? (x - a) / (b - a) : 0; return heightAt(a, z) + (heightAt(b, z) - heightAt(a, z)) * t;
      };
      const xs = siteTileLines(x0, x1, step, 'X'), zs = siteTileLines(z0, z1, step, 'Z'), W = xs.length, H = zs.length, n = W * H;
      // the grid, then a skirt: each border vertex again, a little lower
      const border = [];
      for (let q = 0; q < W; q++) border.push(q);
      for (let r = 1; r < H; r++) border.push(r * W + W - 1);
      for (let q = W - 2; q >= 0; q--) border.push((H - 1) * W + q);
      for (let r = H - 2; r > 0; r--) border.push(r * W);
      const total = n + border.length, pos = new Float32Array(total * 3), col = new Float32Array(total * 3), uv = new Float32Array(total * 2), c = new THREE.Color();
      let i = 0;
      for (const z of zs) { for (const x of xs) {
        const onEdge = x === x0 || x === x1 || z === z0 || z === z1;
        const y = coarseBorder && onEdge ? edgeH(x, z) : heightAt(x, z);
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        siteLandColour(c, x, y, z);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        uv[i * 2] = x / 20; uv[i * 2 + 1] = z / 20;
        i++;
      } yield; }
      if (typeof roadsCutSteps === 'function') yield* roadsCutSteps(pos, W, H);   // (under the roads, at this level's own cells: js/roads.js)
      // (deep enough to close any crack to a neighbour of another level: more on hilly edges)
      let eLo = Infinity, eHi = -Infinity;
      border.forEach(k => { const y = pos[k * 3 + 1]; if (y < eLo) eLo = y; if (y > eHi) eHi = y; });
      const drop = Math.min(40, step * 0.5 + 0.6 + (eHi - eLo));
      border.forEach((k, j) => {
        const o = n + j;
        pos[o * 3] = pos[k * 3]; pos[o * 3 + 1] = pos[k * 3 + 1] - drop; pos[o * 3 + 2] = pos[k * 3 + 2];
        col[o * 3] = col[k * 3]; col[o * 3 + 1] = col[k * 3 + 1]; col[o * 3 + 2] = col[k * 3 + 2];
        uv[o * 2] = uv[k * 2]; uv[o * 2 + 1] = uv[k * 2 + 1];
      });
      const idx = [];
      for (let r = 0; r < H - 1; r++) for (let q = 0; q < W - 1; q++) { const a = r * W + q, b = a + W; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      // skirt quads, both faces drawn by winding both ways (it is only ever glimpsed edge-on)
      for (let j = 0; j < border.length; j++) {
        const a = border[j], b = border[(j + 1) % border.length], a2 = n + j, b2 = n + (j + 1) % border.length;
        idx.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(total > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      // (a corner beside one sunk under the home ground took part of its slope from there: a row of them leaned, and the winter snow, thinner the
      // steeper the ground, showed a green line along x 90. Such a corner gets the ground's own slope)
      if (groundAt === siteTileGround) {
        const sunk = (q, r) => { const x = xs[q], z = zs[r]; return islandContains(x, z) || inGroundPatch(x, z); }, nm = geo.attributes.normal, v = new THREE.Vector3(), d = Math.min(1.5, step / 2);
        for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) {
          if (sunk(q, r)) continue;
          let by = false; for (let j = Math.max(0, r - 1); j <= Math.min(H - 1, r + 1) && !by; j++) for (let k = Math.max(0, q - 1); k <= Math.min(W - 1, q + 1) && !by; k++) by = sunk(k, j);
          if (!by) continue;
          const x = xs[q], z = zs[r], g = getAnalyticalGroundHeight;
          v.set(g(x - d, z) - g(x + d, z), 2 * d, g(x, z - d) - g(x, z + d)).normalize(); nm.setXYZ(r * W + q, v.x, v.y, v.z);
        }
      }
      // (the skirt shares its edge's normal, so it lights like the ground above it)
      const nr = geo.attributes.normal;
      border.forEach((k, j) => nr.setXYZ(n + j, nr.getX(k), nr.getY(k), nr.getZ(k)));
      geo.computeBoundingSphere();
      geo.userData.siteGrid = { x0, z0, x1, z1, step, W, H, n, border, drop, coarse: coarseBorder };
      return geo;
    }
// Which level each tile shows: by its distance from the camera (checked a few times a second)
// The valley's ground receives shadows; its hills cast them on High only (below High that pass cost more
// than the whole town's)
function siteGroundShadows(m) {
      m.receiveShadow = true;
      m.castShadow = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'high';
      m.userData.castLocked = true;
    }
function siteValleyWant(t) {
      const cx = camera.position.x, cz = camera.position.z, cy = camera.position.y;
      const d = Math.hypot(Math.max(0, t.x0 - cx, cx - t.x1), Math.max(0, t.z0 - cz, cz - t.z1), Math.max(0, cy - 40) * 0.5);
      return { want: d < (siteTileSheer(t) ? 300 : 120) ? 0 : d < 420 ? 1 : 2, d };
    }
// The quarry's tiles stay fine further off: its sheer faces cross their edges, and beside a coarse neighbour the skirt stood there as a striped wall
// up to 12 units high while he fired the shot from 150 metres (BUG-598). Only those a face stands in or runs up to: looked up again as the pit grows
function siteTileSheer(t) {
      const S = SITE.quarry, Q = typeof state !== 'undefined' && state && state.quarry; if (!S || !Q || !(Q.stage >= 5)) return false;
      if (!(t.x1 > S.minX && t.x0 < S.maxX && t.z1 > S.minZ && t.z0 < S.maxZ)) return false;
      if (t.sheerAt !== Q.face) {
        t.sheerAt = Q.face; t.sheer = false;
        for (let i = 0; i <= 24 && !t.sheer; i++) for (let j = 0; j <= 24 && !t.sheer; j++) { const x = t.x0 + (t.x1 - t.x0) * i / 24, z = t.z0 + (t.z1 - t.z0) * j / 24; t.sheer = quarryDugAt(Q, x, z, quarryNaturalNoCut(x, z)) > 1.5; }
      }
      return t.sheer;
    }
function siteValleyLodTick() {
      if (!camera || !siteValleyTiles.length) return;
      siteValleyTiles.forEach(t => {
        const { want, d } = siteValleyWant(t);
        if (!t.levels[want]) { t.wantD = d; if (!siteValleyJob || siteValleyJob.t !== t) siteValleyQueue.add(t); }
        let show = want;
        while (!t.levels[show]) show++;
        if (show === t.shown) return;
        t.levels.forEach((m, k) => { if (m) m.visible = k === show; });
        t.shown = show;
      });
    }
// Building the missing near levels: nearest first, a few milliseconds a frame
const siteValleyQueue = new Set();
let siteValleyBuild = null, lakeWaterMesh = null;
function siteValleyBuildLevel(t, k, geo = null) {
      if (t.levels[k] || !siteValleyBuild) return null;
      const B = siteValleyBuild;
      const m = new THREE.Mesh(geo || siteValleyTileGeometry(t.x0, t.x1, t.z0, t.z1, t.steps[k], B.heightAt, k > 0), siteValleyMaterial);
      m.matrixAutoUpdate = false; m.visible = false; siteGroundShadows(m);
      m.name = 'outerLands'; m.userData.siteTile = m.userData.still = true; m.userData.lod = k;
      B.group.add(m);
      t.levels[k] = m;
      if (k === 0 && typeof groundRefineMade === 'function') groundRefineMade(m, t);
      // Apply farm/quarry terrain edits if this newly-built tile overlaps them
      try {
        if (typeof farmSinkOldGround === 'function' && typeof farmGroundMesh !== 'undefined' && farmGroundMesh &&
            typeof SITE !== 'undefined' && Array.isArray(SITE.farmSites) &&
            SITE.farmSites.some(f => t.x1 > f.minX - 6 && t.x0 < f.maxX + 6 && t.z1 > f.minZ - 6 && t.z0 < f.maxZ + 6)) {
          farmSinkOldGround();
        }
      } catch (e) {}
      try {
        const Q = typeof SITE !== 'undefined' && SITE.quarry;
        if (Q && typeof siteRefreshValley === 'function' && typeof state !== 'undefined' && state && state.quarry &&
            t.x1 > Q.minX - 20 && t.x0 < Q.maxX + 20 && t.z1 > Q.minZ - 20 && t.z0 < Q.maxZ + 20) {
          siteRefreshValley({ minX: Q.minX - 20, maxX: Q.maxX + 20, minZ: Q.minZ - 20, maxZ: Q.maxZ + 20 });
        }
      } catch (e) {}
      return m;
    }
let siteValleyJob = null;   // { t, steps, redo } (redo: the ground changed meanwhile, js/quarry.js siteRefreshValley)
function* siteValleyJobSteps(t) {
      for (let k = 2; k >= Math.min(1, siteValleyWant(t).want); k--) {
        if (t.levels[k]) continue;
        const geo = yield* siteValleyTileSteps(t.x0, t.x1, t.z0, t.z1, t.steps[k], siteValleyBuild.heightAt, k > 0);
        yield;
        if (siteValleyJob && siteValleyJob.redo) { siteValleyJob.redo = false; geo.dispose(); k++; continue; }
        siteValleyBuildLevel(t, k, geo);
        yield;
      }
    }
let siteValleyFilled = true;
function siteValleyBuildTick() {
      if (!siteValleyFilled && !(typeof keloShaderWarmup !== 'undefined' && keloShaderWarmup.frame === null)) {
        siteValleyFilled = true;
        siteValleyTiles.forEach(t => { if (!t.levels[1]) siteValleyQueue.add(t); });
      }
      if (!(siteValleyQueue.size || siteValleyJob) || !camera) return;
      const until = performance.now() + 4;
      while (performance.now() < until) {
        if (!siteValleyJob) {
          let best = null;
          siteValleyQueue.forEach(t => { if (!best || t.wantD < best.wantD) best = t; });
          if (!best) break;
          siteValleyQueue.delete(best);
          siteValleyJob = { t: best, steps: siteValleyJobSteps(best), redo: false };
        }
        let done = true;
        try { done = siteValleyJob.steps.next().done; } catch (e) { console.warn('valley ground', e); }
        if (done) { siteValleyJob = null; siteValleyLodTick(); }
      }
    }
// The ground the valley's tiles are made of, `cell` the size of the tile's cells. Under the island and the patches it only
// matters at the seam; deeper in, it drops well below so holes and the pit stay open. (A whole cell in from the edge: with a
// corner 4 units in sunk by 8, a 12 or 24-unit cell drew a trench up to 6 units deep along the outside, a dark band from above)
function siteTileGround(x, z, cell = 3) {
      const y = getAnalyticalGroundHeight(x, z), onIsland = islandContains(x, z);
      if (!onIsland && !inGroundPatch(x, z)) return y;
      if (onIsland ? islandContains(x, z, cell) : inGroundPatch(x, z, cell)) return y - 8;
      // (a corner just inside sinks only as far as leaves the tile level at the edge itself: 0.4 there drew a step in the open,
      // 2 units wide along x 90 on Medium, BUG-404)
      const inside = r => Math.min(x - r.minX, r.maxX - x, z - r.minZ, r.maxZ - z);
      const d = onIsland ? inside({ minX: ISLAND_MIN_X, maxX: ISLAND_MAX_X, minZ: -ISLAND_HALF_Z, maxZ: ISLAND_HALF_Z }) : Math.max(inside(NORTH_PATCH), inside(SHORE_PATCH));
      return y - 0.4 * Math.min(1, d / cell) ** 3;
    }
function buildOuterLands3D() {
      const lvl = typeof graphicsLevel !== 'undefined' && graphicsLevel ? graphicsLevel : 'balanced';
      const fine = lvl === 'high' ? 3 : lvl === 'fast' ? 6 : 4, V = SITE.valley;   // (the island's own 0.6-unit mesh carries the town's fine detail)
      const size = 0;   // (the old 340-unit square's size; the sea below still measures from it)
      // The same textured ground as the island (js/realism.js), so the seam doesn't show
      siteValleyMaterial = terrainGroundMesh && terrainGroundMesh.material.userData.keloTerrain ? terrainGroundMesh.material : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
      const outer = new THREE.Group();
      outer.name = 'outerLands';
      outer.material = siteValleyMaterial;   // (older code reads the ground's material from here)
      siteValleyTiles = [];
      siteValleyQueue.clear(); siteValleyJob = null;
      for (let x0 = V.minX; x0 < V.maxX; x0 += SITE_TILE) for (let z0 = V.minZ; z0 < V.maxZ; z0 += SITE_TILE) {
        const x1 = Math.min(V.maxX, x0 + SITE_TILE), z1 = Math.min(V.maxZ, z0 + SITE_TILE);
        const rough = z1 <= -360 || x1 <= -336;   // (the runway's long gap and the west mountains)
        const steps = [rough ? 6 : fine, 12, 24];
        siteValleyTiles.push({ x0, x1, z0, z1, steps, shown: -1, wantD: Infinity, levels: [null, null, null] });
      }
      siteValleyBuild = { heightAt: siteTileGround, group: outer };
      // The far level of every tile up front, the nearer ones only where the camera starts; the other tiles' middle level follows
      // over frames as soon as the world is shown (siteValleyBuildTick), before the camera can have come near them
      siteValleyFilled = false;
      siteValleyTiles.forEach(t => {
        const want = camera ? siteValleyWant(t).want : 1;
        siteValleyBuildLevel(t, 2); if (want < 2) siteValleyBuildLevel(t, 1);
        if (want === 0) siteValleyBuildLevel(t, 0);
      });
      scene.add(outer);
      siteValleyLodTick();
      const siteValleyLodSafeTick = () => { try { siteValleyLodTick(); } catch (e) {} };
      if (typeof perfEvery === 'function') perfEvery(250, siteValleyLodSafeTick); else setInterval(siteValleyLodSafeTick, 250);
      const siteValleyBuildSafeTick = () => { try { siteValleyBuildTick(); } catch (e) {} };
      if (typeof keloEveryFrame === 'function') keloEveryFrame(siteValleyBuildSafeTick);
      else if (typeof perfEvery === 'function') perfEvery(50, siteValleyBuildSafeTick);
      else setInterval(siteValleyBuildSafeTick, 50);
      buildNorthPatch3D(outer.material);
      buildFarLands3D(outer.material);

      // The lake opens into a wide sea to the south, east and west
      const seaDepth = 180;
      // (as wide as the far lands, so the coast never ends in the air)
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(FAR_LANDS.maxX - FAR_LANDS.minX, seaDepth + 120),
        typeof makeRealisticWaterMaterial === 'function' ? makeRealisticWaterMaterial()
          : new THREE.MeshStandardMaterial({ color: 0x0b5f99, roughness: 0.18, metalness: 0.2, transparent: true, opacity: 0.95 }));
      sea.receiveShadow = true;
      sea.rotation.x = -Math.PI / 2;
      sea.position.set((FAR_LANDS.minX + FAR_LANDS.maxX) / 2, -0.18, 6 + (seaDepth + 120) / 2); // starts at the shoreline, so it never shows through the valley
      sea.name = 'theLake'; lakeWaterMesh = sea;   // (js/weather.js applyIceLook: not drawn under thick ice)
      scene.add(sea);

      // Pine forests on the far hills
      if (typeof buildDistantForest === 'function') {
        // Hundreds of firs in one instanced mesh (js/realism.js), thickest on the lower slopes
        const spots = [];
        // (map 2026: the forests on the west and north hillsides, SITE.forests, and scattered stands on
        // the higher hills; none on the runway field, its approach, the sites or the rail corridor)
        const boxes = SITE.forests, area = boxes.reduce((a, f) => a + (f.maxX - f.minX) * (f.maxZ - f.minZ), 0);
        const firCap = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'high' ? 1000 : graphicsLevel === 'fast' ? 250 : 520;   // (by the chosen graphics level)
        for (let k = 0; k < 9000 && spots.length < firCap; k++) {
          let x, z;
          if (k % 4) {
            let r = Math.random() * area, f = boxes[0];
            for (const b of boxes) { const a = (b.maxX - b.minX) * (b.maxZ - b.minZ); if (r < a) { f = b; break; } r -= a; }
            x = f.minX + Math.random() * (f.maxX - f.minX); z = f.minZ + Math.random() * (f.maxZ - f.minZ);
            // (ragged, natural edges: thinning out over the last 30 units, with a wavy line)
            const edge = Math.min(x - f.minX, f.maxX - x, z - f.minZ, f.maxZ - z) + 10 * Math.sin(x * 0.05 + z * 0.07);
            if (edge < 30 && Math.random() > Math.max(0, edge) / 30) continue;
          } else {
            x = SITE.valley.minX + Math.random() * (SITE.valley.maxX - SITE.valley.minX); z = SITE.valley.minZ + Math.random() * (SITE.valley.maxZ - SITE.valley.minZ);
          }
          if (islandContains(x, z, -2) || inRectXZ(NORTH_PATCH, x, z, -2) || onRunwayReserve(x, z, 8) || onReservedSite(x, z, 6) || onRailCorridor(x, z, 4)) continue;
          if (Math.abs(x - SITE.runway.centerX) < 160 && z < SITE.runway.maxZ) continue;   // the approach and the gap stay clear
          const y = outerTerrainHeight(x, z);
          if (y < 0.5 || y > 34) continue;
          if (k % 4 === 0 && y < 7) continue;   // the open meadows stay open
          spots.push([x, y - 0.4, z, 2.6 + Math.random() * 2.6, Math.random() * 6.28, Math.random()]);   // (real firs: 13-27 m)
        }
        buildDistantForest(spots);
        buildMeadowTrees3D();   // (map 2026: broadleaf clumps on the open meadows, js/siteterrain.js)
        if (typeof buildMeadowLife3D === 'function') buildMeadowLife3D();   // (shrubs, rocks, pastures, footpaths: js/meadowlife.js)
        return;
      }
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x1f9a4b, roughness: 0.75 });
      for (let k = 0; k < 140; k++) {
        const x = (Math.random() - 0.5) * size * 0.9, z = (Math.random() - 0.5) * size * 0.9;
        if (islandContains(x, z, -2)) continue;
        const y = outerTerrainHeight(x, z);
        if (y < 0.5 || y > 13) continue;
        const pine = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4, 7), pineMat);
        pine.position.set(x, y + 2, z);
        scene.add(pine);
      }
    }

// The colour of the lands past the island (the realistic terrain material reads it to choose grass,
// rock, sand or snow): snow on the high peaks, forest giving way to rock, sand at the shore, meadow
const outerRock = new THREE.Color(0x77736a), outerForest = new THREE.Color(0x3d5a28), outerMown = new THREE.Color(0x6a8a3a);
function outerLandColour(c, x, y, z) {
      // (map 2026: inside the valley, the same colours as the valley's own mesh)
      if (siteInBox(SITE.valley, x, z)) return siteLandColour(c, x, y, z);
      if (y > 26) c.setHex(0xeef1f5);
      else if (y > 7) c.setHex(0x4c5a35).lerp(outerRock, Math.min(1, (y - 7) / 12));
      else if (y < 0.2 && z > 0) c.setHex(0xc8b48c);
      else c.setHex(0x5b7a32).lerp(outerForest, Math.min(1, Math.max(0, y / 6)));
      // The runway field is kept mown, a shade lighter than the meadows round it
      if (z < -100 && onRunwayField(x, z, -2)) c.lerp(outerMown, 0.55);
      return c;
    }

// A ground mesh over a grid of x and z lines (not necessarily even), heights and colours from fn
// (sinkAt: how far a point is lowered out of sight; the light and the rock still see the ground as it really runs there)
function groundGridMesh(xs, zs, heightAt, colourAt, material, sinkAt = null) {
      const n = xs.length * zs.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
      let i = 0;
      for (const z of zs) for (const x of xs) {
        const y = heightAt(x, z);
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        colourAt(c, x, sinkAt ? y - sinkAt(x, z) : y, z);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        i++;
      }
      if (typeof roadsCutGround === 'function') roadsCutGround(pos, xs.length, zs.length);   // (js/roads.js)
      const idx = [], W = xs.length;
      for (let r = 0; r < zs.length - 1; r++) for (let q = 0; q < W - 1; q++) {
        const a = r * W + q, b = a + W;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      // UVs from world x/z (the terrain material tiles its textures by world position anyway)
      const uv = new Float32Array(n * 2);
      for (let k = 0; k < n; k++) { uv[k * 2] = pos[k * 3] / 20; uv[k * 2 + 1] = pos[k * 3 + 2] / 20; }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      if (sinkAt) for (let k = 0; k < n; k++) pos[k * 3 + 1] -= sinkAt(pos[k * 3], pos[k * 3 + 2]);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, material);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      return mesh;
    }

function rangeSteps(a, b, step) {
      const out = [];
      for (let v = a; v < b - 1e-6; v += step) out.push(Math.round(v * 100) / 100);
      out.push(b);
      return out;
    }

// The Workshop's pass over the range and its north yard: 1.5-unit cells (the island's own are 0.6),
// so the cut slopes and the yard's edges look as they walk (getAnalyticalGroundHeight)
let northPatchMesh = null, shorePatchMesh = null;
const northWorn = new THREE.Color(0x8a8070);
function buildNorthPatch3D(material) {
      const P = NORTH_PATCH;
      northPatchMesh = groundGridMesh(rangeSteps(P.minX, P.maxX, P.cell), rangeSteps(P.minZ, P.maxZ, P.cell),
        (x, z) => getAnalyticalGroundHeight(x, z),
        (c, x, y, z) => {
          // the levelled yard and roads read as worn ground, the cuts as rock, the rest as the hills
          outerLandColour(c, x, y, z);
          if (keloRoadColour(c, x, z)) return c;
          if (typeof inWorkshopSite === 'function' && inWorkshopSite(x, z) && y < 0.6) c.setHex(0x8a8070);
          // (the worn ground feathers out into the grass, a ragged edge rather than a ruler line)
          else if (typeof inWorkshopSite === 'function' && y < 1.2 && inWorkshopSite(x, z, -7)) {
            const rag = 0.5 + 0.5 * Math.sin(x * 0.9 + z * 0.4) * Math.cos(z * 0.7 - x * 0.3);
            const k = inWorkshopSite(x, z, -2.5) ? 0.7 : inWorkshopSite(x, z, -4.5) ? 0.45 : 0.2;
            c.lerp(northWorn, Math.min(0.85, k * (0.6 + 0.8 * rag)));
          }
          else if (y > 1.2 && typeof inWorkshopSite === 'function' && inWorkshopSite(x, z, -14)) c.lerp(outerRock, 0.6);
          return c;
        }, material);
      northPatchMesh.name = 'northPatch';
      const Q = SHORE_PATCH;
      shorePatchMesh = groundGridMesh(rangeSteps(Q.minX, Q.maxX, Q.cell), rangeSteps(Q.minZ, Q.maxZ, Q.cell), (x, z) => getAnalyticalGroundHeight(x, z), siteLandColour, material);
      shorePatchMesh.name = 'northPatch shore';
      if (typeof groundRefineMade === 'function') { groundRefineMade(northPatchMesh); groundRefineMade(shorePatchMesh); }
      siteGroundShadows(shorePatchMesh);
      northPatchMesh.add(shorePatchMesh);   // (shown and hidden with it)
      siteGroundShadows(northPatchMesh);
      scene.add(northPatchMesh);
      // The paved roads over the pass and through the yard (js/roads.js)
      if (typeof buildRoadSurfaces3D === 'function') buildRoadSurfaces3D();
      if (typeof buildValleyStreetLights3D === 'function') buildValleyStreetLights3D();
    }

// Everything else past the island, cheap: a coarse grid whose lines crowd only where the field's
// edges blend into the hills (so the field stays flat where it is drawn flat). Under the island,
// the outer lands and the north patch it sinks out of sight.
// The coarse grid's edge runs straight over up to 60 units where the valley's own edge follows the ground every 24: it lay up to 2 units
// higher, and one looked under it into the dark (BUG-275). A skirt hangs from it along the valley's sides, as from the valley's tiles.
const FAR_LANDS_SKIRT = 6;
// (heightAt: with corners of its own on that edge every FAR_LANDS_RIM units, at each line the valley's edge bends at from afar and close enough to
// the ground's own run near by, so that both go together: a step of up to a unit stood along it in the snow)
const FAR_LANDS_RIM = 8;
function farLandsSkirt(geo, xs, zs, V, hidden, heightAt = null) {
      let P = geo.attributes.position; const W = xs.length, X = v => xs.indexOf(v), Z = v => zs.indexOf(v), runs = [];
      [V.minX, V.maxX].forEach(x => { const q = X(x); if (q >= 0) runs.push(zs.map((z, r) => z >= V.minZ && z <= V.maxZ ? r * W + q : -1).filter(k => k >= 0)); });
      { const r = Z(V.minZ); if (r >= 0) runs.push(xs.map((x, q) => x >= V.minX && x <= V.maxX ? r * W + q : -1).filter(k => k >= 0)); }
      if (heightAt) {
        const base = P.count, more = [], cut = new Map();
        runs.forEach((R, k) => { const out = [R[0]]; for (let i = 1; i < R.length; i++) {
          const u = R[i - 1], v = R[i], ax = P.getX(u), az = P.getZ(u), bx = P.getX(v), bz = P.getZ(v), east = az === bz, from = east ? V.minX : V.minZ, t0 = east ? ax : az, t1 = east ? bx : bz, mid = [];
          if (!hidden(ax, az) && !hidden(bx, bz)) for (let t = from + (Math.floor((t0 - from) / FAR_LANDS_RIM) + 1) * FAR_LANDS_RIM; t < t1 - 0.01; t += FAR_LANDS_RIM) { mid.push(base + more.length); more.push({ x: east ? t : ax, z: east ? az : t, u, v, k: (t - t0) / (t1 - t0) }); }
          if (mid.length) { cut.set(u + ',' + v, mid); cut.set(v + ',' + u, mid.slice().reverse()); }
          out.push(...mid, v);
        } runs[k] = out; });
        // (the triangles on that edge, in a fan round their third corner)
        const old = geo.index.array, tris = [];
        for (let i = 0; i < old.length; i += 3) {
          const T = [old[i], old[i + 1], old[i + 2]], k = [0, 1, 2].find(q => cut.has(T[q] + ',' + T[(q + 1) % 3]));
          if (k === undefined) { tris.push(...T); continue; }
          const u = T[k], v = T[(k + 1) % 3], w = T[(k + 2) % 3], L = [u, ...cut.get(u + ',' + v), v]; for (let q = 1; q < L.length; q++) tris.push(L[q - 1], L[q], w);
        }
        Object.entries(geo.attributes).forEach(([k, A]) => {
          const s = A.itemSize, out = new Float32Array((base + more.length) * s); out.set(A.array);
          more.forEach((m, j) => { for (let q = 0; q < s; q++) out[(base + j) * s + q] = A.array[m.u * s + q] * (1 - m.k) + A.array[m.v * s + q] * m.k; });
          geo.setAttribute(k, new THREE.BufferAttribute(out, s));
        });
        more.forEach((m, j) => { const nx = heightAt(m.x - 2, m.z) - heightAt(m.x + 2, m.z), nz = heightAt(m.x, m.z - 2) - heightAt(m.x, m.z + 2), nl = Math.hypot(nx, 4, nz); geo.attributes.normal.setXYZ(base + j, nx / nl, 4 / nl, nz / nl); geo.attributes.position.setXYZ(base + j, m.x, heightAt(m.x, m.z), m.z); geo.attributes.uv.setXY(base + j, m.x / 20, m.z / 20); });
        geo.setIndex(new THREE.Uint32BufferAttribute(tris, 1)); P = geo.attributes.position;
      }
      const verts = [], idx = Array.from(geo.index.array), n = P.count;
      runs.forEach(R => { for (let i = 1; i < R.length; i++) {
        const a = R[i - 1], b = R[i];
        if (hidden(P.getX(a), P.getZ(a)) || hidden(P.getX(b), P.getZ(b))) continue;
        const a2 = n + verts.length, b2 = a2 + 1; verts.push(a, b);
        idx.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2);
      } });
      Object.entries(geo.attributes).forEach(([k, A]) => {
        const s = A.itemSize, out = new Float32Array((n + verts.length) * s); out.set(A.array);
        verts.forEach((v, j) => { for (let q = 0; q < s; q++) out[(n + j) * s + q] = A.array[v * s + q] - (k === 'position' && q === 1 ? FAR_LANDS_SKIRT : 0); });
        geo.setAttribute(k, new THREE.BufferAttribute(out, s));
      });
      geo.setIndex(n + verts.length > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
    }
let farLandsMesh = null;
function buildFarLands3D(material) {
      const F = FAR_LANDS, R = RUNWAY_FIELD, b = R.blend;
      const lines = (a, z, coarse, fine, edges) => {
        const set = new Set(rangeSteps(a, z, coarse));
        edges.forEach(([e0, e1]) => rangeSteps(Math.max(a, e0), Math.min(z, e1), fine).forEach(v => set.add(v)));
        return [...set].sort((p, q) => p - q);
      };
      // (a line exactly on the outer lands' edges, so the seam is at true height; finer only where the
      // field blends into the hills and along the coast)
      const xs = lines(F.minX, F.maxX, 60, 12, [[R.minX - b - 6, R.minX + 6], [R.maxX - 6, R.maxX + b + 6], [SITE.valley.minX - 200, SITE.valley.minX], [SITE.valley.maxX, SITE.valley.maxX + 200]]);
      const zs = lines(F.minZ, F.maxZ, 60, 12, [[R.minZ - b - 6, R.minZ + 6], [R.maxZ - b - 6, R.maxZ + 6], [SITE.valley.minZ - 200, SITE.valley.minZ], [-10, F.maxZ]]);
      const under = (x, z) => siteInBox(SITE.valley, x, z, -3) || inGroundPatch(x, z, 3) || islandContains(x, z);
      // (sunk well down where a finer mesh covers it: a 60-unit cell between a sunken point in the pass or
      // the yard and a high ridge point would otherwise slope up through the pass, the gap between the
      // north yard's buildings and the garage hall's floor; FAR_LANDS_SINK keeps every such slope under)
      // (sunk after its slopes are known: the flat ground at the seam took the hidden drop beside it for a cliff, and rock was
      // smeared over it in long stripes, by the LA tunnel for one, BUG-242)
      farLandsMesh = groundGridMesh(xs, zs, outerTerrainHeight, outerLandColour, material, (x, z) => (under(x, z) ? FAR_LANDS_SINK : 0));
      farLandsSkirt(farLandsMesh.geometry, xs, zs, SITE.valley, under, outerTerrainHeight);
      farLandsMesh.name = 'farLands';
      siteGroundShadows(farLandsMesh);
      scene.add(farLandsMesh);
    }

function updateClouds(dt) {
      if (!cloudGroup) return;
      cloudGroup.children.forEach(c => {
        c.position.x += c.userData.speed * dt;
        siteWrapCloud(c);
      });
    }

// The old round tree (used only if js/realism.js is missing)
function roundCartoonTree(trunkMat, leafColor) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 8), trunkMat);
      trunk.position.y = 0.7;
      trunk.castShadow = true;
      tree.add(trunk);
      const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.8 });
      leafMat.userData.seasonal = 'leaf'; // js/seasons.js turns it with the seasons
      [[0, 1.9, 0, 1.05], [0.55, 1.6, 0.2, 0.7], [-0.5, 1.65, -0.15, 0.75]].forEach(([lx, ly, lz, r]) => {
        const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), leafMat);
        blob.position.set(lx, ly, lz);
        blob.castShadow = true;
        tree.add(blob);
      });
      return tree;
    }

// Is the ground here steeper than `limit` (rise over run)? Trees and rocks never stand on a cliff face.
// How much snow stays on ground with this normal (its up component): all of it on gentle ground,
// none on cliff faces steeper than about 47 degrees, which show bare rock even in winter
function snowHoldsOn(ny) {
      const t = Math.max(0, Math.min(1, (ny - 0.68) / 0.14));
      return t * t * (3 - 2 * t);
    }

function groundTooSteep(x, z, limit = 0.85, e = 0.8) {
      const h = getAnalyticalGroundHeight;
      return Math.max(Math.abs(h(x + e, z) - h(x - e, z)), Math.abs(h(x, z + e) - h(x, z - e))) / (2 * e) > limit;
    }

// The lowest ground under a trunk, so it never hangs over the downhill side of a slope
function groundUnderTrunk(x, z, r = 0.3) {
      const h = getAnalyticalGroundHeight;
      return Math.min(h(x, z), h(x + r, z), h(x - r, z), h(x, z + r), h(x, z - r));
    }

// Deciduous trees, flowers and boulders around the valley (kept off paths and buildings)
// Jeremiah (2026-12-14): no trees in front of the Workshop. The frontage of the hangar and the Workshop (their
// fronts, the apron and the lane, out to the road) and the vehicle yard's lot west of the hangar are kept clear
// for a real-size crown (an 8 m broadleaf, about 8 m across: 6.4 units out from its trunk), so no crown overhangs
// them or hides the doors from the road. A tree there is not built; it still takes its draws from the seeded
// sequence and its id, so every other tree keeps its place and id.
const WORKSHOP_TREE_CLEAR = { crown: 6.4, rects: [
  { minX: 20.6, maxX: 66.0, minZ: -8.0, maxZ: 14.0 },        // the hangar's and the Workshop's fronts, the apron, the lane
  { minX: -6.2, maxX: 17.4, minZ: -31.0, maxZ: -3.0 }        // the vehicle yard's lot west of the hangar
] };
// (except a tree his save has built in or on: a treehouse, or a build sited at the tree, keeps its tree)
function valleyTreeHosted(id) {
      if (typeof state === 'undefined' || !state) return false;
      return (state.projects || []).some(p => p && p.treeId === id) || (state.buildProjects || []).some(p => p && p.site && p.site.treeId === id);
    }
function inWorkshopTreeClear(x, z) {
      const c = WORKSHOP_TREE_CLEAR.crown;
      return WORKSHOP_TREE_CLEAR.rects.some(r => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ)) < c);
    }

function buildValleyScenery3D() {
      const leafColors = [0x4cc93b, 0x7ad94a, 0x36b37e, 0xf2a93b];
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 });
      // (boxes use the circle their building had before (placeR / legacy), so every seeded tree keeps its spot and id)
      // (a tree left out in front of the Workshop still spaces the trees after it, as if it stood: ghosts)
      const ghosts = [];
      const clearOf = (x, z, r) => !ghosts.some(g => Math.hypot(x - g.x, z - g.z) < g.r + r) && !worldObstacles.some(o => o.legacy ? o.legacy.some(c => Math.hypot(x - c.x, z - c.z) < c.r + r) : Math.hypot(x - o.x, z - o.z) < (o.placeR ?? o.r) + r)
        && !Object.values(TOWN_LOCATIONS).some(l => Math.hypot(x - l.x, z - l.z) < r + 2.2)
        && !(typeof inParkingArea === 'function' && inParkingArea(x, z, r))
        && !onKeloRoad(x, z, r) && !(typeof inTown === 'function' && inTown(x, z) && z < valleyFootZ(x) + 6) && z < 7.5;
      // Seeded, so every tree is in the same place each visit and can be chopped for good (js/landscape.js)
      const treeRng = makeRng('kelo1-valley-trees');
      let placed = 0;
      for (let i = 0; i < 140 && placed < 26; i++) {
        const x = Math.round((treeRng() - 0.5) * 64 * 10) / 10;
        const z = Math.round((-11 + treeRng() * 18) * 10) / 10;
        if (!clearOf(x, z, 1.4) || Math.hypot(x + 9.5, z + 7.8) < 5) continue;
        if (inWorkshopTreeClear(x, z) && !valleyTreeHosted('tree-' + placed)) { treeRng(); ghosts.push({ x, z, r: 0.75 }); placed++; continue; }
        const gy = groundUnderTrunk(x, z);
        // Its shape has its own seed, so the placement sequence (and every tree's id) stays the same
        const tree = typeof buildNaturalLeafyTree === 'function' ? buildNaturalLeafyTree(makeRng('kelo1-tree-shape-' + placed), placed) : roundCartoonTree(trunkMat, leafColors[placed % leafColors.length]);
        tree.position.set(x, gy, z);
        tree.rotation.y = treeRng() * Math.PI;
        scene.add(tree);
        const obstacle = { x, z, r: 0.75 };
        worldObstacles.push(obstacle);
        valleyTrees.push({ id: 'tree-' + placed, x, z, group: tree, obstacle });
        placed++;
      }
      // The wider valley east and west has its own woods (separate ids, so older saves keep their chopped trees)
      const outerRng = makeRng('kelo1-outer-valley-trees');
      let outer = 0;
      for (let i = 0; i < 120 && outer < 22; i++) {
        const side = outerRng() < 0.5 ? -1 : 1;
        const x = Math.round(side * (34 + outerRng() * 24) * 10) / 10;
        const z = Math.round((-11 + outerRng() * 18) * 10) / 10;
        if (!clearOf(x, z, 1.4)) continue;
        if (inWorkshopTreeClear(x, z) && !valleyTreeHosted('tree-o' + outer)) { outerRng(); ghosts.push({ x, z, r: 0.75 }); outer++; continue; }
        const tree = typeof buildNaturalLeafyTree === 'function' ? buildNaturalLeafyTree(makeRng('kelo1-outer-tree-shape-' + outer), outer + 3) : roundCartoonTree(trunkMat, leafColors[outer % leafColors.length]);
        tree.position.set(x, groundUnderTrunk(x, z), z);
        tree.rotation.y = outerRng() * Math.PI;
        scene.add(tree);
        const obstacle = { x, z, r: 0.75 };
        worldObstacles.push(obstacle);
        valleyTrees.push({ id: 'tree-o' + outer, x, z, group: tree, obstacle });
        outer++;
      }

      // Little flower patches and smooth boulders (decor only, small enough to walk past)
      const petalColors = [0xff5d8f, 0xffd23f, 0xffffff, 0xa78bfa, 0xff8c42];
      const flowerSpots = [];
      for (let i = 0; i < 70; i++) {
        const x = (Math.random() - 0.5) * 60;
        const z = -10 + Math.random() * 17;
        if (!clearOf(x, z, 0.4) || (typeof workshopSlabTopAt === 'function' && workshopSlabTopAt(x, z) !== null)) continue;   // (nor out of the hangar's concrete apron: his airplane's wings stopped at them)
        // js/scatter.js draws them all as one instanced mesh
        if (typeof scatValleyFlowers === 'function') { flowerSpots.push({ x, z, color: petalColors[i % petalColors.length] }); continue; }
        const gy = getAnalyticalGroundHeight(x, z);
        const flower = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x2f9e44 }));
        stem.position.y = 0.15;
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: petalColors[i % petalColors.length], roughness: 0.7 }));
        bloom.position.y = 0.32;
        flower.add(stem, bloom);
        flower.position.set(x, gy, z);
        scene.add(flower);
      }
      // (a real patch where he goes to look at them: one small flower stood there, BUG-669, js/readydeeds.js)
      if (typeof FLOWER_PATCH !== 'undefined') FLOWER_PATCH.clumps.forEach(([dx, dz], i) => { const x = FLOWER_PATCH.x + dx, z = FLOWER_PATCH.z + dz; if (clearOf(x, z, 0.3)) flowerSpots.push({ x, z, color: petalColors[i % petalColors.length] }); });
      if (flowerSpots.length) scatValleyFlowers(flowerSpots);
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x8d877d, roughness: 0.85 });
      if (typeof finishMaterial === 'function') finishMaterial(rockMat, 'stone');
      for (let i = 0; i < 14; i++) {
        const x = (Math.random() - 0.5) * 60;
        const z = -10 + Math.random() * 17;
        if (!clearOf(x, z, 1.0) || groundTooSteep(x, z)) continue;
        const rockR = 0.4 + Math.random() * 0.4, rockGeo = new THREE.DodecahedronGeometry(rockR, 1);
        const rock = new THREE.Mesh(typeof roughenGeometry === 'function' ? roughenGeometry(rockGeo, 0.18, i + 3) : rockGeo, rockMat);
        rock.scale.y = 0.6;
        rock.position.set(x, getAnalyticalGroundHeight(x, z) + 0.15, z);
        rock.castShadow = true;
        scene.add(rock);
        if (typeof natureRock === 'function') natureRock(rock, 'boulder', i, rockR * 2, rock.position.y - 0.15); // the Blender boulder once loaded (js/naturemodels.js)
        worldObstacles.push({ x, z, r: 0.6 });
      }
    }

// --- Garden crops: each looks like what it is ---------------------------------
function buildPeachTree3D() {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0x5b3a1e }));
      trunk.position.y = 0.35;
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshStandardMaterial({ color: 0x3f7d2c, roughness: 0.8 }));
      canopy.position.y = 0.95;
      canopy.scale.set(1.2, 0.85, 0.9);
      g.add(trunk, canopy);
      const peachMat = new THREE.MeshStandardMaterial({ color: 0xffa36c, emissive: 0x7c2d12, emissiveIntensity: 0.12, roughness: 0.6 });
      for (let i = 0; i < 6; i++) {
        const peach = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), peachMat);
        const a = (i / 6) * Math.PI * 2;
        peach.position.set(Math.cos(a) * 0.55, 0.8 + (i % 2) * 0.18, Math.sin(a) * 0.4);
        g.add(peach);
      }
      return g;
    }

function buildTomatoVines3D() {
      const g = new THREE.Group();
      const stakeMat = new THREE.MeshStandardMaterial({ color: 0xc8a165 });
      const vineMat = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.8 });
      const tomatoMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.05 });
      [-0.5, 0, 0.5].forEach((x, i) => {
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), stakeMat);
        stake.position.set(x, 0.55, 0);
        const vine = new THREE.Mesh(new THREE.TorusKnotGeometry(0.1, 0.03, 40, 6, 2, 5), vineMat);
        vine.position.set(x, 0.55, 0);
        vine.scale.set(1, 3.2, 1);
        g.add(stake, vine);
        for (let t = 0; t < 3; t++) {
          const tomato = new THREE.Mesh(new THREE.SphereGeometry(0.1 + (t % 2) * 0.03, 10, 8), tomatoMat);
          tomato.position.set(x + (t % 2 ? 0.13 : -0.12), 0.3 + t * 0.25 + i * 0.03, 0.08);
          tomato.scale.y = 0.85;
          g.add(tomato);
        }
      });
      return g;
    }

function buildCarrotRow3D() {
      const g = new THREE.Group();
      const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.8 });
      for (let i = 0; i < 6; i++) {
        const x = -0.6 + (i % 3) * 0.6;
        const z = i < 3 ? -0.25 : 0.25;
        // Orange shoulder poking out of the soil, with a feathery green top
        const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 8), carrotMat);
        carrot.rotation.x = Math.PI;
        carrot.position.set(x, 0.05, z);
        g.add(carrot);
        for (let l = 0; l < 3; l++) {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 4), leafMat);
          leaf.position.set(x + (l - 1) * 0.05, 0.38, z);
          leaf.rotation.z = (l - 1) * 0.35;
          g.add(leaf);
        }
      }
      return g;
    }

function buildBlueberryBushes3D() {
      const g = new THREE.Group();
      const bushMat = new THREE.MeshStandardMaterial({ color: 0x1f5135, roughness: 0.85, flatShading: true });
      const berryMat = new THREE.MeshStandardMaterial({ color: 0x3b4cca, roughness: 0.3, emissive: 0x111a55, emissiveIntensity: 0.2 });
      [-0.4, 0.4].forEach(x => {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), bushMat);
        bush.position.set(x, 0.32, 0);
        bush.scale.y = 0.8;
        g.add(bush);
        for (let b = 0; b < 9; b++) {
          const berry = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), berryMat);
          const a = b * 2.4;
          berry.position.set(x + Math.cos(a) * 0.33, 0.2 + (b % 3) * 0.14, Math.sin(a) * 0.3);
          g.add(berry);
        }
      });
      return g;
    }

// --- Buildings ------------------------------------------------------------------
function buildCafe3D() {
      // Modelled in its own small units and scaled to real size (TOWN_BUILDINGS, js/agent.js)
      const B = TOWN_BUILDINGS.cafe, cx = B.x, cz = B.z, S = B.scale;
      const gy = getAnalyticalGroundHeight(cx, cz);
      const cafe = new THREE.Group();
      cafe.position.set(cx, gy, cz);
      cafe.scale.setScalar(S);
      const walls = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 2.8), new THREE.MeshStandardMaterial({ color: 0xeadcc2, roughness: 0.8 }));
      walls.position.y = 1.2;
      walls.castShadow = true;
      walls.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.25, 3.1), new THREE.MeshStandardMaterial({ color: 0x5c3a2a }));
      roof.position.y = 2.52;
      // Striped awning over the front
      const awning = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.9), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xf8fafc : 0xea580c }));
        stripe.position.set(-1.62 + i * 0.54, 0, 0);
        awning.add(stripe);
      }
      awning.position.set(0, 1.95, 1.75);
      awning.rotation.x = 0.35;
      // A real door: 2.1 m clear over the floor inside (INTERIOR_SPECS.cafe: floor 0.24 + 1.4 model units)
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.64, 0.06), new THREE.MeshStandardMaterial({ color: 0x7c2d12 }));
      door.position.set(0.9, 0.82, 1.42);
      const K = typeof bldKit === 'function' ? bldKit() : null;
      const windowMat = K ? K.litGlass : new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.35 });
      const shopWindow = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.06), windowMat);
      shopWindow.position.set(-0.7, 1.05, 1.42);
      const sign = makeSignMesh('BEAN & BYTE CAFE', { scale: 2.4, bg: '#7c2d12', fg: '#fde68a', width: 2.8, height: 0.42 });
      sign.position.set(0, 2.2, 1.43);
      // Giant coffee cup on the roof so it reads from far away
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.6, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 }));
      cup.position.set(-1.1, 2.95, 0);
      const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x4a2c17 }));
      coffee.position.set(-1.1, 3.24, 0);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 16), cup.material);
      handle.position.set(-0.6, 2.95, 0);
      // Patio table with an umbrella: furniture size (TOWN_FURNITURE_SCALE), not the building's
      const patio = new THREE.Group();
      patio.position.set(-1.3, 0, 2.1);
      patio.scale.setScalar(TOWN_FURNITURE_SCALE / S);
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      table.position.set(0, 0.75, 0);
      const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      tableLeg.position.set(0, 0.37, 0);
      const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xea580c }));
      umbrella.position.set(0, 1.85, 0);
      const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), tableLeg.material);
      umbrellaPole.position.set(0, 1.3, 0);
      patio.add(table, tableLeg, umbrella, umbrellaPole);
      cafe.add(walls, roof, awning, door, shopWindow, sign, cup, coffee, handle, patio);
      // Details at the house's level (js/materials.js kit): base, corner boards, framed shop window and
      // side windows, a door casing with a handle and step, eaves with gutters, lamps and a planter
      if (K) {
        bldBase(cafe, 3.8, 2.8, 2.4);
        const front = bldFace(cafe, 'front', 3.8, 2.8);
        front.userData.interiorPart = 'front'; // hidden while he is inside (js/interiors.js)
        bldWindow(front, -0.7, 1.05, 1.6, 0.9, { noGlass: true, frame: K.darkTrim });
        bldDoor(front, 0.9, 0.8, 1.64, { frame: K.darkTrim });
        bldLamp(front, 1.55, 1.75);
        bldPlanter(front, -0.7, 1.5);
        bldPlanter(front, 1.52, 0.55);
        [-1.75, 1.75].forEach(x => bldBox(front, 0.05, 0.36, 0.42, K.darkMetal, x, 1.85, 0.22));
        ['left', 'right'].forEach(side => {
          const f = bldFace(cafe, side, 3.8, 2.8);
          bldWindow(f, 0, 1.3, 0.9, 0.75);
          bldLamp(f, 0.95, 1.9);
          bldPlanter(f, -0.75, 0.8);
        });
        const back = bldFace(cafe, 'back', 3.8, 2.8);
        bldWindow(back, 0.8, 1.35, 0.7, 0.6);
        bldEaves(cafe, 3.8, 2.8, 2.52, { overhang: 0.15, fascia: K.darkTrim, fasciaH: 0.28 });
        bldFinish(cafe, [sign]);
      }
      // Hollow walls with a room inside, the front and the roof come off while he is in there (js/interiors.js)
      if (typeof interiorSetup === 'function') interiorSetup('cafe', cafe, { body: walls, front: [awning, door, shopWindow, sign], roof: [roof, cup, coffee, handle] });
      // Stucco walls, a steel roof and a wooden door (js/materials.js)
      if (typeof dressBuilding === 'function') dressBuilding(cafe, [[walls.material, 'plaster', 2], [roof.material, 'metalroof', 2], [door.material, 'paintedwood']]);
      // The Blender model takes the static shell's place once it loads (js/buildingmodels.js)
      // (the roof's cup sign is in the model's roof; the patio table is the first patio set's stand-in below)
      if (typeof buildingModelAttachRoom === 'function') buildingModelAttachRoom('cafe', cafe, [sign, patio]);
      cafeDoorHang(cafe);
      scene.add(cafe);
      // Solid walls (3.8 x 2.8 model units); he stands at the counter door out front. The patio sets are their footprints (below).
      addObstacle(obstacleBox(cx, cz, 1.95 * S, 1.45 * S, { placeR: 2.3 * S, building: 'cafe', door: { x: TOWN_LOCATIONS.cafe.x, z: TOWN_LOCATIONS.cafe.z } }));

      // Outdoor bistro patio umbrellas, dusk-lit town lampposts, and lakeside pebbles/reeds
      const streetProps = new THREE.Group();
      const umbPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
      const umbTopMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7, side: THREE.DoubleSide });
      // Two patio sets (the real-size Blender bistro table and market umbrella, tools/blender/buildings/
      // cafe_patio_set.py, once its file is in; these drawn ones stand in till then). The first stands where
      // the cafe's own patio table was drawn as well (the two overlapped): that one is its stand-in too.
      // Colliders: the set's footprint (the table; the canopy is above head height), one per table and
      // nothing else (fix/world-integrity c6f31d6 also made each table and pole solid from the drawn
      // meshes: on a merge keep only this one). The east set stands 0.24 units further east than it was
      // drawn, so the cafe's door spot keeps 1.2 units of room (it had 0.96; asked for >= 0.99).
      const patioSpots = [];
      [cx - 1.3 * S, cx + 1.6 * S].forEach((ux, ui) => {
        const uz = cz + 2.2 * S, uy = getAnalyticalGroundHeight(ux, uz);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), umbPoleMat);
        pole.position.set(ux, uy + 1.1, uz); pole.castShadow = false;
        const top = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.42, 8), umbTopMat);
        top.position.set(ux, uy + 2.25, uz); top.castShadow = false;
        const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        tbl.position.set(ux, uy + 0.72, uz); tbl.castShadow = false;
        streetProps.add(pole, top, tbl);
        const foot = typeof buildingPropObstacles === 'function' ? buildingPropObstacles('cafe-patio-set.glb', ux, uz) : [];
        if (foot.length) foot.forEach(o => worldObstacles.push(o)); else worldObstacles.push({ x: ux, z: uz, r: 0.6 * TOWN_FURNITURE_SCALE });
        patioSpots.push({ x: ux, y: uy, z: uz, ry: 0, fallback: ui === 0 ? [pole, top, tbl, patio] : [pole, top, tbl] });
      });
      if (typeof buildingPropModel === 'function') buildingPropModel('cafe-patio-set.glb', streetProps, patioSpots);
      // Dusk-lit town lampposts along Main Street and Shore Promenade
      const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfbbf24, emissiveIntensity: 0.05 });
      // (-15.2 rather than -14: Garden Lane runs north from Main Street at x -13.4, 1.6 wide; each post is an
      // obstacle he walks round)
      // The three on the Shore Promenade stand where the shop models leave room (their fronts, awnings,
      // canopies and the patio umbrellas reach over the promenade's landward edge, so posts at x -18, -2
      // and 12 went through the Bean & Byte, NetNode and Post Office fronts): west of the cafe's patio, between
      // the cafe and NetNode (east of Garden Lane), and at the promenade's east end past the Post Office (north
      // of its pickup table). NetNode Lane fills the gap between NetNode and the Post Office. Each globe's light
      // is at least 2.5 units from any building, so no wall by it is blown out. Measured from the models'
      // bounds: tests/town-lamp-clearance.test.js.
      // Each is the real-size Blender post-top lamp (tools/blender/buildings/town_lamppost.py: a 3.66 m post
      // and an acorn globe) once its file is in; its collider is the model's footprint (the cast base). The
      // globe wears lampBulbMat, lit at dusk by the same hook, so its glow and switching are as before.
      const lampDusk = () => {
        const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
        lampBulbMat.emissiveIntensity = 0.05 + dark * 1.5;
      };
      if (typeof keloEveryFrame === 'function') keloEveryFrame(lampDusk);   // (not only while the first lamp is drawn: with that one out of view all kept the brightness of another hour)
      const lampSpots = [];
      [[-24, -5.0], [-15.2, -5.0], [-4, -5.0], [7.7, -5.0], [-26.6, 5.2], [-10, 5.2], [19.8, 4.6]].forEach(([lx, lz], li) => {
        const ly = getAnalyticalGroundHeight(lx, lz);
        const foot = typeof buildingPropObstacles === 'function' ? buildingPropObstacles('town-lamppost.glb', lx, lz) : [];
        if (foot.length) foot.forEach(o => worldObstacles.push(o)); else worldObstacles.push({ x: lx, z: lz, r: 0.25 });
        const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.9, 6), umbPoleMat);
        lp.position.set(lx, ly + 1.45, lz); lp.castShadow = false;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lampBulbMat);
        head.position.set(lx, ly + 2.95, lz); head.castShadow = false;
        if (li === 0) head.onBeforeRender = lampDusk;
        streetProps.add(lp, head);
        lampSpots.push({ x: lx, y: ly, z: lz, ry: 0, fallback: [lp, head] });
      });
      if (typeof buildingPropModel === 'function') buildingPropModel('town-lamppost.glb', streetProps, lampSpots, { mats: { town_lamp_globe: lampBulbMat }, hooks: { town_lamp_globe: lampDusk } });
      // The promenade's posts are its street lamps: each takes a pooled light in its globe (js/roads.js; the
      // pool's size is unchanged, so the number of lights in the scene is too)
      const townLampCfg = typeof KELO_LIGHTING !== 'undefined' && KELO_LIGHTING.lamps.townLamp;
      if (townLampCfg && typeof valleyStreetLightsAddLamps === 'function') {
        valleyStreetLightsAddLamps(lampSpots.filter(sp => sp.z > 0).map(sp => ({ lx: sp.x, lgy: sp.y, lz: sp.z, h: townLampCfg.height, cfg: townLampCfg })));
      }
      // Lakeside pebble strip & reeds along SITE.lake.shoreZ
      const shoreZ = typeof SITE !== 'undefined' && SITE.lake ? SITE.lake.shoreZ : 7.5;
      const pebMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 });
      const reedMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 });
      reedMat.userData.solidPass = 'reeds bend aside';   // (js/solid.js)
      for (let rx = -34; rx <= 26; rx += 3.2) {
        const rz = offShorePaving(rx, siteShoreZ(rx) + Math.sin(rx * 0.7) * 0.45);
        if (shoreGroundEdge(rx + 0.2, rz) < 0.8 || Math.abs(rx - 24) < 3.6) continue;   // (none on the shore's gravel, nor where boats are launched)
        const ry = getAnalyticalGroundHeight(rx, rz);
        const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + (Math.abs(rx) % 3) * 0.06, 0), pebMat);
        peb.scale.set(1.4, 0.45, 1.1); peb.position.set(rx, ry + 0.04, rz); peb.castShadow = false;
        streetProps.add(peb);
        if (typeof natureRock === 'function') natureRock(peb, 'pebble', Math.round(rx * 10), (0.22 + (Math.abs(rx) % 3) * 0.06) * 2.8, ry); // (js/naturemodels.js)
        if (Math.abs(rx) > 6 && Math.floor(Math.abs(rx)) % 2 === 0) {
          const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.95, 5), reedMat);
          reed.position.set(rx + 0.4, ry + 0.45, offShorePaving(rx + 0.4, rz + 0.35)); reed.rotation.z = Math.sin(rx) * 0.12; reed.castShadow = false;
          streetProps.add(reed);
          if (typeof natureReed === 'function') natureReed(reed, ry); // a real-size cattail clump once loaded (js/naturemodels.js)
        }
      }
      scene.add(streetProps);
    }

// What grows or lies along the water stands clear of the promenade's paving, in the shallows before it (reeds and stones stood up through the slabs)
function offShorePaving(x, z, off = 0.45) {
      const r = typeof keloRoadAt === 'function' ? keloRoadAt(x, z, off) : null;
      return r && r.id === 'shore_promenade' ? r.pts[0][1] + r.w / 2 + off : z;
    }

function buildNetNode3D() {
      const B = TOWN_BUILDINGS.cyber, cx = B.x, cz = B.z, S = B.scale;
      const gy = getAnalyticalGroundHeight(cx, cz);
      const net = new THREE.Group();
      net.position.set(cx, gy, cz);
      net.scale.setScalar(S);
      const obsidian = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.55, roughness: 0.3 });
      const slatePanel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.35 });
      const cyanTrim = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x22d3ee, emissiveIntensity: 1.0, roughness: 0.2 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.5, 3.0), obsidian);
      body.position.y = 1.25;
      body.castShadow = true;
      body.receiveShadow = true;
      // Full-height tinted glass curtain wall with glowing screens behind
      const glass = new THREE.Mesh(new THREE.BoxGeometry(2.66, 1.85, 0.05), new THREE.MeshStandardMaterial({ color: 0x67e8f9, roughness: 0.05, metalness: 0.25, emissive: 0x0891b2, emissiveIntensity: 0.22, transparent: true, opacity: 0.55 }));
      glass.position.set(-0.47, 1.0, 1.52);   // (up to the doorway's edge, 0.87: it went right across it, he walked through the pane and the camera after him stood before it)
      const screenMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const frontScreens = [-1.4, -0.55, 0.3].map(x => {   // (beside the doorway, 0.9 to 1.7: the third hung in it, he walked out through it)
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.42), screenMat);
        screen.position.set(x, 1.2, 1.56);
        net.add(screen);
        return screen;
      });
      const netRoof = new THREE.Group();
      netRoof.userData.interiorPart = 'roof';
      net.add(netRoof);
      // Angular modern light-blade portal framing the facade & wrapping onto the roof
      [-1.96, 1.96].forEach(bx => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.68, 0.42), slatePanel);
        blade.position.set(bx, 1.34, 1.48); blade.userData.interiorPart = 'front'; net.add(blade);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.56, 0.06), cyanTrim);
        led.position.set(bx, 1.34, 1.71); led.userData.interiorPart = 'front'; net.add(led);
      });
      const sign = makeSignMesh('NETNODE // CYBER', { scale: 2.4, bg: '#090d16', fg: '#22d3ee', width: 3.4, height: 0.42 });
      sign.position.set(0, 2.34, 1.62);
      // Cantilevered razor-thin tech canopy with cyan edge strip
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.09, 0.85), slatePanel);
      canopy.position.set(0, 2.04, 1.88); canopy.castShadow = true;
      const canopyLed = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.04, 0.06), cyanTrim);
      canopyLed.position.set(0, 2.01, 2.3);
      // Animated sliding glass entry door (right bay x = 1.3)
      const slideDoor = new THREE.Group();
      slideDoor.userData.interiorPart = 'front';
      slideDoor.userData.solidDoor = true;
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.76, 0.06), obsidian);
      const doorPane = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.6), new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0891b2, emissiveIntensity: 0.25, transparent: true, opacity: 0.5 }));
      doorPane.position.z = 0.035;
      const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.55, 0.05), cyanTrim);
      doorHandle.position.set(-0.28, -0.05, 0.05);
      slideDoor.add(doorFrame, doorPane, doorHandle);
      slideDoor.position.set(1.3, 0.9, 1.57);
      let netDoorOpen = 0, netDoorLast = null;
      const netDoorFrame = () => {
        const p = state.botPos || { x: 999, z: 999 };
        const near = Math.hypot(p.x - TOWN_LOCATIONS.cyber.x, p.z - TOWN_LOCATIONS.cyber.z) < 2.6 || (typeof fcamInDoorway === 'function' && fcamInDoorway(TOWN_LOCATIONS.cyber)) || (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.site && indoorTrip.site.key === 'interior-cyber');
        const now = performance.now(), dt = netDoorLast === null ? 1 / 60 : Math.min(0.1, (now - netDoorLast) / 1000);
        netDoorLast = now;
        netDoorOpen = doorEase(netDoorOpen, near ? 1 : 0, 6 * dt);
        slideDoor.position.x = 1.3 - netDoorOpen * 0.78;
      };
      keloEveryFrame(netDoorFrame);   // (also when it is out of the picture: shut, it stops him, js/solid.js)
      // Modern rooftop: frosted glass skylight atrium, scanning dish, and fiber-optic data mast
      const skyBox = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.28, 1.2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0891b2, emissiveIntensity: 0.35, transparent: true, opacity: 0.7 }));
      skyBox.position.set(-0.4, 2.66, 0.1);
      skyBox.userData.interiorPart = 'roof';
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide, metalness: 0.5 }));
      dish.position.set(1.25, 2.75, -0.5);
      dish.rotation.x = -0.9;
      dish.onBeforeRender = () => { dish.rotation.z = Math.sin(performance.now() * 0.0005) * 0.45; };
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
      antenna.position.set(-1.4, 3.25, -0.6);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      beacon.position.set(-1.4, 4.02, -0.6);
      beacon.onBeforeRender = () => { beacon.visible = Math.floor(performance.now() / 650) % 2 === 0; };
      net.add(body, glass, sign, canopy, canopyLed, slideDoor, skyBox, dish, antenna, beacon);
      if (typeof bldKit === 'function') {
        const K = bldKit();
        bldBase(net, 4.2, 3.0, 2.5, { corners: false, footMat: K.darkMetal });
        const front = bldFace(net, 'front', 4.2, 3.0);
        front.userData.interiorPart = 'front';
        bldWindow(front, 0, 1.0, 3.6, 1.85, { noGlass: true, frame: K.darkMetal, mullions: false, sill: false });
        [-0.9, 0.9].forEach(x => bldBox(front, 0.05, 1.85, 0.06, K.darkMetal, x, 1.0, 0.05));
        bldBox(front, 4.0, 0.1, 0.34, K.concrete, 0, 0.05, 0.17);
        ['left', 'right'].forEach(side => {
          const f = bldFace(net, side, 4.2, 3.0);
          bldWindow(f, 0, 1.45, 1.5, 0.85, { frame: K.darkMetal, sill: false });
          bldBox(f, 2.9, 0.06, 0.04, cyanTrim, 0, 2.15, 0.03);
        });
        const back = bldFace(net, 'back', 4.2, 3.0);
        bldWindow(back, 0, 1.45, 1.8, 0.8, { frame: K.darkMetal, sill: false });
        bldEaves(net, 4.2, 3.0, 2.54, { overhang: 0.08, fascia: K.darkMetal, fasciaH: 0.14, gutters: false });
        bldBox(netRoof, 0.9, 0.45, 0.7, K.darkMetal, 0.9, 2.75, -0.7);
        bldFinish(net, [sign, slideDoor]);
      }
      if (typeof interiorSetup === 'function') interiorSetup('cyber', net, { body, front: [glass, sign, canopy, canopyLed, slideDoor, ...frontScreens], roof: [skyBox, dish, antenna, beacon] });
      if (typeof buildingModelAttachRoom === 'function') buildingModelAttachRoom('cyber', net, [sign, slideDoor, ...frontScreens, dish, beacon]);
      scene.add(net);
      // Its walls (4.2 x 3.0 model units): he walks up to the glass front, never through a corner
      addObstacle(obstacleBox(cx, cz, 2.12 * S, 1.52 * S, { placeR: 2.5 * S, building: 'cyber', door: { x: TOWN_LOCATIONS.cyber.x, z: TOWN_LOCATIONS.cyber.z } }));
    }

// The Okanagan Post Office, where mail for Kelo-1 waits and his letters go out
function buildPostOffice3D() {
      const B = TOWN_BUILDINGS.post_office, cx = B.x, cz = B.z, S = B.scale;
      const gy = getAnalyticalGroundHeight(cx, cz);
      const po = new THREE.Group();
      po.position.set(cx, gy, cz);
      po.scale.setScalar(S);

      const concrete = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
      const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.32 });
      const cedar = new THREE.MeshStandardMaterial({ color: 0xb47b48, roughness: 0.65 });
      const brushed = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.28 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 3.2), concrete);
      body.position.y = 1.3;
      body.castShadow = true;
      body.receiveShadow = true;
      // Modern cantilevered flat roof with charcoal fascia, cedar soffit, and frosted skylight
      const roof = new THREE.Group();
      roof.userData.interiorPart = 'roof';
      const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.2, 3.85), darkSteel);
      roofSlab.position.set(0, 2.7, 0.12);
      const roofSoffit = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.04, 3.7), cedar);
      roofSoffit.position.set(0, 2.59, 0.12);
      const skylight = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.2), new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.2, transparent: true, opacity: 0.7 }));
      skylight.position.set(0, 2.86, -0.1);
      roof.add(roofSlab, roofSoffit, skylight);
      const K = typeof bldKit === 'function' ? bldKit() : null;
      // Modern animated sliding glass & brushed-steel double door
      const door = new THREE.Group();
      door.userData.interiorPart = 'front';
      door.position.set(0, 0, 1.62);
      const leafGlass = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x0284c7, emissiveIntensity: 0.15, transparent: true, opacity: 0.55 });
      const makeSlideLeaf = (side) => {
        const lg = new THREE.Group();
        lg.userData.solidDoor = true;
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.62, 0.05), darkSteel);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.46), leafGlass);
        gl.position.z = 0.03;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.04), brushed);
        bar.position.set(-side * 0.14, 0, 0.04);
        lg.add(fr, gl, bar);
        lg.position.set(side * 0.23, 0.86, 0);
        door.add(lg);
        return lg;
      };
      const poLeafL = makeSlideLeaf(-1), poLeafR = makeSlideLeaf(1);
      let poDoorOpen = 0, poDoorLast = null;
      const poDoorFrame = () => {
        const p = state.botPos || { x: 999, z: 999 };
        const near = Math.hypot(p.x - TOWN_LOCATIONS.post_office.x, p.z - TOWN_LOCATIONS.post_office.z) < 2.6 || (typeof fcamInDoorway === 'function' && fcamInDoorway(TOWN_LOCATIONS.post_office)) || (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.site && indoorTrip.site.key === 'interior-post_office');
        const now = performance.now(), dt = poDoorLast === null ? 1 / 60 : Math.min(0.1, (now - poDoorLast) / 1000);
        poDoorLast = now;
        poDoorOpen = doorEase(poDoorOpen, near ? 1 : 0, 6 * dt);
        poLeafL.position.x = -0.23 - poDoorOpen * 0.42;
        poLeafR.position.x = 0.23 + poDoorOpen * 0.42;
      };
      keloEveryFrame(poDoorFrame);
      // Sleek cantilevered steel entry canopy + live gold mail-waiting LED bar
      const portico = new THREE.Group();
      portico.userData.interiorPart = 'front';
      const canopySlab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.82), darkSteel);
      canopySlab.position.set(0, 2.02, 1.98); canopySlab.castShadow = true;
      const mailBeaconMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.1, roughness: 0.25 });
      const mailBeacon = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.04, 0.05), mailBeaconMat);
      mailBeacon.userData.interiorPart = 'front';
      mailBeacon.position.set(0, 2.0, 2.38);
      mailBeacon.onBeforeRender = () => {
        const hasMail = Array.isArray(state.mailbox) && state.mailbox.length > 0;
        mailBeaconMat.emissiveIntensity = hasMail ? (1.2 + Math.sin(performance.now() * 0.008) * 0.8) : 0.12;
      };
      portico.add(canopySlab);
      // (two equal 0.1875 m rises: the ground, this step at 0.125 model units, the floor inside at 0.25)
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.125, 0.65), darkSteel);
      step.position.set(0, 0.0625, 1.88);
      const poWinMat = K ? K.litGlass : new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x0284c7, emissiveIntensity: 0.2 });
      const frontWins = [-1.45, 1.45].map(wx => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 0.06), poWinMat);
        win.position.set(wx, 1.15, 1.62);
        po.add(win);
        return win;
      });
      const sign = makeSignMesh('POST OFFICE · HUB', { scale: 2.4, bg: '#0f172a', fg: '#f8fafc', width: 2.8, height: 0.42 });
      sign.position.set(0, 2.34, 1.66);

      // Sleek brushed-steel flagpole and modern red/blue parcel drop kiosks
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 4.2, 8), brushed);
      pole.position.set(2.5, 2.1, 1.6);
      // (a real cloth: it waves from the pole outward in the wind and droops when there is little, js/matterstate.js)
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55, 14, 5), new THREE.MeshStandardMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
      flag.position.set(2.95, 3.85, 1.6);
      if (typeof surfaceDress === 'function') { flag.geometry = surfaceUVs(flag.geometry, 'nylon', { x: 1.5, y: 1.5, z: 1.5 }); surfaceDress(flag.material, 'nylon'); }
      if (typeof clothSway === 'function') clothSway(flag.material, { edge: 'x', at: -0.45, len: 0.9, give: 0.13 });
      flag.userData.sways = true;
      const mailbox = new THREE.Group();
      const redBoxMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.35, roughness: 0.35 });
      const blueBoxMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.35, roughness: 0.35 });
      const slotMat = brushed;
      const addDropBox = (xOff, boxMat) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.96, 0.42), boxMat);
        b.position.set(xOff, 0.56, 0); b.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), darkSteel);
        cap.position.set(xOff, 1.06, 0);
        const hood = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.08), slotMat);
        hood.position.set(xOff, 0.86, 0.22);
        mailbox.add(b, cap, hood);
      };
      addDropBox(-0.26, redBoxMat);
      addDropBox(0.26, blueBoxMat);
      mailbox.position.set(-1.9, 0, 2.1);
      mailbox.scale.setScalar(TOWN_FURNITURE_SCALE / S);

      po.add(body, roof, door, portico, mailBeacon, step, sign, pole, flag, mailbox);
      if (K) {
        bldBase(po, 4.2, 3.2, 2.6, { footMat: K.darkMetal, footH: 0.2, cornerMat: darkSteel });
        const front = bldFace(po, 'front', 4.2, 3.2);
        front.userData.interiorPart = 'front';
        [-1.45, 1.45].forEach(x => bldWindow(front, x, 1.15, 0.75, 1.65, { noGlass: true, frame: darkSteel, sillMat: K.darkMetal }));
        // Modern stainless-steel 24/7 Parcel Locker wall beside the entrance
        bldBox(front, 0.46, 1.35, 0.12, brushed, -0.76, 0.92, 0.06);
        for (let lr = 0; lr < 4; lr++) bldBox(front, 0.38, 0.24, 0.02, darkSteel, -0.76, 0.42 + lr * 0.3, 0.13);
        // Horizontal cedar louver accent strip across the upper facade
        bldBox(front, 4.1, 0.14, 0.06, cedar, 0, 2.14, 0.03);
        ['left', 'right'].forEach(side => {
          const f = bldFace(po, side, 4.2, 3.2);
          [-0.75, 0.75].forEach(x => bldWindow(f, x, 1.35, 0.75, 1.25, { frame: darkSteel, sillMat: K.darkMetal }));
          bldBox(f, 3.1, 0.1, 0.04, cedar, 0, 2.2, 0.03);
        });
        const back = bldFace(po, 'back', 4.2, 3.2);
        bldWindow(back, 0, 1.4, 1.6, 1.0, { frame: darkSteel, sillMat: K.darkMetal });
        bldFinish(po, [sign, flag, mailbox, door, portico, mailBeacon]);
      }
      if (typeof interiorSetup === 'function') interiorSetup('post_office', po, { body, front: [door, portico, mailBeacon, sign, ...frontWins], roof: [roof] });
      // The Blender model takes the static shell's place once it loads (js/buildingmodels.js)
      // (the flagpole and the drop boxes are in the model's body, their colliders in its footprint)
      if (typeof buildingModelAttachRoom === 'function') buildingModelAttachRoom('post_office', po, [door, mailBeacon, sign, flag]);
      scene.add(po);
      addObstacle(obstacleBox(cx, cz, 2.12 * S, 1.62 * S, { placeR: 2.5 * S, building: 'post_office', door: { x: TOWN_LOCATIONS.post_office.x, z: TOWN_LOCATIONS.post_office.z } }), { x: cx - 1.9 * S, z: cz + 2.1 * S, r: 0.4 * TOWN_FURNITURE_SCALE });
    }

// Kelo-1's body and rig are built by buildKelo1Character3D() in js/kelo-body.js
// Upgrade his body/visor/accent materials with crisp physical clearcoat & metallic sheen while keeping skin overrides intact.
(function upgradeKeloMaterials() {
  if (typeof keloMaterials !== 'function') return;
  const origKeloMaterials = keloMaterials;
  keloMaterials = function () {
    const M = origKeloMaterials.apply(this, arguments);
    if (M.shell && M.shell.isMeshPhysicalMaterial) {
      M.shell.envMapIntensity = Math.max(M.shell.envMapIntensity || 1, 1.25);
      if (M.shell.clearcoat > 0.5) M.shell.clearcoatRoughness = Math.min(M.shell.clearcoatRoughness, 0.075);
    }
    if (M.cream && M.cream.isMeshPhysicalMaterial) {
      M.cream.envMapIntensity = Math.max(M.cream.envMapIntensity || 1, 1.12);
    }
    if (M.visor && M.visor.isMeshPhysicalMaterial) {
      M.visor.ior = 1.52;
      M.visor.reflectivity = 0.9;
      M.visor.envMapIntensity = Math.max(M.visor.envMapIntensity || 1, 1.85);
    }
    if (M.glass && M.glass.isMeshPhysicalMaterial) {
      M.glass.envMapIntensity = Math.max(M.glass.envMapIntensity || 1, 1.4);
    }
    if (M.cover && M.cover.isMeshStandardMaterial && M.cover.roughness <= 0.55) {
      M.cover.metalness = Math.max(M.cover.metalness, 0.22);
      M.cover.roughness = Math.min(M.cover.roughness, 0.44);
      M.cover.envMapIntensity = Math.max(M.cover.envMapIntensity || 1, 1.15);
    }
    if (M.frame && M.frame.isMeshStandardMaterial) {
      M.frame.metalness = Math.max(M.frame.metalness, 0.78);
      M.frame.roughness = Math.min(M.frame.roughness, 0.28);
      M.frame.envMapIntensity = Math.max(M.frame.envMapIntensity || 1, 1.3);
    }
    if (M.amber && M.amber.isMeshStandardMaterial) {
      M.amber.metalness = Math.max(M.amber.metalness, 0.28);
      M.amber.roughness = Math.min(M.amber.roughness, 0.28);
      M.amber.emissiveIntensity = Math.max(M.amber.emissiveIntensity || 0, 0.42);
    }
    return M;
  };
})();

function initEmergentCreationsLayer3D() {
      emergentCreationsGroup = new THREE.Group();
      scene.add(emergentCreationsGroup);
      // Instantiate any previously invented creations, oldest first so the newest end up last in the group
      state.inventedCreations.slice().reverse().forEach((item, revIdx) => {
        spawnEmergent3DObjectInWorld(item, revIdx === state.inventedCreations.length - 1);
      });
    }

// Remove the oldest 3D creations (and their map pins) once there are more than maxCount
function pruneEmergentCreations3D(maxCount) {
      if (!emergentCreationsGroup) return;
      let removedPin = false;
      while (emergentCreationsGroup.children.length > maxCount) {
        const oldest = emergentCreationsGroup.children[0];
        emergentCreationsGroup.remove(oldest);
        worldObstacles = worldObstacles.filter(o => o !== oldest.userData.obstacle);
        oldest.traverse(obj => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) obj.material.dispose();
        });
        if (oldest.userData.pinId && TOWN_LOCATIONS[oldest.userData.pinId]) {
          delete TOWN_LOCATIONS[oldest.userData.pinId];
          removedPin = true;
        }
      }
      if (removedPin) createPOILabelsDOM();
    }

function applyLightingPreset(idx) {
      const preset = AMBIANCE_PRESETS[idx] || AMBIANCE_PRESETS[0];
      // With the real sky each preset is simply a time of day: noon, golden hour, or night
      if (typeof applySkyPreset === 'function') {
        applySkyPreset(idx);
        return preset;
      }
      scene.background = new THREE.Color(preset.bg);
      scene.fog.color.setHex(preset.fog);
      scene.fog.density = preset.fogDensity;
      hemiLight.color.setHex(preset.hemiSky);
      hemiLight.groundColor.setHex(preset.hemiGround);
      sunLight.color.setHex(preset.sunColor);
      sunLight.intensity = preset.sunInt;
      if (skyDome) {
        skyDome.material.uniforms.topColor.value.setHex(preset.skyTop);
        skyDome.material.uniforms.horizonColor.value.setHex(preset.skyHorizon);
      }
      return preset;
    }

// The 3D model of a creation (used when welding it, carrying it, and placing it in the world)
function buildCreationGroup(creation) {
      const g = new THREE.Group();
      const col = new THREE.Color(creation.colorHex || '#38bdf8');
      const secCol = new THREE.Color(creation.secondaryColorHex || '#f59e0b');
      const archetype = creation.archetype || 'kinetic_spire';

      // Support custom multi-part 3D primitive assemblies synthesized by the AI Agent or Image-to-Weld Engine!
      if (Array.isArray(creation.parts) && creation.parts.length > 0) {
        creation.parts.forEach((p, idx) => {
          const pCol = new THREE.Color(p.color || creation.colorHex || '#38bdf8');
          const sx = p.sx || 0.5, sy = p.sy || 0.5, sz = p.sz || 0.5;
          let geo;
          if (p.shape === 'sphere') geo = new THREE.SphereGeometry(sx * 0.6, 28, 18);
          else if (p.shape === 'cylinder') geo = new THREE.CylinderGeometry(sx * 0.4, sz * 0.4, sy, 32);
          else if (p.shape === 'cone') geo = new THREE.ConeGeometry(sx * 0.55, sy, 32);
          else if (p.shape === 'torus') geo = new THREE.TorusGeometry(sx * 0.5, Math.max(0.06, sy * 0.15), 12, 40);
          else if (p.shape === 'knot') geo = new THREE.TorusKnotGeometry(sx * 0.4, 0.07, 96, 10);
          else if (p.shape === 'octahedron') geo = new THREE.OctahedronGeometry(sx * 0.55, 0);
          else if (p.shape === 'dodecahedron') geo = new THREE.DodecahedronGeometry(sx * 0.55, 0);
          else if (p.shape === 'icosahedron') geo = new THREE.IcosahedronGeometry(sx * 0.55, 0);
          else if (p.shape === 'tetrahedron') geo = new THREE.TetrahedronGeometry(sx * 0.6, 0);
          else if (p.shape === 'ring') geo = new THREE.RingGeometry(sx * 0.25, sx * 0.55, 48);
          else if (p.shape === 'lathe' && Array.isArray(p.profile)) {
            geo = new THREE.LatheGeometry(p.profile.map(([r, y]) => new THREE.Vector2(r, y)), 32);
          } else if (p.shape === 'extrude' && Array.isArray(p.outline)) {
            const outline = new THREE.Shape(p.outline.map(([x, y]) => new THREE.Vector2(x, y)));
            geo = new THREE.ExtrudeGeometry(outline, { depth: p.depth || 0.2, bevelEnabled: false });
            geo.translate(0, 0, -(p.depth || 0.2) / 2);
          } else if (p.shape === 'tube' && Array.isArray(p.path)) {
            const curve = new THREE.CatmullRomCurve3(p.path.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
            geo = new THREE.TubeGeometry(curve, Math.max(16, p.path.length * 8), p.radius || 0.08, 12, false);
          }
          else geo = new THREE.BoxGeometry(sx, sy, sz);

          const mat = new THREE.MeshStandardMaterial({
            color: pCol,
            metalness: p.metalness ?? 0.78,
            roughness: p.roughness ?? 0.22,
            emissive: p.emissive ? pCol : new THREE.Color(0x000000),
            emissiveIntensity: p.emissive ? 0.45 : 0,
            // Open shapes (lathe profiles, rings) need both faces so they don't vanish from behind
            side: (p.shape === 'lathe' || p.shape === 'ring') ? THREE.DoubleSide : THREE.FrontSide
          });
          const m = new THREE.Mesh(geo, mat);
          m.position.set(p.x || 0, p.y ?? (0.3 + idx * 0.35), p.z || 0);
          m.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
          m.castShadow = true;
          if (p.spin) m.userData.spin = true;
          m.userData.part = p; // read by finishCreationLook (js/materials.js)
          g.add(m);
        });
      } else if (archetype === 'gold_drill_rig') {
        // Autonomous Mountain Gold Drilling Derrick & Extracted Gold Nuggets!
        const frameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.28 });
        const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.2 });
        const derrick = withPaint(new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 4), frameMat), 'painted');
        derrick.position.y = 1.1;
        const drillBit = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.03, 1.9, 8), steelMat);
        drillBit.position.y = 0.95;
        drillBit.userData.spin = true;
        g.add(derrick, drillBit);
        // Gleaming gold ore nuggets unearthed around the drill hole
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.95, roughness: 0.12, emissive: 0xca8a04, emissiveIntensity: 0.25 });
        for (let n = 0; n < 5; n++) {
          const nugget = withPaint(new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (n % 2) * 0.07, 0), goldMat), 'nugget');
          const ang = (n / 5) * Math.PI * 2;
          nugget.position.set(Math.cos(ang) * 0.72, 0.16, Math.sin(ang) * 0.72);
          nugget.castShadow = true;
          g.add(nugget);
        }
      } else if (archetype === 'rail_track') {
        // 3D-Printed Narrow-Gauge Train Track Segment & Autonomous Ore Cart
        const tieMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
        const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
        for (let t = -3; t <= 3; t++) {
          const tie = withPaint(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.18), tieMat), 'wood');
          tie.position.set(0, 0.05, t * 0.36);
          g.add(tie);
        }
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.6), railMat);
        railL.position.set(-0.36, 0.12, 0);
        const railR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.6), railMat);
        railR.position.set(0.36, 0.12, 0);
        const cart = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, 0.85), new THREE.MeshStandardMaterial({ color: col, metalness: 0.6 }));
        cart.position.set(0, 0.42, 0);
        // A bed of gravel ballast under the ties
        const ballast = withPaint(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 2.7), new THREE.MeshStandardMaterial({ color: 0xffffff })), 'gravel');
        ballast.position.y = 0.01;
        g.add(railL, railR, cart, ballast);
      } else if (archetype === 'mycelium_dome') {
        // Self-healing fungal mycelium & copper thermal chamber
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
        );
        dome.userData.finish = 'mycelium';
        dome.position.y = 0.05;
        const copperCoil = new THREE.Mesh(
          new THREE.TorusGeometry(0.65, 0.06, 10, 24),
          new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.2 })
        );
        copperCoil.rotation.x = Math.PI / 2;
        copperCoil.position.y = 0.45;
        g.add(dome, copperCoil);
      } else if (archetype === 'cairn') {
        // Stacked balanced river stones, each its own shade of real rock (the top one in his chosen colour)
        const rockShades = [0x9a948a, 0x7d7a74, 0xa89f91];
        for (let i = 0; i < 4; i++) {
          const geo = new THREE.DodecahedronGeometry(0.36 - i * 0.06, 1);
          if (typeof roughenGeometry === 'function') roughenGeometry(geo, 0.08, i + 1);
          const stone = withPaint(new THREE.Mesh(
            geo,
            new THREE.MeshStandardMaterial({ color: i === 3 ? col : rockShades[i], roughness: 0.75 })
          ), 'riverstone');
          stone.position.y = 0.2 + i * 0.34;
          stone.scale.set(1.2, 0.65, 1.0);
          stone.castShadow = true;
          g.add(stone);
        }
      } else if (archetype === 'campfire_lantern') {
        // Warm glowing ember ring or lantern beacon
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.58, 0.18, 8),
          new THREE.MeshStandardMaterial({ color: 0x8a8580, roughness: 0.85 })
        );
        base.userData.finish = 'stone';
        base.position.y = 0.1;
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.65, roughness: 0.2 })
        );
        crystal.userData.finish = 'glow';
        crystal.position.y = 0.65;
        crystal.userData.spin = true;
        const light = new THREE.PointLight(col, KELO_LIGHTING.lamps.streetLamp.intensity, KELO_LIGHTING.lamps.streetLamp.distance, KELO_LIGHTING.lamps.streetLamp.decay);
        light.position.y = 0.8;
        g.add(base, crystal, light);
      } else if (archetype === 'botanical_totem') {
        // Living wood & flower arch
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.14, 1.4, 7),
          new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
        );
        stem.userData.finish = 'bark';
        stem.position.y = 0.7;
        const bloom = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.26, 0.07, 36, 8),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })
        );
        bloom.userData.finish = 'petal';
        bloom.position.y = 1.5;
        bloom.userData.spin = true;
        g.add(stem, bloom);
        // Two leaves sprouting from the stem
        [-1, 1].forEach(s => {
          const leaf = withPaint(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6), new THREE.MeshStandardMaterial({ color: 0x3f9b35 })), 'leaf');
          leaf.scale.set(1, 0.18, 0.45);
          leaf.position.set(s * 0.2, 0.75 + (s > 0 ? 0.25 : 0), 0);
          leaf.rotation.z = s * 0.5;
          g.add(leaf);
        });
      } else {
        // 'kinetic_spire' — improvised titanium/scrap sculpture that catches the wind
        const pedestal = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.42, 0.3, 8),
          new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 })
        );
        pedestal.userData.finish = 'iron';
        pedestal.position.y = 0.15;
        const spire = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.28, 0.06, 48, 8, 2, 3),
          new THREE.MeshStandardMaterial({ color: col, metalness: 0.85, roughness: 0.18 })
        );
        spire.position.y = 0.95;
        spire.userData.spin = true;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.45, 0.04, 10, 24),
          new THREE.MeshStandardMaterial({ color: secCol, metalness: 0.9, roughness: 0.15 })
        );
        ring.position.y = 0.95;
        ring.userData.spin = true;
        g.add(pedestal, spire, ring);
      }

      // Real materials: brushed or weathered metal, wood grain, stone, glowing glass, leaves (js/materials.js).
      // Item designs built from parts (no title or archetype) get their look from applyMaterialLook instead.
      if ((creation.title || creation.archetype || creation.printed) && typeof finishCreationLook === 'function') finishCreationLook(g, creation);
      return g;
    }

// Tag a mesh with the finish finishCreationLook should give it
function withPaint(m, finish) {
      m.userData.finish = finish;
      return m;
    }

function spawnEmergent3DObjectInWorld(creation, skipPin = false) {
      if (creation.inMuseum) return; // shown in the Museum instead (js/museum.js)
      if (!emergentCreationsGroup) return;
      const g = buildCreationGroup(creation);
      const groundY = getIslandGroundHeight(creation.x, creation.z);
      g.position.set(creation.x, groundY, creation.z);
      emergentCreationsGroup.add(g);
      const obstacle = { x: creation.x, z: creation.z, r: 1.0 };
      worldObstacles.push(obstacle);
      g.userData.obstacle = obstacle;

      // Also register a dynamic clickable 3D landmark pin if it's a newly discovered spot!
      const dynId = 'dyn_' + Math.round(creation.x * 10) + '_' + Math.round(creation.z * 10);
      if (!TOWN_LOCATIONS[dynId] && !skipPin) {
        g.userData.pinId = dynId;
        TOWN_LOCATIONS[dynId] = {
          id: dynId,
          name: creation.title.slice(0, 24),
          building: creation.title,
          icon: creation.emoji || '✨',
          x: creation.x,
          z: creation.z,
          labelY: groundY + 3.2,
          showPin: true,
          pinColor: 'from-fuchsia-500/90 to-indigo-600/90'
        };
        createPOILabelsDOM();
      }
    }

function createPOILabelsDOM() {
      const container = document.getElementById('poiLabelsContainer');
      container.innerHTML = '';
      poiDomElements = {};

      Object.values(TOWN_LOCATIONS).forEach(loc => {
        if (!loc.showPin) return;
        // Dynamically compute pin height above exact ground elevation so mountain pins sit above the peaks!
        loc.groundY = getIslandGroundHeight(loc.x, loc.z);
        const el = document.createElement('div');
        el.className = 'poi-label';
        el.innerHTML = `
          <div class="px-2.5 py-1 rounded-full bg-slate-950/85 text-white text-2xs font-semibold shadow flex items-center gap-1 whitespace-nowrap">
            <span>${escapeHtml(loc.icon)}</span>
            <span>${escapeHtml(loc.name)}</span>
          </div>
        `;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          handleUserLocationSuggestion(loc.id, 'pin');
        });
        container.appendChild(el);
        poiDomElements[loc.id] = el;
      });
    }

// A door on its way: k of what is left, and there when a tenth of a millimetre is left (it crept on for minutes, and nothing that keeps still things still could)
function doorEase(at, to, k) { const d = to - at; return Math.abs(d) < 1e-4 ? to : at + d * (1 - Math.exp(-k)); }
// The cafe's timber door hangs on its left side and swings in for him (it was one with the front, always shut, and he walked
// through it). The leaf, its handle and the glass in it are taken out of the front's joined shapes and hung on a hinge.
const CAFE_DOOR_AT = new THREE.Vector3();
function cafeDoorHang(cafe) {
      let hinge = null, open = 0, last = null;
      const cut = (mesh, box, into) => {   // the triangles of a mesh that lie in the box, as a mesh of its own under the hinge
        const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone(), pos = g.attributes.position, v = new THREE.Vector3(), leaf = [], rest = [];
        mesh.updateMatrix();
        for (let i = 0; i < pos.count; i += 3) {
          let inside = true;
          for (let j = 0; j < 3 && inside; j++) inside = box.containsPoint(v.fromBufferAttribute(pos, i + j).applyMatrix4(mesh.matrix));
          (inside ? leaf : rest).push(i, i + 1, i + 2);
        }
        if (!leaf.length) return;
        const h = g.clone(); h.setIndex(leaf); g.setIndex(rest);
        const part = new THREE.Mesh(h, mesh.material);
        part.position.copy(mesh.position).sub(into.position); part.quaternion.copy(mesh.quaternion); part.scale.copy(mesh.scale);
        part.castShadow = mesh.castShadow; part.receiveShadow = mesh.receiveShadow; part.name = mesh.name + '_leaf';
        into.add(part);
        if (rest.length) mesh.geometry = g; else mesh.parent.remove(mesh);
      };
      const hang = () => {
        let leaf = null;
        cafe.traverse(o => { if (o.isMesh && o.name === 'front__fin_paintedwood') leaf = o; });
        if (!leaf || !leaf.parent) return;
        leaf.updateMatrix();
        const front = leaf.parent, box = new THREE.Box3().setFromBufferAttribute(leaf.geometry.attributes.position).applyMatrix4(leaf.matrix);
        hinge = new THREE.Group();
        hinge.name = 'cafeDoor';
        hinge.userData.solidDoor = true;
        hinge.position.set(box.min.x, 0, (box.min.z + box.max.z) / 2);
        front.add(hinge);
        box.min.x -= 0.005; box.max.x += 0.005; box.min.y -= 0.01; box.max.y += 0.01; box.min.z -= 0.06; box.max.z += 0.16;
        front.children.filter(o => o.isMesh && /paintedwood|litGlass|brass/.test(o.name)).forEach(o => cut(o, box, hinge));
      };
      keloEveryFrame(() => {
        if (!hinge) { hang(); return; }
        const p = state.botPos || { x: 999, z: 999 }, at = TOWN_LOCATIONS.cafe, trip = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.site;
        // (indoors by where he stands: open before he comes within the leaf's reach, shut once he is out of it. It shut on him as he came in, and as he
        // went out it opened only once he stood in its way, 27 to 49 cm through the big heads)
        const q = keloGroup.position, w = CAFE_DOOR_AT.setFromMatrixPosition(hinge.matrixWorld), inside = Math.hypot(q.x - w.x, q.z - w.z) < 3.4 && Math.abs(q.y - w.y) < 2;
        const near = Math.hypot(p.x - at.x, p.z - at.z) < 2.6 || inside || (typeof fcamInDoorway === 'function' && fcamInDoorway(at)) || Boolean(trip && trip.key === 'cafe'), now = performance.now(), dt = last === null ? 1 / 60 : Math.min(0.1, (now - last) / 1000);
        last = now;
        open = doorEase(open, near ? 1 : 0, 6 * dt);
        hinge.rotation.y = open * 1.75;
      });
    }

// --- Walking around obstacles ----------------------------------------------------
// worldObstacles holds two shapes:
//   circles {x, z, r}                          trees, posts, small things
//   boxes   {x, z, hw, hd, rot?, door?, r}     building footprints and wall segments: a solid
//           rectangle hw across its own x and hd along its own z (half sizes), turned by rot about y
//           like a THREE rotation.y. `door` {x, z} is the spot outside where he stands when he walks
//           "to" the building. A box also carries r (its bounding circle), so code that only knows
//           circles stays on the safe side. Make boxes with obstacleBox() / obstacleWall().
// He never walks into a box: a walk target inside one is moved to its door, or to its edge on the
// side he comes from (walkGoalFor). Interior trips (js/basements.js, the Workshop) walk on their own.
const KELO_RADIUS = 0.55;
let obstacleVersion = 0;

function obstacleBox(x, z, hw, hd, extra = {}) {
      return { x, z, hw, hd, rot: 0, r: Math.hypot(hw, hd), ...extra };
    }

// A straight, axis-aligned wall from (ax, az) to (bx, bz), `t` thick, left open over each gap
// [from, to] (distances along the wall from a): a list of boxes
function obstacleWall(ax, az, bx, bz, t = 0.5, gaps = [], extra = {}) {
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-6) return [];
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      const cuts = gaps.map(([g0, g1]) => [Math.max(0, Math.min(g0, g1)), Math.min(len, Math.max(g0, g1))]).filter(([g0, g1]) => g1 > g0).sort((p, q) => p[0] - q[0]);
      const out = [];
      let at = 0;
      const piece = (s0, s1) => {
        if (s1 - s0 < 0.05) return;
        const m = (s0 + s1) / 2, cx = ax + ux * m, cz = az + uz * m;
        const alongX = Math.abs(ux) >= Math.abs(uz);
        out.push(obstacleBox(cx, cz, alongX ? (s1 - s0) / 2 + t / 2 : t / 2, alongX ? t / 2 : (s1 - s0) / 2 + t / 2, extra));
      };
      cuts.forEach(([g0, g1]) => { piece(at, g0); at = Math.max(at, g1); });
      piece(at, len);
      return out;
    }

// Adding or removing obstacles through these bumps the version, so paths are planned again at once
// (direct pushes and filters are noticed too: see obstacleSignature)
function addObstacle(...list) {
      list.flat().forEach(o => { if (o) worldObstacles.push(o); });
      obstacleVersion++;
      return list[0];
    }

// Changes whenever an obstacle is added, removed or moved, whoever did it
// (asked several times in a frame, over more than a thousand things: added up once a frame, a quarter of them anew each time, so what somebody moves by hand
// is noticed within four frames. Another list, a longer one or a new version: all of them at once)
const obstacleSum = { frame: 0, at: -1, of: null, n: 0, ver: 0, sum: 0, part: [0, 0, 0, 0] };
function obstaclePartSum(k) {
      const L = worldObstacles, end = Math.floor(L.length * (k + 1) / 4); let sum = 0;
      for (let i = Math.floor(L.length * k / 4); i < end; i++) { const o = L[i]; sum += o.x * 3.1 + o.z * 7.3 + (o.r || 0) * 1.7 + (o.hw || 0) * 0.37; }
      return sum;
    }
function obstacleSignatureSum() {
      const S = obstacleSum, P = S.part, same = S.frame && S.of === worldObstacles && S.n === worldObstacles.length && S.ver === obstacleVersion;
      if (same && S.at === S.frame) return S.sum;
      if (same) P[S.frame % 4] = obstaclePartSum(S.frame % 4); else for (let k = 0; k < 4; k++) P[k] = obstaclePartSum(k);
      S.at = S.frame; S.of = worldObstacles; S.n = worldObstacles.length; S.ver = obstacleVersion; S.sum = P[0] + P[1] + P[2] + P[3];
      return S.sum;
    }
// The things that reach within OBSTACLE_NEAR of a spot, in the list's own order: his own few steps look at these and not at the whole valley's
// (K: whose spot, each keeps its own list till it is a few units off, or till something was added, gone or moved)
const OBSTACLE_NEAR = 12, OBSTACLE_SLACK = 4, obstacleNearHim = { of: null }, obstacleNearGoal = { of: null };
function obstaclesNear(x, z, K = obstacleNearHim) {
      const sum = obstacleSignatureSum(), dx = x - K.x, dz = z - K.z;
      if (K.of === worldObstacles && K.n === worldObstacles.length && K.ver === obstacleVersion && K.sum === sum && dx * dx + dz * dz < OBSTACLE_SLACK * OBSTACLE_SLACK) return K.list;
      const far = OBSTACLE_NEAR + OBSTACLE_SLACK;
      K.of = worldObstacles; K.n = worldObstacles.length; K.ver = obstacleVersion; K.sum = sum; K.x = x; K.z = z;
      K.list = worldObstacles.filter(o => { const r = far + (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r || 0), a = o.x - x, b = o.z - z; return !(a * a + b * b > r * r); });
      return K.list;
    }
// Which of these obstacles can be within `pad` of a spot, by squares of 6 u: for a search that asks the same list at thousands of spots (the
// low-loader's place to load: 7.7 s in one frame at worst). near(x, z): those of the spot's square, in the list's order; the probe itself stays the caller's
const OBSTACLE_SQUARE = 6;
function obstacleSquares(list, pad) {
      const cells = new Map(), none = [], f = v => Math.floor(v / OBSTACLE_SQUARE), wide = [];
      for (const o of list) {
        let ex = o.r || 0, ez = ex;
        if (o.hw !== undefined) { const c = o.rot ? Math.abs(Math.cos(o.rot)) : 1, s = o.rot ? Math.abs(Math.sin(o.rot)) : 0; ex = c * o.hw + s * (o.hd || 0); ez = s * o.hw + c * (o.hd || 0); }
        ex = Math.max(0, ex + pad + 1e-6); ez = Math.max(0, ez + pad + 1e-6);
        const i0 = f(o.x - ex), i1 = f(o.x + ex), j0 = f(o.z - ez), j1 = f(o.z + ez);
        if (!((i1 - i0 + 1) * (j1 - j0 + 1) < 4000)) { wide.push(o); cells.forEach(l => l.push(o)); continue; }
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 65536 + j, l = cells.get(k); if (l) l.push(o); else cells.set(k, [...wide, o]); }
      }
      return (x, z) => cells.get(f(x) * 65536 + f(z)) || (wide.length ? wide : none);
    }
function obstacleSignature() {
      return `${obstacleVersion}|${worldObstacles.length}|${obstacleSignatureSum().toFixed(3)}`;
    }

// How far a point is from an obstacle's edge (negative inside) and the outward direction there
const obstacleProbeOut = { d: 0, nx: 1, nz: 0 };
function obstacleProbe(o, x, z) {
      const P = obstacleProbeOut;
      // (the rail bridge's open spans, js/railbridge.js: parapets overhead are not in the way under them,
      // nor the piers and abutment faces on top)
      if ((o.overhead || o.under) && typeof railBridgeColliderOnTop === 'function' && railBridgeColliderOnTop(x, z) === Boolean(o.under)) { P.d = Infinity; P.nx = 1; P.nz = 0; return P; }
      // (up on an open span's road, what stands on the ground under it is not in the way)
      if (!o.railBridge && typeof railBridgeAboveGround === 'function' && railBridgeAboveGround(x, z)) { P.d = Infinity; P.nx = 1; P.nz = 0; return P; }
      // (a building he goes into on foot, whole: in the way of machines only, its walls and posts are his, js/farm.js farmBuildingObstacles)
      if (o.machines && !(typeof state !== 'undefined' && state.riding)) { P.d = Infinity; P.nx = 1; P.nz = 0; return P; }
      if (o.hw === undefined) {
        const dx = x - o.x, dz = z - o.z, d = Math.sqrt(dx * dx + dz * dz);
        P.d = d - o.r;
        P.nx = d > 1e-9 ? dx / d : 1;
        P.nz = d > 1e-9 ? dz / d : 0;
        return P;
      }
      const c = o.rot ? Math.cos(o.rot) : 1, s = o.rot ? Math.sin(o.rot) : 0;
      const wx = x - o.x, wz = z - o.z;
      const lx = wx * c - wz * s, lz = wx * s + wz * c;
      const qx = Math.abs(lx) - o.hw, qz = Math.abs(lz) - o.hd;
      let nlx, nlz;
      if (qx > 0 || qz > 0) {
        const ox = Math.max(qx, 0), oz = Math.max(qz, 0), l = Math.hypot(ox, oz);
        P.d = l;
        nlx = ox / l * (lx < 0 ? -1 : 1);
        nlz = oz / l * (lz < 0 ? -1 : 1);
      } else if (qx > qz) { P.d = qx; nlx = lx < 0 ? -1 : 1; nlz = 0; }
      else { P.d = qz; nlx = 0; nlz = lz < 0 ? -1 : 1; }
      P.nx = nlx * c + nlz * s;
      P.nz = -nlx * s + nlz * c;
      return P;
    }

// Is (x, z) at least `pad` clear of every obstacle (boxes and circles alike)?
function obstacleClearAt(x, z, pad = 0) {
      for (const o of worldObstacles) if (obstacleProbe(o, x, z).d < pad) return false;
      return true;
    }

// Is a round patch `radius` across this spot open, dry, gentle ground with nothing solid on it?
// opts.offLimits also keeps it off buildings' grounds, the town, the yard and the pit (landscape.js).
function openGroundAt(x, z, radius = 2, opts = {}) {
      if (x < WORLD_MIN_X + 2 || x > WORLD_MAX_X - 2 || z < WORLD_MIN_Z + 2 || z > Math.max(WORLD_MAX_Z + 2, siteShoreZ(x)) || !islandContains(x, z, 2)) return false;
      const h = getAnalyticalGroundHeight;
      for (const k of [0, 0.5, 1]) {
        const n = k ? 10 : 1;
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, px = x + Math.cos(a) * radius * k, pz = z + Math.sin(a) * radius * k;
          if (h(px, pz) < WATER_LEVEL + 0.08) return false;
        }
      }
      if (groundTooSteep(x, z, opts.slope || 0.6, Math.max(0.8, radius * 0.6))) return false;
      if (!obstacleClearAt(x, z, radius)) return false;
      if (opts.offLimits && typeof offLimits === 'function' && offLimits(x, z, opts.pad || 0)) return false;
      if (typeof inWorkshopSite === 'function' && inWorkshopSite(x, z, opts.offLimits ? radius : 0)) return false;
      return true;
    }

// The open spot nearest to `near` (rings outward); `near` itself if it is already open
function openGroundNear(near, radius = 2, opts = {}) {
      if (openGroundAt(near.x, near.z, radius, opts)) return { x: near.x, z: near.z };
      for (let r = 1; r <= 60; r += 1) {
        const n = Math.max(8, Math.round(r * 2 * Math.PI / 1.5));
        let best = null, bestD = Infinity;
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, x = near.x + Math.cos(a) * r, z = near.z + Math.sin(a) * r;
          if (!openGroundAt(x, z, radius, opts)) continue;
          const d = opts.toward ? Math.hypot(x - opts.toward.x, z - opts.toward.z) : 0;
          if (d < bestD) { bestD = d; best = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }; }
        }
        if (best && openGroundAt(best.x, best.z, radius, opts)) return best;
      }
      return null;
    }

// Circles that contain the target (a tree he is chopping, a post he walks up to) don't block the
// approach. Boxes never do: a target inside one is moved out first (walkGoalFor).
function obstacleHoldsTarget(o, target) {
      if (o.hw !== undefined) return false;
      const dx = target.x - o.x, dz = target.z - o.z, R = o.r + KELO_RADIUS;
      return R > 0 && dx * dx + dz * dz < R * R;
    }

// Where he really walks to for this target: the target itself, or (when it lies inside a building
// box) the building's door or the edge of the box on the side he comes from
// (the cache is checked with numbers, not a string: it is asked several times a frame)
let walkGoalCache = { x: NaN, z: NaN, ver: -1, n: -1, sum: NaN, goal: null };
function walkGoalFor(target, from = state.botPos) {
      const C = walkGoalCache;
      const x = Math.round(target.x * 100), z = Math.round(target.z * 100), sum = Math.round(obstacleSignatureSum() * 1000);
      if (C.goal && C.x === x && C.z === z && C.ver === obstacleVersion && C.n === worldObstacles.length && C.sum === sum) return C.goal;
      let goal = { x: target.x, z: target.z };
      // (his bed is as solid as a wall: he gets in from beside it. Sent to its middle he stopped at its foot and slid over the footboard, BUG-259)
      const bed = typeof HOUSE !== 'undefined' && HOUSE.bedSide && Math.hypot(target.x - TOWN_LOCATIONS.bed.x, target.z - TOWN_LOCATIONS.bed.z) < 0.05;
      const sofa = !bed && typeof HOUSE !== 'undefined' && HOUSE.sofaSide && TOWN_LOCATIONS.couch && Math.hypot(target.x - TOWN_LOCATIONS.couch.x, target.z - TOWN_LOCATIONS.couch.z) < 0.05;
      const box = !bed && !sofa && worldObstacles.find(o => o.hw !== undefined && obstacleProbe(o, target.x, target.z).d < KELO_RADIUS);
      if (bed) goal = { x: HOUSE.bedSide.x, z: HOUSE.bedSide.z };
      else if (sofa) goal = { x: HOUSE.sofaSide.x, z: HOUSE.sofaSide.z };
      else if (box) goal = boxEdgeSpot(box, target, from || target);
      walkGoalCache = { x, z, ver: obstacleVersion, n: worldObstacles.length, sum, goal };
      return goal;
    }

function boxEdgeSpot(o, target, from) {
      const free = p => !pointBlocked(p.x, p.z, p);
      if (o.door && free(o.door)) return { x: o.door.x, z: o.door.z };
      // Out along the line from the target back toward where he is
      const pad = KELO_RADIUS + 0.12;
      let dx = from.x - target.x, dz = from.z - target.z;
      if (Math.hypot(dx, dz) < 0.05) { const P = obstacleProbe(o, target.x, target.z); dx = P.nx; dz = P.nz; }
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
      let edge = null;
      for (let s = 0; s < 60; s += 0.1) {
        const x = target.x + dx * s, z = target.z + dz * s;
        if (obstacleProbe(o, x, z).d >= pad) { edge = { x, z }; break; }
      }
      if (!edge) edge = { x: target.x + dx * 60, z: target.z + dz * 60 };
      if (free(edge)) return edge;
      // Something else stands there: the nearest free spot around it
      for (let rad = 0.3; rad <= 8; rad += 0.3) {
        let best = null, bestD = Infinity;
        for (let k = 0; k < 24; k++) {
          const a = k / 24 * Math.PI * 2, p = { x: edge.x + Math.cos(a) * rad, z: edge.z + Math.sin(a) * rad };
          if (!free(p)) continue;
          const d = Math.hypot(p.x - target.x, p.z - target.z);
          if (d < bestD) { bestD = d; best = p; }
        }
        if (best) return best;
      }
      return edge;
    }

// He has arrived when he is next to the target, or as close as a solid object allows
function arrivalRadius(target) {
      let r = Math.max(0.16, typeof solidArrival === 'function' ? solidArrival(target) : 0);
      // A target inside a building counts as reached once he stands at its door or edge (walkGoalFor),
      // and not before, whichever side of the building he happens to be on
      const goal = walkGoalFor(target);
      if (Math.hypot(goal.x - target.x, goal.z - target.z) > 0.01) {
        const p = state.botPos;
        return Math.hypot(p.x - goal.x, p.z - goal.z) < 0.3 ? Math.hypot(p.x - target.x, p.z - target.z) + 0.05 : 0.16;
      }
      for (const o of obstaclesNear(target.x, target.z, obstacleNearGoal)) {
        if (obstacleHoldsTarget(o, target)) {
          r = Math.max(r, o.r + KELO_RADIUS + 0.1 - Math.hypot(target.x - o.x, target.z - o.z));
        }
      }
      return r;
    }

// --- Pathfinding: A* over a coarse grid, so he routes around buildings instead of getting stuck
const PATH_CELL = 0.75;
// (the grid's cells stay where they were before the world grew north: its south-west corner is still
// on the old -46 line's lattice, so every path in the valley is planned exactly as before)
const PATH_MIN_X = WORLD_MIN_X - 2, PATH_MAX_X = WORLD_MAX_X + 2, PATH_MAX_Z = Math.max(WORLD_MAX_Z + 4, SITE.southShore.maxZ + 3);
const PATH_MIN_Z = -46 - 0.75 * Math.ceil((-46 - (WORLD_MIN_Z - 2)) / 0.75);
const PATH_COLS = Math.ceil((PATH_MAX_X - PATH_MIN_X) / PATH_CELL);
const PATH_ROWS = Math.ceil((PATH_MAX_Z - PATH_MIN_Z) / PATH_CELL);
let currentPath = [];
let currentPathKey = '';
let currentPathPartial = false;
let pathLastPos = null;           // where he was when the path was last followed   // no way all the way there: the path ends as close as he can get

function pointBlocked(x, z, target) {
      for (const o of worldObstacles) {
        if (obstacleHoldsTarget(o, target)) continue;
        if (obstacleProbe(o, x, z).d < KELO_RADIUS) return true;
      }
      return false;
    }

// Same answer as testing every obstacle at every sample (pointBlocked), but only the obstacles that
// can come within his radius of the segment are probed: straightening a long route used to test all
// 200+ obstacles at hundreds of points per leg (356 ms in one frame for a walk to the quarry)
// (and each only at the points of the segment that are near enough to touch it: a long diagonal leg has half the
// town's obstacles in its box, and straightening a path was up to 240 ms)
function segmentTouches(o, ax, az, bx, bz, steps, i0) {
      const r = (o.hw === undefined ? Math.max(0, o.r || 0) : Math.hypot(o.hw, o.hd || 0)) + KELO_RADIUS + 1e-3;
      const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
      let a = i0, b = steps;
      if (len2 > 0) {
        const at = ((o.x - ax) * dx + (o.z - az) * dz) / len2, off = (o.x - ax) * dz - (o.z - az) * dx;
        const reach2 = r * r - off * off / len2;
        if (reach2 < 0) return false;
        const half = Math.sqrt(reach2 / len2);
        a = Math.max(i0, Math.floor((at - half) * steps)); b = Math.min(steps, Math.ceil((at + half) * steps));
        // (a long wall beside a long line: its real reach across the line and along it, not a circle round its ends. Each was asked every 0.3 u of the way,
        // and joining up the corners of a way past the grid took 50 to 70 ms)
        if (o.hw !== undefined) {
          const L = Math.sqrt(len2), c = o.rot ? Math.cos(o.rot) : 1, s = o.rot ? Math.sin(o.rot) : 0, lx = Math.abs(dx * c - dz * s) / L, lz = Math.abs(dx * s + dz * c) / L, R = KELO_RADIUS + 1e-3;
          if (Math.abs(off) / L > o.hw * lz + o.hd * lx + R) return false;
          const along = (o.hw * lx + o.hd * lz + R) / L;
          a = Math.max(a, Math.floor((at - along) * steps)); b = Math.min(b, Math.ceil((at + along) * steps));
        }
      }
      for (let i = a; i <= b; i++) {
        const t = i / steps;
        if (obstacleProbe(o, ax + dx * t, az + dz * t).d < KELO_RADIUS) return true;
      }
      return false;
    }
// On foot he keeps out of the lake: not in over his knees, and in winter not out onto ice he hasn't tested (he stops at
// its edge, js/weather.js iceStepBlocked, and gave up every walk whose straight line cut across a bay: BUG-196). A walk
// that starts or ends in the water (a wade, a swim, the ice test) goes as it always did.
const FOOT_WET = 0.75, FOOT_ICE = 0.06, FOOT_LAKE_Z = 6;   // (units deep; the lake lies south of z 6)
const FOOT_LAKE_DZ = 0.25;   // (the depths kept this close together across the shore: 0.75 read its steep edge 0.11 too deep)
const footLake = { key: '', depth: null, cols: 0, rows: 0 };
let footLakeOff = false;   // (looking again without the rule, when it leaves no way at all)
function footLakeDepth(x, z) {
      if (z <= FOOT_LAKE_Z || x < PATH_MIN_X || x > PATH_MAX_X) return -1;   // (past the grid's sides: no rule)
      if (footOnDock({ x, z })) return -1;
      const L = footLake, fills = (typeof state !== 'undefined' && state.landFills) || [];
      const key = footLakeKey(fills);
      if (L.key !== key) { const g = footLakeSteps(key); while (!g.next().done); }
      const u = Math.max(0, Math.min(L.cols - 1.001, (x - PATH_MIN_X) / PATH_CELL)), v = Math.max(0, Math.min(L.rows - 1.001, (z - FOOT_LAKE_Z) / FOOT_LAKE_DZ));
      const c = u | 0, r = v | 0, fu = u - c, fv = v - r, i = r * L.cols + c, D = L.depth;
      return (D[i] * (1 - fu) + D[i + 1] * fu) * (1 - fv) + (D[i + L.cols] * (1 - fu) + D[i + L.cols + 1] * fu) * fv;
    }
function footLakeKey(fills) { let key = fills.length; for (const f of fills) key += (f.volume || 0) * 1.37 + (f.done ? 0.5 : 0); return key; }
function* footLakeSteps(key) {
      const L = footLake, cols = PATH_COLS + 1, rows = Math.ceil((PATH_MAX_Z - FOOT_LAKE_Z) / FOOT_LAKE_DZ) + 1, depth = new Float32Array(cols * rows);
      for (let r = 0; r < rows; r++) { if (r % 2) yield; for (let c = 0; c < cols; c++) depth[r * cols + c] = WATER_LEVEL - getAnalyticalGroundHeight(PATH_MIN_X + c * PATH_CELL, FOOT_LAKE_Z + r * FOOT_LAKE_DZ); }
      Object.assign(L, { cols, rows, depth, key });
    }
// (looked at a little a frame before anybody asks: in the frame of his first walk it was 20 ms)
const footLakeAhead = { key: null, steps: null };
function footLakeFrame() {
      if (typeof state === 'undefined' || !state) return;
      const A = footLakeAhead, key = footLakeKey(state.landFills || []); if (footLake.key === key) { A.steps = null; A.key = null; return; }
      if (A.key !== key) { A.key = key; A.steps = footLakeSteps(key); }
      const t0 = performance.now(); let s; do s = A.steps.next(); while (!s.done && performance.now() - t0 < 1.5);
      if (s.done) A.steps = null;
    }
function footOnDock(p) { return typeof dockDeckTopAt === 'function' && dockDeckTopAt(p.x, p.z) !== null; }
// How deep he may go on this walk (Infinity: no rule)
function footWetLimit(from, to) {
      if (footLakeOff || (from.z <= FOOT_LAKE_Z && to.z <= FOOT_LAKE_Z) || (typeof state !== 'undefined' && state.riding) || (typeof laIsAway === 'function' && laIsAway())) return Infinity;
      const iced = typeof lakeFrozen === 'function' && lakeFrozen();
      if (iced && typeof iceKnownSafeNow === 'function' && iceKnownSafeNow()) return Infinity;
      // (onto the dock and off it by its boards from the beach, never up or down its side out of the water)
      const lim = iced ? FOOT_ICE : (footOnDock(to) || footOnDock(from)) && footLakeDepth(to.x, to.z) < 0 ? 0.12 : FOOT_WET, at = footLakeDepth(from.x, from.z);
      // (to a place on the ice he goes along the shore too, and out only close to it: footNearGoal)
      if (footLakeDepth(to.x, to.z) >= lim && !(iced && footLakeDepth(to.x, to.z) < FOOT_WET)) return Infinity;
      if (at < lim) return lim;
      // (at the very edge of the ice, a little past the planner's own limit, he may go along it as far out as he stands,
      // never to where it stops him: 0.12, js/weather.js iceStepBlocked)
      return iced && at < 0.13 ? Math.min(0.11, at + 0.01) : Infinity;
    }
const FOOT_GOAL_NEAR = 2.5;
function footNearGoal(x, z, to) { return Math.hypot(x - to.x, z - to.z) < FOOT_GOAL_NEAR && footLakeDepth(to.x, to.z) >= FOOT_ICE; }
function segmentInLake(ax, az, bx, bz, target) {
      if (az <= FOOT_LAKE_Z && bz <= FOOT_LAKE_Z) return false;
      const a = { x: ax, z: az }, b = { x: bx, z: bz };
      // (two rules, each with its own end: the whole walk's, near its goal, and this leg's, near where the leg ends. The
      // leg's limit with the goal's nearness refused every step along the ice's edge on a walk to somewhere far out on it)
      const goal = target && Math.abs(target.x) < 900 ? target : b, lim = footWetLimit(a, goal), legLim = goal === b ? Infinity : footWetLimit(a, b);
      if (lim === Infinity && legLim === Infinity) return false;
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4);
      for (let i = 1; i < n; i++) {
        const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, d = footLakeDepth(x, z);
        if ((d >= lim && !footNearGoal(x, z, goal)) || (d >= legLim && !footNearGoal(x, z, lim === Infinity ? b : goal))) return true;
      }
      return false;
    }
function segmentClear(ax, az, bx, bz, target) {
      const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
      if (!(steps >= 1)) return true;
      if (segmentInLake(ax, az, bx, bz, target)) return false;
      const minX = Math.min(ax, bx) - KELO_RADIUS, maxX = Math.max(ax, bx) + KELO_RADIUS;
      const minZ = Math.min(az, bz) - KELO_RADIUS, maxZ = Math.max(az, bz) + KELO_RADIUS;
      for (const o of worldObstacles) {
        const reach = o.hw === undefined ? Math.max(0, o.r || 0) : Math.hypot(o.hw, o.hd || 0);
        if (o.x + reach < minX || o.x - reach > maxX || o.z + reach < minZ || o.z - reach > maxZ) continue;
        if (segmentTouches(o, ax, az, bx, bz, steps, 1) && !obstacleHoldsTarget(o, target)) return false;
      }
      return true;
    }

// Which grid cells he can't stand in (each obstacle marks only the cells under it). Cells keep a
// little extra room (PATH_MARGIN), so a path never squeezes through a gap he only just fits.
// Near the start, something he is already brushing against only blocks cells deeper into it,
// so he can always step away from it. 0.18: the narrowest gap a path takes is 2 x (0.55 + 0.18) =
// 1.46 units (0.9 m), so he never threads the 0.89 m alley between the NetNode and the Post Office.
const PATH_MARGIN = 0.18;
// The cells an obstacle keeps him out of, worked out once and kept with it for as long as it stands where it is (every
// search on foot or in a vehicle asked the distance to each of them again: half of a route search). None are kept for what
// the rail bridge has a say in: that depends on where he is (js/railbridge.js).
const PATH_NO_CELLS = new Int32Array(0);
const pathCellsKept = { of: new WeakMap(), probe: null };
function pathByTheBridge(o, reach) {
      if (o.overhead || o.under || o.railBridge) return true;
      if (typeof railBridgeGroup === 'undefined' || !railBridgeGroup) return false;
      const B = RAIL_BRIDGE, L = railBridgeOpenings();
      return Math.abs(o.z - B.z) < B.w / 2 + reach + 2 && o.x > Math.min(...L.map(l => l[0])) - reach - 2 && o.x < Math.max(...L.map(l => l[1])) + reach + 2;
    }
function pathCellsOf(o, R) {
      const K = pathCellsKept;
      if (K.probe !== obstacleProbe) { K.probe = obstacleProbe; K.of = new WeakMap(); }
      if (o.machines && !(typeof state !== 'undefined' && state.riding)) return PATH_NO_CELLS;
      let e = K.of.get(o);
      if (e && e.x === o.x && e.z === o.z && e.r === o.r && e.hw === o.hw && e.hd === o.hd && e.rot === o.rot) return e.cells;
      const reach = (o.r || 0) + R + PATH_CELL, cells = [];
      const c0 = Math.max(0, Math.floor((o.x - reach - PATH_MIN_X) / PATH_CELL)), c1 = Math.min(PATH_COLS - 1, Math.floor((o.x + reach - PATH_MIN_X) / PATH_CELL));
      const r0 = Math.max(0, Math.floor((o.z - reach - PATH_MIN_Z) / PATH_CELL)), r1 = Math.min(PATH_ROWS - 1, Math.floor((o.z + reach - PATH_MIN_Z) / PATH_CELL));
      for (let r = r0; r <= r1; r++) {
        const z = PATH_MIN_Z + (r + 0.5) * PATH_CELL;
        for (let c = c0; c <= c1; c++) if (obstacleProbe(o, PATH_MIN_X + (c + 0.5) * PATH_CELL, z).d < R) cells.push(r * PATH_COLS + c);
      }
      e = { x: o.x, z: o.z, r: o.r, hw: o.hw, hd: o.hd, rot: o.rot, cells: Int32Array.from(cells) };
      K.of.set(o, e);
      return e.cells;
    }
// The cells that can lie within R of an obstacle: first and last column, first and last row. (A long thin one, the rail bridge's
// walls, was looked at in a square as wide as it is long: 15 ms of every way he looked for)
function pathCellRange(o, reach, R) {
      let ex = reach, ez = reach;
      if (o.hw !== undefined) { const c = o.rot ? Math.abs(Math.cos(o.rot)) : 1, s = o.rot ? Math.abs(Math.sin(o.rot)) : 0, hd = o.hd || 0; ex = Math.min(ex, c * o.hw + s * hd + R + PATH_CELL); ez = Math.min(ez, s * o.hw + c * hd + R + PATH_CELL); }
      return [Math.max(0, Math.floor((o.x - ex - PATH_MIN_X) / PATH_CELL)), Math.min(PATH_COLS - 1, Math.floor((o.x + ex - PATH_MIN_X) / PATH_CELL)),
        Math.max(0, Math.floor((o.z - ez - PATH_MIN_Z) / PATH_CELL)), Math.min(PATH_ROWS - 1, Math.floor((o.z + ez - PATH_MIN_Z) / PATH_CELL))];
    }
function pathBlockedGrid(to, from = null) {
      const blocked = new Uint8Array(PATH_COLS * PATH_ROWS);
      const R = KELO_RADIUS + PATH_MARGIN;
      const touching = new Map();
      if (from) for (const o of worldObstacles) { if (!obstacleHoldsTarget(o, to)) { const d = obstacleProbe(o, from.x, from.z).d; if (d < R) touching.set(o, d); } }
      for (const o of worldObstacles) {
        if (obstacleHoldsTarget(o, to) || touching.has(o)) continue;
        const reach = (o.r || 0) + R + PATH_CELL;
        if (!pathByTheBridge(o, reach)) { const L = pathCellsOf(o, R); for (let i = 0; i < L.length; i++) blocked[L[i]] = 1; continue; }
        const [c0, c1, r0, r1] = pathCellRange(o, reach, R);
        for (let r = r0; r <= r1; r++) {
          const z = PATH_MIN_Z + (r + 0.5) * PATH_CELL;
          for (let c = c0; c <= c1; c++) {
            const i = r * PATH_COLS + c;
            if (!blocked[i] && obstacleProbe(o, PATH_MIN_X + (c + 0.5) * PATH_CELL, z).d < R) blocked[i] = 1;
          }
        }
      }
      touching.forEach((d0, o) => {
        const reach = (o.r || 0) + R + PATH_CELL;
        const [c0, c1, r0, r1] = pathCellRange(o, reach, R);
        for (let r = r0; r <= r1; r++) {
          const z = PATH_MIN_Z + (r + 0.5) * PATH_CELL;
          for (let c = c0; c <= c1; c++) {
            const i = r * PATH_COLS + c, x = PATH_MIN_X + (c + 0.5) * PATH_CELL;
            if (blocked[i]) continue;
            const d = obstacleProbe(o, x, z).d;
            // Within 2.5 units of him only what is deeper in than he is now; further away the usual room
            const near = Math.hypot(x - from.x, z - from.z) < 2.5;
            if (d < (near ? Math.min(R, d0 - 0.05) : R)) blocked[i] = 1;
          }
        }
      });
      return blocked;
    }

// A* with a binary heap over the whole grid. If the goal can't be reached, the path leads to the
// reachable cell nearest to it (currentPathPartial tells the walker).
// The grid covers WORLD_* (the valley, the range and the Workshop's north land). Past it (the runway
// field and the hills round it, WORLD_EXTENT) is the coarse layer: open ground with nothing built
// on it, crossed in straight legs to and from the nearest point on the grid's edge.
function pathOffGrid(p) {
      return p.x < PATH_MIN_X + 0.5 || p.x > PATH_MAX_X - 0.5 || p.z < PATH_MIN_Z + 0.5 || p.z > PATH_MAX_Z - 0.5;
    }
function pathGridEdge(p) {
      const e = { x: Math.max(PATH_MIN_X + 0.6, Math.min(PATH_MAX_X - 0.6, p.x)), z: Math.max(PATH_MIN_Z + 0.6, Math.min(PATH_MAX_Z - 0.6, p.z)) };
      // (in a fence there: along the edge to the nearest open spot. Level with the north yard's fence every walk to beyond it gave up)
      // (36 u of it: the low-loader is 28 u long, and stood along the edge there was no way round it for him: the chains on its far side were not put on)
      // (and from the ground not to a spot up on the rail bridge's ramp)
      const high = q => typeof railBridgePlan !== 'undefined' && !railBridgePlan && !railBridgeUp(p) && railBridgeUp(q);
      if (pointBlocked(e.x, e.z, p) || high(e)) for (let d = PATH_CELL; d < 36; d += PATH_CELL) for (const s of [-1, 1]) {
        const q = e.x !== p.x ? { x: e.x, z: e.z + s * d } : { x: e.x + s * d, z: e.z };
        if (!pathOffGrid(q) && !pointBlocked(q.x, q.z, p) && !high(q)) return q;
      }
      return e;
    }
// Paths only see obstacles, not the ground's slope, so between the valley and the land over the range
// (the Workshop's north yard, the runway field) they go by the pass: up the east road behind the
// Workshop and along the cut (WORKSHOP_LAND.eastRoad / pass, js/workshopbuilding.js)
function pathPassRoute(from, to) {
      if (typeof WORKSHOP_LAND === 'undefined' || !WORKSHOP_LAND.pass) return null;
      const valley = p => p.z > -30, north = p => p.z < -62;
      const E = WORKSHOP_LAND.eastRoad, P = WORKSHOP_LAND.pass, ex = (E.minX + E.maxX) / 2;
      // (along the Pass Road's centre line, js/roads.js)
      const route = [{ x: ex, z: E.maxZ + 1 }, { x: ex, z: E.minZ + 1 }, { x: ex - 2, z: -44 }, { x: (P.minX + P.maxX) / 2, z: -62 }, { x: (P.minX + P.maxX) / 2, z: P.minZ - 1 }];
      // (map 2026: the valley is open now; only trips between the campus and the north yard keep to Pass Road)
      const corridor = p => p.x > 14 && p.x < 112;
      if (!corridor(from) || !corridor(to)) return null;
      if (valley(from) && north(to)) return pathPassTrim(route, from, to);
      if (north(from) && valley(to)) return pathPassTrim(route.reverse(), from, to);
      return null;
    }
// Standing on the way already, or going to a place on it: only the points still ahead, and none beyond the goal.
// (A route planned again from inside the cut went back to its mouth first: a pickup from the quarry road turned round
// for (62, -102) after every loop and circled there for good, BUG-94.)
const PATH_PASS_ON = 8;   // this close to the way's line is on it
function pathPassTrim(route, from, to) {
      const on = p => {
        let at = -1, best = PATH_PASS_ON;
        for (let i = 0; i + 1 < route.length; i++) {
          const a = route[i], b = route[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz);
          const d = t < 0 || t > 1 ? Infinity : Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
          if (d < best) { best = d; at = i; }
        }
        return at;
      };
      const i = on(from), j = on(to), out = route.slice(i < 0 ? 0 : i + 1, j < 0 ? route.length : j + 1);
      return out.length ? out : null;
    }
// A walk whose path is much longer than the straight line is written down (window.keloPathDetours, the last 12:
// from, to, the length against the straight line, the path nodes and what stands on the straight line), so a
// strange detour seen on any machine can be named from the nodes instead of guessed at. Pure bookkeeping.
const KELO_DETOUR_RATIO = 2, KELO_DETOUR_MIN = 80;
function pathDetourNote(from, to, path) {
      if (!Array.isArray(path) || !path.length || typeof window === 'undefined') return null;
      const straight = Math.hypot(to.x - from.x, to.z - from.z);
      let len = 0, last = from;
      for (const q of path) { len += Math.hypot(q.x - last.x, q.z - last.z); last = q; }
      if (len < KELO_DETOUR_MIN || len < straight * KELO_DETOUR_RATIO) return null;
      const r1 = v => Math.round(v * 10) / 10, blockers = [];
      const n = Math.min(400, Math.ceil(straight / 0.5));
      for (let i = 1; i <= n && blockers.length < 3; i++) {
        const x = from.x + (to.x - from.x) * i / n, z = from.z + (to.z - from.z) * i / n;
        const o = worldObstacles.find(w => !obstacleHoldsTarget(w, to) && obstacleProbe(w, x, z).d < KELO_RADIUS);
        if (o && !blockers.some(b => b.o === o)) blockers.push({ o, at: [r1(x), r1(z)] });
      }
      const note = { from: [r1(from.x), r1(from.z)], to: [r1(to.x), r1(to.z)], straight: r1(straight), length: r1(len), partial: Boolean(currentPathPartial),
        nodes: path.slice(0, 24).map(q => [r1(q.x), r1(q.z)]), blockers: blockers.map(b => ({ at: b.at, x: r1(b.o.x), z: r1(b.o.z), r: b.o.r, hw: b.o.hw, hd: b.o.hd })) };
      const list = window.keloPathDetours || (window.keloPathDetours = []);
      list.push(note);
      if (list.length > 12) list.shift();
      return note;
    }
// The same, whichever router made the walk: each walk is followed from the moment his target is set to the
// moment it changes, and written down in window.keloPathDetours (kind 'trip') when he travelled over twice the
// straight line and over 80 u, or a step jumped more than 6 u in one frame. It keeps a trail of where he was
// every 15 u and what he was doing (his mood, place, activity key), so a detour from a vehicle route, the
// pass road, a kuber or a plain walk is named by what it did. Pure bookkeeping, one object.
const pathTrip = { key: '', from: null, last: null, travelled: 0, jump: 0, trail: [], at: 0, doing: null };
function pathTripFinish(to) {
      const T = pathTrip;
      if (!T.from || typeof window === 'undefined') return null;
      const straight = Math.hypot(T.to.x - T.from.x, T.to.z - T.from.z);
      let note = null;
      if ((T.travelled >= KELO_DETOUR_MIN && T.travelled >= straight * KELO_DETOUR_RATIO) || T.jump > 0) {
        const r1 = v => Math.round(v * 10) / 10;
        note = { kind: 'trip', from: [r1(T.from.x), r1(T.from.z)], to: [r1(T.to.x), r1(T.to.z)], straight: r1(straight), travelled: r1(T.travelled), biggestJump: r1(T.jump),
          trail: T.trail.slice(0, 40), doing: T.doing, ended: to ? [r1(to.x), r1(to.z)] : null };
        const list = window.keloPathDetours || (window.keloPathDetours = []);
        list.push(note);
        if (list.length > 12) list.shift();
      }
      return note;
    }
function pathTripTrack(px, pz, target) {
      const T = pathTrip, key = `${Math.round(target.x)},${Math.round(target.z)}`;
      if (T.key !== key) {
        pathTripFinish({ x: px, z: pz });
        const doing = { mood: String(typeof state !== 'undefined' && state.moodTitle || '').slice(0, 60), place: typeof state !== 'undefined' ? state.currentLocKey || null : null,
          activity: typeof currentActivityKey !== 'undefined' ? currentActivityKey || null : null, riding: typeof state !== 'undefined' ? state.riding || null : null };
        Object.assign(T, { key, from: { x: px, z: pz }, to: { x: target.x, z: target.z }, last: { x: px, z: pz }, travelled: 0, jump: 0, trail: [[Math.round(px), Math.round(pz)]], doing });
        return;
      }
      const d = Math.hypot(px - T.last.x, pz - T.last.z);
      if (d > 6) T.jump = Math.max(T.jump, d); else T.travelled += d;
      T.last = { x: px, z: pz };
      const tl = T.trail[T.trail.length - 1];
      if (Math.hypot(px - tl[0], pz - tl[1]) >= 15) T.trail.push([Math.round(px), Math.round(pz)]);
    }
// Reused between searches (the grid is about 50k cells)
const pathBufs = [];
// His roads and paths cost a little less to walk or drive (js/roads.js), so routes follow them where it makes sense
const PATH_ROAD_COST = 0.75;
let pathRoadMask = null;
function pathRoadCells() {
      if (pathRoadMask) return pathRoadMask;
      pathRoadMask = new Uint8Array(PATH_COLS * PATH_ROWS);
      // (piece by piece of each road, only the cells round that piece: every cell against every piece took 60 to 100 ms, in the
      // frame of his first walk)
      KELO_ROAD_BOXES.forEach(b => {
        const w = b.r.w / 2, P = b.r.pts;
        if (b.r.area) { for (let r = Math.max(0, Math.floor((b.minZ - PATH_MIN_Z) / PATH_CELL)); r < PATH_ROWS && PATH_MIN_Z + r * PATH_CELL < b.maxZ; r++) for (let c = Math.max(0, Math.floor((b.minX - PATH_MIN_X) / PATH_CELL)); c < PATH_COLS && PATH_MIN_X + c * PATH_CELL < b.maxX; c++) if (roadCentreDistance(b.r, PATH_MIN_X + (c + 0.5) * PATH_CELL, PATH_MIN_Z + (r + 0.5) * PATH_CELL) < w) pathRoadMask[r * PATH_COLS + c] = 1; return; }
        for (let i = 1; i < P.length; i++) {
          const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
          const c0 = Math.max(0, Math.floor((Math.max(b.minX, Math.min(ax, bx) - w) - PATH_MIN_X) / PATH_CELL)), c1 = Math.min(PATH_COLS - 1, Math.floor((Math.min(b.maxX, Math.max(ax, bx) + w) - PATH_MIN_X) / PATH_CELL));
          const r0 = Math.max(0, Math.floor((Math.max(b.minZ, Math.min(az, bz) - w) - PATH_MIN_Z) / PATH_CELL)), r1 = Math.min(PATH_ROWS - 1, Math.floor((Math.min(b.maxZ, Math.max(az, bz) + w) - PATH_MIN_Z) / PATH_CELL));
          for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
            const x = PATH_MIN_X + (c + 0.5) * PATH_CELL, z = PATH_MIN_Z + (r + 0.5) * PATH_CELL, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
            if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < w) pathRoadMask[r * PATH_COLS + c] = 1;
          }
        }
      });
      return pathRoadMask;
    }
// A leg off the main grid (Valley Station and North Yard Station east of the tracks, the helipad, the
// runway field): straight when nothing solid is in the way, else A* on a grid of its own laid over the
// leg and everything it would cross (before: always a straight line, so he walked through the station
// platforms). The cell is 0.75 units, coarser only for a very long leg (at most PATH_LEG_MAX_CELLS cells).
// Sets currentPathPartial when the end can't be reached (the path then stops at the nearest point).
const PATH_LEG_MAX_CELLS = 160000;
function pathOffGridLeg(from, to) {
      const round = typeof meadowFenceWay === 'function' ? meadowFenceWay(from, to, state.riding ? drvMeadowRoom() : 0.6) : null;   // (from the squares' edge on, js/meadowlife.js)
      if (round) { const out = []; let a = from; for (const q of [...round, to]) { const leg = pathOffGridLeg(a, q); out.push(...leg); if (currentPathPartial) break; a = q; } return out; }
      if (segmentClear(from.x, from.z, to.x, to.z, to)) return [{ x: to.x, z: to.z }];
      const kept = pathLegsKept.find(k => k.key === pathLegKey(from, to));
      if (kept) { if (kept.out.partial) currentPathPartial = true; return kept.out.path.map(p => ({ ...p })); }
      // A wider window when the way round lies outside the first one (a row of platforms end to end)
      let out = null;
      let best = null;
      for (const pad of [6, 40, 160]) {
        out = pathLegSearch(from, to, pad, PATH_CELL, pad < 160);
        if (!out.partial) { if (!best || pathLegLength(from, out.path) < pathLegLength(from, best.path)) best = out; if (pathLegSure(from, to, best.path, pad)) break; }
      }
      if (best) return best.path;
      currentPathPartial = true;
      return out.path;
    }
function pathLegLength(from, path) { let L = 0, a = from; for (const b of path) { L += Math.hypot(b.x - a.x, b.z - a.z); a = b; } return L; }
// Could a way that leaves this window be shorter than the one found in it? It goes at least `pad` out beyond both ends and back. (A long wall between him
// and the plant: from the one side of its middle only its north end lay in the window, from the other only its south end. He turned round there, was sent
// to the other end, and paced before it until the job gave up)
function pathLegSure(from, to, path, pad) { return pathLegLength(from, path) <= Math.hypot(to.x - from.x, to.z - from.z, 2 * pad) + 1; }
// The same leg looked for a little at a time (60 to 90 ms when there is no way), kept for the findPath that needs it next: for a
// planner that has the time (js/pushroute.js)
let pathLegsKept = [];
function pathLegKey(from, to) { return `${from.x},${from.z},${to.x},${to.z},${footWetLimit(from, to)},${typeof railBridgePlan !== 'undefined' && railBridgePlan},${obstacleSignature()}`; }
function* pathLegAhead(from, to) {
      const a = pathOffGrid(from), b = pathOffGrid(to);
      for (const [p, q] of a && b ? [[from, to]] : a ? [[from, pathGridEdge(from)]] : b ? [[pathGridEdge(to), to]] : []) {
        const key = pathLegKey(p, q);
        if (pathLegsKept.some(k => k.key === key) || segmentClear(p.x, p.z, q.x, q.z, q)) continue;
        let out = null, best = null;
        for (const pad of [6, 40, 160]) { out = yield* pathLegSteps(p, q, pad, PATH_CELL, pad < 160); if (!out.partial) { if (!best || pathLegLength(p, out.path) < pathLegLength(p, best.path)) best = out; if (pathLegSure(p, q, best.path, pad)) break; } }
        out = best || out;
        pathLegsKept = [{ key, out }, ...pathLegsKept].slice(0, 6);
      }
    }
// Is there a way at all? Which open cells hang together with the start, asked before the search itself (BUG-258: the search
// had to go through the whole grid, 45,000 cells, to say no, and once more over the fine one). A diagonal step needs both
// cells beside it open, so going straight only finds the same cells. Returns null when the goal is among them, else the cell
// among them nearest to the goal (as he always stopped there).
const pathArea = { seen: null, list: null };
function pathNearestReached(blocked, cols, rows, start, goal, outOf, h, shut = null) {   // (shut: open cells beside the start he can't step straight to)
      const N = cols * rows, A = pathArea;
      if (!A.seen || A.seen.length < N) { A.seen = new Uint8Array(N); A.list = new Int32Array(N); }
      const seen = A.seen.fill(0, 0, N), list = A.list;
      let n = 0;
      list[n++] = start; seen[start] = 1;
      for (const i of outOf) if (!seen[i]) { seen[i] = 1; list[n++] = i; }
      for (let k = 0; k < n; k++) {
        const i = list[k], c = i % cols;
        if (i === goal) return null;
        if (k === 0 && shut) { for (const q of [c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, i - cols, i + cols]) if (q >= 0 && q < N && !seen[q] && !blocked[q] && !shut.includes(q)) { seen[q] = 1; list[n++] = q; } continue; }
        if (c > 0 && !seen[i - 1] && !blocked[i - 1]) { seen[i - 1] = 1; list[n++] = i - 1; }
        if (c < cols - 1 && !seen[i + 1] && !blocked[i + 1]) { seen[i + 1] = 1; list[n++] = i + 1; }
        if (i >= cols && !seen[i - cols] && !blocked[i - cols]) { seen[i - cols] = 1; list[n++] = i - cols; }
        if (i + cols < N && !seen[i + cols] && !blocked[i + cols]) { seen[i + cols] = 1; list[n++] = i + cols; }
      }
      let best = start, bestH = h(start);
      for (let k = 1; k < n; k++) { const d = h(list[k]); if (d < bestH) { bestH = d; best = list[k]; } }
      return best;
    }
// (yes: only whether there is a way is wanted, the way to the nearest point is not)
function pathLegSearch(from, to, pad, fine = PATH_CELL, yes = false) {
      if (typeof pathLater !== 'function') { const g = pathLegSteps(from, to, pad, fine, yes); let s = g.next(); while (!s.done) s = g.next(); return s.value; }   // (a check that has only this piece)
      return pathLater(() => `leg ${from.x},${from.z},${to.x},${to.z},${pad},${fine},${yes}`, () => pathLegSteps(from, to, pad, fine, yes));
    }
function* pathLegSteps(from, to, pad, fine = PATH_CELL, yes = false) {
      // The window: both ends plus every obstacle the straight line meets, with room to go round them
      let x0 = Math.min(from.x, to.x), x1 = Math.max(from.x, to.x), z0 = Math.min(from.z, to.z), z1 = Math.max(from.z, to.z);
      const len = Math.hypot(to.x - from.x, to.z - from.z), steps = Math.ceil(len / 0.3);
      for (const o of worldObstacles) {
        if (obstacleHoldsTarget(o, to)) continue;
        if (!segmentTouches(o, from.x, from.z, to.x, to.z, steps, 0)) continue;
        const r = o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r;
        x0 = Math.min(x0, o.x - r); x1 = Math.max(x1, o.x + r); z0 = Math.min(z0, o.z - r); z1 = Math.max(z1, o.z + r);
      }
      x0 -= pad; x1 += pad; z0 -= pad; z1 += pad;
      const cell = Math.max(fine, Math.sqrt((x1 - x0) * (z1 - z0) / PATH_LEG_MAX_CELLS));
      const cols = Math.ceil((x1 - x0) / cell), rows = Math.ceil((z1 - z0) / cell), N = cols * rows;
      const cx = c => x0 + (c + 0.5) * cell, cz = r => z0 + (r + 0.5) * cell;
      const R = KELO_RADIUS + PATH_MARGIN;
      const blocked = new Uint8Array(N);
      let work = 0, looks = 0;
      for (const o of worldObstacles.slice()) {
        if (++work % 25 === 0 || looks > 1500) { looks = 0; yield; }
        if (obstacleHoldsTarget(o, to)) continue;
        // Something he is already brushing against blocks only what is deeper in, so he can step away
        const d0 = obstacleProbe(o, from.x, from.z).d, lim = d0 < R ? Math.min(R, d0 - 0.05) : R;
        // (as far as it reaches each way, not a square as wide as it is long: a fence or a wall of 80 u was asked at every cell of 80 by 80)
        const turned = o.hw !== undefined, tc = turned && o.rot ? Math.abs(Math.cos(o.rot)) : 1, ts = turned && o.rot ? Math.abs(Math.sin(o.rot)) : 0;
        const ex = (turned ? tc * o.hw + ts * (o.hd || 0) : o.r) + R + cell, ez = (turned ? ts * o.hw + tc * (o.hd || 0) : o.r) + R + cell;
        const c0 = Math.max(0, Math.floor((o.x - ex - x0) / cell)), c1 = Math.min(cols - 1, Math.floor((o.x + ex - x0) / cell));
        const r0 = Math.max(0, Math.floor((o.z - ez - z0) / cell)), r1 = Math.min(rows - 1, Math.floor((o.z + ez - z0) / cell));
        if (r1 >= r0 && c1 >= c0) looks += (r1 - r0 + 1) * (c1 - c0 + 1);
        for (let r = r0; r <= r1; r++) { if (c1 - c0 > 200 && r % 8 === 7) yield; for (let c = c0; c <= c1; c++) {
          const i = r * cols + c;
          if (!blocked[i] && obstacleProbe(o, cx(c), cz(r)).d < lim) blocked[i] = 1;
        } }
      }
      const wet = footWetLimit(from, to);
      if (wet < Infinity) for (let r = Math.max(0, Math.floor((FOOT_LAKE_Z - z0) / cell)); r < rows; r++) for (let c = r % 4 ? 0 : (yield, 0); c < cols; c++) if (footLakeDepth(cx(c), cz(r)) >= wet && !footNearGoal(cx(c), cz(r), to)) blocked[r * cols + c] = 1;
      const idx = p => Math.max(0, Math.min(rows - 1, Math.floor((p.z - z0) / cell))) * cols + Math.max(0, Math.min(cols - 1, Math.floor((p.x - x0) / cell)));
      const start = idx(from), goal = idx(to);
      blocked[start] = 0;
      if (!pointBlocked(to.x, to.z, to)) blocked[goal] = 0;
      yield;
      const near = pathNearestReached(blocked, cols, rows, start, goal, [], i => Math.hypot(cx(i % cols) - to.x, cz((i / cols) | 0) - to.z));
      if (near !== null && (yes || near === start)) return { partial: true, path: [{ x: from.x, z: from.z }] };
      yield;
      // (no way: the way to the nearest cell he can get to)
      const aim = near === null ? goal : near, ax = near === null ? to.x : cx(near % cols), az = near === null ? to.z : cz((near / cols) | 0);
      const g = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
      const hs = new Float64Array(N).fill(-1);   // (each cell's distance to the goal, worked out once)
      const h = i => (hs[i] >= 0 ? hs[i] : (hs[i] = Math.hypot(cx(i % cols) - ax, cz((i / cols) | 0) - az)));
      const heapF = [], heapI = [];
      const push = (f, i) => {
        let k = heapF.length;
        heapF.push(f); heapI.push(i);
        while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapF[k] = heapF[p]; heapI[k] = heapI[p]; k = p; }
        heapF[k] = f; heapI[k] = i;
      };
      const pop = () => {
        const top = heapI[0], lastF = heapF.pop(), lastI = heapI.pop(), n = heapF.length;
        if (n) {
          let k = 0;
          for (;;) {
            const a = 2 * k + 1, b = a + 1;
            let m = k, mf = lastF;
            if (a < n && heapF[a] < mf) { m = a; mf = heapF[a]; }
            if (b < n && heapF[b] < mf) { m = b; mf = heapF[b]; }
            if (m === k) break;
            heapF[k] = heapF[m]; heapI[k] = heapI[m]; k = m;
          }
          heapF[k] = lastF; heapI[k] = lastI;
        }
        return top;
      };
      g[start] = 0;
      push(h(start), start);
      while (heapF.length) {
        if (++work % 400 === 0) yield;
        const cur = pop();
        if (closed[cur]) continue;
        closed[cur] = 1;
        if (cur === aim) break;
        const cc = cur % cols, cr = (cur / cols) | 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nc = cc + dc, nr = cr + dr;
          if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
          const n = nr * cols + nc;
          if (blocked[n] || closed[n]) continue;
          if (dr && dc && (blocked[cr * cols + nc] || blocked[nr * cols + cc])) continue;
          const cost = g[cur] + (dr && dc ? 1.414 : 1) * cell;
          if (cost < g[n]) { g[n] = cost; came[n] = cur; push(cost + h(n), n); }
        }
      }
      const found = near === null, end = aim;
      if (end === start) return { partial: !found, path: [found ? { x: to.x, z: to.z } : { x: from.x, z: from.z }] };
      const cells = [];
      for (let c = end; c !== -1 && c !== start; c = came[c]) cells.push({ x: cx(c % cols), z: cz((c / cols) | 0) });
      cells.reverse();
      if (found) cells[cells.length - 1] = { x: to.x, z: to.z };
      const smooth = [];
      let anchor = { x: from.x, z: from.z };
      for (let k = 0; k < cells.length; k++) {
        if (k % 4 === 3) yield;
        const next = cells[k + 1];
        if (next && segmentClear(anchor.x, anchor.z, next.x, next.z, to)) continue;
        smooth.push(cells[k]);
        anchor = cells[k];
      }
      return { partial: !found, path: smooth };
    }
// The way he walks, looked at again where the coarse grid does badly. Its cells are 0.75 u: a lane he fits through can lie
// between two rows of them (house to garden, past the cafe's wall: 40 u round the NetNode for 13), so on foot a way that
// comes out long, or shut, is looked for once more over a finer grid with the same room to spare.
// Snow on his way (BUG-211): deep snow is a quarter of his pace, a road or a cleared street his own, so on foot a cell of
// deep snow counts as long as it takes him (js/seasons.js snowWalkFactor, with what he wears). What lies on each cell is
// looked at a few hundred cells a frame and kept (a look costs about 5 us, the grid has some 50,000 cells); looked at
// again now and then, for what he has cleared or what fell since.
const PATH_SNOW_MS = 0.4, PATH_SNOW_AGAIN = 30000;   // of a frame; from one look over the grid to the next
const pathSnow = { kind: null, at: 0, season: '', deep: 0, street: 0, doneAt: -Infinity };   // kind: 1 a street's thin snow, 2 deep
function pathSnowLook() {
      const S = pathSnow;
      // (nobody asks while he rides, pathSnowCosts: an eighth of the pace keeps it fresh for when he climbs out)
      if (typeof state !== 'undefined' && state.riding && (S.skip = ((S.skip || 0) + 1) % 8)) return;
      if (typeof currentSeason !== 'function' || typeof inSnow !== 'function' || (typeof laIsAway === 'function' && laIsAway())) return;
      const now = performance.now(), season = currentSeason();
      if (S.season !== season) { S.season = season; S.at = 0; S.doneAt = -Infinity; }
      if (!S.at && now - S.doneAt < PATH_SNOW_AGAIN) return;
      const N = PATH_COLS * PATH_ROWS, p = { x: 0, z: 0 };
      if (!S.kind) S.kind = new Uint8Array(N);
      for (; S.at < N; S.at++) {
        if ((S.at & 3) === 3 && performance.now() - now > PATH_SNOW_MS) { S.at++; return; }
        p.x = PATH_MIN_X + (S.at % PATH_COLS + 0.5) * PATH_CELL; p.z = PATH_MIN_Z + (((S.at / PATH_COLS) | 0) + 0.5) * PATH_CELL;
        const k = !inSnow(p) ? 0 : typeof snowKind === 'function' && snowKind(p.x, p.z) === 'street' ? 1 : 2;
        S.kind[S.at] = k;
        if (k === 2) S.deep = S.at + 1; else if (k === 1) S.street = S.at + 1;
      }
      S.at = 0; S.doneAt = now;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(pathSnowLook);
// What a unit of each kind costs him now, [bare, street, deep]; null: no snow, or he rides
function pathSnowCosts() {
      const S = pathSnow;
      if (!S.kind || !(S.deep || S.street) || (typeof state !== 'undefined' && state.riding) || typeof snowWalkFactor !== 'function') return null;
      const cost = i => {
        if (!i) return 1;
        const p = { x: PATH_MIN_X + ((i - 1) % PATH_COLS + 0.5) * PATH_CELL, z: PATH_MIN_Z + (((i - 1) / PATH_COLS | 0) + 0.5) * PATH_CELL };
        return Math.max(1, 1 / Math.max(0.1, snowWalkFactor(p)));
      };
      const deep = cost(S.deep), street = cost(S.street);
      return deep > 1.05 || street > 1.05 ? [1, street, deep] : null;
    }
// How long a straight line is for him, its snow counted
function pathSnowLine(ax, az, bx, bz, costs) {
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.5));
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const c = Math.floor((ax + (bx - ax) * (i + 0.5) / n - PATH_MIN_X) / PATH_CELL), r = Math.floor((az + (bz - az) * (i + 0.5) / n - PATH_MIN_Z) / PATH_CELL);
        sum += c < 0 || r < 0 || c >= PATH_COLS || r >= PATH_ROWS ? 1 : costs[pathSnow.kind[r * PATH_COLS + c]];
      }
      return sum * L / n;
    }
function pathSnowLength(from, path, costs) {
      let sum = 0, a = from;
      for (const q of path) { sum += pathSnowLine(a.x, a.z, q.x, q.z, costs); a = q; }
      return sum;
    }
const PATH_FINE = 0.375, PATH_FINE_REACH = 60, PATH_FINE_LONGER = 6, PATH_FINE_RATIO = 1.5;
function pathLength(from, path) {
      let len = 0, last = from;
      for (const q of path) { len += Math.hypot(q.x - last.x, q.z - last.z); last = q; }
      return len;
    }
function pathFiner(from, to, path) { return pathLater(() => `finer ${from.x},${from.z},${to.x},${to.z}`, () => pathFinerSteps(from, to, path)); }
function* pathFinerSteps(from, to, path) {
      const shut = currentPathPartial, straight = Math.hypot(to.x - from.x, to.z - from.z);
      if ((typeof state !== 'undefined' && state.riding) || straight > PATH_FINE_REACH) return path;
      const costs = shut ? null : pathSnowCosts(), measure = way => (costs ? pathSnowLength(from, way, costs) : pathLength(from, way));
      const len = measure(path);
      // (a long way because the short one lies deep in snow is the right one)
      if (costs && pathSnowLine(from.x, from.z, to.x, to.z, costs) * PATH_FINE_RATIO > len) return path;
      if (!shut && (len < straight + PATH_FINE_LONGER || len < straight * PATH_FINE_RATIO)) return path;
      const out = yield* pathLegSteps(from, to, 8, PATH_FINE, true);
      if (out.partial || (!shut && measure(out.path) > len - 2)) return path;
      currentPathPartial = false;
      return out.path;
    }
// Can he walk there from here (or from his front door)? Leaves the walk he is on alone.
function walkReaches(to, from = null) {
      const keep = currentPathPartial, a = from || { x: HOUSE.x, z: HOUSE.z + HOUSE.d / 2 + 3.4 };
      findPath(a, to);
      const ok = !currentPathPartial;
      currentPathPartial = keep;
      return ok;
    }
// A "no" is remembered: he tries again from the very spot where he stopped (13 times in 3 minutes, BUG-258), and to say no the whole
// grid is looked through, and the fine one after it. Only the same question, on foot, with everything standing as it stood, gets the same
// answer, and only for half a minute
const PATH_NO_MS = 30000, PATH_NO_KEEP = 8;
let pathNos = [];
function pathNoKey(from, to) {
      if (typeof state !== 'undefined' && state.riding) return null;
      return [from.x, from.z, to.x, to.z, obstacleSignature(), footLakeOff, footWetLimit(from, to), typeof railBridgePlan !== 'undefined' && railBridgePlan,
        typeof currentSeason === 'function' && currentSeason(), pathSnow.doneAt].join();
    }
function findPath(from, to) {
      const now = performance.now(), key = pathNoKey(from, to);
      const no = key && pathNos.find(k => k.key === key && now - k.at < PATH_NO_MS);
      if (no) { currentPathPartial = true; return no.path.map(p => ({ ...p })); }
      const path = pathLoadRoom(findPathNow(from, to), from, to);
      if (key && currentPathPartial) pathNos = [{ key, at: now, path: path.map(p => ({ ...p })) }, ...pathNos.filter(k => k.key !== key && now - k.at < PATH_NO_MS)].slice(0, PATH_NO_KEEP);
      return path;
    }
// With something in his arms that sticks out he keeps so far from a wall that it clears it too, where there is room: his ways hug the corners at his own
// radius, and he swings wide of a bend at speed: the feed sack went along the big barn 16 to 21 cm deep in its boards. The bends of the way are moved, each as
// far as the way stays clear (pathLoadRoom), and beside a wall he bears off from it as he goes (pathLoadBear)
const PATH_LOAD = { most: 0.9, air: 0.12, o: null, at: 0, w: 0, near: { of: null } };
function pathLoadNeed() {
      const o = !state.riding && typeof carriedObject !== 'undefined' && carriedObject, L = PATH_LOAD; if (!o || !o.parent || typeof THREE === 'undefined' || !THREE.Box3 || typeof keloGroup === 'undefined' || !keloGroup) return 0;
      const t = Date.now(); if (L.o === o && t - L.at < 1000) return L.w; if (L.o !== o) L.w = 0;
      o.updateWorldMatrix(true, true); const back = new THREE.Matrix4().copy(keloGroup.matrixWorld).invert(), b = new THREE.Box3(), m = new THREE.Matrix4(); let w = 0;
      o.traverse(q => { if (!q.isMesh || !q.visible || !q.geometry) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); b.copy(q.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(back, q.matrixWorld)); w = Math.max(w, Math.abs(b.min.x), Math.abs(b.max.x), b.max.z); });   // (to the sides, and ahead: he turns)
      w = Number.isFinite(w) ? Math.min(L.most, w * keloGroup.scale.x) + L.air : 0; Object.assign(L, { o, at: t, w: w > KELO_RADIUS + PATH_MARGIN ? w : 0 }); return L.w;
    }
// Off the nearest wall: which way (a unit) and how much is wanting, or null where the other side is as near
function pathLoadOff(x, z, need) {
      const near = obstaclesNear(x, z, PATH_LOAD.near).filter(o => obstacleProbe(o, x, z).d < need + 0.3), room = (u, w) => near.reduce((d, o) => Math.min(d, obstacleProbe(o, u, w).d), need), d = room(x, z); if (d >= need - 0.01) return null;
      const gx = room(x + 0.05, z) - room(x - 0.05, z), gz = room(x, z + 0.05) - room(x, z - 0.05), l = Math.hypot(gx, gz); if (l < 1e-6) return null;
      const k = Math.max(0.05, need - d); return room(x + gx / l * k, z + gz / l * k) > d ? { x: gx / l, z: gz / l, k } : null;
    }
function pathLoadBear(x, z, wp, dir) {
      const need = pathLoadNeed(); if (!need || wp.door || Math.hypot(wp.x - x, wp.z - z) < 1.5) return dir;
      const o = pathLoadOff(x, z, need); if (!o) return dir;
      const k = Math.min(1, o.k / 0.3), into = Math.min(0, dir[0] * o.x + dir[1] * o.z), u = dir[0] - into * o.x * k + o.x * k * 0.5, w = dir[1] - into * o.z * k + o.z * k * 0.5, l = Math.hypot(u, w) || 1; return [u / l, w / l];
    }
function pathLoadRoom(path, from, to) {
      const need = path && path.length > 1 ? pathLoadNeed() : 0; if (!need) return path;
      const out = path.map(p => ({ ...p }));
      for (let i = 0; i < out.length - 1; i++) for (let n = 0, a = i ? out[i - 1] : from, b = out[i + 1]; n < 6 && !out[i].door; n++) {
        const q = out[i], o = pathLoadOff(q.x, q.z, need); if (!o) break;
        const r = { ...q, x: q.x + o.x * o.k, z: q.z + o.z * o.k }; if (!segmentClear(a.x, a.z, r.x, r.z, to) || !segmentClear(r.x, r.z, b.x, b.z, to)) break;
        out[i] = r;
      }
      return out;
    }
function findPathNow(from, to) {
      currentPathPartial = false;
      const over = typeof railBridgeWay === 'function' ? railBridgeWay(from, to) : null;   // (up on the rail bridge, js/railbridge.js)
      if (over) return over;
      // (up to the quarry's bench and down again by its road, never over the sheer front: js/quarrydrill.js)
      const bench = typeof quarryFootWay === 'function' ? quarryFootWay(from, to) : null;
      if (bench) {
        const first = findPath(from, bench[0]);
        if (currentPathPartial) return first;
        const last = findPath(bench[bench.length - 1], to);
        return [...first, ...bench.slice(1), ...last];
      }
      const pass = pathPassRoute(from, to);
      if (pass) {
        const first = findPath(from, pass[0]);
        if (currentPathPartial) return first;
        const last = findPath(pass[pass.length - 1], to);
        return [...first, ...pass.slice(1), ...last];
      }
      // (round the pastures' fences or through their gates, out beyond the squares: js/meadowlife.js)
      const round = (pathOffGrid(from) || pathOffGrid(to)) && typeof meadowFenceWay === 'function' ? meadowFenceWay(from, to, state.riding ? drvMeadowRoom() : 0.6) : null;
      if (round) {
        const first = findPath(from, round[0]);
        if (currentPathPartial) return first;
        const last = findPath(round[round.length - 1], to);
        return [...first, ...round.slice(1), ...last];
      }
      const snow = pathOffGrid(from) || pathOffGrid(to) ? null : pathSnowCosts(), straight = Math.hypot(to.x - from.x, to.z - from.z);
      // (straight there, unless a good deal of it is snow: then the search weighs it against the roads)
      if (segmentClear(from.x, from.z, to.x, to.z, to) && !(snow && pathSnowLine(from.x, from.z, to.x, to.z, snow) > straight + 6)) return [{ x: to.x, z: to.z }];
      if (pathOffGrid(from) && pathOffGrid(to)) {
        // (round something small close by: a step aside. Against his parked bicycle only the widest of the turns below was clear, 22 u out and back)
        if (straight < 24 && !(typeof state !== 'undefined' && state.riding)) { const near = pathLegSearch(from, to, 8, PATH_FINE, true); if (!near.partial) return near.path; }
        const mx = (from.x + to.x) / 2, mz = (from.z + to.z) / 2;
        const dx = to.x - from.x, dz = to.z - from.z, len = Math.hypot(dx, dz) || 1;
        const px = -dz / len, pz = dx / len;
        for (const dist of [4, 8, 14, 22]) {
          for (const side of [-1, 1]) {
            const wx = mx + px * dist * side, wz = mz + pz * dist * side;
            if (segmentClear(from.x, from.z, wx, wz, to) && segmentClear(wx, wz, to.x, to.z, to)) {
              return [{ x: wx, z: wz }, { x: to.x, z: to.z }];
            }
          }
        }
        return pathOffGridLeg(from, to);
      }
      if (pathOffGrid(to)) {
        const edge = pathGridEdge(to), part = findPath(from, edge), partial = currentPathPartial;
        currentPathPartial = partial;
        return partial ? part : [...part, ...pathOffGridLeg(edge, to)];
      }
      if (pathOffGrid(from)) {
        const edge = pathGridEdge(from), lead = pathOffGridLeg(from, edge);
        if (currentPathPartial) return lead;
        return [...lead, ...findPath(edge, to)];
      }
      const got = pathLater(() => `grid ${from.x},${from.z},${to.x},${to.z}`, () => pathGridSteps(from, to, snow));
      if (got !== PATH_THROUGH_WATER) return got;
      // (round the water there is no way: through it as he used to go)
      footLakeOff = true;
      try { return findPath(from, to); } finally { footLakeOff = false; }
    }
// A search he can wait for. findPath is one question that may need several searches (the grid, a leg off it, a finer look, the farm's squares), each
// 10 to 100 ms and more: all in one frame, that was what he stood out with as he set off (up to 0.27 s). Asked by his own steps (js/motion.js,
// pathSoon) they go on for PATH_SLICE_MS a frame. A search that is not done yet leaves the question altogether (throw PATH_LATER, as
// js/driving.js drvAskAhead does); the question is asked again from its beginning in the next frame, with the searches that are done at hand:
// the very same way comes out. Everybody else gets it at once, as ever.
const PATH_THROUGH_WATER = Object.freeze([]), PATH_LATER = { later: true }, PATH_SLICE_MS = 6, PATH_STAND_MS = 8, PATH_WAIT_MS = 2500;   // (standing for it he looks a little longer in each frame)
const pathSlow = { on: false, may: false, key: '', got: new Map(), job: null, until: 0, end: -1e9, t0: 0 };
function pathLater(name, steps) {
      const S = pathSlow;
      if (!S.on) { const g = steps(); let s = g.next(); while (!s.done) s = g.next(); return s.value; }
      const key = `${name()} ${footLakeOff} ${typeof railBridgePlan !== 'undefined' && railBridgePlan}`, had = S.got.get(key);
      if (had) { currentPathPartial = had.partial; return had.value; }
      S.job = { key, steps: steps(), partial: currentPathPartial, lake: footLakeOff, over: typeof railBridgePlan !== 'undefined' && railBridgePlan };
      if (!pathJobOn()) throw PATH_LATER;
      const now = S.got.get(key); currentPathPartial = now.partial; return now.value;
    }
// The search under way goes on till its time is up; true: it is done
function pathJobOn() {
      const S = pathSlow, J = S.job, lake = footLakeOff, over = typeof railBridgePlan !== 'undefined' && railBridgePlan, partial = currentPathPartial;
      footLakeOff = J.lake; currentPathPartial = J.partial; if (over !== J.over) railBridgePlan = J.over;
      let s; S.on = false;   // (what it asks in passing it gets at once)
      try { do s = J.steps.next(); while (!s.done && performance.now() < S.until); }
      catch (e) { S.job = null; throw e; }
      finally { S.on = true; J.partial = currentPathPartial; footLakeOff = lake; currentPathPartial = partial; if (over !== J.over) railBridgePlan = over; }
      if (!s.done) return false;
      S.got.set(J.key, { value: s.value, partial: J.partial }); S.job = null;
      return true;
    }
// A question asked over frames: what plan() gives as { r, partial }, or null: not yet, ask again in the next frame with the same key. Longer than
// PATH_WAIT_MS nobody waits: then the rest at once
function pathSoon(key, plan, ms = PATH_SLICE_MS) {
      const S = pathSlow, t = performance.now(), partial = currentPathPartial;
      if (S.key !== key) { S.key = key; S.got.clear(); S.job = null; S.t0 = t; S.end = -1e9; }
      if (t - S.end < 4) return null;   // (two of his steps in one frame)
      if (t - S.end > 500) S.t0 = t;   // (left for a while)
      S.until = t - S.t0 > PATH_WAIT_MS ? Infinity : t + ms; S.on = true;
      try {
        for (;;) {
          if (S.job && !pathJobOn()) return null;
          try { currentPathPartial = false; const r = plan(); S.key = ''; S.got.clear(); return { r, partial: currentPathPartial }; } catch (e) { if (e !== PATH_LATER) { S.key = ''; throw e; } }
          if (performance.now() >= S.until) return null;
        }
      } finally { S.on = false; S.end = performance.now(); currentPathPartial = partial; }
    }
function* pathGridSteps(from, to, snow) {
      const N = PATH_COLS * PATH_ROWS;
      const col = x => Math.max(0, Math.min(PATH_COLS - 1, Math.floor((x - PATH_MIN_X) / PATH_CELL)));
      const row = z => Math.max(0, Math.min(PATH_ROWS - 1, Math.floor((z - PATH_MIN_Z) / PATH_CELL)));
      const cx = c => PATH_MIN_X + (c + 0.5) * PATH_CELL;
      const cz = r => PATH_MIN_Z + (r + 0.5) * PATH_CELL;
      const start = row(from.z) * PATH_COLS + col(from.x);
      const goal = row(to.z) * PATH_COLS + col(to.x);
      // (the cells of what was put down or moved since the last search, worked out a few at a time)
      for (let n = 0, L = worldObstacles; n < L.length; n++) { const o = L[n]; if (n % 12 === 11) yield; if (o && !pathByTheBridge(o, (o.r || 0) + KELO_RADIUS + PATH_MARGIN + PATH_CELL)) pathCellsOf(o, KELO_RADIUS + PATH_MARGIN); }
      yield;
      const blocked = pathBlockedGrid(to, from), roadMask = pathRoadCells(), wet = footWetLimit(from, to);
      if (wet < Infinity) {
        for (let r = Math.max(0, row(FOOT_LAKE_Z)); r < PATH_ROWS; r++) for (let c = r % 8 ? 0 : (yield, 0); c < PATH_COLS; c++) if (footLakeDepth(cx(c), cz(r)) >= wet && !footNearGoal(cx(c), cz(r), to)) blocked[r * PATH_COLS + c] = 1;
      }
      yield;
      blocked[start] = 0;
      if (!pointBlocked(to.x, to.z, to)) blocked[goal] = 0;
      // Out of his own cell, any neighbour he can step straight to by his own radius, even one only the
      // extra margin or the corner rule keeps: by the dock he stood 0.57 u clear (his radius 0.55) with every
      // cell round him closer than that and the one open diagonal cut off, and every walk gave up at once
      // for about 10 real minutes (soak SEED 42)
      // (and the other way round: into an open cell beside his own he can't step straight to, he doesn't step while there is another he can:
      // his own cell was the one the Workshop's open door stood in, and every way led straight through the leaf, BUG-278)
      const outOf = [], shut = []; let steps = 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const c = start % PATH_COLS + dc, r = ((start / PATH_COLS) | 0) + dr, n = r * PATH_COLS + c;
        if ((!dr && !dc) || c < 0 || r < 0 || c >= PATH_COLS || r >= PATH_ROWS) continue;
        const corner = dr && dc && (blocked[(r - dr) * PATH_COLS + c] || blocked[r * PATH_COLS + c - dc]);
        if ((blocked[n] || corner) && segmentClear(from.x, from.z, cx(c), cz(r), to)) outOf.push(n);
        else if (!blocked[n] && !corner && !state.riding) { if (segmentClear(from.x, from.z, cx(c), cz(r), to)) steps++; else shut.push(n); }
      }
      const reached = pathNearestReached(blocked, PATH_COLS, PATH_ROWS, start, goal, outOf, i => Math.hypot(cx(i % PATH_COLS) - to.x, cz((i / PATH_COLS) | 0) - to.z), steps + outOf.length && shut.length ? shut : (shut.length = 0, null));
      yield;
      const found = reached === null, end = found ? goal : reached;
      if (!found) {
        // (no way on this grid: a finer look first, and only then the way to the nearest cell he can get to)
        currentPathPartial = true;
        const near = yield* pathFinerSteps(from, to, []);
        if (!currentPathPartial) return near;
        if (wet < Infinity) return PATH_THROUGH_WATER;
        if (end === start) return [{ x: from.x, z: from.z }];
      }
      const ax = found ? to.x : cx(end % PATH_COLS), az = found ? to.z : cz((end / PATH_COLS) | 0);
      const B = pathBufs.pop() || { g: new Float32Array(N), came: new Int32Array(N), closed: new Uint8Array(N), h: new Float64Array(N) };   // (its own while it is under way)
      const g = B.g.fill(Infinity), came = B.came.fill(-1), closed = B.closed.fill(0);
      const hs = B.h.fill(-1);   // (each cell's distance to the goal, worked out once)
      const h = i => (hs[i] >= 0 ? hs[i] : (hs[i] = Math.hypot(cx(i % PATH_COLS) - ax, cz((i / PATH_COLS) | 0) - az)));
      // Binary heap of [f, cell]
      const heapF = [], heapI = [];
      const push = (f, i) => {
        let k = heapF.length;
        heapF.push(f); heapI.push(i);
        while (k > 0) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapF[k] = heapF[p]; heapI[k] = heapI[p]; k = p; }
        heapF[k] = f; heapI[k] = i;
      };
      const pop = () => {
        const top = heapI[0], lastF = heapF.pop(), lastI = heapI.pop();
        const n = heapF.length;
        if (n) {
          let k = 0;
          for (;;) {
            const a = 2 * k + 1, b = a + 1;
            let m = k, mf = lastF;
            if (a < n && heapF[a] < mf) { m = a; mf = heapF[a]; }
            if (b < n && heapF[b] < mf) { m = b; mf = heapF[b]; }
            if (m === k) break;
            heapF[k] = heapF[m]; heapI[k] = heapI[m]; k = m;
          }
          heapF[k] = lastF; heapI[k] = lastI;
        }
        return top;
      };
      g[start] = 0;
      push(h(start), start);
      for (let iter = 0; heapF.length && iter < N * 4; iter++) {
        if (iter % 400 === 399) yield;
        const cur = pop();
        if (closed[cur]) continue;
        closed[cur] = 1;
        if (cur === end) break;
        const cc = cur % PATH_COLS, cr = (cur / PATH_COLS) | 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nc = cc + dc, nr = cr + dr;
            if (nc < 0 || nr < 0 || nc >= PATH_COLS || nr >= PATH_ROWS) continue;
            const n = nr * PATH_COLS + nc;
            if (closed[n]) continue;
            const corner = dr && dc && (blocked[cr * PATH_COLS + nc] || blocked[nr * PATH_COLS + cc]);
            const stepOut = cur === start && outOf.includes(n);
            if (blocked[n] && !stepOut || cur === start && shut.includes(n)) continue;
            // No cutting corners between two blocked cells
            if (corner && !stepOut) continue;
            const cost = g[cur] + (dr && dc ? 1.414 : 1) * PATH_CELL * (snow ? snow[pathSnow.kind[n]] : roadMask[n] ? PATH_ROAD_COST : 1);   // (in snow the road's gain is the bare ground)
            if (cost < g[n]) {
              g[n] = cost;
              came[n] = cur;
              push(cost + h(n), n);
            }
          }
        }
      }
      if (end === start) { pathBufs.push(B); return yield* pathFinerSteps(from, to, [{ x: to.x, z: to.z }]); }
      const cells = [];
      for (let c = end; c !== -1 && c !== start; c = came[c]) cells.push({ x: cx(c % PATH_COLS), z: cz((c / PATH_COLS) | 0) });
      cells.reverse(); pathBufs.push(B);
      if (found) cells[cells.length - 1] = { x: to.x, z: to.z };
      // Smooth the path: skip waypoints he can walk straight past
      const smooth = [];
      let anchor = { x: from.x, z: from.z }, along = 0;   // (along: the cells' own way since the anchor, its snow counted)
      for (let k = 0; k < cells.length; k++) {
        if (k % 4 === 3) yield;
        const next = cells[k + 1], leg = snow && next ? pathSnowLine(cells[k].x, cells[k].z, next.x, next.z, snow) : 0;
        if (snow && !k) along = pathSnowLine(anchor.x, anchor.z, cells[0].x, cells[0].z, snow);
        // (never a short cut through deep snow that the search went round)
        if (next && segmentClear(anchor.x, anchor.z, next.x, next.z, to) && !(snow && pathSnowLine(anchor.x, anchor.z, next.x, next.z, snow) > along + leg + 0.6)) { along += leg; continue; }
        smooth.push(cells[k]);
        anchor = cells[k]; along = leg;
      }
      return found ? yield* pathFinerSteps(from, to, smooth) : smooth;
    }

// Stuck watch: little progress toward the waypoint for a while means the path is planned again;
// after that a sidestep; after that he stops as close as he got and lets the activity go
const WALK_STUCK_SECS = 1.4, WALK_STUCK_PROGRESS = 0.3;
const walkStuck = { key: '', wp: null, bestD: Infinity, secs: 0, fails: 0 };

function walkGiveUp(why) {
      const p = state.botPos;
      if (typeof wayHold === 'function' && wayHold(why)) {   // (he stays with it and looks for another way: js/findaway.js)
        currentPath = []; currentPathKey = ''; walkStuck.fails = 0; walkStuck.key = '';
        return;
      }
      state.walkBlocked = { x: Math.round(state.targetPos.x * 10) / 10, z: Math.round(state.targetPos.z * 10) / 10, at: Date.now(), why };
      state.targetPos = { x: p.x, z: p.z };
      currentPath = [];
      currentPathKey = '';
      walkStuck.fails = 0;
      walkStuck.key = '';
      if (why === 'no-path' && typeof solidShutIn === 'function') solidShutIn(p);   // (never shut in for good, js/solid.js)
      // Whatever sent him there is blocked for a while instead of being tried again and again
      if (typeof currentActivityKey !== 'undefined' && currentActivityKey && typeof coolDownActivity === 'function' && !(typeof wayIsKept === 'function' && wayIsKept(currentActivityKey))) {
        coolDownActivity(currentActivityKey, typeof QUICK_COOLDOWN_MS === 'number' ? QUICK_COOLDOWN_MS : 4 * 60 * 1000);
      }
      if (!state.riding && !state.isSleeping) {
        state.speechBubble = "I can't find a way through there, so I'll stop here.";
        if (typeof renderAllUI === 'function') renderAllUI();
      }
    }

function walkWatch(px, pz, dt, goalKey) {
      const S = walkStuck;
      // (turning a vehicle round on short legs forward and back brings it no nearer: not stuck. js/driving.js drvSteer
      // counts those legs and gives up on them itself. BUG-99: a tractor leaving the hitch)
      if (state.riding && typeof drvState !== 'undefined' && (drvState.turning || drvState.backoff || drvState.pullOn)) { S.wp = null; return; }
      if (S.key !== goalKey) { S.key = goalKey; S.fails = 0; S.wp = null; }
      const wp = currentPath[0];
      if (!wp) return;
      if (!S.wp || S.wp.x !== wp.x || S.wp.z !== wp.z) { S.wp = { x: wp.x, z: wp.z }; S.bestD = Infinity; S.secs = 0; }
      const d = Math.hypot(wp.x - px, wp.z - pz);
      if (!Number.isFinite(S.bestD)) S.bestD = d;
      if (d < S.bestD - WALK_STUCK_PROGRESS) { S.bestD = d; S.secs = 0; S.from = null; return; }
      S.secs += Math.min(0.25, Math.max(0, dt || 0));
      if (S.secs < WALK_STUCK_SECS) return;
      S.fails += 1;
      S.secs = 0;
      S.bestD = d;
      if (S.fails === 1) {
        const partial = currentPathPartial, end = currentPath[currentPath.length - 1] || wp;
        if (pathSlow.may && !state.riding) {
          // (over frames too: he stands against something meanwhile)
          const from = S.from = S.from || { x: px, z: pz }, got = pathSoon(`stuck ${from.x},${from.z},${end.x},${end.z}`, () => findPath(from, end), PATH_STAND_MS);
          if (!got) { S.fails = 0; S.secs = WALK_STUCK_SECS; return; }
          S.from = null; currentPath = got.r; currentPathPartial = partial || got.partial;
        } else {
          currentPath = findPath({ x: px, z: pz }, end);
          currentPathPartial = partial || currentPathPartial;
        }
      } else if (S.fails === 2) {
        // A sidestep to whichever side is free, then on along the path
        const dx = wp.x - px, dz = wp.z - pz, l = Math.hypot(dx, dz) || 1;
        for (const side of [1, -1]) {
          const sx = px - dz / l * 1.2 * side, sz = pz + dx / l * 1.2 * side;
          if (!pointBlocked(sx, sz, { x: 999, z: 999 }) && segmentClear(px, pz, sx, sz, { x: 999, z: 999 })) { currentPath.unshift({ x: sx, z: sz }); break; }
        }
      } else walkGiveUp('stuck');
    }

// Shut in: he stands where no gap round him is as wide as he is across the arms (a bush grown or put down beside
// him by a wall: BUG-71, 0.83 u left where he needs 1.1), so every walk ended before its first step, for good. A
// gap he can really get through sideways lets him out: 0.6 u, 37 cm. Only out of a small pocket (never through a
// fence he could walk up to and along), and only to open ground that leads to where he is going. Returns the way
// there and on, or null.
const SQUEEZE_RADIUS = 0.3, SQUEEZE_REACH = 4, SQUEEZE_CELL = 0.15;
let walkSqueezeTo = null;   // the open spot he is edging to
function pathSqueezeOut(from, to) {
      const near = worldObstacles.filter(o => !obstacleHoldsTarget(o, to) && obstacleProbe(o, from.x, from.z).d < SQUEEZE_REACH + 1)
        .map(o => ({ o, d0: obstacleProbe(o, from.x, from.z).d }));
      const M = Math.ceil(SQUEEZE_REACH / SQUEEZE_CELL), W = 2 * M + 1, at = i => ({ x: from.x + (i % W - M) * SQUEEZE_CELL, z: from.z + (((i / W) | 0) - M) * SQUEEZE_CELL });
      // (what js/solid.js lists as drawn is as near as his body really comes: no thinner past that. He was sent between a stack's legs, and stood)
      const clear = (p, R) => near.every(n => obstacleProbe(n.o, p.x, p.z).d >= Math.min(n.o.drawn ? KELO_RADIUS : R, n.d0 - 0.02));
      // (with all of his room, but for the first step: close by a wall he had it all along that wall, and stood there, BUG-322)
      const whole = (p, R) => near.every(n => { const d = obstacleProbe(n.o, p.x, p.z).d; return d >= R || (d >= n.d0 - 0.02 && Math.hypot(p.x - from.x, p.z - from.z) < 0.6); });
      // every spot he can get to from here with this much room, nearest first
      const flood = (R, clear) => {
        const came = new Int32Array(W * W).fill(-2), start = M * W + M, list = [start];
        came[start] = -1;
        for (let k = 0; k < list.length; k++) {
          const i = list[k], c = i % W, r = (i / W) | 0;
          for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nc = c + dc, nr = r + dr, n = nr * W + nc;
            if (nc < 0 || nr < 0 || nc >= W || nr >= W || came[n] !== -2 || !clear(at(n), R)) continue;
            came[n] = i; list.push(n);
          }
        }
        return { came, list };
      };
      if (flood(KELO_RADIUS, whole).list.some(i => { const p = at(i); return Math.hypot(p.x - from.x, p.z - from.z) > 2.5; })) return null;
      const { came, list } = flood(SQUEEZE_RADIUS, clear), tried = [];
      for (const i of list) {
        const p = at(i);
        if (near.some(n => obstacleProbe(n.o, p.x, p.z).d < KELO_RADIUS + PATH_MARGIN) || tried.some(t => Math.hypot(t.x - p.x, t.z - p.z) < 1)) continue;
        tried.push(p);
        const on = findPath(p, to), shut = currentPathPartial;
        if (!shut) {
          const steps = [];
          for (let k = i; k !== -1; k = came[k]) steps.unshift(at(k));
          walkSqueezeTo = p;
          // (straight from corner to corner: step by step on the grid he turned at every hand's breadth, 7 s for 3.4 u)
          const line = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.07); for (let q = 1; q <= n; q++) if (!clear({ x: a.x + (b.x - a.x) * q / n, z: a.z + (b.z - a.z) * q / n }, SQUEEZE_RADIUS)) return false; return true; };
          const way = [];
          for (let k = 0; k < steps.length - 1;) { let e = steps.length - 1; while (e > k + 1 && !line(steps[k], steps[e])) e--; way.push(steps[e]); k = e; }
          return [...way, ...on];
        }
        if (tried.length >= 4) break;
      }
      currentPathPartial = true;
      return null;
    }

// On foot he goes round the holes he has dug and their heaps of earth (js/mining.js digWayRounds). They were in nobody's way: he walked through the middle of
// a hole 1.6 deep, down and up its side by 0.4 u in a frame, over and over on the way to the east fields. Only while his own way is looked for, so nothing else
// that asks what stands about hears of them; the one he stands in or goes to does not count, and with no way round he goes through as before
function digsOnFoot(from) {
      if (state.riding || typeof digWayRounds !== 'function' || (typeof laIsAway === 'function' && laIsAway())) return null;
      const L = digWayRounds().filter(o => Math.hypot(from.x - o.x, from.z - o.z) > o.r + KELO_RADIUS);
      return L.length ? L : null;
    }
function roundDigs(digs, look) {
      const keep = worldObstacles;
      worldObstacles = keep.concat(digs);
      try { return look(); } finally { worldObstacles = keep; }
    }
function digsCross(ax, az, bx, bz, goal) {
      const digs = digsOnFoot({ x: ax, z: az }), steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
      return Boolean(digs) && steps >= 1 && digs.some(o => !obstacleHoldsTarget(o, goal) && segmentTouches(o, ax, az, bx, bz, steps, 1));
    }

// His way being looked for (nextPathDirection): from where, to where, and whether he walks on by the old one meanwhile
const pathWait = { on: false, there: '', from: null, key: '', walk: false, n: 0, last: '', shut: null }, PATH_WAIT_FAR = 3, PATH_STAND = Object.freeze([0, 0]);
// Direction toward the next waypoint, recomputing the path when the target or the world changes
function nextPathDirection(px, pz, target, dt = 0) {
      // Aircraft go straight, and boats but for what floats in their way
      if (state.riding && (state.ridingMode === 'water' || state.ridingMode === 'air')) {
        const to = state.ridingMode === 'water' && typeof boatNextPoint === 'function' ? boatNextPoint(px, pz, target) : target;   // (round what floats there, js/vehicles.js)
        const dx = to.x - px, dz = to.z - pz, len = Math.hypot(dx, dz) || 1;
        return [dx / len, dz / len];
      }
      pathTripTrack(px, pz, target);
      const goal = walkGoalFor(target, { x: px, z: pz });
      // (off the rail bridge, or onto it: what is in his way is another)
      const key = `${goal.x.toFixed(2)},${goal.z.toFixed(2)},${obstacleSignature()}${typeof railBridgeUp === 'function' && railBridgeUp({ x: px, z: pz }) ? ',up' : ''}`;
      // ...and when he was put somewhere else since the last step (a scripted move, a vehicle ride)
      const moved = !pathLastPos || Math.hypot(px - pathLastPos.x, pz - pathLastPos.z) > 1.5;
      pathLastPos = { x: px, z: pz };
      // (the way his body found is not looked for again: nothing to wait for either)
      if (!moved && key !== currentPathKey && typeof wayBodyKeeps === 'function' && wayBodyKeeps(key)) { currentPathKey = key; pathWait.on = false; }
      if (key !== currentPathKey || moved || pathWait.on) {
        const at = { x: px, z: pz };
        if (pathSlow.may && !state.riding) {
          // (looked for over frames. Things moved, the same place to go to: he walks on by the way he has meanwhile. Another place: he comes to a stand)
          const W = pathWait, there = `${goal.x.toFixed(2)},${goal.z.toFixed(2)}`;
          if (!W.on || W.there !== there || moved || Math.hypot(px - W.from.x, pz - W.from.z) > PATH_WAIT_FAR) {
            const same = currentPathKey && !moved && !currentPathPartial && !walkSqueezeTo && currentPath.length > 0 && W.last === there;
            Object.assign(W, { on: true, there, from: at, key, walk: same && !(W.on && W.walk), n: W.n + 1, over: false });
          }
          const ask = () => pathSoon(`way ${W.n}${W.over ? ' over' : ''}`, () => findPath(W.from, goal), W.walk ? PATH_SLICE_MS : PATH_STAND_MS), digs = !W.over && digsOnFoot(W.from);
          let got = digs ? roundDigs(digs, ask) : ask();
          if (got && got.partial && digs) { W.over = true; got = null; }   // (no way round his own holes: through them, as he used to go)
          if (!got) { if (!W.walk) { currentPath = []; currentPathPartial = false; return PATH_STAND; } }
          else {
            W.on = false;
            const way = got.r, off = Math.hypot(px - W.from.x, pz - W.from.z), on = q => segmentClear(px, pz, q.x, q.z, goal) && !digsCross(px, pz, q.x, q.z, goal);
            // (he has gone on a little since: into the way where he is now, else once more from here, standing)
            if (off > 0.05 && !got.partial) while (way.length > 1 && !way[0].door && on(way[1])) way.shift();
            // (or by the place it was looked for from, a step or two back)
            if (off > 0.05 && way.length && !on(way[0]) && off < PATH_WAIT_FAR && on(W.from)) way.unshift({ x: W.from.x, z: W.from.z });
            if (off > 0.05 && way.length && !on(way[0])) { Object.assign(W, { on: true, from: at, key, walk: false, n: W.n + 1, over: false }); currentPath = []; currentPathPartial = false; return PATH_STAND; }
            currentPath = way; currentPathPartial = got.partial; currentPathKey = W.key; W.last = there;
            pathDetourNote(at, goal, currentPath);
            Object.assign(walkStuck, { key: '', wp: null, fails: 0, secs: 0 });
          }
        } else {
          pathWait.on = false;
          const digs = digsOnFoot(at);
          currentPath = digs ? roundDigs(digs, () => findPath(at, goal)) : findPath(at, goal);
          if (digs && currentPathPartial) currentPath = findPath(at, goal);
          currentPathKey = key;
          pathDetourNote(at, goal, currentPath);
          Object.assign(walkStuck, { key: '', wp: null, fails: 0, secs: 0 });
        }
      }
      if (walkSqueezeTo && (moved || Math.hypot(walkSqueezeTo.x - px, walkSqueezeTo.z - pz) < 0.2)) walkSqueezeTo = null;
      while (currentPath.length > 1 && Math.hypot(currentPath[0].x - px, currentPath[0].z - pz) < (walkSqueezeTo ? 0.12 : 0.45)) currentPath.shift();
      // Near a corner of the path and the one after it is in plain view: on to that one (at speed he
      // swings wide of a corner and would otherwise loop back to touch it; not one round an open door, js/boarding.js boardRoundDoor)
      while (!walkSqueezeTo && currentPath.length > 1 && !currentPath[0].door && Math.hypot(currentPath[0].x - px, currentPath[0].z - pz) < 2.2 && segmentClear(px, pz, currentPath[1].x, currentPath[1].z, goal) && !digsCross(px, pz, currentPath[1].x, currentPath[1].z, goal)) currentPath.shift();
      // The way is shut: he got as close as he can
      if (currentPathPartial && currentPath.length <= 1) {
        const end = currentPath[0];
        if (!end || Math.hypot(end.x - px, end.z - pz) < 0.35) {
          // (shut in a pocket something new made round him: he edges out of it sideways, and walks on from there)
          let out;
          if (pathSlow.may && !state.riding) {
            const W = pathWait, from = W.shut && Math.hypot(W.shut.x - px, W.shut.z - pz) < 0.3 ? W.shut : (W.shut = { x: px, z: pz }), got = pathSoon(`out ${from.x},${from.z},${key}`, () => pathSqueezeOut(from, goal), PATH_STAND_MS);
            if (!got) return PATH_STAND;
            W.shut = null; out = got.r;
          } else out = pathSqueezeOut({ x: px, z: pz }, goal);
          if (!out) { walkGiveUp('no-path'); return [0, 0]; }
          currentPath = out;
          currentPathPartial = false;
          Object.assign(walkStuck, { key: '', wp: null, fails: 0, secs: 0 });
        }
      }
      walkWatch(px, pz, dt, `${goal.x.toFixed(2)},${goal.z.toFixed(2)}`);
      const wp = currentPath[0] || goal;
      const dx = wp.x - px, dz = wp.z - pz;
      const len = Math.hypot(dx, dz) || 1;
      return pathLoadBear(px, pz, wp, [dx / len, dz / len]);
    }

function walkRoomUnder(o) { return Boolean(o.plant && walkSqueezeTo && walkSqueezeTo.body && !state.riding && solid.pass > 1); }
// Hard guarantee: never end a step inside something solid
function pushOutOfObstacles(pos, target, among = obstaclesNear(pos.x, pos.z)) {
      // (edging out of a pocket, sideways: walkSqueezeTo)
      const room = walkSqueezeTo && (walkSqueezeTo.body || Math.hypot(walkSqueezeTo.x - pos.x, walkSqueezeTo.z - pos.z) < SQUEEZE_REACH) ? SQUEEZE_RADIUS : KELO_RADIUS;
      for (let pass = 0; pass < 2; pass++) {
        for (const o of among) {
          // (the small circles drawn things leave in the list are for his planner: his body is kept off the things themselves by the
          // last check, js/solid.js. Standing among them, in an old save, they pushed him back from every side and he never got out)
          if (o.drawn) continue;
          // (a plant's circles are rougher than the plant: between the legs of the filter house and under the cold bins there is room for him. On a way his own
          // body found, js/findaway.js wayBody, they put every step of his back and he stood there for good. The last check keeps him off the thing itself)
          if (walkRoomUnder(o)) continue;
          if (obstacleHoldsTarget(o, target)) {
            // Still keep him out of the thing itself
            const minD = o.r * 0.75;
            const d = Math.hypot(pos.x - o.x, pos.z - o.z);
            if (d < minD && d > 0) { pos.x = o.x + ((pos.x - o.x) / d) * minD; pos.z = o.z + ((pos.z - o.z) / d) * minD; }
            continue;
          }
          const P = obstacleProbe(o, pos.x, pos.z);
          if (P.d < room) {
            const k = room - P.d + 1e-4;
            pos.x += P.nx * k;
            pos.z += P.nz * k;
          }
        }
      }
    }

// Per-frame updates from other files (wind, weather, snow, plant care, perf checks...). They run in
// order inside this one loop just before the frame is drawn, instead of each on its own
// requestAnimationFrame after it (which drew them a frame late). A hook that throws is reported once.
var keloFrameHooks = keloFrameHooks || [];
function keloEveryFrame(fn) {
      if (!keloFrameHooks) keloFrameHooks = [];
      if (typeof fn === 'function') keloFrameHooks.push({ fn, failed: false });
    }

// What he does at a place is said when he is there: till then the card says the way ("Unplugging the e-scooter" stood on it while he ran 120 units to it).
// keloStepAt('Unplugging the e-scooter', 'the e-scooter', { x, z }): "Going to the e-scooter" until he is within near of it, the step's own words from then
// on. Another text set meanwhile stands; if the way's words come back after it (a gate opened, a stop in the snow), it goes on. speech (may be left
// out) comes with the step, said is what he says on the way. A minute or two after another text took over it is over
const keloStep = { way: '', title: '', speech: '', x: 0, z: 0, near: 0, off: 0, free: null }, KELO_STEP_OFF_MS = 180000;
function keloStepAt(title, place, at, speech = '', near = 5, said = '') {
      const S = keloStep, b = state.botPos;
      if (!at || !b || Math.hypot(b.x - at.x, b.z - at.z) <= near || (typeof TOWN_LOCATIONS !== 'undefined' && at === TOWN_LOCATIONS.cyber && typeof netSitting === 'function' && netSitting())) {   // (in his chair there already: "Going to NetNode" stood over him at the computer)
        S.way = ''; state.moodTitle = title; if (speech) state.speechBubble = speech; renderAllUI(); return; }
      Object.assign(S, { way: `Going to ${place}`.slice(0, 80), title, speech, x: at.x, z: at.z, near, off: 0, free: null });
      state.moodTitle = S.way; if (said) state.speechBubble = said; renderAllUI();
    }
function keloStepFrame() {
      const S = keloStep; if (!S.way) return;
      if (state.moodTitle !== S.way) { const t = Date.now(); if (!S.off) S.off = t; else if (t - S.off > KELO_STEP_OFF_MS) S.way = ''; return; }
      S.off = 0;
      const b = state.botPos;
      if (Math.hypot(b.x - S.x, b.z - S.z) > S.near) {
        // (a walk with nothing waiting for it, and he has gone on to something else: S.free)
        const g = S.free, to = state.targetPos;
        if (g && to && Math.hypot(to.x - g.x, to.z - g.z) > 3 && keloIsFree()) { S.way = ''; state.moodTitle = 'Out and about'; renderAllUI(); }
        return;
      }
      S.way = ''; state.moodTitle = S.title; if (S.speech) state.speechBubble = S.speech; renderAllUI();
    }
keloEveryFrame(keloStepFrame);
keloEveryFrame(footLakeFrame);
// What he looks up at NetNode is said there: called on his way with the look-up's own title already on the card
function keloToNetNode() { const S = keloStep; if (!(S.way && state.moodTitle === S.way)) keloStepAt(state.moodTitle, 'NetNode', TOWN_LOCATIONS.cyber, '', 2.5); }


// Scripted motion (a plane pushed by hand, a truck bed tipping, an item dropped in the pit) waits for
// the next drawn frame instead of a fixed timer, and works out where it is from the clock, so it is
// smooth and runs at the same pace at any frame rate. In a hidden tab (no frames) a slow timer
// keeps it going.
var keloFrameWaiters = keloFrameWaiters || [];
let keloFrameWaitTimer = 0;
function keloFlushFrameWaiters() {
      if (keloFrameWaitTimer) { clearTimeout(keloFrameWaitTimer); keloFrameWaitTimer = 0; }
      const list = keloFrameWaiters.splice(0);
      list.forEach(r => r());
    }
function keloNextFrame() {
      return new Promise(r => {
        keloFrameWaiters.push(r);
        if (!keloFrameWaitTimer) keloFrameWaitTimer = setTimeout(keloFlushFrameWaiters, 250);
      });
    }
// The clock of a movement made frame by frame: a function giving the milliseconds it has run. One slow frame counts for
// no more than KELO_CLOCK_MAX, so the movement carries on from where it was; by the plain clock, a second's hitch while
// he pushed his airplane out put it and him 4 units on in the next frame. (With the tab hidden there are no frames to
// see: the plain clock.)
const KELO_CLOCK_MAX = 100;
function keloClock() {
      let last = performance.now(), run = 0;
      return () => {
        const now = performance.now();
        run += typeof document !== 'undefined' && document.hidden ? now - last : Math.min(KELO_CLOCK_MAX, now - last);
        last = now;
        return run;
      };
    }
// Runs fn(k, dt) once a frame for `ms` (k from 0 to 1 by that clock, dt in seconds since the last call);
// resolves after the call with k = 1
async function keloTween(ms, fn) {
      const ran = keloClock();
      let last = 0;
      for (;;) {
        const now = ran(), k = ms > 0 ? Math.min(1, now / ms) : 1;
        fn(k, (now - last) / 1000);
        last = now;
        if (k >= 1) return;
        await keloNextFrame();
      }
    }

// The clock for a steady swing he or a thing keeps up (rolling the gather on the marver, brush strokes, a crank), in
// seconds: it runs on by at most KELO_CLOCK_MAX from one look at it to the next, so after a slow frame the swing goes on
// from where it was
let keloPoseRan = null;
function keloPoseTime() {
      if (!keloPoseRan) keloPoseRan = keloClock();
      return keloPoseRan() / 1000;
    }

function runKeloFrameHooks(now) {
      if (keloFrameWaiters.length) keloFlushFrameWaiters();
      for (const h of keloFrameHooks) {
        try { h.fn(now); } catch (e) { if (!h.failed) { h.failed = true; console.warn('A per-frame update failed:', e); } }
      }
    }

// Fixed camera views: target x, y, z then camera x, y, z
const CAMERA_PRESET_VIEWS = {
  overview: [0, 0.5, -1, 0, 22, 27],
  house: [MAP_LAYOUT.house.x + 0.3, 1.4, MAP_LAYOUT.house.z + 0.7, MAP_LAYOUT.house.x + 0.3, 9.5, MAP_LAYOUT.house.z + 9.2],
  storehouse: [MAP_LAYOUT.storehouse.x, 2.0, MAP_LAYOUT.storehouse.z + 0.8, MAP_LAYOUT.storehouse.x, 7.5, MAP_LAYOUT.storehouse.z + 11.9],
  cafes: [-4, 2.5, 2.5, -4, 22, 30]
};
const camScratch = new THREE.Vector3(), torchTipAt = new THREE.Vector3();
const panScratch = { forward: new THREE.Vector3(), right: new THREE.Vector3(), move: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
// A per-frame easing amount tuned at 60 fps, turned into the same easing over `dt` seconds
function camEase(perFrame, dt) {
      return 1 - Math.pow(1 - perFrame, Math.max(0, Math.min(0.25, dt || 1 / 60)) * 60);
    }

// The tool built into his right fist, 'drill' or 'torch', only from what he is doing: digging with no tool of his own in his
// hands (state.microPose), or a job that welds at this moment (state.proceduralMotion.tool, set by the job's own step). Never
// from words: "Notching tube ends for flush welded joints" gave him a lit torch (BUG-191, seen by Jeremiah)
function keloFistTool() {
      if (typeof carriedObject !== 'undefined' && carriedObject) return null;
      if (state.microPose === 'digging') return 'drill';
      if (state.microPose !== 'procedural_custom' || (typeof keloCab !== 'undefined' && keloCab.tip) || keloSim.walking) return null;
      const tool = state.proceduralMotion && state.proceduralMotion.tool;
      return tool === 'torch' || tool === 'drill' ? tool : null;
    }

// --- Fixed-step simulation ----------------------------------------------------------------------------
// Movement and collision run at a fixed KELO_SIM_HZ, whatever the display does (30, 60, 144 Hz):
// each frame adds its real time to an accumulator and runs as many whole steps as fit (at most
// KELO_SIM_MAX_STEPS, so a stalled frame can't snowball). Drawing happens every display frame,
// between the last two simulation states: for the rest of the frame state.botPos and state.botRotY
// hold the in-between position (alpha = accumulator / step), and the real ones are put back at the
// end, unless something placed him during the frame (an indoor trip, a flight, a script): that wins.
// Other files add steps with keloEveryStep(fn(h, simT)); keloSim.steps says how many ran this frame.
const KELO_SIM_HZ = 60, KELO_SIM_H = 1 / KELO_SIM_HZ, KELO_SIM_MAX_STEPS = 10;
// On foot he goes on by at most this many steps in one frame (a twelfth of a second, 44 cm at a run): after a slow frame he
// is a little behind, he does not hop (BUG-219: 53 to 68 cm in one frame on the way to his scooter)
const KELO_FOOT_MAX_STEPS = 5;
const keloSim = {
  acc: 0, lastT: null, step: 0, steps: 0, alpha: 1, t: 0, walking: false,
  prev: { x: 0, z: 0, rot: 0 }, cur: { x: 0, z: 0, rot: 0 }, has: false,
  real: null, realRot: 0, shown: null, shownX: 0, shownZ: 0, shownRot: 0
};
const keloStepHooks = [];
function keloEveryStep(fn) {
      if (typeof fn === 'function') keloStepHooks.push({ fn, failed: false });
    }

function keloSimSnap() {
      const s = keloSim, p = state.botPos;
      s.cur.x = s.prev.x = p.x; s.cur.z = s.prev.z = p.z; s.cur.rot = s.prev.rot = state.botRotY || 0;
      s.has = true;
    }

// A step that would come onto ice he does not trust, on a walk to somewhere ashore: along the shore instead, where it is
// shallowest. (His way kept to the shore, but a step a hair over the edge ended the whole walk, 48 u short of the Workshop.)
// null: his goal is out there itself, or he has gone along like this for a long while and gets no farther: he stops at the edge
const iceShore = { x: NaN, z: NaN, n: 0 };
function iceShoreStep(p, sx, sz, step, goal) {
      if (typeof waterDepthAt !== 'function' || waterDepthAt(goal) >= 0.06) return null;
      if (iceShore.x !== goal.x || iceShore.z !== goal.z) Object.assign(iceShore, { x: goal.x, z: goal.z, n: 0 });
      if (++iceShore.n > 600) return null;
      let best = null, least = 0.12;
      for (const a of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57, -1.57]) {
        const c = Math.cos(a), s = Math.sin(a), q = { x: p.x + (sx * c - sz * s) * step, z: p.z + (sx * s + sz * c) * step }, d = waterDepthAt(q);
        if (d < least - 1e-6) { least = d; best = q; }
      }
      return best;
    }
// He is told he is there up to 0.6 u and more (js/postoffice.js arrivalNear) before he stands still, and turns to his work, the stove, a machine: the last steps are then
// taken turned to it. They turned him the way he was still walking, and there he stayed, his back or side to what he did.
const keloLastSteps = { x: null, z: null };
function keloFacedWork(dist) {
      if (state.riding) return null;
      const m = keloMotion, t = state.targetPos, same = keloLastSteps.x === t.x && keloLastSteps.z === t.z;
      keloLastSteps.x = t.x; keloLastSteps.z = t.z;
      return same && state.isWalking && m.heading !== null && m.simStep === keloSim.step - 1 && Number.isFinite(state.botRotY) && Math.abs(state.botRotY - m.heading) > 1e-6 && dist < (typeof arrivalNear === 'function' ? arrivalNear(t) : 0.6) + 0.02 ? state.botRotY : null;
    }
// One step of his walking (or driving): the A* path, steering, braking, sliding along obstacles
function keloWalkStep(h, st) {
      const trip = typeof indoorTrip !== 'undefined' ? indoorTrip : null;
      if (trip && trip.active && trip.pos) { keloSim.walking = false; return; }
      const dist = Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z);
      // (a manoeuvre he is driving is finished even when its goal is where he already is: lining up on the spot)
      if (!(dist > arrivalRadius(state.targetPos)) && !(state.riding && typeof manState !== 'undefined' && manState.traj)
        && !(typeof pushRouteOn === 'function' && pushRouteOn())) { keloSim.walking = false; state.isWalking = false; return; }
      // Getting up off a seat, the bed or the ground finishes before he walks off (js/kelo-clips.js)
      if (typeof keloClipHolds === 'function' && keloClipHolds()) { keloSim.walking = false; state.isWalking = false; return; }
      if (typeof wayStands === 'function' && wayStands()) { keloSim.walking = false; state.isWalking = false; return; }   // (the way is shut: js/findaway.js)
      const faced = keloFacedWork(dist);
      keloSim.walking = true;
      state.isWalking = true;
      const fx = state.botPos.x, fz = state.botPos.z;
      // (a planned manoeuvre, js/manoeuvre.js, waits where it is when its step is taken back below. It ran on while the
      // wrecker was held at the Workshop's shut door, and the wrecker was 1.4 u on in one frame when the door opened)
      const man = typeof manState !== 'undefined' && manState.traj ? { traj: manState.traj, i: manState.i, s: manState.s } : null;
      const hold = () => { if (man) Object.assign(manState, man, { v: 0 }); };
      const [sx, sz, step] = keloLocomote(dist, h, st);
      if (faced !== null) state.botRotY = faced;
      // A shut door's leaf: he stops against it, and it opens for him (js/workshopbuilding.js wsDoorKeloStepBlocked)
      if (typeof wsDoorKeloStepBlocked === 'function' && wsDoorKeloStepBlocked(fx, fz)) {
        state.botPos.x = fx;
        state.botPos.z = fz;
        hold();
      }
      // A frozen lake he isn't sure of yet: he stops at the edge of the ice (js/weather.js)
      if (typeof iceStepBlocked === 'function' && iceStepBlocked(state.botPos, { x: fx, z: fz })) {
        state.botPos.x -= sx * step;
        state.botPos.z -= sz * step;
        const on = iceShoreStep(state.botPos, sx, sz, step, state.targetPos);
        if (on) { state.botPos.x = on.x; state.botPos.z = on.z; }
        else state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      }
      // Exhausted legs give way now and then (js/needs.js); he stops while he picks himself up
      if (typeof maybeStumble === 'function' && maybeStumble(st)) {
        state.botPos.x -= sx * step;
        state.botPos.z -= sz * step;
        hold();
      }
    }

// Run the steps this frame owes, then show him between the last two states
function keloSimAdvance(t) {
      const s = keloSim;
      const raw = s.lastT === null ? KELO_SIM_H : Math.max(0, Math.min(0.25, t - s.lastT));
      s.lastT = t;
      // Moved by something else since the last step (a teleport, a script, a trip): no sliding over
      const p = state.botPos;
      if (!s.has || p.x !== s.cur.x || p.z !== s.cur.z || (state.botRotY || 0) !== s.cur.rot) keloSimSnap();
      s.acc += raw;
      let n = Math.floor(s.acc / KELO_SIM_H + 1e-9);
      if (n > KELO_SIM_MAX_STEPS) { n = KELO_SIM_MAX_STEPS; s.acc = n * KELO_SIM_H; }
      s.acc = Math.max(0, s.acc - n * KELO_SIM_H);
      s.steps = n;
      for (let i = 0; i < n; i++) {
        s.step++;
        s.t = t - s.acc - (n - 1 - i) * KELO_SIM_H;
        s.prev.x = s.cur.x; s.prev.z = s.cur.z; s.prev.rot = s.cur.rot;
        if (state.riding || n - i <= KELO_FOOT_MAX_STEPS) keloWalkStep(KELO_SIM_H, s.t);
        else if (typeof keloMotion !== 'undefined' && keloMotion.simStep === s.step - 1) keloMotion.simStep = s.step;   // (still on the move)
        for (const hk of keloStepHooks) {
          try { hk.fn(KELO_SIM_H, s.t); } catch (e) { if (!hk.failed) { hk.failed = true; console.warn('A simulation step failed:', e); } }
        }
        s.cur.x = state.botPos.x; s.cur.z = state.botPos.z; s.cur.rot = state.botRotY || 0;
      }
      s.alpha = Math.min(1, s.acc / KELO_SIM_H);
      // The in-between position for this frame's drawing
      const a = s.alpha, dr = Math.atan2(Math.sin(s.cur.rot - s.prev.rot), Math.cos(s.cur.rot - s.prev.rot));
      s.real = state.botPos;
      s.realRot = state.botRotY;
      s.shownX = s.cur.x + (s.prev.x - s.cur.x) * (1 - a);
      s.shownZ = s.cur.z + (s.prev.z - s.cur.z) * (1 - a);
      s.shownRot = a >= 1 || dr === 0 ? state.botRotY : s.cur.rot - dr * (1 - a);
      s.shown = { x: s.shownX, z: s.shownZ };
      state.botPos = s.shown;
      state.botRotY = s.shownRot;
    }

// End of the frame: the real state goes back (unless the frame itself moved him)
function keloSimRestore() {
      const s = keloSim;
      if (!s.shown) return;
      const moved = state.botPos !== s.shown || s.shown.x !== s.shownX || s.shown.z !== s.shownZ;
      const turned = state.botRotY !== s.shownRot;
      if (!moved) state.botPos = s.real;
      if (!turned) state.botRotY = s.realRot;
      if (moved || turned) keloSimSnap();
      s.shown = null;
    }

// The scene clock: seconds since the world started (three's Clock is deprecated since r183; this keeps its
// fields, which the QA tools set to start runs at the same time)
function keloMakeClock() {
      return {
        startTime: performance.now(), oldTime: performance.now(), elapsedTime: 0,
        getElapsedTime() { const now = performance.now(); this.elapsedTime += (now - this.oldTime) / 1000; this.oldTime = now; return this.elapsedTime; },
        getDelta() { const now = performance.now(), d = (now - this.oldTime) / 1000; this.oldTime = now; this.elapsedTime += d; return d; }
      };
    }

// Has this frame had its share already? For work that can as well be done in the next one (a model or a shader made ahead, the list of roofs): each
// kept to its own few ms, and three or four of them in the same frame were 60 to 100. Measured by what the frames usually have had when it is
// asked (so on a slow computer nothing waits longer than on a quick one), and never more than FRAME_WAITS frames in a row
const FRAME_WAITS = 4, FRAME_OVER_MS = 6, frameShare = { at: 0, who: new Map() };
function frameFull(who) {
      let w = frameShare.who.get(who); if (!w) frameShare.who.set(who, w = { usual: 6, n: 0 });
      const had = performance.now() - frameShare.at; if (!(had < 1000)) return false;   // (asked outside a frame)
      const full = had > w.usual + FRAME_OVER_MS && w.n < FRAME_WAITS; w.usual += (Math.min(had, 60) - w.usual) * 0.05; w.n = full ? w.n + 1 : 0;
      return full;
    }
// Joining still things into one shape waits for a frame with room only at the start, when everything is made at once. Later it has to get on: what is not joined is drawn
// thing by thing, and that is dearer in every frame (the town seen from the farm, for a second at a time, was never joined: 2700 draws for 1700)
const FRAME_JOIN_MS = 45000; let frameJoinFrom = 0;
function frameJoinWaits(who) { const now = performance.now(); if (!frameJoinFrom) frameJoinFrom = now; return now - frameJoinFrom < FRAME_JOIN_MS && frameFull(who); }
function animateDiorama() {
      requestAnimationFrame(animateDiorama);
      frameShare.at = performance.now();
      obstacleSum.frame++;
      const t = clock.getElapsedTime();
      // Joints start each frame at rest; the code below writes the pose it wants, and
      // finishKeloPose() (js/animations.js) blends him smoothly toward it
      const dt = beginKeloPose(t);
      keloSimAdvance(t);

      // 0. Bird's-Eye View Arrow-Key / WASD Map Panning
      const panLeft = arrowKeyState.ArrowLeft || arrowKeyState.KeyA;
      const panRight = arrowKeyState.ArrowRight || arrowKeyState.KeyD;
      const panUp = arrowKeyState.ArrowUp || arrowKeyState.KeyW;
      const panDown = arrowKeyState.ArrowDown || arrowKeyState.KeyS;

      if (panLeft || panRight || panUp || panDown) {
        if (state.cameraMode !== 'bird') {
          state.cameraMode = 'bird';
          updateCameraButtonsUI();
          // Elevate camera smoothly into a high bird's-eye angle if it was low
          if (camera.position.y < 22) {
            camera.position.y = 28;
          }
        }
        const panSpeed = 0.52 * 60 * dt; // 31 units a second at any frame rate
        // Pan relative to camera horizontal heading so arrow keys always feel natural
        const forward = panScratch.forward;
        camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
        forward.normalize();
        const right = panScratch.right.crossVectors(forward, panScratch.up).normalize();

        const moveDelta = panScratch.move.set(0, 0, 0);
        if (panUp) moveDelta.addScaledVector(forward, panSpeed);
        if (panDown) moveDelta.addScaledVector(forward, -panSpeed);
        if (panRight) moveDelta.addScaledVector(right, panSpeed);
        if (panLeft) moveDelta.addScaledVector(right, -panSpeed);

        controls.target.add(moveDelta);
        camera.position.add(moveDelta);

        // Keep bird's-eye camera within island & mountain bounds
        // Fly anywhere over the island and the lands around it
        controls.target.x = Math.max(-140, Math.min(140, controls.target.x));
        controls.target.z = Math.max(-150, Math.min(150, controls.target.z));
      }

      // 1. Kelo-1 walked in the fixed steps above (keloWalkStep); here he is posed where he is drawn,
      // clamped strictly ON TOP of any terrain altitude

      // Determine which 3D hand tool Kelo-1 is actively holding
      const fistTool = keloFistTool(), isDigging = state.microPose === 'digging' || fistTool === 'drill', isWelding = fistTool === 'torch';
      if (keloDrillToolGroup && keloWeldTorchGroup) {
        keloDrillToolGroup.visible = fistTool === 'drill';
        keloWeldTorchGroup.visible = isWelding;
      }
      if (keloWeldTipGlow) keloWeldTipGlow.visible = false;   // (lit only while the arc burns, below)

      // Getting up off a seat, the bed or the ground finishes before he walks off (js/kelo-clips.js)
      const clipHold = typeof keloClipHolds === 'function' && keloClipHolds();
      if (typeof updateIndoorTrip === 'function' && updateIndoorTrip(t)) {
        // Inside the Storehouse or the Museum (js/basements.js): his walk in, the stairs and the shelves are scripted there
        weldingSparks.visible = false;
        if (miningDebrisParticles) miningDebrisParticles.visible = false;
        forgeArcLight.intensity = 0;
      } else if (keloSim.walking && !clipHold) {
        state.isWalking = true;
        // (speeding up and braking, eased turns and the smooth line around obstacles: js/motion.js,
        // run in the fixed steps)

        // On lake ice that holds him he stands on top of it (js/weather.js)
        const groundY = keloFloorAt(state.botPos.x, state.botPos.z);
        state.botAltitudeY = groundY;
        if (typeof railBridgeNoteBot === 'function') railBridgeNoteBot(groundY);
        // In deep snow without snowshoes he sinks in up to his knees (js/seasons.js); the step bob is added in animations.js
        const sink = typeof snowSink === 'function' ? snowSink(state.botPos) : 0;
        keloGroup.position.set(state.botPos.x, groundY - sink, state.botPos.z);
        keloGroup.rotation.set(0, state.botRotY, 0);
        // Exhausted legs give way now and then (js/needs.js): the fall itself (the step stops in keloWalkStep)
        if (typeof maybeStumble === 'function') maybeStumble(t);
        // The walk cycle itself (legs, arm swing, bob, lean) is layered on in animations.js
        keloAnim.mode = 'walk';
        if (fistTool) {
          // carrying the drill forward in his right fist
          keloRightArm.rotation.x = -0.45;
          keloRightElbow.rotation.x = -0.75;
          keloRightHand.rotation.x = -0.15;
          keloRightHand.userData.grip = 1;
        }

        if (keloDrillBitMesh && isDigging) keloDrillBitMesh.rotation.z = t * 18;
        weldingSparks.visible = false;
        if (miningDebrisParticles) miningDebrisParticles.visible = false;
        forgeArcLight.intensity = 0;
      } else {
        state.isWalking = false;
        const groundY = keloFloorAt(state.botPos.x, state.botPos.z);
        state.botAltitudeY = groundY;
        if (typeof railBridgeNoteBot === 'function') railBridgeNoteBot(groundY);

        if (clipHold) {
          // Still getting up (the clip moves him); standing here until he is up
          keloGroup.position.set(state.botPos.x, groundY, state.botPos.z);
          keloGroup.rotation.set(0, state.botRotY, 0);
          keloAnim.mode = 'idle';
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (state.microPose === 'collapsed') {
          // Fell asleep where he stood: his knees go and he folds over (js/kelo-clips.js)
          keloGroup.position.set(state.botPos.x, groundY + 0.35, state.botPos.z);
          keloGroup.rotation.set(-Math.PI / 2, state.botRotY, 0);
          keloAction('doze');
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (typeof readingSeat === 'function' && readingSeat()) {
          // On the couch with his book (js/reading.js)
          const seat = readingSeat();
          keloGroup.position.set(seat.x, seat.y, seat.z);
          keloGroup.rotation.set(0, seat.rotY, 0);
          keloAction('read');
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (typeof solarStand === 'function' && solarStand()) {
          // On the ladder at his roof's edge (js/solarwork.js, which puts his feet on the rungs)
          const at = solarStand();
          keloGroup.position.set(at.x, at.y, at.z);
          keloGroup.rotation.set(0, at.rotY, 0);
          keloAnim.mode = 'ladder';
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (typeof farmHousePose === 'function' && farmHousePose()) {
          // At the farmhouse's table, or in its bed (js/farmhouselife.js)
          const at = farmHousePose();
          keloGroup.position.set(at.x, at.y, at.z);
          keloGroup.rotation.set(at.rx, at.ry, 0);
          if (at.act) keloAction(at.act);
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (state.currentLocKey === 'bed') {
          keloBedAway = null;
          keloGroup.position.set(TOWN_LOCATIONS.bed.x, Math.max(groundY, (typeof HOUSE !== 'undefined' ? HOUSE.floorY : 0.02) + 0.84), TOWN_LOCATIONS.bed.z + (typeof skinBedDown === 'function' ? skinBedDown() : 0));   // sunk into the mattress (js/house.js, js/softrest.js)
          keloGroup.rotation.set(-Math.PI / 2, 0, 0);
          // sits on the edge, swings round and lies back; breathes; stretches and gets up (js/kelo-clips.js)
          keloAction('sleep');
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (state.currentLocKey === 'couch' && !(typeof carriedObject !== 'undefined' && carriedObject) && typeof HOUSE !== 'undefined' && HOUSE.sofaSeat
          && Math.hypot(state.botPos.x - TOWN_LOCATIONS.couch.x, state.botPos.z - TOWN_LOCATIONS.couch.z) < 0.9) {   // (before the seat, the low table keeps him 0.55 from the pin)
          // On his sofa, looking out the front windows: he lowers himself onto the cushion, which gives (js/softrest.js)
          keloGroup.position.set(HOUSE.sofaSeat.x, HOUSE.sofaSeat.h - (KELO_LEG_Y - KELO_THIGH_R), HOUSE.sofaSeat.z);
          keloGroup.rotation.set(0, 0, 0);
          keloAction('sit');
          if (keloDrillToolGroup) keloDrillToolGroup.visible = false; // (thinking of digging, he doesn't take the drill to the sofa)
          if (keloWeldTorchGroup) keloWeldTorchGroup.visible = false;
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (isDigging) {
          // ACTIVE 3D MOUNTAIN GOLD DRILLING / AUGERING POSE WITH SPINNING BIT & FLYING ROCK/GOLD DEBRIS!
          // (the built-in drill shakes him; a hand tool's own clip carries its jolts)
          const drillVibration = typeof carriedObject !== 'undefined' && carriedObject ? 0 : Math.abs(Math.sin(t * 28)) * 0.05;
          keloGroup.position.set(state.botPos.x, groundY + drillVibration, state.botPos.z);
          keloGroup.rotation.set(0, state.botRotY, 0);
          keloDigPose(t);
          if (keloDrillBitMesh) keloDrillBitMesh.rotation.z = t * 28;

          weldingSparks.visible = false;   // (sparks and arc light only where he welds)
          forgeArcLight.intensity = 0;
          if (miningDebrisParticles) {
            miningDebrisParticles.visible = true;
            const mAttr = miningDebrisParticles.geometry.attributes.position;
            const mVels = miningDebrisParticles.userData.vels;
            const drillTipX = state.botPos.x + Math.sin(state.botRotY) * 0.85;
            const drillTipZ = state.botPos.z + Math.cos(state.botRotY) * 0.85;
            const k60 = dt * 60; // the particle speeds were tuned per 60 fps frame
            for (let i = 0; i < mVels.length; i++) {
              mVels[i].life += 0.055 * k60;
              if (mVels[i].life >= 1) {
                mAttr.setXYZ(i, drillTipX, groundY + 0.35, drillTipZ);
                mVels[i].life = 0;
              } else {
                mAttr.setXYZ(
                  i,
                  mAttr.getX(i) + mVels[i].vx * k60,
                  Math.max(groundY + 0.05, mAttr.getY(i) + (mVels[i].vy - mVels[i].life * 0.14) * k60),
                  mAttr.getZ(i) + mVels[i].vz * k60
                );
              }
            }
            mAttr.needsUpdate = true;
          }
        } else if (isWelding) {
          keloGroup.position.set(state.botPos.x, groundY, state.botPos.z);
          keloGroup.rotation.set(0, state.botRotY, 0);
          const arcLit = keloWeldPose(t), tip = keloWeldTipGlow ? keloWeldTipGlow.getWorldPosition(torchTipAt) : torchTipAt.set(state.botPos.x, groundY + 1.35, state.botPos.z);
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
          // (the same small arc, light and sparks as at the welding table: js/weldlook.js)
          if (arcLit && typeof weldRig !== 'undefined' && weldRig.built) weldRig.loose = { at: tip, kind: 'mig', floor: groundY + 0.02 };
        } else if (state.currentLocKey === 'cyber' && Math.hypot(state.botPos.x - TOWN_LOCATIONS.cyber.x, state.botPos.z - TOWN_LOCATIONS.cyber.z) < 6) {   // (only there: gone from it he stood typing at his scooter's dock, where he should have knelt to the plug)
          keloGroup.position.set(state.botPos.x, Math.max(groundY, 0.2), state.botPos.z);
          keloGroup.rotation.set(0, Math.PI, 0);
          // bursts of typing, a pause with his chin on his hand (js/kelo-clips.js)
          keloAction('typeStand');
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (state.currentLocKey === 'shoreline' && Math.hypot(state.botPos.x - 4.2, state.botPos.z - TOWN_LOCATIONS.shoreline.z) < 2.2) {
          // Sitting on the flat shoreline stones, knees up, leaning back on his hands: he lowers himself
          // down and gets back up with the clip (js/kelo-clips.js), so his root stays on the ground
          keloGroup.position.set(state.botPos.x, groundY, state.botPos.z);
          keloGroup.rotation.set(0, 0, 0);
          keloAction('sitGround');
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (state.currentLocKey === 'meadow' || state.microPose === 'crouch_inspect' || state.microPose === 'strap_low') {
          // Crouched down looking closely at something, head tilting, a hand reaching to touch it (js/kelo-clips.js)
          keloGroup.position.set(state.botPos.x, groundY, state.botPos.z);
          keloGroup.rotation.set(0, state.botRotY, 0);
          keloAction(state.microPose === 'strap_low' ? 'strap' : 'inspect');
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        } else if (state.microPose === 'procedural_custom') {
          weldingSparks.visible = false;
          forgeArcLight.intensity = 0;
          // UNBOUNDED PROCEDURAL POSE: Clamped strictly >= groundY so he never sinks into mountains!
          const pm = state.proceduralMotion || {};
          const bounce = Math.abs(Math.sin(t * 3.2)) * (pm.bodyBounceAmp ?? 0.06);
          const safeOffset = Math.max(0, pm.crouchOffset ?? 0);
          keloGroup.position.set(state.botPos.x, groundY + safeOffset + bounce, state.botPos.z);
          if (pm.spinSpeed) {
            keloGroup.rotation.y = state.botRotY + t * pm.spinSpeed * 1.2;
          } else {
            keloGroup.rotation.set(0, state.botRotY, 0);
          }
          // A known activity has a hand-keyed clip (pm.clip: painting, the kite, bench work; js/kelo-clips.js)
          if (pm.clip && typeof keloAction === 'function' && keloAction(pm.clip)) {
            keloGroup.position.y = groundY;
          } else {
            keloLeftArm.rotation.x = (pm.armRaiseOffset ?? -0.5) + Math.sin(t * 4.5) * (pm.armWaveAmp ?? 0.35);
            keloRightArm.rotation.x = (pm.armRaiseOffset ?? -0.5) + Math.cos(t * 4.5) * (pm.armWaveAmp ?? 0.35);
            keloHead.rotation.x = (pm.headPitch ?? -0.15) + Math.sin(t * 1.6) * 0.12;
            keloHead.rotation.y = Math.sin(t * (pm.headYawSpeed ?? 1.4)) * 0.38;
            keloHead.rotation.z = Math.sin(t * 1.9) * (pm.headTiltAmp ?? 0.24);
          }
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
        } else {
          // Standing idle: breathing, glancing around and shifting his weight come from animations.js
          keloGroup.position.set(state.botPos.x, groundY, state.botPos.z);
          keloGroup.rotation.set(0, state.botRotY, 0);
          keloAnim.mode = 'idle';
          weldingSparks.visible = false;
          if (miningDebrisParticles) miningDebrisParticles.visible = false;
          forgeArcLight.intensity = 0;
        }
      }

      // The last check on where he is this frame, whoever moved him: never in something solid (js/solid.js)
      if (typeof solidFrame === 'function') solidFrame();
      if (typeof lsCartFrame === 'function') lsCartFrame();   // (and what he pushes: js/liftsolid.js)
      if (typeof updateCarriedObject === 'function') updateCarriedObject(t);
      if (typeof updateHobbyProps === 'function') updateHobbyProps(t);
      // Setting up and welding at the studio, or working at the bench (js/welding.js, js/workbench.js)
      if (typeof poseKeloForWelding === 'function') poseKeloForWelding(t);
      if (typeof updateVehicles === 'function') updateVehicles(t);
      finishKeloPose(t);
      // Animals, his friend and pet, the campfire, swimming: things his human switched on (js/wishfeatures.js)
      if (typeof updateWishFeatures === 'function') updateWishFeatures(t);
      if (typeof checkForGlints === 'function') checkForGlints();
      updateClouds(dt); // real seconds, so they drift at the same speed at any frame rate
      if (skyDome) skyDome.position.copy(camera.position);

      // 2. Scale Garden Crops smoothly based on ripeness
      state.gardenPlots.forEach((plot, idx) => {
        const cluster = gardenCropGroups[idx];
        if (cluster) {
          const s = 0.35 + (plot.growth / 100) * 0.75;
          cluster.scale.set(s, s, s);
        }
      });

      // 3. Bob Sailboat, Ogopogo, Soaring Alpine Birds & Wind-Swept Conifers/Pennants
      if (emergentCreationsGroup) {
        emergentCreationsGroup.children.forEach(group => {
          group.children.forEach(mesh => {
            if (mesh.userData && mesh.userData.spin) {
              mesh.rotation.y = t * 0.85;
            }
          });
        });
      }
      if (sailboatGroup) {
        sailboatGroup.position.y = -0.22 + Math.sin(t * 2.2) * 0.07;
        sailboatGroup.rotation.z = Math.sin(t * 1.8) * 0.05;
      }
      if (ogopogoGroup) {
        ogopogoGroup.position.x = 6 + Math.sin(t * 0.12) * 6;
        ogopogoGroup.rotation.y = Math.cos(t * 0.12) > 0 ? 0 : Math.PI; // turn around at each end of the swim
        updateSeaDragon(t);
      }
      if (birdFlockGroup) {
        birdFlockGroup.position.x = -20 + Math.sin(t * 0.18) * 12;
        birdFlockGroup.position.z = -32 + Math.cos(t * 0.18) * 5;
        birdFlockGroup.children.forEach(bird => {
          const flap = Math.sin(t * bird.userData.speed + bird.userData.phase) * 0.45;
          bird.userData.leftWing.rotation.z = flap;
          bird.userData.rightWing.rotation.z = -flap;
        });
      }
      pennantFlags.forEach(flag => {
        flag.rotation.z = flag.userData.baseRotZ + Math.sin(t * 4.2 + flag.userData.phase) * 0.18;
      });

      // 4. Camera Follow & Bird's-Eye Modes (inside a building, js/basements.js looks in through the cutaway)
      if (typeof exploreCameraUpdate === 'function' && exploreCameraUpdate()) {
        // Follow Kelo-1 / Explore freely placed it (js/explore.js)
      } else if (typeof basementCameraUpdate === 'function' && basementCameraUpdate()) {
        // moved there
      } else if (state.cameraMode === 'follow') {
        controls.target.lerp(camScratch.set(keloGroup.position.x, keloGroup.position.y + KELO_CHEST_Y, keloGroup.position.z), camEase(0.08, dt));
      } else if (state.cameraMode === 'bird') {
        // Keep target clamped to terrain elevation while allowing free Arrow-Key / WASD exploration
        const targetGroundY = getIslandGroundHeight(controls.target.x, controls.target.z);
        controls.target.y = THREE.MathUtils.lerp(controls.target.y, targetGroundY + 1.0, camEase(0.1, dt));
      } else if (CAMERA_PRESET_VIEWS[state.cameraMode]) {
        // The fixed views ease in at the same pace at any frame rate
        const [tx, ty, tz, px, py, pz] = CAMERA_PRESET_VIEWS[state.cameraMode];
        controls.target.lerp(camScratch.set(tx, ty, tz), camEase(0.08, dt));
        camera.position.lerp(camScratch.set(px, py, pz), camEase(0.05, dt));
      }

      controls.update();
      // Sky, haze, shadows and water follow the camera; then draw (with post-processing on High)
      runKeloFrameHooks(performance.now());
      if (typeof updateRealism === 'function') updateRealism(t, dt);
      if (typeof updateValleyStreetLights === 'function') updateValleyStreetLights();
      if (typeof renderWorld === 'function') renderWorld();
      else renderer.render(scene, camera);

      // 5. Project 3D Labels & Kelo-1 Speech Bubble to 2D Screen
      projectLabelsToScreen();
      keloSimRestore();
      keloJumpGuard();
    }

// Dev only (localStorage 'kelo-jump-guard' = '1', or window.__keloJumpGuard = true): logs every frame in which he
// moves over 2 u while on his own feet. Not counted: riding a vehicle, being flown (keloCarriedBy), climbing in or
// out (the frame riding changes), going through a door into or out of an interior, and the LA trip (latrip.js has
// its own rides and tunnel switch). Kept in keloJumpLog for QA; each one is also a console warning.
let keloCarriedBy = null;
const keloJumpLog = [];
const keloJumpLast = { x: null, z: null, riding: null, indoor: false, t: 0 };
const keloJumpGuardStored = (() => { try { return localStorage.getItem('kelo-jump-guard') === '1'; } catch (e) { return false; } })();
function keloJumpGuardOn() {
      return keloJumpGuardStored || (typeof window !== 'undefined' && Boolean(window.__keloJumpGuard));
    }
function keloJumpGuard() {
      const L = keloJumpLast, p = state.botPos, now = performance.now();
      if (!p || !keloJumpGuardOn()) { L.x = null; return; }
      const indoor = typeof indoorTrip !== 'undefined' && Boolean(indoorTrip.active);
      const away = typeof laTrip !== 'undefined' && laTrip && laTrip.phase && laTrip.phase !== 'home';
      const riding = state.riding || keloCarriedBy || null;
      if (L.x !== null && !riding && !L.riding && indoor === L.indoor && !away) {
        const d = Math.hypot(p.x - L.x, p.z - L.z);
        if (d > 2) {
          const e = { d: +d.toFixed(2), dtMs: Math.round(now - L.t), from: [+L.x.toFixed(1), +L.z.toFixed(1)], to: [+p.x.toFixed(1), +p.z.toFixed(1)],
            doing: state.moodTitle || '', place: state.customPlaceName || state.currentLocKey || '', walking: Boolean(state.isWalking), at: Date.now() };
          if (keloJumpLog.length >= 200) keloJumpLog.shift();
          keloJumpLog.push(e);
          console.warn('Kelo moved ' + e.d + ' u in one frame (' + e.dtMs + ' ms) from ' + e.from + ' to ' + e.to + ': ' + e.doing);
        }
      }
      L.x = p.x; L.z = p.z; L.riding = riding; L.indoor = indoor; L.t = now;
    }

// Pins are projected every frame: scratch vectors, the viewport size read once per resize, and
// style properties written only when they change
const labelScratch = new THREE.Vector3(), labelGroundScratch = new THREE.Vector3();
const labelView = { el: null, w: 0, h: 0, at: -1 };
function projectLabelsToScreen() {
      if (!labelView.el) {
        labelView.el = document.getElementById('dioramaViewport');
        window.addEventListener('resize', () => { labelView.at = -1; });
      }
      const viewport = labelView.el;
      if (!viewport || !keloGroup) return;
      if (labelView.at < 0 || ++labelView.at > 120) { labelView.w = viewport.clientWidth; labelView.h = viewport.clientHeight; labelView.at = 1; }
      const w = labelView.w;
      const h = labelView.h;

      // Project Building & Mountain Pins (anchored above exact terrain elevation!)
      // Names only appear when the cursor is near the place (or it was just tapped)
      const pointerLive = hoverPointer.active && (hoverPointer.touchUntil === 0 || Date.now() < hoverPointer.touchUntil);
      for (const id in TOWN_LOCATIONS) {
        const loc = TOWN_LOCATIONS[id];
        const el = poiDomElements[loc.id];
        if (!el) continue;
        const was = el._keloPin || (el._keloPin = { near: null, x: NaN, y: NaN });
        if (!pointerLive) {
          if (was.near !== false) {
            was.near = false;
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          }
          continue;
        }
        const pinBaseY = (typeof loc.groundY === 'number') ? loc.groundY : getIslandGroundHeight(loc.x, loc.z);
        const v = labelScratch.set(loc.x, pinBaseY + 3.6, loc.z).project(camera);
        const ground = labelGroundScratch.set(loc.x, pinBaseY + 1.0, loc.z).project(camera);
        const lx = (v.x * 0.5 + 0.5) * w, ly = (-(v.y * 0.5) + 0.5) * h;
        const gx = (ground.x * 0.5 + 0.5) * w, gy = (-(ground.y * 0.5) + 0.5) * h;
        const near = v.z <= 1 && (
          Math.hypot(hoverPointer.x - gx, hoverPointer.y - gy) < 70 ||
          Math.hypot(hoverPointer.x - lx, hoverPointer.y - ly) < 45 ||
          (Math.abs(hoverPointer.x - gx) < 40 && hoverPointer.y > ly && hoverPointer.y < gy));
        if (was.near !== near) {
          was.near = near;
          el.style.opacity = near ? '1' : '0';
          el.style.pointerEvents = near ? 'auto' : 'none';
        }
        // Hidden pins don't need to follow the camera until they show again
        if (v.z <= 1 && (near || el.style.opacity !== '0')) {
          const rx = Math.round(lx), ry = Math.round(ly);
          if (rx !== was.x || ry !== was.y) {
            was.x = rx; was.y = ry;
            el.style.left = `${rx}px`;
            el.style.top = `${ry}px`;
          }
        }
      }
    }