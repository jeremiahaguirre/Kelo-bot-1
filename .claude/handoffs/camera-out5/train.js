// (after boxwatch.js) He takes the train to LA, from the home station; the trip's own code
await ensureLaLoaded(); laSetUnlocked(true, 'test'); decideNextAction = async () => {}; const E = (laHomeStation() || {}).entrance; state.botPos = { x: E.x + 1, z: E.z + 1 }; state.targetPos = { ...state.botPos }; keloGroup.position.x = state.botPos.x; keloGroup.position.z = state.botPos.z; await wait(500);
laTripStart('to LA'); while (laTrip.phase !== 'la') await wait(200); await wait(3000); if (window.__back) { laTripReturn(); while (laTrip.phase !== 'home') await wait(200); } window.__over = true;
