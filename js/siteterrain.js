// Kelo-bot-1 — js/siteterrain.js
// Map 2026: the natural ground of the whole home map, from SITE (js/sitedata.js). Loaded before
// js/scene.js, whose getAnalyticalGroundHeight builds on it (his digs, hills, the runway field, the
// Workshop's pad and the rest are added on top there, in groundAboveNatural).
//   - The town, the Workshop campus and the north yard stand on the same nearly flat ground as before.
//   - The valley floor rolls gently; foothills rise toward the west and north at about 1:7 (never steeper
//     than 1:6 inside the valley) and only turn into mountains past the map's edges.
//   - North of the north yard the runway field runs up a low gap in the foothills (hills capped low
//     either side of it as far as its approach), the mountains closing in again beyond.
//   - Site pads (the plants, the balloon field, the quarry yard, the helipad) are levelled, blending
//     back into the slope over gentle banks.
//   - South of the shore the lake bed drops away as it always did.

// 0 to 1 smoothly as t goes 0 to 1
function siteSmooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

// How much the broad valley roll applies: none in and close round the town, the campus and the north
// yard (their buildings and every spot in them keep the ground they always had), full 40 units out
function siteRollWeight(x, z) {
      const boxDist = b => Math.hypot(Math.max(0, b.minX - x, x - b.maxX), Math.max(0, b.minZ - z, z - b.maxZ));
      const d = Math.min(boxDist(SITE.town), boxDist(SITE.campus), boxDist(SITE.northYard));
      return siteSmooth((d - 6) / 40);
    }

// Height of a foothill zone `d` units in from its foot: 1:7 foothills, then mountains
function siteHillRise(d) {
      const T = SITE.terrain;
      if (d <= 0) return 0;
      // (a soft start so the foot of the slope doesn't show as a crease)
      const soft = d < 12 ? d * d / 24 : d - 6;
      if (d <= T.footDepth) return soft * T.footGrade;
      return (T.footDepth - 6) * T.footGrade + Math.pow(d - T.footDepth, 1.25) * T.mountainK;
    }

// The ground before anything is built or dug: valley floor, foothills, mountains and the lake bed
function siteNaturalHeight(x, z) {
      const T = SITE.terrain, L = SITE.lake, R = SITE.runway;
      // the small swell the town has always had
      let h = Math.sin(x * 0.11) * Math.cos(z * 0.11) * 0.32;
      // the valley's broad roll (fading out toward the shore so the beach is where it was)
      const shoreK = siteSmooth((L.shoreZ - 4 - z) / 30);
      h += T.roll * siteRollWeight(x, z) * shoreK * (Math.sin(x * 0.019 + 1.1) * Math.cos(z * 0.015 - 0.4) + 0.35 * Math.sin(x * 0.051 - z * 0.037));
      // Foothills: west, north and east. North of the north yard the runway's gap keeps them low
      // (hills capped at about 4 m within 170 units of its centre line, easing to full height by 420)
      const dW = T.westFoot - x, dN = T.northFoot - z, dE = x - T.eastFoot;
      let hN = siteHillRise(dN);
      const approachEnd = R.maxZ - R.metres.length * SITE.unitsPerMetre - R.approach;
      const gapAcross = siteSmooth((Math.abs(x - R.centerX) - 170) / 250);
      const gapAlong = siteSmooth((approachEnd - z) / 120);   // past the approach the mountains close in
      const gapK = Math.max(gapAcross, gapAlong);
      if (hN > 6.5) hN = 6.5 + (hN - 6.5) * gapK;
      const rise = Math.max(siteHillRise(dW), hN, siteHillRise(dE));
      // (the corner where two ranges meet takes a little of both, so it reads as one hillside)
      const both = Math.min(siteHillRise(dW), hN) * 0.25;
      // ridges and gullies on the hills, growing with height
      const ridges = (Math.sin(x * 0.045 + 0.6) * Math.cos(z * 0.04) * 0.6 + Math.abs(Math.sin(x * 0.11 + z * 0.07)) * 0.4 - 0.2)
        * Math.min(1, (rise + both) / 14) * 4.5;
      h += rise + both + ridges;
      // Levelled pads
      h = sitePadHeight(x, z, h);
      // The lake: a gentle beach, then the bed drops away a few steps out (water at -0.18)
      if (z > L.shoreZ) {
        h -= (z - L.shoreZ) * 0.12;
        if (z > L.bedZ) h -= Math.min(5.5, (z - L.bedZ) * 0.75);
        return h;
      }
      return Math.max(-0.25, h);
    }

