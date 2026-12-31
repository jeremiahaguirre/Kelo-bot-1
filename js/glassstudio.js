// Kelo-bot-1 — js/glassstudio.js
// Loaded after garage.js. Floor 3 of his Workshop, west side: a glass blowing studio. A gas furnace
// holds a crucible of molten glass at about 2100°F; a glory hole for reheating; an annealer (lehr)
// that cools the finished piece slowly over hours; a steel marver; a glassblower's bench with its
// rails; blowpipes and punties in the pipe warmer; jacks, shears, tweezers, paddles, wooden blocks in
// a bucket of water with wet newspaper; frit, colour rod and cullet bins; a torch. Fume hood, gas
// meter, heat shield and fire extinguisher, and he wears didymium glasses and Kevlar gloves.
// The process is the real one: gather, marver, block, blow, reheat, shape with the jacks at the bench,
// transfer to the punty, crack off, then anneal (skip annealing and it cracks). The gather glows
// orange and cools in colour as he works; batch, colour and gas are used up.

// --- Models ---------------------------------------------------------------------------------------
// The light that falls out of the furnace's port when its door goes up, seen in the haze of the hot shop (LOOK-3): one drawn cone, open at
// both ends, soft at its sides and gone 1.5 m out; hidden while the door is shut
const glassBeams = [];
function glassHeatBeam() {
      const L = 1.5, geo = new THREE.CylinderGeometry(0.46, 0.19, L, 28, 1, true).rotateX(Math.PI / 2).translate(0, 0, L / 2);
      const mat = new THREE.ShaderMaterial({ uniforms: { up: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
        vertexShader: `varying float vZ; varying vec3 vN, vV; void main() { vZ = position.z / ${L.toFixed(2)}; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalMatrix * normal; vV = - mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float up; varying float vZ; varying vec3 vN, vV; void main() {
	float side = smoothstep( 0.0, 0.95, abs( dot( normalize( vN ), normalize( vV ) ) ) ), far = ( 1.0 - vZ ) * ( 1.0 - vZ ) * smoothstep( 0.0, 0.06, vZ );
	gl_FragColor = vec4( vec3( 1.0, 0.46, 0.14 ) * ( 0.42 * up * side * far ), 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}` });
      const m = new THREE.Mesh(geo, mat); m.name = 'furnace light'; m.visible = false; m.castShadow = m.receiveShadow = false;
      Object.assign(m.userData, { noShadow: true, castLocked: true, keepLook: true, solidPass: 'light' });
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      return m;
    }
// (hung on the furnace only while its door is up: light is no part of the machine's size, nor of what he bumps into)
function glassBeamFrame() {
      for (const { host, door, beam } of glassBeams) {
        const k = Math.max(0, Math.min(1, (door.position.y - 0.8) / GLASS_DOOR_LIFT)), on = k > 0.01;
        if (on !== beam.visible) { beam.visible = on; if (on) host.add(beam); else host.remove(beam); }
        beam.material.uniforms.up.value = k;
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(glassBeamFrame);
function glassFurnaceModel() {
      const g = new THREE.Group();
      // A firebrick box in a welded angle-iron frame, the steel top with its flue hood
      // (real size: the gathering port's centre about 1.05 m up, the body 1.5 m tall)
      mmBox(g, 1.4, 1.5, 1.2, 'fireclay', 0, 0, 0);
      [-1, 1].forEach(sx => [-1, 1].forEach(sz => mmBox(g, 0.06, 1.55, 0.06, 'castIron', sx * 0.7, 0, sz * 0.6)));
      [0.05, 0.75, 1.45].forEach(y => [-1, 1].forEach(sz => mmBox(g, 1.46, 0.05, 0.03, 'castIron', 0, y, sz * 0.615)));
      mmRBox(g, 1.5, 0.12, 1.3, 'steel', 0, 1.5, 0, { r: 0.02 });
      mmRBox(g, 0.7, 0.25, 0.5, 'steel', 0, 1.62, 0.0, { r: 0.04 });
      mmCyl(g, 0.12, 0.8, 'steel', 0, 2.2, -0.05);
      // The crucible's mouth: the glow of the glass inside, its frame, and the counterweighted door
      mmFrame(g, 0.56, 0.5, 0.07, 0, 0.8, 0.61, 'castIron', 0.03);
      const inside = mmBox(g, 0.42, 0.36, 0.02, mmGlow('hot'), 0, 0.87, 0.61);
      inside.material.emissiveIntensity = 1.6;
      // (a guillotine door on its counterweight: shut over the port, raised for a gather, GLASS_DOOR_LIFT)
      const door = mmGroup(g, 0, 0.8, 0.665);
      mmBox(door, 0.5, 0.5, 0.05, 'steel', 0, 0, 0);
      mmBox(door, 0.42, 0.42, 0.02, 'fireclay', 0, 0.04, -0.03);
      mmCyl(door, 0.012, 0.25, 'chrome', 0, 0.1, 0.035, { axis: 'x' });
      const beam = glassHeatBeam(); beam.position.set(0, 0.88, 0.7); glassBeams.push({ host: g, door, beam });
      // Burner at the back with its gas train (valve, regulator, pipe down to the floor), thermocouple controller
      mmCyl(g, 0.05, 0.1, 'steel', 0.4, 0.95, -0.65, { axis: 'z' });
      mmCyl(g, 0.09, 0.05, 'blue', 0.4, 0.95, -0.72, { axis: 'z' });
      mmRod(g, [0.4, 0.95, -0.66], [0.55, 0.05, -0.66], 0.02, 'yellow');
      mmBox(g, 0.06, 0.06, 0.06, 'red', 0.5, 0.45, -0.69);
      mmRBox(g, 0.3, 0.22, 0.1, 'plasticDark', -0.51, 1.2, 0.644, { r: 0.012 });
      const temp = mmLabel(g, '2100 F', 0.2, 0.07, -0.51, 1.33, 0.696, { bg: '#020617', fg: '#f97316' });
      mmButtons(g, 3, -0.51, 1.25, 0.694, { gap: 0.05 });
      return mmFinish(g, 'glassfurnace', { inside, door, temp, plate: { y: 0.87, z: 0.6 }, w: 1.4, d: 1.2 });
    }

function gloryHoleModel() {
      const g = new THREE.Group();
      // A steel-shelled drum on a stand, its bore lined with refractory, the burner at the back
      [-0.3, 0.3].forEach(x => { mmBox(g, 0.08, 0.7, 0.6, 'castIron', x, 0, 0); mmBox(g, 0.12, 0.02, 0.66, 'dark', x, 0, 0); });
      mmBox(g, 0.68, 0.06, 0.08, 'castIron', 0, 0.35, 0);
      mmCyl(g, 0.42, 0.9, 'steel', 0, 1.05, 0, { axis: 'z' });
      [-0.3, 0, 0.3].forEach(z => mmCyl(g, 0.43, 0.03, 'castIron', 0, 1.05, z, { axis: 'z' }));
      mmCyl(g, 0.3, 0.02, 'fireclay', 0, 1.05, 0.455, { axis: 'z' });
      const mouth = mmCyl(g, 0.22, 0.02, mmGlow('hot'), 0, 1.05, 0.468, { axis: 'z' });   // (proud of the steel face: in one plane with it the two flickered in wedges)
      mouth.material.emissiveIntensity = 1.8;
      mmCyl(g, 0.44, 0.06, 'steel', 0, 1.05, 0.44, { axis: 'z' });
      mmCyl(g, 0.06, 0.1, 'steel', 0, 1.05, -0.5, { axis: 'z' });
      mmCyl(g, 0.1, 0.06, 'blue', 0, 1.05, -0.58, { axis: 'z' });
      mmRod(g, [0, 1.05, -0.58], [0.25, 0.05, -0.5], 0.02, 'yellow');
      mmBox(g, 0.12, 0.3, 0.02, 'alu', -0.42, 0.9, 0.45);
      g.children.forEach(c => { c.position.z += 0.07; });   // (centred on its footprint, the burner at the back)
      return mmFinish(g, 'gloryhole', { mouth, plate: { y: 1.05, z: 0.57 }, w: 1.0, d: 0.9 });
    }

function annealerModel() {
      const g = new THREE.Group();
      mmRBox(g, 1.6, 0.75, 0.9, 'lightGrey', 0, 0.1, 0, { r: 0.025 });
      [-1, 1].forEach(sx => [-1, 1].forEach(sz => mmBox(g, 0.06, 0.1, 0.06, 'dark', sx * 0.72, 0, sz * 0.38)));
      const inside = mmBox(g, 1.3, 0.02, 0.7, mmGlow('hot'), 0, 0.86, 0);
      [-1, 1].forEach(s => { mmBox(g, 1.46, 0.02, 0.08, 'fireclay', 0, 0.85, s * 0.39); mmBox(g, 0.08, 0.02, 0.7, 'fireclay', s * 0.69, 0.85, 0); });
      const lid = mmGroup(g, 0, 0.88, -0.45);
      // (a clamshell: deep enough for a vase standing on the shelf; it stood out through the flat lid)
      mmRBox(lid, 1.6, 0.36, 0.9, 'offWhite', 0, 0, 0.45, { r: 0.02 });
      mmHandle(lid, 0.5, 0, 0.06, 0.9, { axis: 'x' });
      [-0.5, 0.5].forEach(x => mmCyl(g, 0.025, 0.1, 'steel', x, 0.9, -0.45, { axis: 'x' }));
      mmRBox(g, 0.3, 0.2, 0.05, 'plasticDark', 0.55, 0.5, 0.45, { r: 0.012 });
      const temp = mmLabel(g, 'ANNEAL 900 F', 0.26, 0.08, 0.55, 0.64, 0.479, { bg: '#020617', fg: '#f87171' });
      mmButtons(g, 3, 0.55, 0.55, 0.485, { gap: 0.05 });
      mmVents(g, 0.5, 0.15, -0.4, 0.45, 0.451, { n: 4 });
      return mmFinish(g, 'annealer', { inside, lid, temp, plate: { y: 0.9 }, w: 1.6, d: 0.9 });
    }

function marverModel() {
      const g = new THREE.Group();
      [-0.5, 0.5].forEach(x => [-0.22, 0.22].forEach(z => { mmBox(g, 0.06, 0.8, 0.06, 'castIron', x, 0, z); mmBox(g, 0.1, 0.01, 0.1, 'dark', x, 0, z); }));
      [-1, 1].forEach(s => mmBox(g, 1.0, 0.05, 0.04, 'castIron', 0, 0.2, s * 0.22));
      mmRBox(g, 1.2, 0.08, 0.6, 'steel', 0, 0.8, 0, { r: 0.012 });
      mmBox(g, 1.1, 0.002, 0.5, 'chrome', 0, 0.88, 0);
      return mmFinish(g, 'marver', { plate: { y: 0.88 }, w: 1.2, d: 0.6 });
    }

function glassBenchModel() {
      const g = new THREE.Group();
      // The seat on its frame (about 0.6 m up), the long arms the pipe rolls on (their tops about 0.75 m up), a tool
      // tray and the heat shield. (Centred on its footprint: the arms run from x -0.8 to 0.8.)
      mmRBox(g, 0.5, 0.06, 0.45, 'wood', -0.2, 0.54, 0, { r: 0.015 });
      [-0.4, 0].forEach(x => [-0.18, 0.18].forEach(z => mmBox(g, 0.05, 0.54, 0.05, 'castIron', x, 0, z)));
      [-0.3, 0.3].forEach(z => {
        mmRBox(g, 1.6, 0.07, 0.07, 'steel', 0, 0.68, z, { r: 0.012 });
        mmBox(g, 0.07, 0.68, 0.07, 'castIron', 0.75, 0, z);
        mmBox(g, 0.07, 0.68, 0.07, 'castIron', -0.65, 0, z);
      });
      mmBox(g, 0.06, 0.06, 0.66, 'castIron', 0.75, 0.3, 0);
      mmBox(g, 0.5, 0.04, 0.3, 'dark', -0.7, 0.55, 0);
      mmBox(g, 0.36, 0.015, 0.03, 'steel', -0.7, 0.6, -0.08);
      mmBox(g, 0.36, 0.015, 0.03, 'steel', -0.7, 0.6, 0.0);
      mmBox(g, 0.28, 0.015, 0.06, 'wood', -0.7, 0.6, 0.09);
      mmCyl(g, 0.05, 0.07, 'wood', -0.85, 0.63, -0.05);
      mmRBox(g, 0.05, 0.9, 0.6, 'alu', 0.95, 0.3, 0, { r: 0.012 });
      mmBox(g, 0.04, 0.3, 0.04, 'castIron', 0.95, 0, 0);
      return mmFinish(g, 'glassbench', { plate: { y: 0.75, x: 0.4 }, w: 1.6, d: 0.7 });
    }

function pipeWarmerModel() {
      const g = new THREE.Group();
      // (centred on its footprint: the body from z -0.65 to -0.05, the pipes' ends out to z 0.65)
      mmRBox(g, 0.5, 0.75, 0.6, 'anthracite', 0, 0, -0.35, { r: 0.02 });
      mmBox(g, 0.44, 0.04, 0.54, 'fireclay', 0, 0.73, -0.35);
      const glow = mmBox(g, 0.4, 0.02, 0.5, mmGlow('hot'), 0, 0.76, -0.35);
      glow.material.emissiveIntensity = 0.6;
      // (the first two slots: the blowpipe and the punty he works with, real tools laid there, glassParkTools)
      for (let i = 2; i < 4; i++) {
        mmCyl(g, 0.0095, 1.22, 'steel', -0.15 + i * 0.1, 0.8, 0.04, { axis: 'z' });
        mmCyl(g, 0.02, 0.15, 'wood', -0.15 + i * 0.1, 0.8, 0.55, { axis: 'z' });
      }
      mmBox(g, 0.5, 0.06, 0.04, 'castIron', 0, 0.76, 0.6);
      [-0.22, 0.22].forEach(x => mmBox(g, 0.04, 0.76, 0.04, 'castIron', x, 0, 0.6));
      mmVents(g, 0.3, 0.12, 0, 0.4, -0.049, { n: 4 });
      mmCyl(g, 0.03, 0.02, 'blue', 0.18, 0.55, -0.045, { axis: 'z' });
      return mmFinish(g, 'pipewarmer', { burner: glow, w: 0.5, d: 1.3 });
    }

function glassToolRackModel() {
      const g = new THREE.Group();
      // A pegboard with its hooks about 1.0 m up (at his shoulder, so he lifts a tool straight off), the bucket of water
      // for the blocks and the wet newspaper on a shelf to the right, the floor in front of the hooks left clear
      mmBox(g, 1.0, 0.9, 0.06, 'mdf', 0, 0.3, -0.15);
      [-0.48, 0.48].forEach(x => mmBox(g, 0.04, 1.3, 0.04, 'castIron', x, 0, -0.18));
      // jacks, paddle, shears, tweezers, diamond shears and the torch, each on its hook
      // (the jacks on the first hook and the paddle on the second are the real tools he works with, glassParkTools)
      [0, 1, 2, 3, 4, 5].forEach(i => {
        const x = -0.4 + i * 0.16;
        mmBox(g, 0.008, 0.008, i < 2 ? 0.16 : 0.06, 'steel', x, 1.0, i < 2 ? -0.05 : -0.1);   // (his own two on longer hooks: he takes them without his face in the board)
        if (i < 2) return;
        if (i === 5) { mmCyl(g, 0.025, 0.3, 'blue', x, 0.8, -0.1); mmCyl(g, 0.012, 0.1, 'brass', x, 0.6, -0.1); }
        else { [-1, 1].forEach(s => mmBox(g, 0.012, 0.36, 0.01, 'steel', x + s * 0.015, 0.62, -0.1, { rz: s * 0.08 })); mmCyl(g, 0.015, 0.02, 'steel', x, 0.97, -0.1, { axis: 'z' }); }
      });
      // (the bucket up on a stool, so the blocks' handles are at his hands)
      [-1, 1].forEach(sx => [-1, 1].forEach(sz => mmBox(g, 0.03, 0.4, 0.03, 'castIron', 0.3 + sx * 0.13, 0, 0.05 + sz * 0.13)));
      mmBox(g, 0.32, 0.03, 0.32, 'steel', 0.3, 0.38, 0.05);
      mmCyl(g, 0.18, 0.35, 'blue', 0.3, 0.585, 0.05);
      mmCyl(g, 0.17, 0.01, 'resin', 0.3, 0.73, 0.05);
      // (the block he works with stands in the bucket, a real tool, glassParkTools)
      mmBox(g, 0.36, 0.03, 0.2, 'steel', 0.3, 1.1, -0.02);
      mmBox(g, 0.3, 0.08, 0.18, 'paper', 0.3, 1.13, -0.02);
      mmBox(g, 0.28, 0.01, 0.16, 'greyResin', 0.3, 1.21, -0.02);
      return mmFinish(g, 'glasstools', { w: 1.0, d: 0.45 });
    }

function glassBinsModel() {
      const g = new THREE.Group(), names = [];
      [['cullet', 'glass'], ['frit', 'red'], ['colour rod', 'blue']].forEach(([n, c], i) => {
        const x = -0.55 + i * 0.55;
        mmRBox(g, 0.5, 0.5, 0.45, 'lightGrey', x, 0, 0, { r: 0.02 });
        mmBox(g, 0.44, 0.05, 0.4, c, x, 0.47, 0);
        mmBox(g, 0.5, 0.03, 0.05, 'anthracite', x, 0.48, -0.2);
        names.push(mmLabel(g, n.toUpperCase(), 0.3, 0.06, x, 0.3, 0.226, { bg: '#e5e7eb', fg: '#111827' }));
        mmBox(g, 0.2, 0.03, 0.02, 'plasticDark', x, 0.2, 0.23);
      });
      for (let i = 0; i < 8; i++) mmCyl(g, 0.008, 0.4, i % 2 ? 'red' : 'blue', 0.45 + (i % 4) * 0.02, 0.62, -0.08 + Math.floor(i / 4) * 0.03, { rz: 1.3 });
      mmCyl(g, 0.05, 0.06, 'glass', -0.35, 0.53, 0.1);
      return mmFinish(g, 'glassbins', { names, w: 1.7, d: 0.5 });
    }

function glassSafetyModel() {
      const g = new THREE.Group();
      // fire extinguisher on its wall bracket, the gas meter with its regulator and shut-off, a hook
      // with the didymium glasses and Kevlar gloves, a first-aid box
      mmCyl(g, 0.09, 0.5, 'red', -0.4, 0.3, 0);
      mmSphere(g, 0.09, 'red', -0.4, 0.55, 0).scale.set(0.09, 0.05, 0.09);
      mmCyl(g, 0.02, 0.08, 'dark', -0.4, 0.63, 0);
      mmBox(g, 0.06, 0.02, 0.05, 'dark', -0.37, 0.68, 0);
      mmCable(g, [[-0.37, 0.66, 0.02], [-0.3, 0.6, 0.08], [-0.32, 0.35, 0.1]], 0.008, 'rubber');
      mmBox(g, 0.1, 0.06, 0.04, 'dark', -0.4, 0.45, -0.08);
      mmRBox(g, 0.35, 0.45, 0.12, 'lightGrey', 0.1, 1.0, -0.05, { r: 0.03 });
      mmBox(g, 0.12, 0.05, 0.005, mmMat('screen'), 0.1, 1.25, 0.012);
      mmCyl(g, 0.08, 0.02, 'white', 0.1, 1.12, 0.02, { axis: 'z' });
      mmRod(g, [0.1, 1.0, -0.05], [0.1, 0.0, -0.05], 0.02, 'yellow');
      mmBox(g, 0.12, 0.03, 0.03, 'red', 0.16, 0.7, -0.03);
      mmCyl(g, 0.05, 0.06, 'brass', 0.1, 0.85, -0.05);
      mmBox(g, 0.3, 0.012, 0.012, 'steel', 0.4, 1.3, 0.0);
      mmBox(g, 0.12, 0.04, 0.02, 'brass', 0.35, 1.25, 0.02);
      mmRBox(g, 0.1, 0.16, 0.04, 'yellow', 0.46, 1.1, 0.02, { r: 0.012 });
      mmRBox(g, 0.22, 0.18, 0.08, 'green', 0.4, 0.6, -0.05, { r: 0.015 });
      mmBox(g, 0.06, 0.02, 0.004, 'white', 0.4, 0.68, -0.008);
      mmBox(g, 0.02, 0.06, 0.004, 'white', 0.4, 0.66, -0.008);
      return mmFinish(g, 'glasssafety', { w: 1.0, d: 0.3 });
    }

// The fume extraction hood over the hot shop: a canopy with its filters and lights, the duct up
function glassFumeHoodModel() {
      const g = new THREE.Group();
      // (real size: the canopy's lip 2.6 m up, 2.6 m wide over the furnace and the glory hole; the duct up to the roof)
      mmRBox(g, 2.6, 0.5, 1.6, 'alu', 0, 2.6, 0.1, { r: 0.03 });
      mmBox(g, 2.4, 0.02, 1.4, 'castIron', 0, 2.59, 0.1);
      for (let i = 0; i < 4; i++) mmBox(g, 0.55, 0.012, 0.5, 'steel', -0.96 + i * 0.64, 2.585, 0.1);
      [-0.8, 0.8].forEach(x => mmBox(g, 0.5, 0.012, 0.12, mmMat('lampAmber'), x, 2.584, 0.7));
      mmRBox(g, 0.6, 0.9, 0.6, 'alu', 0, 3.1, -0.3, { r: 0.04 });
      [3.6].forEach(y => mmBox(g, 0.62, 0.03, 0.62, 'steel', 0, y, -0.3));
      return mmFinish(g, 'fumehood');
    }

// --- Supplies -----------------------------------------------------------------------------------
Object.assign(WORKSHOP_SUPPLIES, {
  glassBatch: { ask: 'A 50 lb bag of clear glass cullet', re: /cullet|glass batch/i, kind: 'consumable', per: 4, unit: 'pieces', label: 'cullet (glass batch) for the furnace', uses: ['make glass'] },
  colourFrit: { ask: 'A jar of coloured glass frit and colour rod', re: /frit|colou?r rod/i, kind: 'consumable', per: 6, unit: 'pieces', label: 'colour frit and rod', uses: ['make glass'] },
  furnaceGas: { ask: 'A month of furnace gas on the gas meter', re: /furnace gas|gas meter/i, kind: 'consumable', per: 4, unit: 'firings', label: 'natural gas for the furnace and glory hole', uses: ['make glass'] },
  didymium: { ask: 'A pair of didymium safety glasses', re: /didymium/i, kind: 'safety', label: 'didymium glasses against the sodium glare', uses: ['wear'] },
  kevlarGloves: { ask: 'A pair of Kevlar heat gloves', re: /kevlar/i, kind: 'safety', label: 'Kevlar gloves', uses: ['wear'] }
});
if (typeof ITEM_KINDS !== 'undefined') {
  ITEM_KINDS.unshift(
    // What he blows is used for what it is: a cup holds drinks, a bowl holds food, a vase holds flowers;
    // only an ornament is purely decorative. None of it is ever eaten or drunk itself.
    { kind: 'drinkware', label: 'a cup that holds drinks', re: /hand-blown glass (cup|tumbler|goblet|mug)/i, uses: ['hold drinks', 'display'] },
    { kind: 'dish', label: 'a bowl that holds food', re: /hand-blown glass (bowl|dish|plate)/i, uses: ['hold food', 'display'] },
    { kind: 'vase', label: 'a vase that holds flowers', re: /hand-blown glass vase/i, uses: ['hold flowers', 'display'] },
    { kind: 'glasswork', label: 'a piece of hand-blown glass', re: /hand-blown glass/i, uses: ['display'] },
    { kind: 'ws glassBatch', label: 'cullet for the glass furnace', re: /cullet|glass batch/i, uses: ['make glass'], per: 4, unit: 'pieces' },
    { kind: 'ws colourFrit', label: 'colour frit and rod', re: /frit|colou?r rod/i, uses: ['make glass'], per: 6, unit: 'pieces' },
    { kind: 'ws furnaceGas', label: 'gas for the glass furnace', re: /furnace gas|gas meter/i, uses: ['make glass'], per: 4, unit: 'firings' },
    { kind: 'ws didymium', label: 'didymium glasses', re: /didymium/i, uses: ['wear'] },
    { kind: 'ws kevlarGloves', label: 'Kevlar gloves', re: /kevlar/i, uses: ['wear'] }
  );
}

// --- The studio -----------------------------------------------------------------------------------
// Each station is modelled in metres and drawn at real size: its model is scaled to 1.6 units a metre at its root,
// so everything in its own frame (its parts, the work spots T_*, the tools' parked spots GLASS_PARKS) is in metres,
// and its footprint (size, units) is its model's bounds x 1.6 (tests/glass-studio-real-size.test.js measures them).
const GLASS_ST_U = 1.6;
const GLASS_DOOR_LIFT = 0.5;   // (metres: the furnace's door raised clear of its port for a gather)
function glassReal(fn) { return () => { const g = fn(); g.scale.setScalar(GLASS_ST_U); return g; }; }
function g3(def) {
      return registerWorkshopMachine({ floor: 3, kind: 'glass', learnAs: 'glass', scaleU: GLASS_ST_U, ...def, model: glassReal(def.model) });
    }

// Floor 3 west, laid out for the real sizes: the hot end along the back wall (furnace, glory hole, annealer under
// and beside the fume hood), the marver, the bench and the tool rack in the row in front, the pipe warmer and the
// safety board on the west wall, the bins at the front.
g3({ key: 'glassfurnace', name: 'Glass furnace (crucible, 2100 °F)', short: 'glass furnace', at: { x: -6.6, z: -6.15, ry: 0 }, size: { w: 2.4, h: 4.16, d: 2.34 }, skill: 'Gathering glass', model: glassFurnaceModel });
g3({ key: 'gloryhole', name: 'Glory hole', short: 'glory hole', at: { x: -4.45, z: -6.35, ry: 0 }, size: { w: 1.46, h: 2.38, d: 1.74 }, skill: 'Reheating in the glory hole', model: gloryHoleModel });
g3({ key: 'annealer', name: 'Annealer (lehr)', short: 'annealer', at: { x: -2.3, z: -6.55, ry: 0 }, size: { w: 2.56, h: 1.98, d: 1.6 }, skill: 'Annealing glass', model: annealerModel, stand: { x: -2.3, z: -5.6 } });
g3({ key: 'marver', name: 'Marver table', short: 'marver', at: { x: -6.4, z: -2.7, ry: 0 }, size: { w: 1.92, h: 1.44, d: 0.96 }, skill: 'Marvering', model: marverModel });
g3({ key: 'glassbench', name: "Glassblower's bench", short: "glassblower's bench", at: { x: -3.75, z: -2.7, ry: 0 }, size: { w: 3.08, h: 1.92, d: 1.08 }, skill: 'Shaping at the bench', model: glassBenchModel, stand: { x: -3.75, z: -1.6 }, onBuilt: m => glassParkTools(m, 'glassbench') });
g3({ key: 'pipewarmer', name: 'Pipe warmer (blowpipes and punties)', short: 'pipe warmer', at: { x: -6.9, z: -0.4, ry: Math.PI / 2 }, size: { w: 0.8, h: 1.31, d: 2.08 }, model: pipeWarmerModel,
  // (he stands clear of the pipes' ends, which stick out toward him)
  stand: { x: -5.56, z: -0.12 }, onBuilt: m => glassParkTools(m, 'pipewarmer') });
g3({ key: 'glasstools', name: 'Glass tools: jacks, shears, tweezers, paddles, blocks, torch', short: 'glass tools', at: { x: -1.35, z: -2.9, ry: 0 }, size: { w: 1.6, h: 2.08, d: 0.69 }, model: glassToolRackModel, stand: { x: -1.8, z: -2.26 }, onBuilt: m => glassParkTools(m, 'glasstools') });
g3({ key: 'glassbins', name: 'Cullet, frit and colour rod bins', short: 'glass bins', at: { x: -3.8, z: 1.6, ry: Math.PI }, size: { w: 2.56, h: 1.09, d: 0.74 }, model: glassBinsModel });
g3({ key: 'glasssafety', name: 'Fire extinguisher, gas meter and safety gear', short: 'glass safety', at: { x: -7.7, z: 1.0, ry: Math.PI / 2 }, size: { w: 1.66, h: 2.32, d: 0.35 }, model: glassSafetyModel });
g3({ key: 'fumehood', name: 'Fume extraction hood', short: 'fume hood', at: { x: -5.5, z: -6.3, ry: 0 }, size: { w: 0.2, h: 0.2, d: 0.2 }, stand: { x: -5.5, z: -4.4 },
  model: glassFumeHoodModel });

const GLASS_PIECES = {
  vase: { name: 'A hand-blown glass vase', size: 1.25 },
  bowl: { name: 'A hand-blown glass bowl', size: 1.0 },
  ornament: { name: 'A hand-blown glass ornament', size: 0.6, museum: true },
  cup: { name: 'A hand-blown glass cup', size: 0.7 }
};


// --- His hand tools, at real size --------------------------------------------------------------------
// Blender: tools/blender/workshop/glass_tools.py -> assets/models/workshop/glass-tools.glb. Each lies along +x from
// the end he holds (x = 0) to its working end, in metres (as the model): grip and tip marks.
// (Jeremiah, 2026-12-21: "his hands are empty ... you should be able to see his progress": the pipe is taken from
// the pipe warmer, held and turned in his hands through every step, the tools taken off the bench and put back.)
const GLASS_U = 1.6;   // units a metre
const GLASS_TOOLS = {
  blowpipe: { len: 1.22, grip: 0.2, tip: [1.22, 0, 0], r: 0.0095, wood: false },
  punty: { len: 1.22, grip: 0.2, tip: [1.22, 0, 0], r: 0.0065, wood: false },
  jacks: { len: 0.43, grip: 0.1, tip: [0.4, 0, 0], r: 0.004, wood: false },
  paddle: { len: 0.38, grip: 0.08, tip: [0.29, 0, 0.007], r: 0.012, wood: true },
  block: { len: 0.31, grip: 0.1, tip: [0.26, 0.04, 0], r: 0.012, wood: true }
};
// Where each lies when he isn't using it (the station's own frame, metres; dir along the tool, roll about it)
const GLASS_PARKS = {
  blowpipe: { at: 'pipewarmer', butt: [-0.15, 0.8, 0.65], dir: [0, 0, -1], roll: 0 },
  punty: { at: 'pipewarmer', butt: [-0.05, 0.8, 0.65], dir: [0, 0, -1], roll: 0 },
  // (hung on the tool rack's hooks, handle up; the block stands in its bucket of water, handle up)
  jacks: { at: 'glasstools', butt: [-0.4, 1.0, 0.02], dir: [0, -1, 0], roll: Math.PI / 2 },
  paddle: { at: 'glasstools', butt: [-0.24, 1.02, 0.02], dir: [0, -1, 0], roll: Math.PI / 2 },
  block: { at: 'glasstools', butt: [0.3, 0.92, 0.05], dir: [0, -1, 0], roll: 0 }
};

// The same tool drawn plainly, if the model hasn't loaded (and in the unit tests' stand-in world)
function glassToolFallback(name, spec) {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial(spec.wood ? { color: 0xa8603c, roughness: 0.6 } : { color: 0xb8bcc4, metalness: 0.9, roughness: 0.3 });
      const rod = (x0, x1, r, z = 0) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.abs(x1 - x0), 8), mat);
        m.rotation.z = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, z); g.add(m);
      };
      if (name === 'jacks') { rod(0, spec.len, spec.r, -0.015); rod(0, spec.len, spec.r, 0.015); }
      else if (name === 'paddle') { rod(0, 0.18, spec.r); const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.012), mat); b.position.x = 0.28; g.add(b); }
      else if (name === 'block') { rod(0, 0.21, spec.r); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 14), mat); c.position.x = 0.26; g.add(c); }
      else rod(0, spec.len, spec.r);
      return g;
    }
