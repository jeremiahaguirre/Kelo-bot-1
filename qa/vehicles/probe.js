module.exports = async (page, h) => {
  console.log(JSON.stringify(await h.ev(() => {
    const W = RW_LANE_UNITS, res = [];
    for (let x = -40; x <= 60; x += 3) for (let z = -12; z <= 6; z += 2) for (let ang = 0; ang < Math.PI * 2; ang += Math.PI / 6) {
      const len = 30, dx = Math.cos(ang), dz = Math.sin(ang), toX = x + dx * len, toZ = z + dz * len;
      let bad = 0, blocked = 0, lo = 1e9, hi = -1e9;
      for (let d = 0; d <= len; d += 1.2) for (const o of [-W / 2 - 0.8, 0, W / 2 + 0.8]) {
        const px = x + dx * d + dz * o, pz = z + dz * d - dx * o;
        if (pz > 8.4 || offLimits(px, pz, 0.5)) bad++;
        const slope = Math.abs(getAnalyticalGroundHeight(px + 1, pz) - getAnalyticalGroundHeight(px - 1, pz)) + Math.abs(getAnalyticalGroundHeight(px, pz + 1) - getAnalyticalGroundHeight(px, pz - 1));
        if (slope > 1.1) bad++;
        if (pointBlocked(px, pz, { x: 999, z: 999 })) blocked++;
        if (!o) { const y = getAnalyticalGroundHeight(px, pz); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      }
      if (!bad) res.push({ x, z, toX: +toX.toFixed(1), toZ: +toZ.toFixed(1), blocked, relief: +(hi - lo).toFixed(2), near: (state.worldEdits || []).some(e => e.type === 'road') });
    }
    res.sort((a, b) => a.blocked - b.blocked || b.relief - a.relief);
    return { n: res.length, top: res.slice(0, 8) };
  })));
};
