// What floor 2 would be with the laser cutter and the mill standing from the start (NOT switched on in the game): run in the page of the planners
LINE_ORDER.splice(0, 6, 'pcbmill', 'laser', 'reflow', 'pnp', 'paste', 'aoi');
LINE_WAYS.paste = [[5.86, 3.93, 0], [5.62, 4.41, 0], [-0.62, 4.41, 0], [-0.62, -1.9, 0], [-1.34, -3.0, 0], [-1.34, -4.63, 0]];
HVY_TRIP.paste.by = [['back', -1.33, 1.423], ['right', -0.88, 2.287], ['front', 0, 6]];
LINE_ROLL.aoi = [[4.62, 4.48, 270], [1.02, 4.48, 270], [1.02, 4.48, 225], [-0.18, 3.28, 225], [-0.18, 3.28, 180], [-0.18, 0.88, 180], [-0.18, 0.88, 225], [-2.18, -1.12, 225], [-2.18, -1.12, 270], [-2.88, -1.12, 270]];
