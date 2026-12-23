// A sign added while he plays: only its own piece of the shared sheet goes to the graphics card (js/signs.js signSend). Is the sheet
// there the same, dot for dot and in its smaller copies, as when the whole of it is sent;
// and what each costs.
//   node scripts/sign-send-check.cjs <site>       ms of the software picture here, a real card is faster
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: 'high', seed: 7, settle: 3000 });
  const r = await page.evaluate(async () => {
    decideNextAction = async () => {}; const out = {};
    const g = renderer.getContext(), read = (s, level) => { const n = SIGN.sheet >> level, a = new Uint8Array(n * n * 4), f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, renderer.properties.get(s.tex).__webglTexture, level); const ok = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE; g.readPixels(0, 0, n, n, g.RGBA, g.UNSIGNED_BYTE, a); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); renderer.resetState(); return ok ? a : null; };
    const diff = (a, b) => { if (!a || !b) return 'not readable'; let n = 0, most = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) { n++; most = Math.max(most, d); } } return n + (n ? ' (most ' + most + ')' : ''); };
    const s = signSheets.board[signSheets.board.length - 1]; renderer.initTexture(s.tex); const before = read(s, 0), v = s.tex.version;
    let t = performance.now(); const m = makeSignMesh('A NEW ONE ' + Date.now(), { width: 1.1, height: 0.3, bg: '#335577', fg: '#ffeecc' }); g.finish(); out.pieceMs = +(performance.now() - t).toFixed(1);
    out.wholeSentAgain = s.tex.version !== v; const piece = [0, 1, 3].map(l => read(s, l)); out.changedDots = diff(before, piece[0]);
    s.tex.needsUpdate = true; t = performance.now(); renderer.initTexture(s.tex); g.finish(); out.wholeMs = +(performance.now() - t).toFixed(1);
    out.differs = [0, 1, 3].map((l, i) => diff(piece[i], read(s, l))); out.glError = g.getError(); m.geometry.dispose();
    return out;
  });
  console.log(path.basename(process.argv[2]), JSON.stringify(r), 'page errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
