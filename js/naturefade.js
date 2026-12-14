// Kelo-bot-1 — js/naturefade.js
// Loaded after naturemodels.js. Real-size valley trees (js/naturemodels.js) have crowns 4-13 units up, so the chase
// and orbit cameras (14.5 units back, js/followcam.js) often look at Kelo-1 THROUGH a crown. A crown that stands
// between the camera and what it looks at (controls.target) thins to a see-through dither until it no longer
// does; the bark stays. The tree keeps its own material otherwise: the thinned copy follows the source's colour
// and visibility every tick (seasons, winter's bare trees), and the source comes back the moment it is clear.

const NATURE_FADE_OPACITY = 0.45;
const natureFadeCopies = new Map();   // leaf material -> its dithered copy
const natureFaded = new Map();        // leaf mesh -> its own material while thinned

function natureFadeCopy(src) {
      let c = natureFadeCopies.get(src);
      if (!c) {
        c = src.clone();
        c.alphaHash = true;            // dithered see-through: no sorting, still writes depth
        c.opacity = NATURE_FADE_OPACITY;
        c.onBeforeCompile = src.onBeforeCompile;
        c.customProgramCacheKey = () => 'natureFade|' + (src.customProgramCacheKey ? src.customProgramCacheKey() : src.uuid);
        c.userData = { natureFade: true };
        natureFadeCopies.set(src, c);
      }
      c.color.copy(src.color); c.visible = src.visible;
      return c;
    }

// Distance from point p to the segment a-b
function natureSegDist(p, a, b) {
      const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L = abx * abx + aby * aby + abz * abz || 1;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / L));
      return Math.hypot(a.x + abx * t - p.x, a.y + aby * t - p.y, a.z + abz * t - p.z);
    }

const natureFadeTmp = new THREE.Vector3();
function natureFadeTick() {
      if (typeof camera === 'undefined' || !camera || typeof valleyTrees === 'undefined') return;
      const target = typeof controls !== 'undefined' && controls && controls.target ? controls.target : null;
      if (!target) return;
      const cam = camera.position, want = new Set();
      for (const t of valleyTrees) {
        const g = t.group;
        if (t.removed || !g || !g.parent || !g.userData.natureRealK) continue;
        if (Math.hypot(t.x - target.x, t.z - target.z) > 30) continue;
        // the crown: a ball about 1.45 units across per unit of the tree's scale, centred 2.2 up (drawn units)
        const s = g.scale.y, c = natureFadeTmp.set(t.x, g.position.y + 2.2 * s, t.z);
        if (natureSegDist(c, cam, target) > 1.45 * s) continue;
        g.traverse(o => { if (o.isMesh && o.userData.natureModel && o.material && o.material.userData && (o.material.userData.scatCard || o.material.userData.natureFade)) want.add(o); });
      }
      natureFaded.forEach((own, mesh) => { if (!want.has(mesh)) { mesh.material = own; natureFaded.delete(mesh); } });
      want.forEach(mesh => {
        const own = natureFaded.get(mesh) || mesh.material;
        if (!natureFaded.has(mesh)) natureFaded.set(mesh, own);
        mesh.material = natureFadeCopy(own);
      });
    }
setInterval(() => { if (typeof document !== 'undefined' && document.hidden) return; try { natureFadeTick(); } catch (e) { /* the drawn world without the fade */ } }, 120);
