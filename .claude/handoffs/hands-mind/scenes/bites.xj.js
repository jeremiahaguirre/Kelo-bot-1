// each bite at its nearest: tip to mouth, palm to mouth, palm to where it was asked to be, shoulder to that point (cm)
const only = (list, i, call) => `(async () => { walletEarn(3000, 'test', 'test'); if (typeof laLifeNow !== 'undefined') laLifeNow.arrivedInAct = false; const L = ${list}, all = L.slice(); L.splice(0, L.length, all[${i}]);
 const V = () => new THREE.Vector3(), out = []; let low = null; const C = window.__clock, go = C.go; C.go = async ms => { await go(ms); const f = typeof carriedObject !== 'undefined' && carriedObject; if (!f || !f.userData.eatOut || !f.userData.eatOut.tips) return; keloGroup.updateMatrixWorld(true);
  const t = eatOutTip(f, V(), true), m = keloMouth.getWorldPosition(V()), p = keloRightHand.localToWorld(V().set(0, -KELO_PALM, 0)), sh = keloRightArm.getWorldPosition(V()), q = keloIK.reachPosR, c = v => +(v / 1.6 * 100).toFixed(1), d = c(t.distanceTo(m)), b = f.userData.bite || 0;
  if (!low || low.b !== b) { if (low) out.push(low); low = { b, d: 1e9 }; } if (d < low.d) Object.assign(low, { d, palm: c(p.distanceTo(m)), miss: c(p.distanceTo(q)), sh: c(sh.distanceTo(q)), dy: c(m.y - t.y), rel: p.clone().sub(m).toArray().map(c).join() }); };
 try { await ${call}; } finally { L.splice(0, L.length, ...all); C.go = go; if (low) out.push(low); } return out.map(o => Object.values(o).join(' ')).join(' | '); })()`;
const M = {};
M['xl:cone'] = { prep: 'la', run: only('laWorld.shops.iceCream.catalog', 0, 'laEatIceCream(laWorld)') };
M['xl:corn'] = { prep: 'la', run: only('laWorld.stalls', 0, 'laSnack(laWorld)') };
M['xl:crepe'] = { prep: 'la', run: only('laWorld.parkTrucks', 2, 'laParkFood(laWorld)') };
module.exports = M;
