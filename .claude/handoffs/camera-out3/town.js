// (after cost.js) He walks to and fro in the town, as perf-same play_town
decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const E2 = [{ x: 17, z: 5 }, { x: -14, z: 4 }]; put(E2[0].x, E2[0].z); await wait(3000); window.__cost('settling');
for (let i = 0; i < 6; i++) { state.targetPos = { ...E2[1 - i % 2] }; await wait(6000); } window.__cost('walking'); window.__over = true;
