// Kelo-bot-1 — js/naturefade.js
// Loaded after naturemodels.js. Real-size valley trees (js/naturemodels.js) have crowns 4-13 units up, so the chase
// and orbit cameras (14.5 units back, js/followcam.js) often look at Kelo-1 THROUGH a crown. A crown that stands
// between the camera and what it looks at (controls.target) thins to a see-through dither until it no longer
// does, and so do the trunk and limbs of a tree standing in the way. The tree keeps its own material otherwise: the thinned copy follows the source's colour
// and visibility every tick (seasons, winter's bare trees), and the source comes back the moment it is clear.

const NATURE_FADE_OPACITY = 0.15;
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
        // (leaves give way seen through as well: without the word the crown was as hard as its trunk while the camera looked through it, js/solid.js, and the
        // grain truck stood in the twigs at the meadow for good. Not `seasonal` itself: js/seasons.js would colour the copy a second time)
        c.userData = { natureFade: true }; if (src.userData.seasonal || src.userData.solidPass) c.userData.solidPass = src.userData.solidPass || "a tree's crown: twigs and needles give way";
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

const NATURE_FADE_TRUNK_R = 1.0;   // units: a trunk with its limbs' spread low down
// Does the tree's trunk stand between the camera and its target? (top view; the last 1.5 units by the target
// are left out, so the tree Kelo is chopping or standing under is not thinned)
function natureTrunkInView(t, cam, target) {
      const ax = cam.x, az = cam.z, bx = target.x, bz = target.z, L = Math.hypot(bx - ax, bz - az) || 1;
      const u = ((t.x - ax) * (bx - ax) + (t.z - az) * (bz - az)) / (L * L);
      if (u <= 0 || u * L > L - 1.5) return false;
      return Math.hypot(ax + (bx - ax) * u - t.x, az + (bz - az) * u - t.z) < NATURE_FADE_TRUNK_R;
    }
const NATURE_HIS_TREE = 2.5;       // units: the tree he stands at, at work
function natureHisTree(t) {
      return typeof fcamAtWork === 'function' && fcamAtWork() && typeof keloGroup !== 'undefined' && Math.hypot(t.x - keloGroup.position.x, t.z - keloGroup.position.z) < NATURE_HIS_TREE;
    }
function natureIsLeaf(m) { return Boolean(m && m.userData && m.userData.scatCard); }
const natureFadeTmp = new THREE.Vector3();
const natureFadeWant = new Set();     // (reused every tick)
let natureFadeCollect = null;
function natureFadeTick() {
      if (typeof camera === 'undefined' || !camera || typeof valleyTrees === 'undefined') return;
      const target = typeof controls !== 'undefined' && controls && controls.target ? controls.target : null;
      if (!target) return;
      const cam = camera.position, want = natureFadeWant;
      want.clear();
      for (const t of valleyTrees) {
        const g = t.group;
        if (t.removed || !g || !g.parent || !g.userData.natureRealK) continue;
        if (Math.hypot(t.x - target.x, t.z - target.z) > 30) continue;
        // the crown: a ball about 1.45 units across per unit of the tree's scale, centred 2.2 up (drawn units);
        // the trunk and limbs: within NATURE_FADE_TRUNK_R of the tree's own axis (seen from above), on the camera's
        // side of what it looks at (a tree right beside Kelo, that he is working at, stays solid)
        const s = g.scale.y, c = natureFadeTmp.set(t.x, g.position.y + 2.2 * s, t.z);
        const inCrown = natureSegDist(c, cam, target) <= 1.45 * s;
        const inTrunk = !inCrown && natureTrunkInView(t, cam, target);
        if (!inCrown && !inTrunk) continue;
        // (the tree he fells keeps its trunk and limbs, only its leaves thin: under its crown all of it was gone and he chopped the air)
        if (natureHisTree(t)) { g.traverse(o => { if (o.isMesh && o.userData.natureModel && natureIsLeaf(natureFaded.get(o) || o.material)) want.add(o); }); continue; }
        if (!natureFadeCollect) natureFadeCollect = o => { if (o.isMesh && o.userData.natureModel && o.material) natureFadeWant.add(o); };
        g.traverse(natureFadeCollect);
      }
      natureFaded.forEach((own, mesh) => { if (!want.has(mesh)) { mesh.material = own; natureFaded.delete(mesh); } });
      want.forEach(mesh => {
        const own = natureFaded.get(mesh) || mesh.material;
        if (!natureFaded.has(mesh)) natureFaded.set(mesh, own);
        mesh.material = natureFadeCopy(own);
      });
    }
setInterval(() => { if (typeof document !== 'undefined' && document.hidden) return; try { natureFadeTick(); } catch (e) { /* the drawn world without the fade */ } }, 120);