function glassToolsGlb() {
      return typeof woodGlb === 'function' ? woodGlb('glass-tools.glb') : null;
    }
// A tool, its outer group in units: its frame is the model's (x along it from the held end), scaled to units
function glassTool(name) {
      const spec = GLASS_TOOLS[name], outer = new THREE.Group();
      outer.name = 'glass_tool_' + name;
      const rec = glassToolsGlb();
      const src = rec && rec.scene ? rec.scene.getObjectByName('glass_' + name) : null;
      let inner;
      if (src && typeof woodGlbClone === 'function') { inner = woodGlbClone(src); inner.position.set(0, 0, 0); inner.quaternion.identity(); inner.scale.setScalar(1); }
      else inner = glassToolFallback(name, spec);
      const wrap = new THREE.Group();
      wrap.scale.setScalar(GLASS_U);
      wrap.add(inner);
      outer.add(wrap);
      const mark = (n, p) => {
        let o = inner.getObjectByName(name + '_' + n);
        if (!o) { o = new THREE.Object3D(); o.name = name + '_' + n; o.position.set(p[0], p[1], p[2]); inner.add(o); }
        return o;
      };
      outer.userData = { glassTool: name, heldTool: name, real: Boolean(src), len: spec.len * GLASS_U, grip: mark('grip', [spec.grip, 0, 0]), tip: mark('tip', spec.tip) };
      return outer;
    }

