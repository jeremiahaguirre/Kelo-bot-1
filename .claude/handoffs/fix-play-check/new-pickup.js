state.belongings.push({ name: 'A pickup truck', category: 'vehicle', at: Date.now() }); const v = registerVehicle('A pickup truck'); renderVehicles3D(); return 'fuel ' + v.fuel;
