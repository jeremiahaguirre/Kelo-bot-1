module.exports = async (page) => {
  const r = await page.evaluate(async () => {
    const out = {};
    const p1 = ensureLaLoaded();
    while (typeof renderLaStorePanel !== "function") await new Promise(r => setTimeout(r, 2));
    out.midDefined = { store: typeof renderLaStorePanel, laState: typeof laState };
    try { await ensureLaLoaded(); out.second = { laState: typeof laState }; laSetUnlocked(true, 'test'); out.unlock = 'ok'; } catch (e) { out.err = String(e); }
    await p1; out.after = typeof laState;
    return out;
  });
  console.log(JSON.stringify(r));
};