const _gsX = new THREE.Vector3(1, 0, 0), _gsQ = new THREE.Quaternion(), _gsQ2 = new THREE.Quaternion(), _gsPQ = new THREE.Quaternion();
// Lay a tool with its held end at butt (world), along dir (world, unit), turned roll about its length
function glassToolPose(tool, butt, dir, roll = 0) {
      const p = tool.parent;
      if (!p) return;
      p.updateWorldMatrix(true, false);
      _gsQ.setFromUnitVectors(_gsX, dir);
      _gsQ2.setFromAxisAngle(_gsX, roll);
      _gsQ.multiply(_gsQ2);
      p.getWorldQuaternion(_gsPQ).invert();
      tool.quaternion.copy(_gsPQ).multiply(_gsQ);
      tool.position.copy(butt);
      p.worldToLocal(tool.position);
      tool.updateMatrixWorld(true);
    }
// Where a tool lies now (world): its held end and its direction
function glassToolNow(tool, out) {
      tool.updateWorldMatrix(true, false);
      out.b.setFromMatrixPosition(tool.matrixWorld);
      out.d.copy(_gsX).transformDirection(tool.matrixWorld);
      out.roll = out.roll || 0;
      return out;
    }
// Its parked spot in the world (the station it lies at, js/glassstudio.js GLASS_PARKS)
function glassParkPose(name, model, out) {
      const pk = GLASS_PARKS[name];
      model.updateWorldMatrix(true, false);
      out.b.set(pk.butt[0], pk.butt[1], pk.butt[2]);
      model.localToWorld(out.b);
      out.d.set(pk.dir[0], pk.dir[1], pk.dir[2]).transformDirection(model.matrixWorld);
      out.roll = pk.roll;
      return out;
    }
