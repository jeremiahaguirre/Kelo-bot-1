// An old save, made on main's build: forklift with a crate on its way, pallets everywhere, money, a project
decideNextAction = async () => {}; const S = WORKSHOP_SITE, w = workshopState(), P = workshopHangarBays('parking')[0], T = WORKSHOP_SUPPLIES.tiPowder.ask;
if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle', at: 1 }); registerVehicle('An electric forklift'); }
['A sturdy shovel', 'A wheelbarrow', T].forEach(n => state.belongings.push({ name: n, category: 'tool', at: 2 })); w.kept[T.toLowerCase()] = 1; theForklift().charge = 71;
w.pallets = [{ what: 'machine parts', x: P.x, z: P.z, at: 7 }, { what: 'glass batch', x: P.x + 0.02, z: P.z, at: 6 }, { what: 'machine parts', x: S.x + LIFT_PALLET_SPOT.x, z: S.z + LIFT_PALLET_SPOT.z, ry: Math.PI / 2, at: 8, floor: 2, lift: true }];   // (main sets every one down on one spot)
await savePersistentBrainState();
return { things: state.belongings.map(b => b.name).sort(), wallet: JSON.stringify(state.wallet), kept: w.kept, rack: w.rack, pallets: w.pallets, charge: theForklift().charge, projects: (state.projects || []).length, vehicles: state.vehicles.map(v => v.name) };
