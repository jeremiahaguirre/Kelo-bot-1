// Plans from above, cut at 3 units over the floor, 1-unit grid ticks; MODE = the area
if (!wnBuilt.north) buildNorthBuilding3D(); if (!wnBuilt.hall) buildGarageHall3D(); if (typeof wnShowInsides === 'function') wnShowInsides(true); await wait(2500);
const A = { furnace: ['north', 2, 9.5, -9, 4.5], edm: ['north', 2, 0, 10.5, 6], dmls: ['north', 2, 0, -3.5, 5], haas: ['north', 1, 0.5, 4, 6.5], ded: ['', 1, 1.8, 1.2, 4], plasma: ['', 1, 4, -13.2, 5], glass: ['', 3, -4.8, -1.5, 5], lift: ['hall', 1, 7, 0, 13] };
const ONLY = (window.MODE || 'top').split(':')[1]; const out = {}; if (ONLY) for (const k of Object.keys(A)) if (!ONLY.split(',').includes(k)) delete A[k];
for (const [k, [bl, fl, x, z, half]] of Object.entries(A)) {
  const G = bl === 'north' ? wnBuilt.north : bl === 'hall' ? wnBuilt.hall : wsGroup, o = G.getWorldPosition(V(0, 0, 0)), fy = bl === 'north' ? o.y + NORTH_BUILDING.floors[fl - 1] : bl === 'hall' ? o.y + HALL_FLOOR_Y : wsFloorY(fl);
  if (bl === '' && fl === 3 && typeof wsFloor3 !== 'undefined' && wsFloor3) { let p = wsFloor3; while (p) { p.visible = true; p = p.parent; } }
  if (window.MODE !== 'top') { const was = []; } G.traverse(q => { if (!q.visible) q.visible = true; }); const c = new THREE.OrthographicCamera(-half, half, half, -half, 0.05, 3.2); c.position.set(o.x + x, fy + 3.1, o.z + z); c.up.set(0, 0, -1); c.lookAt(o.x + x, fy, o.z + z);
  const mk = []; for (let gx = Math.ceil(x - half); gx <= x + half; gx++) for (let gz = Math.ceil(z - half); gz <= z + half; gz++) { const big = gx % 5 === 0 || gz % 5 === 0, m = new THREE.Mesh(new THREE.BoxGeometry(big ? .09 : .05, .02, big ? .09 : .05), new THREE.MeshBasicMaterial({ color: gx === 0 || gz === 0 ? 0xff0000 : big ? 0xff00ff : 0x0000ff })); m.position.set(o.x + gx, fy + 3.0, o.z + gz); scene.add(m); mk.push(m); }
  const lampT = new THREE.HemisphereLight(0xffffff, 0x999999, 1.6); scene.add(lampT); const tp = scene.children.filter(q => q !== lampT && !mk.includes(q) && !q.isLight && q !== wsGroup && q !== wnBuilt.north && q !== wnBuilt.hall && q.visible); tp.forEach(q => q.visible = false);
  const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()); renderer.setPixelRatio(1); renderer.setSize(560, 560, false); __RR(scene, c); await __shot('top-' + k, renderer.domElement.toDataURL('image/jpeg', 0.85)); renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); tp.forEach(q => q.visible = true); mk.forEach(m => scene.remove(m)); scene.remove(lampT);
}
return out;
