quarryRefresh(); const R=quarryRamp(); const ex=findVehicle('excavator'),tr=findVehicle('truck'); Object.assign(ex,{x:-166,z:-236,rotY:0}); Object.assign(tr,{x:-160,z:-222,rotY:0}); __put(-172,-205); renderVehicles3D(); await C.go(1000); for(let i=0;i<150;i++) await C.go(1000/30);
out.push('snow lies '+JSON.stringify([snowLies(state.botPos),snowDepthFor(state.botPos)])+' day '+worldNow().dayOfYear);
await shoot('whole',[-165,38,-165],[-222,6,-222],55); await shoot('ramp',[R.x+16,R.y+13,R.z+18],[R.x+4,R.y+3,R.z],55); await shoot('face',[-205,20,-205],[-243,7,-243],55); await shoot('follow');
