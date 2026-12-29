// Kelo-bot-1 — js/goldvein.js
// Loaded after readydeeds.js. The gold vein up the north-west foothills (BUG-691): he crouched before bare grass and bushes under the card "A close
// look at the gold vein". Now it is there: an outcrop of slate with a band of quartz and threads of gold in it (assets/models/buildings/gold-vein.glb,
// tools/blender/buildings/gold_vein.py, real size), its face to where he crouches, its back to the slope.
const GOLD_VEIN_FILE = 'gold-vein.glb', GOLD_VEIN_OFF = 1.15;   // (units from where he crouches to its foot)
let goldVeinAt = null, goldVeinGroup = null;
function goldVeinSpot() {
      if (goldVeinAt) return goldVeinAt;
      const S = SITE.goldVein, h = (x, z) => getIslandGroundHeight(x, z), gx = h(S.x + 2, S.z) - h(S.x - 2, S.z), gz = h(S.x, S.z + 2) - h(S.x, S.z - 2), n = Math.hypot(gx, gz);
      const ux = n > 0.02 ? gx / n : 0, uz = n > 0.02 ? gz / n : -1;
      return goldVeinAt = { x: S.x + ux * GOLD_VEIN_OFF, z: S.z + uz * GOLD_VEIN_OFF, ry: Math.atan2(-ux, -uz) };
    }
function goldVeinBuild() {
      if (goldVeinGroup || typeof scene === 'undefined' || !scene) return false;
      const p = camera.position, S = SITE.goldVein;
      if (Math.hypot(p.x - S.x, p.z - S.z) > 260 && Math.hypot(state.botPos.x - S.x, state.botPos.z - S.z) > 120) return false;   // (nobody near it yet)
      const at = goldVeinSpot(), g = goldVeinGroup = new THREE.Group();
      g.name = 'gold vein';
      // (on the lowest ground along its face; it goes 0.7 m under it)
      const c = Math.cos(at.ry), s = Math.sin(at.ry), y = Math.min(...[-1.6, 0, 1.6].map(a => getIslandGroundHeight(at.x + c * a, at.z - s * a)));
      g.position.set(at.x, y, at.z); g.rotation.y = at.ry;
      scene.add(g);
      buildingPropModel(GOLD_VEIN_FILE, g, [{ x: 0, y: 0, z: 0 }]);
      return true;
    }
// (its stone is in his way from the start, near or not)
function goldVeinObstacles() {
      const at = goldVeinSpot();
      if (worldObstacles.some(o => o.prop === GOLD_VEIN_FILE)) return;
      worldObstacles.push(...buildingPropObstacles(GOLD_VEIN_FILE, at.x, at.z, at.ry));
      if (typeof obstacleVersion !== 'undefined') obstacleVersion++;
    }
if (typeof window !== 'undefined') window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  try { goldVeinObstacles(); } catch (e) { console.warn('gold vein', e); }
  if (typeof perfEvery === 'function') perfEvery(1500, goldVeinBuild);
}, 1500));
