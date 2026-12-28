// (setup of signs-near.cjs: into LA as soon as he is free, and nothing of his own there)
await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; let g = false; for (let i = 0; i < 400 && !(g = laTripTeleport()); i++) { state.riding = null; await wait(500); }
for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); await wait(4000);
