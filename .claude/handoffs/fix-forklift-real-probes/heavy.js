inSnow = () => false; for (let i = 0; i < 80 && !keloIsFree(); i++) await wait(100);
state.isBusy = state.isPracticing = state.isBuilding = state.isSleeping = false; const says = []; let mood = '';
if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); }
const v = theForklift(); v.charge = 95; state.knowHow = state.knowHow || {}; state.knowHow.forklift = { at: Date.now(), from: 'probe', how: '' }; renderVehicles3D(); await wait(1500);
{ const b = boardingSpot(v); state.botPos = { x: b.x, z: b.z }; state.targetPos = { ...state.botPos }; keloGroup.position.x = b.x; keloGroup.position.z = b.z; }
const D = driveVehicle; driveVehicle = async (...a) => { const r = await D(...a); log('drive', a[2], r, r2(v.x), r2(v.z), 'want', r2(a[1].x), r2(a[1].z), v.driveWhy || '', state.speechBubble.slice(0, 120)); return r; };
const pl = BUILD_PLANS.find(q => q.key === 'picnic'), p = { id: 'hv', key: 'picnic', status: 'gathering' }, B = workshopHangarBays('parking')[0], ry = -Math.PI / 2, st = flLoadAt(flPoseForLoad({ x: B.x - S.x, z: B.z - S.z }, ry));
const wip = finishBuildModel(lifeSize(realSize(pl.build()), Infinity), pl, {}); wip.userData.forkRy = ry; wip.position.set(S.x + st.x, B.y, S.z + st.z); scene.add(wip); { const b0 = new THREE.Box3().setFromObject(wip), c0 = b0.getCenter(V()); wip.position.x += S.x + st.x - c0.x; wip.position.z += S.z + st.z - c0.z; wip.position.y += B.y - b0.min.y; }
const o = workshopAssemblyBay(1).outside; let to; for (let i = 0; i < 1; i++) to = projectForkliftSpot(pl, { x: o.x, z: o.z + 1 }); log('to', to);
state.isPracticing = true; const r = await Promise.race([projectForkliftOut(p, pl, wip, to), wait(300000).then(() => 'TIME')]); const b1 = new THREE.Box3().setFromObject(wip);
return { r, to, foot: r2((b1.min.y - getIslandGroundHeight((b1.min.x + b1.max.x) / 2, (b1.min.z + b1.max.z) / 2)) / 1.6 * 100), at: [r2(v.x), r2(v.z)], on: wip.parent === scene };
