module.exports = { 'q18:lowloader': { day: 200, hour: 9, run: `(async () => { const v = state.vehicles.find(q => q.kind === 'lowloader'); return v ? __round(v.name) : 'no low-loader'; })()` } };