// Lay each of a station's tools in its spot (when the station is built; a tool he is using stays in his hands)
function glassParkTools(model, key) {
      if (!model) return;
      const u = model.userData;
      u.glassTools = u.glassTools || {};
      for (const name of Object.keys(GLASS_PARKS)) {
        if (GLASS_PARKS[name].at !== key) continue;
        let t = u.glassTools[name];
        // (the real model once it has loaded: swapped while it lies still in its spot, same size and place)
        if (t && !t.userData.real && !t.userData.inHands && glassToolsGlb() && glassToolsGlb().scene) { if (t.parent) t.parent.remove(t); t = null; }
        if (!t) { t = glassTool(name); u.glassTools[name] = t; }
        // (one he is holding, or laid down somewhere else for now, stays where it is)
        if (t.userData.inHands || t.userData.loose) continue;
        if (t.parent !== model) model.add(t);
        t.scale.setScalar(1 / (model.scale.x || 1));   // (the station is drawn at 1.6 units a metre; the tool already is)
        const pk = GLASS_PARKS[name];
        t.position.set(pk.butt[0], pk.butt[1], pk.butt[2]);
        _gsQ.setFromUnitVectors(_gsX, _gsV.set(pk.dir[0], pk.dir[1], pk.dir[2]));
        t.quaternion.copy(_gsQ).multiply(_gsQ2.setFromAxisAngle(_gsX, pk.roll));
      }
    }
const _gsV = new THREE.Vector3();

// --- The piece itself, stage by stage ------------------------------------------------------------------
// A solid of revolution along its own y (metres), from where it is attached (y = 0) outward: the gather, the blown
// bubble, the shaped piece on the blowpipe (its neck on the pipe, its base out), then on the punty (its base on
// the punty, the lip out and opened). Real sizes (est.): a vase about 24 cm tall, a bowl 9 cm deep and 15 across,
// a cup 10 cm, an ornament 8.5 cm.
const GLASS_SHAPES = {
  vase: { h: 0.24, r: [[0, 0.016], [0.12, 0.02], [0.3, 0.045], [0.55, 0.058], [0.8, 0.05], [0.95, 0.04], [1, 0.0]], lip: 0.032 },
  bowl: { h: 0.09, r: [[0, 0.018], [0.15, 0.04], [0.45, 0.07], [0.75, 0.072], [0.92, 0.05], [1, 0.0]], lip: 0.075 },
  cup: { h: 0.1, r: [[0, 0.018], [0.12, 0.033], [0.35, 0.037], [0.8, 0.036], [0.95, 0.032], [1, 0.0]], lip: 0.037 },
  ornament: { h: 0.085, r: [[0, 0.006], [0.1, 0.012], [0.3, 0.036], [0.55, 0.042], [0.8, 0.033], [1, 0.0]], lip: 0.006 }
};
const GLASS_ROWS = 15, GLASS_SEGS = 18;
function glassShapeR(kind, t) {
      const r = (GLASS_SHAPES[kind] || GLASS_SHAPES.vase).r;
      for (let i = 1; i < r.length; i++) if (t <= r[i][0]) { const a = r[i - 1], b = r[i], k = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; }
      return 0;
    }
// The profile at this moment: g gather radius (m), blow 0..1 (gather to bubble), shape 0..1 (bubble to the piece),
// onPunty (base attached, lip out), lip 0..1 (the lip opened)
function glassProfile(kind, st, out) {
      const S = GLASS_SHAPES[kind] || GLASS_SHAPES.vase;
      const R0 = st.g * (1 + 0.5 * st.blow), H0 = 2 * R0 * (1 + 0.25 * st.blow);
      const H = H0 + (S.h - H0) * st.shape;
      for (let j = 0; j < GLASS_ROWS; j++) {
        const t = j / (GLASS_ROWS - 1);
        // the bubble (a sphere on the pipe, a little long once blown)
        const a = 0.12 + 0.88 * t, rs = R0 * Math.sin(Math.PI * a);
        let tt = st.onPunty ? 1 - t : t;
        let rp = glassShapeR(kind, tt);
        if (st.onPunty && t > 0.88) rp += (S.lip - rp) * st.lip * (t - 0.88) / 0.12;
        if (st.onPunty && t < 0.06) rp = Math.min(rp, 0.012);   // (its base on the punty)
        out[j * 2] = Math.max(0.0005, rs + (rp - rs) * st.shape);
        out[j * 2 + 1] = H * t;
      }
      return out;
    }
function glassPieceMesh(kind) {
      const geo = new THREE.BufferGeometry();
      const n = (GLASS_SEGS + 1) * GLASS_ROWS;
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const idx = [];
      for (let i = 0; i < GLASS_SEGS; i++) for (let j = 0; j < GLASS_ROWS - 1; j++) {
        const a = i * GLASS_ROWS + j, b = a + GLASS_ROWS;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      geo.setIndex(idx);
      const mat = new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff6010, emissiveIntensity: 2.4, roughness: 0.15, metalness: 0, side: THREE.DoubleSide, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(geo, mat);
      m.name = 'glass_piece';
      m.scale.setScalar(GLASS_U);
      m.userData = { kind, prof: new Float32Array(GLASS_ROWS * 2), st: { g: 0.02, blow: 0, shape: 0, onPunty: false, lip: 0, heat: 1 } };
      glassPieceShow(m);
      return m;
    }
// Draw the piece at its stage and heat: hot glass glows white-orange and darkens to a dull red as it cools;
// cold, it is clear glass in its colour
function glassPieceShow(m, tint = 0x9fd8e8) {
      const u = m.userData, st = u.st, P = glassProfile(u.kind, st, u.prof), pos = m.geometry.attributes.position.array;
      for (let i = 0; i <= GLASS_SEGS; i++) {
        const ph = i / GLASS_SEGS * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
        for (let j = 0; j < GLASS_ROWS; j++) {
          const k = (i * GLASS_ROWS + j) * 3;
          pos[k] = P[j * 2] * s; pos[k + 1] = P[j * 2 + 1]; pos[k + 2] = P[j * 2] * c;
        }
      }
      m.geometry.attributes.position.needsUpdate = true;
      m.geometry.computeVertexNormals();
      m.geometry.computeBoundingSphere();
      const mat = m.material, h = Math.max(0, Math.min(1, st.heat));
      mat.emissiveIntensity = h < 0.05 ? 0 : 0.3 + h * 2.2;
      mat.emissive.setHSL(0.06 + h * 0.05, 1, 0.35 + h * 0.2);
      if (h < 0.05) { mat.color.setHex(tint); mat.opacity = 0.75; mat.roughness = 0.05; }
      else { mat.color.setHSL(0.07, 0.9, 0.3 + h * 0.25); mat.opacity = 1; mat.roughness = 0.15; }
    }
// Put the piece on the end of a rod (the blowpipe's head or the punty's tip), along it
function glassPieceOn(m, rod) {
      rod.add(m);
      m.position.set(rod.userData.len, 0, 0);
      m.rotation.set(0, 0, -Math.PI / 2);
    }

// A piece part made, back on a rod lying where it is parked (after a reload: the rod in the pipe warmer, kept warm)
function glassResume(rod, kind, st) {
      rod.children.filter(o => o.name === 'glass_piece').forEach(o => rod.remove(o));
      const m = glassPieceMesh(kind);
      Object.assign(m.userData.st, st);
      glassPieceOn(m, rod);
      glassPieceShow(m);
      return m;
    }

// --- His hands on them --------------------------------------------------------------------------------
// What he holds and how: each thing in his hands has a pose (a function of where he stands, written into
// {b: its held end, d: along it, roll}), eased from where it was; a rod is held by both hands or one (each hand
// on the rod where it passes closest to that hand's natural spot), a short tool by its grip. Posed once a frame:
// by his arm IK as it reads the hands' targets (so the hands go to this frame's pose), or by its own frame loop.
const GLASS_HOLD = { fw: 0.33, up: 1.3, rt: 0, back: 0.06 };   // where a rod passes him (units, his frame); it ends so far behind that, in front of his belly (0.4 back it ended inside him)
const GLASS_HAND_MPS = 1.5;   // his hands' top speed on the way to something (about 2.5 cm a frame at 60 fps)
const GLASS_HAND = { R: [0.26, 1.22, 0.08], L: [0.46, 1.24, -0.08] };
function glassRig() {
      const V = () => new THREE.Vector3();
      const R = {
        items: [], extras: [], lastAt: -1,
        body: { p: V(), f: V(), r: V(), u: new THREE.Vector3(0, 1, 0) },
        hand: { L: V(), R: V() }, tmp: { b: V(), d: V(), roll: 0 }, v: V(), w: V()
      };
      // his frame now: feet, forward, right
      R.frame = () => {
        const B = R.body;
        keloGroup.getWorldPosition(B.p);
        const f = keloGroup.rotation.y;
        B.f.set(Math.sin(f), 0, Math.cos(f));
        B.r.set(B.f.z, 0, -B.f.x);
        return B;
      };
      // a point in his frame (forward, up, right; units) in the world
      R.at = (fw, up, rt, out) => { const B = R.body; return out.copy(B.p).addScaledVector(B.f, fw).addScaledVector(B.u, up).addScaledVector(B.r, rt); };
      R.find = obj => R.items.find(it => it.obj === obj) || null;
      // hold obj with pose (eased over ms from where it is now); hands 'both', 'L' or 'R'
      R.hold = (obj, pose, ms = 800, hands = 'both') => {
        let it = R.find(obj);
        const from = glassToolNow(obj, { b: V(), d: V(), roll: it ? it.roll : 0 });
        if (!it) { it = { obj, roll: 0 }; R.items.push(it); }
        const was = it.hands;
        Object.assign(it, { pose, from, ran: keloClock(), ms: Math.max(1, ms), hands, cur: it.cur || { b: V(), d: V(), roll: 0 } });
        // (between one hand and both: the one hand only until it is there, or the other hand reaches for a rod swinging past him)
        it.moving = was && was !== hands && (was === 'L' || hands === 'L') ? 'L' : null;
        obj.userData.inHands = true;
        return it;
      };
      R.drop = obj => { R.items = R.items.filter(it => it.obj !== obj); obj.userData.inHands = false; };
      // how far along a rod his left hand has it
      R.along = (b, d, it) => { const h = GLASS_HAND.L; return Math.max(0.08, Math.min(it.obj.userData.len - 0.3, R.at(h[0], h[1], h[2], R.v).sub(b).dot(d))); };
      R.update = () => {
        const now = performance.now();
        if (now - R.lastAt < 4) return;
        R.lastAt = now;
        R.frame();
        R.extras = R.extras.filter(fn => fn());
        for (const it of R.items) {
          const want = it.pose(R, R.tmp, it);
          if (!want) continue;
          const k = Math.min(1, it.ran() / it.ms), e = k * k * (3 - 2 * k);
          if (k >= 1) it.moving = null;
          if (e >= 1 || it.obj.userData.len < 1) { it.cur.b.lerpVectors(it.from.b, want.b, e); it.cur.d.lerpVectors(it.from.d, want.d, e).normalize(); }
          else {
            // (a rod swings about where his hand has it, not about its far end)
            const s0 = R.along(it.from.b, it.from.d, it), s1 = R.along(want.b, want.d, it);
            R.v.copy(it.from.b).addScaledVector(it.from.d, s0).lerp(R.w.copy(want.b).addScaledVector(want.d, s1), e);
            it.cur.d.lerpVectors(it.from.d, want.d, e);
            if (it.from.d.dot(want.d) < 0) it.cur.d.addScaledVector(R.body.f, Math.sin(e * Math.PI));   // (turned right round: out before him, not over his head)
            it.cur.d.normalize();
            it.cur.b.copy(R.v).addScaledVector(it.cur.d, -(s0 + (s1 - s0) * e));
          }
          it.roll = (want.roll || 0);
          glassToolPose(it.obj, it.cur.b, it.cur.d, it.roll);
        }
      };
      // A hand that goes from one thing to another (off the block onto the rod, onto the lid's handle, to a tool on its
      // hook) travels there at GLASS_HAND_MPS at most, from where it is, in his own frame (he may be walking): without
      // it the target jumped and the hand after it, 17-37 cm in one frame and up to 78 cm off (live at 60 fps, 2026-12-21)
      R.ease = { l: { key: null }, r: { key: null } };
      R.eased = (s, p, key, h) => {
        const E = R.ease[s];
        if (!p) { E.key = null; return null; }
        if (E.key !== key) {
          E.key = key; E.ran = keloClock(); E.from = null;
          if (h && typeof KELO_PALM === 'number') {
            // (read while his arms are being posed: the arm itself is back in its plain pose by then, so a hand that was on
            // something starts from where js/kelo-ik.js last had it, by its share; from the plain pose it jumped 45-78 cm)
            const at = h.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0)), K = typeof keloIK !== 'undefined' ? keloIK : null;
            if (K && K['reachW' + s.toUpperCase()] > 0.002) at.lerp(K['reachPos' + s.toUpperCase()], Math.min(1, K['reachW' + s.toUpperCase()]));
            E.from = keloGroup.worldToLocal(at);
            E.ms = Math.max(250, 1.5 * R.v.copy(E.from).applyMatrix4(keloGroup.matrixWorld).distanceTo(p) / GLASS_U / GLASS_HAND_MPS * 1000);
          }
        }
        if (!E.from) return p;
        const k = Math.min(1, E.ran() / E.ms);
        if (k >= 1) { E.from = null; return p; }
        const e = k * k * (3 - 2 * k);
        return p.lerpVectors(R.v.copy(E.from).applyMatrix4(keloGroup.matrixWorld), p, e);
      };
      // (both hands there, on what they hold: the thing may move)
      R.on = () => {
        const t = R.hands(), H = typeof keloLeftHand !== 'undefined' ? { l: keloLeftHand, r: keloRightHand } : null;
        if (!t || !H || typeof KELO_PALM !== 'number') return true;
        // (and the arm wholly on it: js/kelo-ik.js eases its share in, and a walk started before it was full left the hand
        // trailing 13 cm, then snapped it on)
        const share = typeof keloIK !== 'undefined' ? { l: keloIK.reachWL, r: keloIK.reachWR } : { l: 1, r: 1 };
        return ['l', 'r'].every(s => !t[s] || (share[s] > 0.985 && !R.ease[s].from && keloPalmOff(H[s], t[s]) < 0.04));
      };
      // each hand's point: on a rod where it passes closest to that hand's spot, or on a tool's grip
      R.hands = () => {
        R.update();
        let l = null, r = null, lk = null, rk = null;
        for (const it of R.items) {
          const o = it.obj, L = o.userData.len;
          const how = it.moving || it.hands;
          if (how === 'grip') {
            const g = o.userData.grip.getWorldPosition(it.side === 'L' ? R.hand.L : R.hand.R);
            if (it.side === 'L') { l = g; lk = it; } else { r = g; rk = it; } continue;
          }
          const b = it.cur.b, d = it.cur.d;
          const proj = (home, lo, hi) => Math.max(lo, Math.min(hi, R.at(home[0], home[1], home[2], R.v).sub(b).dot(d)));
          if (how === 'both') {
            const sR = proj(GLASS_HAND.R, 0.05, L * 0.6), sL = it.pick ? sR + 0.16 : proj(GLASS_HAND.L, sR + 0.2, L - 0.3);
            r = R.hand.R.copy(b).addScaledVector(d, sR); l = R.hand.L.copy(b).addScaledVector(d, sL); lk = rk = it;
          } else if (how === 'L') {
            l = R.hand.L.copy(b).addScaledVector(d, proj(GLASS_HAND.L, 0.08, L - 0.3)); lk = it;
          } else if (how === 'R') {
            r = R.hand.R.copy(b).addScaledVector(d, proj(GLASS_HAND.R, 0.08, L - 0.3)); rk = it;
          }
        }
        if (typeof keloLeftHand !== 'undefined') {
          keloGroup.updateWorldMatrix(true, false);
          l = R.eased('l', l, lk, keloLeftHand); r = R.eased('r', r, rk, keloRightHand);
        }
        return l || r ? { l, r } : null;
      };
      return R;
    }
