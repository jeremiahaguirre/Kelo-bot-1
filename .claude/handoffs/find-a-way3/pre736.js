{ const D = SCOOTER_DOCK, sc = state.vehicles.find(v => /scooter/i.test(v.name)); if (sc) { Object.assign(sc, { x: D.x, z: D.z, rotY: D.rotY }); renderVehicles3D(); } }
window.__trace = 1; window.__walks = [[20.5, 4.07, 14.13, 8.34, 12], [20.55, 4.15, 14.13, 8.34, 12], [20.45, 3.95, 14.13, 8.34, 12], [20.6, 4.25, 14.13, 8.34, 12]];
