await wait(6000); const w = workshopState(), v = theForklift(), m = vehicleMeshes[v.id];
return { things: state.belongings.map(b => b.name).sort(), wallet: JSON.stringify(state.wallet), kept: w.kept, rack: w.rack, pallets: w.pallets, charge: v.charge, projects: (state.projects || []).length, vehicles: state.vehicles.map(v => v.name),
  drawn: [flRackPallets.map(o => Boolean(o && o.parent)), forkliftPlacedPallets.length, wsFloor2.children.filter(o => o.userData.liftPallet).length], glb: Boolean(m.userData.mastInner), mast: typeof FL_MAST_MAX === 'number' ? FL_MAST_MAX : null };
