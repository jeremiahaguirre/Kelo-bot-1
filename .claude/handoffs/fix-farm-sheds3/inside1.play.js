// the tractor driven into the shed's bay, and the game closed with it in there (THEN=inside2.play.js)
H.hold(); { const F = farmState(); F.owned.mill = F.owned.rollermill = true; } H.farm(); state.isPracticing = state.isBusy = false; { const q = farmInAt('shed', 2.1, 10.5); state.botPos = { ...q }; state.targetPos = { ...q }; } await H.go(3000);
await H.until(() => farmShedOpen() && farmShed.hall && farmShedCorner(), 60000); await H.until(() => !farmGateRt.busy, 60000); { const b = farmMachineOf('bigtractor'); if (b) { const q = farmShedAt(20, 40); b.x = q.x; b.z = q.z; } }
const v = farmMachineOf('tractor'), s = farmBay(v.kind); v.x = s[0]; v.z = s[1]; v.rotY = s[2]; await H.go(1000);
H.start(() => farmShedGrease()); await H.until(() => farmShedHeld() === v && !state.riding && (farmShed.gunOut || !H.running()), 300000); const q = farmInLocal('shed', v, {}); return `in the bay: ${farmShedHeld() === v}, at ${q.x.toFixed(2)} ${q.z.toFixed(2)} m, door ${farmShed.roll[0]}, saving now`;
