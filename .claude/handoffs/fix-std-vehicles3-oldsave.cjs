// Old save: play the main build 45 s, save, then load that localStorage on the branch build (same port, same origin)
const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const a = await boot({ root: '/tmp/claude-0/s/385540440861/scratchpad/mainwt/_site', port: 8978, wait: 45000 });
  const saved = await a.page.evaluate(() => { walletEarn(1234, 'farm', 'old-save check'); savePersistentBrainStateNow(); const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return { o, bal: walletBalance(), veh: state.vehicles.length, tools: state.toolInventory.length }; });
  const aErr = a.errors.length; await a.close();
  const b = await boot({ root: process.env.ROOT2 || '/home/user/Kelo-bot-1/_site', port: 8978, ls: saved.o, wait: 30000 });
  const got = await b.page.evaluate(() => ({ bal: walletBalance(), veh: state.vehicles.length, tools: state.toolInventory.length }));
  console.log(JSON.stringify({ mainErrors: aErr, keys: Object.keys(saved.o).length, before: { bal: saved.bal, veh: saved.veh, tools: saved.tools }, after: got, branchErrors: b.errors.length, e: b.errors.slice(0, 2) }));
  await b.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
