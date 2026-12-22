if(typeof decideNextAction==='function')decideNextAction=async()=>{};
state.calendar={epoch:Date.now(),startDayOfYear:195+DAYOFF,startHour:13};
await new Promise(r=>setTimeout(r,9000));
const shots={},cam=new THREE.PerspectiveCamera(50,16/9,0.5,2500),rt=[renderer.domElement.width,renderer.domElement.height],pr=renderer.getPixelRatio();
const shot=(n,p,t)=>{cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();renderer.setPixelRatio(1);renderer.setSize(1600,900,false);renderer.render(scene,cam);shots['TAG-'+n]=renderer.domElement.toDataURL('image/png')};
shot('above',[44,62,78],[44,0,6]);shot('ground-west',[17,4.5,27],[48,0.5,10]);shot('ground-door',[33,4.5,-6],[46,0,30]);
renderer.setPixelRatio(pr);renderer.setSize(rt[0],rt[1],false);
return {season:currentSeason(),hour:worldNow().hour,ground:[[48,20],[48,29],[60,25]].map(p=>getAnalyticalGroundHeight(...p)),shots};
