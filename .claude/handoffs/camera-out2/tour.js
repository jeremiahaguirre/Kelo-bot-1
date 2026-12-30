await ensureLaLoaded(); laPenthouseOwned = () => true; await enter(false); walletEarn(900, 'test', 'test'); N('SUM keys', LA_ACTIVITIES.map(a => a.key).join(' '));
for (const k of KEYS) { const a = LA_ACTIVITIES.find(q => q.key === k); if (!a) { N('SUM none', k); continue; } await near(a.place); laLifeNow.at = a.place; N('SUM does', k); try { const r = await Promise.race([Promise.resolve(a.run(laWorld)).then(() => 'done'), wait(700000).then(() => 'time up')]); N('SUM left', k, r); } catch (e) { N('ERR', k, e.message); } await wait(1500); }
window.__over = true; return 'done';