// Poses (units). A rod carried across him, the hot end raised ahead of him
function glassPoseCarry(R, o, it) {
      const H = R.at(GLASS_HOLD.fw, GLASS_HOLD.up, GLASS_HOLD.rt, o.b), B = R.body;
      o.d.copy(B.f).multiplyScalar(0.75).addScaledVector(B.u, 0.6).addScaledVector(B.r, -0.1).normalize();
      H.addScaledVector(o.d, -GLASS_HOLD.back);
      o.roll = glassTurning(it);
      return o;
    }
// A rod's working end at T (a world point, or a function giving one), passing him where his hands hold it
function glassPoseAt(T, turn = true) {
      return (R, o, it) => {
        const t = typeof T === 'function' ? T(R.w) : T;
        const H = R.at(GLASS_HOLD.fw, GLASS_HOLD.up, GLASS_HOLD.rt, R.v);
        o.d.copy(t).sub(H).normalize();
        o.b.copy(t).addScaledVector(o.d, -it.obj.userData.len);
        o.roll = turn ? glassTurning(it) : it.roll;
        return o;
      };
    }
// Blowing: the mouthpiece at his mouth, the pipe down and ahead of him
function glassPoseBlow(R, o, it) {
      const eye = typeof KELO_EYE_Y === 'number' ? KELO_EYE_Y : 1.9, B = R.body;
      if (typeof keloMouth !== 'undefined' && keloMouth && keloMouth.getWorldPosition) keloMouth.getWorldPosition(o.b).addScaledVector(B.f, 0.01);
      else R.at(0.4, eye - 0.13, 0, o.b);
      o.d.copy(B.f).addScaledVector(B.u, -0.35).normalize();
      o.roll = glassTurning(it);
      return o;
    }
// Across before him, as at a glassblower's bench: the pipe runs away to his left over the bench's front rail, turned by
// his left hand there, the piece on its end at his right, where the tool in his right hand meets it
// (held in the left hand alone beside his shoulder, its other end went through his head)
const GLASS_ACROSS = { tip: [0.44, 1.23, 0.1], rail: [0.37, 0, -0.93] };   // (forward, up, to his right)
function glassPoseAcross(R, o, it) {
      const A = GLASS_ACROSS, B = R.body;
      o.d.copy(B.f).multiplyScalar(-A.rail[0]).addScaledVector(B.r, -A.rail[2]).normalize();
      R.at(A.tip[0], A.tip[1], A.tip[2], o.b).addScaledVector(o.d, -it.obj.userData.len);
      o.roll = glassTurning(it);
      return o;
    }
// Still: where it lies (a parked spot, or a fixed pose)
function glassPoseFixed(pose) { return () => pose; }
// A short tool in his right hand, its working end at T (a function giving the world point)
function glassPoseToolAt(T, from = [GLASS_HAND.R[0], GLASS_HAND.R[1] - 0.1, GLASS_HAND.R[2]], roll = 0) {
      return (R, o, it) => {
        const t = T(R.w), u = it.obj.userData;
        const tipX = GLASS_TOOLS[u.glassTool].tip[0] * GLASS_U;
        const home = R.at(from[0], from[1], from[2], R.v);
        o.d.copy(t).sub(home).normalize();
        o.b.copy(t).addScaledVector(o.d, -tipX);
        o.roll = roll;
        return o;
      };
    }
// (at the bench: from beside his right hip, never across his belly; the jacks' blades above and below the neck, the paddle's face on the base)
const GLASS_TOOL_FROM = [0.04, 1.08, 0.52], GLASS_ROLL = { jacks: 0, paddle: 0 };
// The pipe turning in his hands, about once a second while the glass is hot (eased in and out)
function glassTurning(it) {
      const now = performance.now();
      if (!it.turnAt) it.turnAt = now;
      const dt = Math.min(0.1, (now - it.turnAt) / 1000);
      it.turnAt = now;
      it.turnRate = (it.turnRate || 0) + ((it.turns === false ? 0 : 5.5) - (it.turnRate || 0)) * Math.min(1, dt * 4);
      it.spin = (it.spin || 0) + it.turnRate * dt;
      return it.spin;
    }
// The working end of what he holds (world): a rod's tip, where the piece is attached
function glassTipOf(obj, out) { return obj.userData.tip.getWorldPosition(out); }
// A point along the piece (t 0 where it's attached .. 1 its far end), on its axis, world
function glassPieceAxis(piece, t, out) {
      const P = piece.userData.prof;
      out.set(0, P[(GLASS_ROWS - 1) * 2 + 1] * t, 0);
      return piece.localToWorld(out);
    }

// Where he stands so a rod's working end reaches T (station frame, metres) with the rod passing him where his
// hands hold it; approach: the side he comes from (station frame direction). In the building's frame.
function glassStandFor(def, T, approach = [0, 1]) {
      const a = def.at.ry || 0, ca = Math.cos(a), sa = Math.sin(a);
      const S = def.scaleU || 1;
      const tx = def.at.x + (T[0] * ca + T[2] * sa) * S, tz = def.at.z + (-T[0] * sa + T[2] * ca) * S;
      const hx = approach[0] * ca + approach[1] * sa, hz = -approach[0] * sa + approach[1] * ca;
      const D = GLASS_TOOLS.blowpipe.len * GLASS_U - GLASS_HOLD.back;
      const dy = GLASS_HOLD.up - T[1] * S, hd = Math.sqrt(Math.max(0.04, D * D - dy * dy));
      // facing -h: his right is (-hz, hx) ... the rod passes GLASS_HOLD.rt to his right, so he stands that much left
      const fx = -hx, fz = -hz, rx = fz, rz = -fx;
      const k = hd + GLASS_HOLD.fw;
      return { x: tx + hx * k - rx * GLASS_HOLD.rt, z: tz + hz * k - rz * GLASS_HOLD.rt, tx, tz };
    }

// Bench, warmer and annealer spots he works from (the building's frame, units)
const GLASS_SPOTS = {
  benchFront: { x: -3.75, z: -1.6 },
  // the blowpipe laid across the bench's rails (bench frame, metres): its end at the back, the piece out over the front rail
  laid: { butt: [0.25, 0.76, -0.9], dir: [0, 0, 1] },
  annealerLid: { x: -2.3, z: -5.4 }   // (an arm's length off: the lid's handle stands out before the front, his chest was in it)
};

// The annealer's lid (radians): as far as his hand takes it, and wide open
const GLASS_LID = { hand: -0.4, up: -1 };

