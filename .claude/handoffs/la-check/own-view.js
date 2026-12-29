// 1: he eats at the trucks and at the cafe, seen by the game's own camera
await enter(false); const W = laWorld; state.wallet.balance = 300; const jl = laJobLeft; laJobLeft = (k, t) => Math.min(jl(k, t), 14000); await near('parkTrucks'); await laParkFood(W); await near('cafe'); await laCoffee(W); window.__over = true; return 'eaten';
