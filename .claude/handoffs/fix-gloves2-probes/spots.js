// Free floor for a glove stand near a machine's stand: clear of every obstacle circle, box and way in front of the other machines
if (typeof buildNorthBuilding3D === 'function' && !wnBuilt.north) buildNorthBuilding3D(); if (!wnBuilt.hall) buildGarageHall3D(); await wait(1500);
const want = [
  ['heat furnace', 'north', 2, 'furnace', .62, .5], ['nitrile edm', 'north', 2, 'edm', .88, .42], ['nitrile dmls', 'north', 2, 'dmls', .88, .42], ['cut haas', 'north', 1, 'haasvs1', .62, .5],
  ['heat ded', '', 1, 'ded', .62, .5], ['cut plasma', '', 1, 'plasma', .62, .5], ['heat glass', '', 3, 'pipewarmer', .62, .5], ['nitrile hall lift2', 'hall', 1, 'lift2', .88, .42], ['nitrile hall lift4', 'hall', 1, 'lift4', .88, .42]];
const out = {}; out.pos = {};
for (const [nm, bl, fl, key, w, d] of want) {
  workshopTrip.floor = fl; wnJobTrip.floor = fl; const site = bl === 'north' ? northBuildingSite() : bl === 'hall' ? garageHallSite() : workshopSite();
  const obs = site.obstacles(), M = Object.values(WORKSHOP_MACHINES).filter(m => (m.building || '') === bl && (m.floor || 1) === fl && m.at && m.size), T = WORKSHOP_MACHINES[key];
  if (!T || !T.at) { out[nm] = 'no ' + key; continue; } const s = machineStand(T); out.pos[key] = [T.at.x, T.at.z, T.at.ry || 0, T.size, 'stand', s.x, s.z].map(v => typeof v === 'number' ? r2(v) : v);
  const rects = M.map(m => { const c = Math.abs(Math.cos(m.at.ry || 0)), si = Math.abs(Math.sin(m.at.ry || 0)); return { k: m.key, x: m.at.x, z: m.at.z, hx: (m.size.w * c + m.size.d * si) / 2, hz: (m.size.w * si + m.size.d * c) / 2, st: machineStand(m), pd: m.noPD ? null : m }; });
  const res = [];
  for (let ry = 0; ry < 4; ry++) for (let x = s.x - 5; x <= s.x + 5; x += 0.1) for (let z = s.z - 5; z <= s.z + 5; z += 0.1) {
    const a = ry * Math.PI / 2, hx = ry % 2 ? d / 2 : w / 2, hz = ry % 2 ? w / 2 : d / 2, sx = x + Math.sin(a) * (d / 2 + 0.4), sz = z + Math.cos(a) * (d / 2 + 0.4), dist = Math.hypot(sx - s.x, sz - s.z); if (dist > 5) continue;
    if (rects.some(r => Math.abs(r.x - x) < r.hx + hx + 0.12 && Math.abs(r.z - z) < r.hz + hz + 0.12)) continue;
    if (rects.some(r => Math.hypot(Math.max(0, Math.abs(r.st.x - x) - hx), Math.max(0, Math.abs(r.st.z - z) - hz)) < 0.45)) continue;   // (not where he stands at a machine)
    const rd = o => Math.hypot(Math.max(0, Math.abs(o.x - x) - hx), Math.max(0, Math.abs(o.z - z) - hz)) - o.r;
    if (obs.some(o => rd(o) < 0.05)) continue; if (obs.some(o => Math.hypot(o.x - sx, o.z - sz) < o.r + 0.3)) continue;
    // (its back to something: the nearest thing behind it)
    const bx = x - Math.sin(a) * (d / 2 + 0.5), bz = z - Math.cos(a) * (d / 2 + 0.5), backed = rects.some(r => Math.abs(r.x - bx) < r.hx && Math.abs(r.z - bz) < r.hz) || obs.some(o => Math.hypot(o.x - bx, o.z - bz) < o.r + 0.1) || Math.abs(bx) > site.w / 2 - 0.1 || Math.abs(bz) > site.d / 2 - 0.1;
    const route = dist; res.push([dist + (backed ? 0 : 1.2), r2(x), r2(z), ry, backed ? 'back' : 'open', r2(dist)]);
  }
  res.sort((p, q) => p[0] - q[0]); const pick = []; for (const r of res) { if (pick.length > 5) break; if (!pick.some(p => Math.hypot(p[1] - r[1], p[2] - r[2]) < 0.8 && p[3] === r[3])) pick.push(r); }
  out[nm] = pick.map(p => p.slice(1).join(' ')).join(' | ');
}
out.gloves = ['gloves1', 'gloves2', 'glovesN'].map(k => WORKSHOP_MACHINES[k].at); out.pos = Object.entries(out.pos).map(([k, v]) => k + ' ' + JSON.stringify(v)); return out;