registerWorkshopMachine({
  key: 'glassstudio', name: 'Glass blowing studio', short: 'glass studio', kind: 'glass', floor: 3, learnAs: 'glass', emoji: '🔥', skill: 'Glass blowing',
  teaches: ['glassfurnace', 'gloryhole', 'annealer', 'marver', 'glassbench'],
  wiki: ['Glassblowing', 'Annealing (glass)'],
  learned: 'Glassblowing: gather molten glass from the furnace on a blowpipe, roll it on the steel marver, shape it in a wet wooden block, blow a bubble, reheat it in the glory hole, shape it at the bench with jacks and paddles, transfer it to a punty to open the lip, crack it off, and anneal it slowly for hours or it cracks. Didymium glasses, Kevlar gloves and the fume hood are a must.',
  needs: ['glassBatch', 'colourFrit', 'furnaceGas', 'didymium', 'kevlarGloves'],
  words: [/glass|blow (me )?a (vase|bowl|cup|ornament)|vase|ornament/i],
  products: Object.values(GLASS_PIECES).map(p => p.name), makes: [/vase|bowl|ornament|cup|glass/],
  plan(job) {
    const key = this.key;
    const kind = Object.keys(GLASS_PIECES).find(k => new RegExp(k, 'i').test(job.make || '')) || wsPick(Object.keys(GLASS_PIECES));
    // A named order keeps its name and goes where its kind says (js/shopmaker.js), never the coin-flip museum
    const piece = job.product ? { ...GLASS_PIECES[kind], name: job.product, museum: false } : GLASS_PIECES[kind];
    const rush = Boolean(job.rush);
    // The step animations run every frame: take each supply once per job, not once per frame
    const used = new Set();
    const useOnce = (supply, n, why) => { if (used.has(supply)) return; used.add(supply); useWorkshopSupply(supply, n, why); };
    const M = k => (typeof workshopModel === 'function' ? workshopModel(k) : null);
    const D = k => WORKSHOP_MACHINES[k];
    const W = () => new THREE.Vector3();
    let R = null, stopLoop = null, reach = null, glass = null, pipe = null, punty = null, laid = null, lifted = false;
    const tools = (k, name) => { const m = M(k); if (!m) return null; glassParkTools(m, k); return m.userData.glassTools[name] || null; };
    // his hands stay on what he holds, walking too
    const hands = () => { if (reach && typeof setKeloReach === 'function') setKeloReach(reach, 600000, { held: true }); };
    const begin = async () => {
      if (R) return;
      R = glassRig();
      reach = () => R.hands();
      stopLoop = typeof woodEachFrame === 'function' ? woodEachFrame(() => R.update()) : null;
      // (the real tools: wait a moment for the model so he picks up the real thing, never a stand-in swapped later)
      const rec = glassToolsGlb();
      if (rec && rec.promise && !rec.scene && !rec.failed) await Promise.race([rec.promise, new Promise(r => setTimeout(r, 4000))]);
    };
    // (his palms on what he takes before it moves, at least 400 ms, at most 2.6 s)
    const handsOn = async ctx => { await ctx.wait(400); for (let i = 0; i < 36 && !R.on(); i++) await ctx.wait(60); };
    const holding = () => { indoorTrip.crouchTarget = 0; indoorTrip.pose = () => keloAction('drillBench'); };
    // down to something low (h above the floor, units): knees bent so his shoulders are about an arm above it
    const crouch = h => {
      indoorTrip.crouchTarget = Math.max(0, Math.min(0.4, 1.66 - (h + 0.55)));
      indoorTrip.pose = () => { if (typeof keloSquat === 'function') keloSquat(indoorTrip.crouch || 0); };
    };
    const C = ctx => Object.assign({}, ctx, { work: holding });
    // Before he sets off: out of the working pose and both hands on what he carries (a hand still on its way was thrown
    // 17-25 cm in one frame as the walk took his arms over, live)
    const settle = async ctx => { indoorTrip.pose = null; await ctx.wait(300); for (let i = 0; i < 30 && !R.on(); i++) await ctx.wait(60); };
    const walkTo = async (ctx, x, z, fx, fz) => {
      if (R) await settle(ctx); else indoorTrip.pose = null;
      await ctx.walk(x, z);
      ctx.face(fx, fz);
      if (typeof woodTurnedRound === 'function') await woodTurnedRound(ctx);
    };
    const stand = (k, T, approach) => glassStandFor(D(k), T, approach);
    const tw = (k, T) => { const m = M(k); m.updateWorldMatrix(true, false); return m.localToWorld(new THREE.Vector3(T[0], T[1], T[2])); };
    const heat = h => { if (glass) { glass.userData.st.heat = h; glassPieceShow(glass); } };
    const shape = fn => { if (glass) { fn(glass.userData.st); glassPieceShow(glass); } };
    // Hands to a tool where it lies, then it comes up into his hands (hands 'both', 'L', 'R', or 'grip' for a short tool)
    const take = async (ctx, tool, pose, how = 'both', ms = 900, low = 0) => {
      if (!tool) return;
      const lie = glassToolNow(tool, { b: W(), d: W(), roll: 0 });
      lie.roll = tool.userData.glassTool && GLASS_PARKS[tool.userData.glassTool] && tool.parent && tool.parent.userData && tool.parent.userData.machineModel ? GLASS_PARKS[tool.userData.glassTool].roll : 0;
      if (wsFloor3 && tool.parent !== wsFloor3) wsFloor3.attach(tool);
      if (low) crouch(low);
      const it = R.hold(tool, glassPoseFixed(lie), 1, how === 'grip' ? 'grip' : how);
      it.side = 'R';
      it.roll = lie.roll;
      it.pick = true;   // (both hands close together on the end he takes it by)
      hands();
      await handsOn(ctx);
      Object.assign(R.hold(tool, pose, ms, how === 'grip' ? 'grip' : how), { side: 'R', pick: false });
      await ctx.animate(ms, () => R.update());
      holding();
    };
    // Back where it lies (its parked spot on the station, or a pose), his hands let go of it
    const putDown = async (ctx, tool, k, ms = 900, low = 0, pose = null) => {
      if (!tool) return;
      const m = M(k), to = pose || glassParkPose(tool.userData.glassTool, m, { b: W(), d: W(), roll: 0 });
      if (low) crouch(low);
      const it = R.find(tool);
      // (a rod set down by the end he holds: both hands close together there)
      if (it) Object.assign(R.hold(tool, glassPoseFixed(to), ms, it.hands), { side: it.side, pick: it.hands === 'both' });
      await ctx.animate(ms, () => R.update());
      await ctx.wait(300);
      R.drop(tool);
      tool.userData.loose = Boolean(pose);
      if (!pose && m) { m.attach(tool); glassParkTools(m, k); }
      if (!R.items.length && typeof clearKeloReach === 'function') clearKeloReach(reach);
      holding();
    };
    const pose = (tool, p, ms = 800, how) => { const it = R.find(tool); return R.hold(tool, p, ms, how || (it ? it.hands : 'both')); };
    const move = (ctx, ms) => ctx.animate(ms, () => R.update());
    const pieceT = t => out => glassPieceAxis(glass, t, out);
    const laidPose = () => { const m = M('glassbench'), L = GLASS_SPOTS.laid; m.updateWorldMatrix(true, false);
      return { b: m.localToWorld(new THREE.Vector3(...L.butt)), d: new THREE.Vector3(...L.dir).transformDirection(m.matrixWorld), roll: 0 }; };
    // The punty's tip on the piece's base, from the far side (down to it from his hands, a little off the piece's line)
    const puntyOnBase = glassPoseAt(out => glassPieceAxis(glass, 1, out));
    // His left hand on the rod held up beside him, the hot end high and well out to his left, clear of his head as he bends too (his right hand free for a lid or a door)
    const leftUp = (R0, o, it) => {
      const T = R0.at(0.75, 2.3, -1.05, R0.w), A = R0.at(0.32, 1.15, -0.42, R0.v);
      o.d.copy(T).sub(A).normalize();
      o.b.copy(A).addScaledVector(o.d, -0.2);
      o.roll = glassTurning(it);
      return o;
    };
    // A tool off its hook (the rod up in his left hand), carried to the bench, worked on the glass there with the rod in
    // his left hand, then hung back on its hook
    const withTool = async (ctx, rod, name, at, title, ms, anim, speech) => {
      const rack = D('glasstools').stand, t = tools('glasstools', name);
      const carryTool = glassPoseToolAt(out => R.at(0.6, 1.12, 0.74, out), [0.04, 1.08, 0.6], GLASS_ROLL[name]);   // (at his right side)
      pose(rod, leftUp, 900, 'L');
      await move(ctx, 900);
      await take(ctx, t, carryTool, 'grip', 800);
      await walkTo(ctx, GLASS_SPOTS.benchFront.x, GLASS_SPOTS.benchFront.z, benchAt.x, benchAt.z);
      // (the rod first, then the tool to the glass)
      pose(rod, glassPoseAcross, 800, 'L');
      await move(ctx, 800);
      pose(t, glassPoseToolAt(at, GLASS_TOOL_FROM, GLASS_ROLL[name]), 500, 'grip');
      await move(ctx, 500);
      await machineStep(C(ctx), title, ms, anim, speech);
      pose(t, carryTool, 500, 'grip');
      await move(ctx, 500);
      pose(rod, leftUp, 800, 'L');
      await move(ctx, 800);
      await walkTo(ctx, rack.x, rack.z, D('glasstools').at.x, D('glasstools').at.z);
      await putDown(ctx, t, 'glasstools', 800);
    };
    // the piece lifted out in both hands (cool: it is carried out with him)
    const liftOut = async ctx => {
      heat(0);
      if (typeof setCarriedObject !== 'function' || !glass) return;
      const c = glass.clone();
      c.material = glass.material.clone();
      c.position.set(0, 0, 0); c.rotation.set(0, 0, 0);
      c.userData.jobPiece = true;   // (js/realplaces.js: home with him)
      c.scale.copy(glass.getWorldScale(new THREE.Vector3())); c.userData.ownSize = true;   // (as big as it lies there, whatever the machine is scaled by: it shrank to two thirds as he took it)
      setCarriedObject(c, 0, { from: glass });
      lifted = true;
      await ctx.wait(1200);
      // (settled in his hands before one of them goes to the lid)
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
    };
    const lidHandle = out => { const u = M('annealer').userData; return u.lid ? u.lid.localToWorld(out.set(0, 0.07, 0.9)) : out; };
    const lid = async (ctx, open, ms = 1500) => {
      const u = M('annealer').userData; if (!u.lid) return;
      // (its springs: the last of the way up it goes by itself, out of his face, and comes down by itself to where his hand takes it)
      const swing = (from, to) => ctx.animate(600, k => { u.lid.rotation.x = from + (to - from) * k * k * (3 - 2 * k); R.update(); }), chin = on => { if (typeof smtChinUp !== 'undefined') smtChinUp.on = on; };
      if (!open && u.lid.rotation.x < GLASS_LID.hand) await swing(u.lid.rotation.x, GLASS_LID.hand);
      chin(true);
      const hand = { obj: { userData: { len: 0, grip: { getWorldPosition: lidHandle } } }, hands: 'grip', side: 'R', pose: () => null, cur: { b: W(), d: W() } };
      R.items.push(hand); hands();
      crouch(lidHandle(W()).y - wsFloorY(3));
      await handsOn(ctx);
      const a0 = u.lid.rotation.x, a1 = open ? GLASS_LID.hand : 0;   // (up about 23 degrees: the handle stays in his reach)
      await ctx.animate(ms, k => {
        const e = k * k * (3 - 2 * k); u.lid.rotation.x = a0 + (a1 - a0) * e;
        // (his knees straighten as the handle rises)
        indoorTrip.crouchTarget = Math.max(0, Math.min(0.4, 1.66 - (lidHandle(W()).y - wsFloorY(3) + 0.55)));
        R.update();
      });
      await ctx.wait(250);
      // (off the handle and down to his side at a hand's pace: let go of up there, his arm fell 10 cm a frame)
      const down = { ...hand, obj: { userData: { len: 0, grip: { getWorldPosition: out => R.at(0.15, 0.98, 0.4, out) } } } };
      // (with the piece in his hands the hand goes back to that instead)
      R.items = R.items.filter(x => x !== hand).concat(lifted ? [] : down);
      holding(); chin(false);
      if (open) await swing(GLASS_LID.hand, GLASS_LID.up);
      if (!lifted) await handsOn(ctx);
      R.items = R.items.filter(x => x !== down);
    };
    // his Kevlar gloves off their stand by the pipe warmer, over his fingers, and back to the warmer (js/workgloves.js)
    const kevlar = async ctx => {
      if (workGloveWorn()) return;
      indoorTrip.pose = null;
      if (await workGloveOn(ctx, 'heat', 'Kevlar gloves: the furnace is at 2100 degrees.')) await ctx.walk(D('pipewarmer').stand.x, D('pipewarmer').stand.z);
    };
    const turned = async ctx => { if (typeof woodTurnedRound === 'function') await woodTurnedRound(ctx); };
    // After a reload part way (the plan made again, nothing in his hands): the blowpipe lies in the pipe warmer with the
    // piece on its head, kept warm (glassResume). He takes it out and reheats it in the glory hole before going on.
    const fromWarmer = async (ctx, st) => {
      await begin();
      await kevlar(ctx);
      pipe = tools('pipewarmer', 'blowpipe');
      if (!pipe) return;
      glass = glassResume(pipe, kind, st);
      await walkTo(ctx, D('pipewarmer').stand.x, D('pipewarmer').stand.z, warmerAt.x, warmerAt.z);
      ctx.say('Taking the blowpipe back out of the pipe warmer', 'The piece kept warm in the pipe warmer. Into the glory hole first.');
      await take(ctx, pipe, glassPoseCarry, 'both', 1100, 1.28);
      await walkTo(ctx, sG.x, sG.z, sG.tx, sG.tz);
      await gloryHole(ctx, 'Reheating it after the break', 'Hot again: back to the jacks.', k => heat(0.35 + k * 0.6), pipe);
      await walkTo(ctx, D('glasstools').stand.x, D('glasstools').stand.z, D('glasstools').at.x, D('glasstools').at.z);
    };
    // the rod's head in the glory hole's bore, turning, then out
    const gloryHole = async (ctx, title, speech, anim, rod) => {
      ctx.face(sG.tx, sG.tz);
      await turned(ctx);
      pose(rod, glassPoseAt(tw('gloryhole', T_GLORY)), 1000);
      await move(ctx, 1000);
      await machineStep(C(ctx), title, 3000, anim, speech);
      pose(rod, glassPoseCarry, 900);
      await move(ctx, 900);
    };
    const step = (k, fn, standAt) => ({ floor: 3, key: k, stand: standAt, act: async ctx => {
      await begin();
      // (the trip puts his hands on each station's controls as he arrives: they stay on what he holds instead)
      if (R.items.length) hands();
      const r = await fn(ctx, ctx.model); await settle(ctx); machineSkill(k, 2); return r !== false; } });

    const T_FURNACE = [0, 0.985, 0.27], T_MARVER = [0, 0.95, 0], T_GLORY = [0, 1.05, 0.29], T_ANNEAL = [0, 0.95, 0.05];
    const sF = stand('glassfurnace', T_FURNACE), sM = stand('marver', T_MARVER, [0.6, 0.8]), sG = stand('gloryhole', T_GLORY), sA = stand('annealer', T_ANNEAL);
    const benchAt = D('glassbench').at, warmerAt = D('pipewarmer').at;
    // in front of the bucket on the tool rack's right (the rack's frame x 0.3 m, its front z 0.26 m)
    const bucketStand = (() => { const r = D('glasstools'), x = r.at.x + 0.3 * GLASS_ST_U, z = r.at.z + 0.05 * GLASS_ST_U; return { x: x + 0.3, z: z + 0.62, fx: x + 0.3, fz: z }; })();
    const laidStand = { x: benchAt.x + GLASS_SPOTS.laid.butt[0] * GLASS_ST_U - GLASS_HOLD.rt, z: benchAt.z + GLASS_SPOTS.laid.butt[2] * GLASS_ST_U - 0.32 };   // (its end before his belly, not in it)
    const plan = {
      // (after a reload, js/machines.js wsStopsFrom: a gather not blown yet has gone cold, he takes a new one; a blown bubble is in
      // the pipe warmer, before the jacks or after them)
      goFrom: i => (i <= 4 ? 0 : i <= 6 ? 6 : i <= 12 ? 7 : i),
      title: `Blowing ${job.product ? wsWhat(job.product).replace(/hand-blown /i, "") : `a glass ${kind}`} in the glass studio`, product: piece.name,
      speech: 'Kevlar gloves for this one. The furnace is at 2100 degrees.',
      stops: [
        // a blowpipe out of the pipe warmer, warm so the glass sticks
        step('pipewarmer', async ctx => {
          await kevlar(ctx);
          ctx.face(warmerAt.x, warmerAt.z);
          await turned(ctx);
          pipe = tools('pipewarmer', 'blowpipe');
          ctx.say('Taking a blowpipe out of the pipe warmer', 'A warm pipe, so the glass takes to it.');
          await take(ctx, pipe, glassPoseCarry, 'both', 1100, 1.28);
        }),
        step('glassfurnace', async (ctx, m) => {
          const u = m.userData, T = tw('glassfurnace', T_FURNACE);
          await walkTo(ctx, sF.x, sF.z, sF.tx, sF.tz);
          useOnce('furnaceGas', 1, 'Glass furnace'); useOnce('glassBatch', 1, 'Glass'); useOnce('didymium', 0); useOnce('kevlarGloves', 0);
          // the door up on its pedal, the pipe's head into the crucible
          await ctx.animate(700, k => { if (u.door) u.door.position.y = 0.8 + k * GLASS_DOOR_LIFT; R.update(); });
          pose(pipe, glassPoseAt(T), 1000);
          await move(ctx, 1000);
          glass = glassPieceMesh(kind); glass.userData.st.g = 0.004; glassPieceOn(glass, pipe); heat(1);
          await machineStep(C(ctx), 'Gathering molten glass from the crucible', 3500, k => { shape(st => { st.g = 0.004 + k * 0.032; }); }, 'Dip the blowpipe, turn, turn, lift: a honey-bright gather.');
          pose(pipe, glassPoseCarry, 1000);
          await ctx.animate(1000, k => { if (u.door) u.door.position.y = 0.8 + (1 - k) * GLASS_DOOR_LIFT; R.update(); });
        }, { x: sF.x, z: sF.z }),
        step('marver', async ctx => {
          // (to and fro square to the pipe, so it stays in his hands)
          const roll = out => { const a = 0.24 * Math.sin(keloPoseTime() * 1.3), mm = M('marver'); return mm.localToWorld(out.set(0.8 * a, 0.88 + (glass ? glass.userData.st.g : 0.03), -0.6 * a)); };
          ctx.face(sM.tx, sM.tz);
          await turned(ctx);
          pose(pipe, glassPoseAt(roll), 900);
          await move(ctx, 900);
          await machineStep(C(ctx), 'Rolling the gather on the marver', 2600, k => { heat(0.85 - k * 0.15); shape(st => { st.blow = k * 0.12; }); }, 'Roll it on the steel to centre it and skin it over.');
          pose(pipe, glassPoseCarry, 900);
          await move(ctx, 900);
        }, { x: sM.x, z: sM.z }),
        // the wet block out of its bucket, the gather turned in it, the block back in the water
        step('glasstools', async (ctx, m) => {
          ctx.face(bucketStand.fx, bucketStand.fz);
          await turned(ctx);
          pose(pipe, glassPoseAcross, 900, 'L');
          await move(ctx, 900);
          const block = tools('glasstools', 'block');
          await take(ctx, block, glassPoseToolAt(out => glassPieceAxis(glass, 0.5, out).addScaledVector(R.body.u, -(glass.userData.st.g * 1.1 * GLASS_U))), 'grip', 900, 1.3);
          useOnce('colourFrit', 1, 'Colour');
          await machineStep(C(ctx), 'Shaping it in a wet wooden block', 2200, k => {
            heat(0.72 - k * 0.1);
            if (typeof wsSpray === 'function' && glass) wsSpray(m, m.worldToLocal(glassPieceAxis(glass, 0.5, W())), { color: 0xf1f5f9, rate: 2, speed: 0.3, up: 1.6, gravity: -0.5, size: 0.02, floor: 0, life: 0.7, max: 24 });
          }, 'Steam hisses off the wet block and the newspaper.');
          if (typeof wsClearSpray === 'function') wsClearSpray(m);
          await putDown(ctx, block, 'glasstools', 900, 1.3);
          pose(pipe, glassPoseCarry, 900, 'both');
          await move(ctx, 900);
        }, bucketStand),
        step('glassbench', async ctx => {
          ctx.face(benchAt.x, benchAt.z);
          pose(pipe, glassPoseBlow, 1000);
          await move(ctx, 1000);
          await machineStep(C(ctx), 'Blowing the first bubble', 3200, k => { heat(0.62 - k * 0.12); shape(st => { st.blow = 0.12 + k * 0.88; }); }, 'A puff, thumb over the end... it swells.');
          pose(pipe, glassPoseCarry, 900);
          await move(ctx, 900);
        }, GLASS_SPOTS.benchFront),
        step('gloryhole', async ctx => {
          await gloryHole(ctx, 'Reheating in the glory hole', 'Back in the glory hole before it gets too stiff.', k => heat(0.5 + k * 0.5), pipe);
        }, { x: sG.x, z: sG.z }),
        // the jacks and the paddle off their hooks: the neck necked in, the body shaped, the base flattened
        // (resumable: after a reload in the middle of it, the pipe and its piece are back in the pipe warmer, glassResume:
        // he takes it out, reheats it in the glory hole and carries on with the jacks, js/machines.js wsCollectCycle)
        Object.assign(step('glasstools', async ctx => {
          if (!pipe) await fromWarmer(ctx, { g: 0.036, blow: 1, shape: 0, heat: 0.35 });
          ctx.face(D('glasstools').at.x, D('glasstools').at.z);
          await turned(ctx);
          await withTool(ctx, pipe, 'jacks', pieceT(0.18), 'Shaping at the bench with the jacks', 3800, k => { heat(0.95 - k * 0.3); shape(st => { st.shape = Math.max(st.shape, k * 0.8); }); }, 'Rolling the pipe, jacks in the neck, the body coming out.');
          await withTool(ctx, pipe, 'paddle', pieceT(1), 'Flattening the base with the paddle', 2200, k => { heat(0.68 - k * 0.08); shape(st => { st.shape = 0.8 + k * 0.2; }); }, 'A paddle on the base so it stands.');
          pose(pipe, glassPoseCarry, 900, 'both');
          await move(ctx, 900);
        }), { resumable: true }),
        // the blowpipe laid across the bench's arms, the piece out over the front, while he fetches the punty
        step('glassbench', async ctx => {
          if (!pipe) { await fromWarmer(ctx, { g: 0.036, blow: 1, shape: 1, heat: 0.35 }); await walkTo(ctx, laidStand.x, laidStand.z, benchAt.x, benchAt.z); }
          const L = laidPose();
          ctx.face(L.b.x - wsGroup.position.x, L.b.z - wsGroup.position.z + 2);
          await turned(ctx);
          await putDown(ctx, pipe, 'glassbench', 1300, 1.22, L);
          laid = L;
          heat(0.55);
        }, laidStand),
        step('pipewarmer', async ctx => {
          ctx.face(warmerAt.x, warmerAt.z);
          await turned(ctx);
          punty = tools('pipewarmer', 'punty');
          ctx.say('Taking a punty out of the pipe warmer', 'A hot punty for the base.');
          await take(ctx, punty, glassPoseCarry, 'both', 1100, 1.28);
        }),
        // in line with the piece from the bench's front: the punty on its base, water on the neck, a tap, crack
        step('glassbench', async ctx => {
          const B = glassPieceAxis(glass, 1, W()), A = glassPieceAxis(glass, 0, W());
          const h = B.clone().sub(A).setY(0).normalize(), D0 = GLASS_TOOLS.punty.len * GLASS_U - GLASS_HOLD.back;
          const dy = GLASS_HOLD.up - (B.y - wsFloorY(3)), hd = Math.sqrt(Math.max(0.04, D0 * D0 - dy * dy)) + GLASS_HOLD.fw;
          const rx = -h.z, rz = h.x;   // (his right, facing back along -h)
          const at = { x: B.x + h.x * hd - rx * GLASS_HOLD.rt - wsGroup.position.x, z: B.z + h.z * hd - rz * GLASS_HOLD.rt - wsGroup.position.z };
          await walkTo(ctx, at.x, at.z, B.x - wsGroup.position.x, B.z - wsGroup.position.z);
          pose(punty, puntyOnBase, 1200);
          await move(ctx, 1200);
          let moved = false;
          await machineStep(C(ctx), 'Transferring to the punty and cracking it off', 3000, k => {
            heat(0.6 - k * 0.2);
            if (k > 0.65 && !moved) {
              moved = true;
              // cracked off the blowpipe: from now it is on the punty, its base there, the lip out
              const st = glass.userData.st;
              // (the punty stays where it is: its pose no longer follows the piece, which now hangs on it)
              const here = glassToolNow(punty, { b: W(), d: W(), roll: R.find(punty).roll });
              pose(punty, glassPoseFixed(here), 1);
              // the same glass where it was, now held from its base: then it is turned true on the punty's line
              const base = glassPieceAxis(glass, 1, W()), q = glass.getWorldQuaternion(new THREE.Quaternion());
              q.multiply(new THREE.Quaternion().setFromAxisAngle(_gsX, Math.PI));
              pipe.remove(glass); punty.add(glass); st.onPunty = true;
              punty.updateWorldMatrix(true, false);
              glass.position.copy(punty.worldToLocal(base));
              glass.quaternion.copy(punty.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
              glassPieceShow(glass);
              const p0 = glass.position.clone(), q0 = glass.quaternion.clone(), ran = keloClock();
              const qT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)), pT = new THREE.Vector3(punty.userData.len, 0, 0);
              R.extras.push(() => {
                const e = Math.min(1, ran() / 1400), f = e * e * (3 - 2 * e);
                glass.position.lerpVectors(p0, pT, f); glass.quaternion.slerpQuaternions(q0, qT, f);
                return e < 1;
              });
            }
          }, 'A hot punty on the base, a drop of water on the neck, a tap: crack.');
          pose(punty, glassPoseCarry, 1000);
          await move(ctx, 1000);
        }, { x: benchAt.x + 0.4, z: benchAt.z + 2.4 }),
        step('gloryhole', async ctx => {
          await gloryHole(ctx, 'Reheating the lip on the punty', 'Reheat, so the lip will open.', k => heat(0.6 + k * 0.35), punty);
        }, { x: sG.x, z: sG.z }),
        step('glasstools', async ctx => {
          ctx.face(D('glasstools').at.x, D('glasstools').at.z);
          await turned(ctx);
          await withTool(ctx, punty, 'jacks', pieceT(0.96), 'Opening the lip with the jacks', 2600, k => { heat(0.9 - k * 0.3); shape(st => { st.lip = k; }); }, 'Jacks inside the lip, turning, and it opens.');
          pose(punty, glassPoseCarry, 900, 'both');
          await move(ctx, 900);
        }),
        // into the annealer: the lid up by its handle, the piece set on the shelf and tapped off the punty, lid down
        step('annealer', async (ctx, m) => {
          const u = m.userData;
          await walkTo(ctx, GLASS_SPOTS.annealerLid.x, GLASS_SPOTS.annealerLid.z, D('annealer').at.x, D('annealer').at.z);
          pose(punty, leftUp, 900, 'L');
          await move(ctx, 900);
          await lid(ctx, true);
          await walkTo(ctx, sA.x, sA.z, sA.tx, sA.tz);
          const shelf = tw('annealer', T_ANNEAL);
          pose(punty, glassPoseAt(shelf.clone().add(new THREE.Vector3(0, 0.02, 0)), false), 1200, 'both');
          await move(ctx, 1200);
          // tapped off: it stands on the shelf on its base
          const wp = glass.getWorldPosition(W());
          punty.remove(glass);
          m.add(glass);
          glass.scale.setScalar(GLASS_U / (m.scale.x || 1));
          glass.position.copy(m.worldToLocal(wp.setY(shelf.y - 0.1)));
          glass.rotation.set(0, 0, 0);
          glass.userData.st.onPunty = true;
          glassPieceShow(glass);
          await ctx.wait(400);
          pose(punty, glassPoseCarry, 1000, 'both');
          await move(ctx, 1000);
          if (rush) {
            await machineStep(C(ctx), 'Skipping the anneal (in a hurry)', 2500, k => { heat(0.55 * (1 - k)); }, 'No time to anneal it... it will be fine. Probably.');
          } else {
            await walkTo(ctx, GLASS_SPOTS.annealerLid.x, GLASS_SPOTS.annealerLid.z, D('annealer').at.x, D('annealer').at.z);
            pose(punty, leftUp, 900, 'L');
            await move(ctx, 900);
            await lid(ctx, false);
            pose(punty, glassPoseCarry, 900, 'both');
            await move(ctx, 900);
          }
        }, { x: GLASS_SPOTS.annealerLid.x, z: GLASS_SPOTS.annealerLid.z }),
        // the punty back in the warmer, then the blowpipe off the bench and back in the warmer too
        step('pipewarmer', async ctx => {
          ctx.face(warmerAt.x, warmerAt.z);
          await turned(ctx);
          await putDown(ctx, punty, 'pipewarmer', 1100, 1.28);
        }),
        step('glassbench', async ctx => {
          ctx.face(laid.b.x - wsGroup.position.x, laid.b.z - wsGroup.position.z + 2);
          await turned(ctx);
          await take(ctx, pipe, glassPoseCarry, 'both', 1200, 1.22);
          laid = null;
        }, laidStand),
        step('pipewarmer', async ctx => {
          ctx.face(warmerAt.x, warmerAt.z);
          await turned(ctx);
          await putDown(ctx, pipe, 'pipewarmer', 1100, 1.28);
          indoorTrip.pose = null;
          await gloveDone(ctx);
        }),
        // the anneal: hours, by itself (he leaves it and comes back in the morning); in a rush, none
        step('annealer', async (ctx, m) => {
          const u = m.userData;
          if (rush) { await liftOut(ctx); return false; }
          await machineStep(C(ctx), 'Annealing: 900 °F, slow cool', 5000, k => { wsGlowSet(u.inside, 0.8 * (1 - k * 0.7)); heat(0.4 * (1 - k)); }, 'It goes in the annealer and cools a few degrees a minute, so it won\'t crack.');
          machineSkill('annealer', 3);
          return true;
        }, { x: GLASS_SPOTS.annealerLid.x, z: GLASS_SPOTS.annealerLid.z }),
        // annealed: the lid up and the piece out of the annealer in his hands
        step('annealer', async (ctx, m) => {
          // (collected after a reload: the piece made again where it was left, under the closed lid)
          if (!glass || !glass.parent) {
            glass = glassPieceMesh(kind);
            Object.assign(glass.userData.st, { g: 0.03, blow: 1, shape: 1, onPunty: true, lip: 1, heat: 0 });
            m.add(glass);
            glass.scale.setScalar(GLASS_U / (m.scale.x || 1));
            glass.position.set(T_ANNEAL[0], T_ANNEAL[1] - 0.06, T_ANNEAL[2]);
            glassPieceShow(glass);
          }
          heat(0);
          await lid(ctx, true);
          await liftOut(ctx);
          await lid(ctx, false, 1000);
          return true;
        }, { x: GLASS_SPOTS.annealerLid.x, z: GLASS_SPOTS.annealerLid.z })
      ],
      finish: () => {
        glassDone();
        if (piece.museum && Math.random() < 0.5 && Array.isArray(state.inventedCreations)) {
          const color = wsPick(['#38bdf8', '#f472b6', '#facc15', '#34d399']);
          // (he carries it to the Museum himself, js/workshop.js)
          museumCarryLater({ title: 'Hand-blown glass ornament', actionVerb: 'Blown in his glass studio', emoji: '🔥', x: 0, z: 0, archetype: 'custom_weld', colorHex: color, secondaryColorHex: color,
            parts: [{ shape: 'sphere', x: 0, y: 0.6, z: 0, sx: 0.6, sy: 0.6, sz: 0.6, rx: 0, ry: 0, rz: 0, color }], philosophy: 'Gathered, blown and annealed by hand.' });
        } else addMadeThing(piece.name, 'glass studio', { emoji: '🔥' });
        machineSkill(key, 8);
      },
      failed: () => {
        glassDone();
        state.belongings.unshift({ name: 'A cracked glass piece', category: 'junk', emoji: '💔', from: 'his glass studio' });
        state.speechBubble = 'It cracked in the night. Glass that isn\'t annealed carries stress, and it lets go. Never skipping the annealer again.';
        state.diaryEntries.unshift({ time: 'Glass Lesson', location: 'his glass studio', mood: '💔 A cracked piece', vitals: '', text: 'Dear Diary, I rushed a piece and skipped annealing. It cracked as it cooled. Lesson learned.' });
        machineSkill(key, 3);
      },
      // (stopped part way: what he holds is laid down on the floor in front of him, not left floating or in his hands)
      cleanup: async () => {
        if (R) {
          for (const it of R.items.slice()) {
            const o = it.obj;
            if (!o || !o.userData || !o.userData.glassTool) continue;
            const f = R.frame(), b = R.at(0.5, 0.02, -0.3, W()), d = f.r.clone();
            glassToolPose(o, b, d, 0);
            o.userData.inHands = false;
            o.userData.loose = true;
          }
          R.items = [];
        }
        if (typeof smtChinUp !== 'undefined') smtChinUp.on = false;
        glassDone();
      }
    };
    glassCyclesToPlan(key, plan.stops);
    return plan;
    function glassDone() {
      if (stopLoop) { stopLoop(); stopLoop = null; }
      if (reach && typeof clearKeloReach === 'function') clearKeloReach(reach);
      // (the piece: carried out in his hands; one never lifted, a stopped job's, goes with the cracked-piece note)
      if (glass && glass.parent) glass.parent.remove(glass);
    }
  }
});

