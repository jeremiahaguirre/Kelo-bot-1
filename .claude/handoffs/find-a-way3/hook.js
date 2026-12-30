{ const f = v => +v.toFixed(2), say = (k, o) => window.__notes.push('SHUT ' + k + ' ' + JSON.stringify(o)); let c = 0;
const a = wayBody; wayBody = function (r, p, to) { const q = a(r, p, to); say("H wayBody", [r && r.way && r.way.map(q => [f(q.x), f(q.z)]), Boolean(wayOut.body)]); return q; };
const d = wayBodyGo; wayBodyGo = function (x, to) { const B = wayOut.body, r = d(x, to); if (B) say('H go', [[f(x.x), f(x.z)], B.from && [f(B.from.x), f(B.from.z)], B.at && [f(B.at.x), f(B.at.z)], r && r.slice(0, 4).map(q => [f(q.x), f(q.z)])]); return r; };
const e = solidShutIn; solidShutIn = function (p) { const r = e(p); say('H shutIn', r); return r; };
const g = wayStepOut; wayStepOut = function (x, to) { const r = g(x, to); if (r) say('H stepOut', r.slice(0, 5).map(q => [f(q.x), f(q.z)])); return r; };
const w = walkGiveUp; walkGiveUp = function (y) { if (c++ < 60) say('H giveUp', [y, f(state.botPos.x), f(state.botPos.z), f(performance.now() / 1000)]); return w(y); }; }
