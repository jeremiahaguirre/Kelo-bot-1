# North building: 20 t lift, NW stair, Blender model, old save (fix/std-workshop 214e3d41)
KELO_ROOT=<branch checkout> node glblook.js <outdir>; MAIN=<main checkout> BRANCH=<branch checkout> node oldsave.js <outdir>
- glblook.js: model applied (66 meshes), drawn structure hidden, 29/29 building colliders from the model's bounds,
  car parts lift_car_platform/_posts/_roof on the cab (3.75 x 3.15 x 4.5 m incl. platform and roof), 0 page errors.
  Screenshots at night (the game follows the real clock): glb-outside-se, glb-floor1-above, glb-lift-stair.
- oldsave.js (oldsave-log.txt): save made on main a14a686+ (f6379602) with wallet balance set to 4321 directly,
  pallets at P/D A1 and the old lift landing, the forklift at its charger; loaded on the branch: all kept, model
  and colliders applied, lift 20,000 kg, 0 page errors.
