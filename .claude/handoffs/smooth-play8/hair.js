// (put before a scene for --do of play-check, after .claude/handoffs/la-check/lib.js) BUG-677, white lines one pixel high in single frames: while HAIR.on every HAIR.each-th frame is drawn and gone through row by row.
// A line: MIN dots and more in a row, white (190 and more), 28 brighter than the rows above and below, not there in the frame drawn before. Noted: second, row, dots, and the light itself before tone mapping
// (the target the world is drawn into) there, above and below: a number far over both is a sample gone wrong, one like its neighbours' is a gap or a thin thing. The first 14 are kept as pictures (a piece of 90 x 24 dots round the line, HAIRPIC in log.txt).
const HAIR = window.__hair = { on: false, each: 3, MIN: 5, n: 0, hits: 0, dots: 0, pics: [], extra: null };
{
  const under = renderWorld; let f = 0, last = []; const gl = renderer.getContext();
  const half = h => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023; return s * (e === 0 ? m * 2 ** -24 : e === 31 ? (m ? NaN : Infinity) : (1 + m / 1024) * 2 ** (e - 15)); };
  const target = () => (typeof lookAOPass !== 'undefined' && lookAOPass && lookAOPass.beautyRenderTarget) || null;
  const raw = (x, y) => { const t = target(); if (!t) return '-'; const b = new Uint16Array(4); try { renderer.readRenderTargetPixels(t, x, y, 1, 1, b); } catch (e) { return 'ERR ' + e; } return [0, 1, 2].map(i => +half(b[i]).toFixed(2)).join('/'); };
  HAIR.lines = (px, W, H) => { const L = k => px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11, out = []; for (let y = 2; y < H - 2; y++) { let run = 0; for (let x = 0; x <= W; x++) { const i = (y * W + x) * 4; if (x < W && Math.min(px[i], px[i + 1], px[i + 2]) >= 190 && L(i) - Math.max(L(i - W * 4), L(i + W * 4)) > 28) run++; else { if (run >= HAIR.MIN) out.push({ y, x: x - run, run }); run = 0; } } } return out; };
  HAIR.shot = () => { const was = window.__pic; window.__pic = true; try { under(); } finally { window.__pic = was; } const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return { px, W, H, l: HAIR.lines(px, W, H) }; };
  // (counted only: the lens turned less than half a degree and went less than a quarter of a unit since the picture before, the line was not there before and is not there after)
  const near = (a, b) => Math.abs(a.y - b.y) < 6 && a.x < b.x + b.run + 8 && b.x < a.x + a.run + 8, P = new THREE.Vector3(), Q = new THREE.Quaternion(); let hold = null;
  renderWorld = () => {
    if (window.__pic || !HAIR.on || f++ % HAIR.each) return under(); HAIR.n++; const s = HAIR.shot(), still = P.distanceTo(camera.position) < 0.25 && Q.angleTo(camera.quaternion) < 0.009; P.copy(camera.position); Q.copy(camera.quaternion); if (still) HAIR.still = (HAIR.still || 0) + 1;
    const one = still && hold ? hold.neu.filter(a => !s.l.some(b => near(a, b))) : [], H = hold;
    if (one.length) { HAIR.hits++; HAIR.dots += one.reduce((a, q) => a + q.run, 0); if (HAIR.hits <= 80) { N('HAIR', H.at, 'lines', one.length, 'row', s.H - 1 - one[0].y, 'from', one[0].x, 'dots', one[0].run, H.lens); if (HAIR.pics.length < 14) { HAIR.pics.push(1); const u = H.crop(one[0]); for (let i = 0; i < u.length; i += 150) N('HAIRPIC', HAIR.pics.length, i / 150, u.slice(i, i + 150)); } if (HAIR.extra) HAIR.extra(s, one); } }
    hold = null; if (still) { const neu = s.l.filter(a => a.run >= 8 && !last.some(b => near(a, b))).sort((a, b) => b.run - a.run); if (neu.length) { const t = neu[0], x = t.x + (t.run >> 1);
      hold = { neu, at: (window.__clock.now / 1000).toFixed(2), lens: 'light ' + raw(x, t.y) + ' over ' + raw(x, t.y + 1) + ' under ' + raw(x, t.y - 1) + ' | lens ' + camera.position.toArray().map(v => v.toFixed(2)).join(),
        crop: t => { const x = t.x + (t.run >> 1), w = 90, h = 24, x0 = Math.max(0, Math.min(s.W - w, x - 45)), y0 = Math.max(0, Math.min(s.H - h, t.y - 12)), c = document.createElement('canvas'), g = (c.width = w, c.height = h, c.getContext('2d')), im = g.createImageData(w, h); for (let y = 0; y < h; y++) { const k = ((y0 + h - 1 - y) * s.W + x0) * 4; im.data.set(s.px.subarray(k, k + w * 4), y * w * 4); } for (let k = 3; k < im.data.length; k += 4) im.data[k] = 255; g.putImageData(im, 0, 0); return c.toDataURL('image/png').split(',')[1]; } }; } }
    last = s.l;
  };
}
