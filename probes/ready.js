module.exports = async (page) => {
  const errs = [];
  page.on('pageerror', e => errs.push(String(e && e.stack || e)));
  const r = await page.evaluate(async () => {
    const bundled = !!document.querySelector('meta[name="kelo-la-bundle"]');
    state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true;
    await ensureLaLoaded(); laSetUnlocked(true, 'test');
    await new Promise(r => setTimeout(r, 3000));
    return { bundled, gate: typeof laReadyGate !== 'undefined' && laReadyGate.open, store: (document.getElementById('laStoreBody') || {}).innerHTML ? 'rendered' : 'empty' };
  });
  console.log(JSON.stringify({ ...r, errors: errs.filter(e => /laState|ReferenceError|TypeError/.test(e)) }));
};
