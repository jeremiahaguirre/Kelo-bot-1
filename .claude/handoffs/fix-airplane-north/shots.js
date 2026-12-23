if(typeof decideNextAction==='function')decideNextAction=async()=>{};
const shots={},cam=new THREE.PerspectiveCamera(50,16/9,0.5,2500),rt=[renderer.domElement.width,renderer.domElement.height],pr=renderer.getPixelRatio();
const shot=(n,p,t)=>{cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();renderer.setPixelRatio(1);renderer.setSize(1600,900,false);renderer.render(scene,cam);shots['TAG-'+n]=renderer.domElement.toDataURL('image/png')};
const info=[];
for(const [s,off] of [['summer',0],['winter',180]]){
 const set=()=>{state.calendar={epoch:Date.now(),startDayOfYear:195+off,startHour:12}};
 set();await new Promise(r=>setTimeout(r,6000));set();SEASON_SNOW.value=s==='winter'?1:0;applySeasonLook();await new Promise(r=>setTimeout(r,2500));
 info.push([currentSeason(),worldNow().hour,SEASON_SNOW.value]);
 shot(s+'-above',[44,62,78],[44,0,6]);shot(s+'-west',[17,4.5,27],[48,0.5,10]);shot(s+'-joint',[62,9,17],[66,0,4]);shot(s+'-high',[44,150,150],[44,0,60]);shot(s+'-ice',[40,3,30],[60,0,60]);shot(s+'-lane',[34,14,34],[33,0,12]);shot(s+'-stand',[56,2.9,26.5],[34,0.6,14]);shot(s+'-door',[33,4.5,-6],[46,0,30]);
}
renderer.setPixelRatio(pr);renderer.setSize(rt[0],rt[1],false);
return {info,shots};