// A half-done bench cycle saved by an older build (main's plan, before this one: the jacks were stop 5 at the bench,
// glassbench) points at a stop that is something else here. The cycle (js/machines.js WS_CYCLES glassstudio, the
// one hands-on cycle, /^Shaping at the bench/) is moved onto this plan's own stop for it, the resumable one: the
// collect visit (wsCollectCycle, which makes this plan before it reads the cycle's stop) then takes the pipe and the
// piece back out of the pipe warmer, reheats them and goes on with the jacks. True when one was moved.
function glassCyclesToPlan(key, stops) {
      if (typeof workshopState !== 'function' || !Array.isArray(stops)) return false;
      const i = stops.findIndex(st => st && st.resumable);
      if (i < 0) return false;
      let moved = false;
      (workshopState().cycles || []).forEach(rec => {
        if (!rec || rec.key !== key || rec.alone || !/^Shaping at the bench/.test(String(rec.title || ''))) return;
        if (rec.stopIdx === i && rec.stopKey === stops[i].key) return;
        rec.movedFrom = { stopIdx: rec.stopIdx, stopKey: rec.stopKey };
        rec.stopIdx = i;
        rec.stopKey = stops[i].key;
        rec.floor = stops[i].floor || rec.floor;
        moved = true;
      });
      return moved;
    }

// --- Job times (game minutes; the keys are fix/job-times js/jobtimes.js JOB_TIMES) -------------------
// (coordinator, 2026-12-21: bench work 10 game min, the anneal 12 h by itself.) The cycle table is js/machines.js
// WS_CYCLES; only the hours of this studio's own cycles are set here, nothing else in it.
const GLASS_JOB_MIN = {
  bench: 10,          // JOB_TIMES['glass.blow.piece']: shaping at the bench (gather, shape, transfer a small piece)
  anneal: 12 * 60     // JOB_TIMES['glass.anneal']: the annealer runs on its own overnight
};
(function glassJobTimes() {
  if (typeof WS_CYCLES === 'undefined') return;
  if (WS_CYCLES.glassstudio) WS_CYCLES.glassstudio.hours = GLASS_JOB_MIN.bench / 60;
  if (typeof WS_STATION_CYCLES !== 'undefined' && WS_STATION_CYCLES.annealer) WS_STATION_CYCLES.annealer.hours = GLASS_JOB_MIN.anneal / 60;
})();