// The site pads (SITE.pads): flat inside, blending back to the slope over each pad's bank
function sitePadHeight(x, z, base) {
      let h = base;
      for (const p of SITE.pads) {
        const dx = Math.max(0, p.minX - x, x - p.maxX), dz = Math.max(0, p.minZ - z, z - p.maxZ);
        if (dx > p.blend || dz > p.blend) continue;
        const k = siteSmooth(Math.hypot(dx, dz) / p.blend);
        h = p.y + (h - p.y) * k;
      }
      return h;
    }

// The colour of the open land (the terrain material reads it to choose grass, forest floor, rock,
// sand or snow): meadow on the valley floor, darker forest ground in the forests and on the hills,
// rock on the mountains and the quarry's faces, snow on the high peaks, sand at the shore
const siteMeadow = new THREE.Color(0x5d7d33), siteMeadowDeep = new THREE.Color(0x46662a), siteDryGrass = new THREE.Color(0x87884a), siteForest = new THREE.Color(0x3d5a28),
  siteRock = new THREE.Color(0x77736a), siteMown = new THREE.Color(0x6a8a3a), siteQuarryRock = new THREE.Color(0x8a8378);
function siteLandColour(c, x, y, z) {
      if (y > 40) return c.setHex(0xeef1f5);
      if (z > SITE.lake.shoreZ + 0.7 && y < 0.3) return c.setHex(0xc8b48c);
      // (the same wobble and dry patches as the island's own mesh, js/scene.js, so the meshes meet unseen)
      const wobble = Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.5 + Math.sin(x * 0.23 + z * 0.31) * 0.5;
      const dry = Math.max(0, Math.sin(x * 0.13 - z * 0.21) * Math.cos(z * 0.09 + x * 0.05));
      c.copy(siteMeadow).lerp(siteMeadowDeep, Math.max(0, wobble)).lerp(siteDryGrass, dry * 0.55);
      const inForest = SITE.forests.some(f => siteInBox(f, x, z, -4));
      if (inForest || y > 6) c.lerp(siteForest, inForest ? 0.85 : Math.min(0.8, (y - 6) / 14));
      if (y > 24) c.lerp(siteRock, Math.min(1, (y - 24) / 12));
      // the quarry's ground is bare rock and crushed stone
      if (siteInBox(SITE.quarry, x, z, -2)) c.lerp(siteQuarryRock, 0.75);
      // the runway field is kept mown, a shade lighter than the meadows round it
      if (z < SITE.runway.maxZ && typeof onRunwayField === 'function' && onRunwayField(x, z, -2)) c.lerp(siteMown, 0.55);
      if (typeof keloRoadColour === 'function' && y < 40) keloRoadColour(c, x, z);
      return c;
    }

// Where the hills begin going north at x (code that asks "is this the mountain?" compares z with it):
// the north foothills' foot, or everywhere in the west foothills
function valleyFootZ(x) {
      return x < SITE.terrain.westFoot ? Infinity : SITE.terrain.northFoot;
    }

// A drifting cloud that leaves the sky over the valley comes back in on the other side
function siteWrapCloud(c) {
      const V = SITE.valley, x0 = V.minX - 60, x1 = V.maxX + 60, z0 = V.minZ, z1 = V.maxZ + 60, p = c.position;
      if (p.x > x1) p.x = x0; else if (p.x < x0) p.x = x1;
      if (p.z > z1) p.z = z0; else if (p.z < z0) p.z = z1;
    }
