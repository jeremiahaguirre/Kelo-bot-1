// The ways IN LA between twenty places, each on foot and by Kuber, for the frozen checker (branch fix/live-count, scripts/all-jobs.cjs, XJ=this file --only '^la way'):
// he is put before the door of the one and goes to the door of the other; it ends as soon as he is there (what he does there is counted by 'la place:' and 'la:')
const P = ['station', 'bank', 'sunsetThreads', 'casaLuz', 'brightByte', 'starLane', 'cafe', 'plaza', 'skyLounge', 'park', 'penthouse', 'motors', 'pacificSurf', 'beach', 'wheel', 'pierObs', 'arcade', 'studioGate', 'casting', 'costume'];
const J = {}; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; for (const kuber of [false, true]) J[`la way:${a} to ${b}${kuber ? ' by Kuber' : ' on foot'}`] = { prep: 'la', run: `(async () => {
  const W = laWorld, a = W.places['${a}'], b = W.places['${b}']; if (!a || !b) return 'no such place: ' + Object.keys(W.places).join(' ');
  const n = a.door; Object.assign(indoorTrip.pos, { x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z, y: n.y ?? LA_CURB }); laLifeNow.at = '${a}'; await wait(1500);
  if (!${kuber}) laKuberRide = async () => false; const rides = laState().kubers || 0;
  const r = await laGoTo('${b}', W, ${kuber ? '{ kuber: true }' : '{ walkOnly: true }'}); const h = laHere(), d = Math.hypot(h.x - b.door.x, h.z - b.door.z); return (r === true && d < 3) + ' ' + d.toFixed(1) + ' u off, Kubers ' + ((laState().kubers || 0) - rides); })()` }; });
module.exports = J;
