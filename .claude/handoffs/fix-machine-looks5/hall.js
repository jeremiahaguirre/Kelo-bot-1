ensureCalendar().startDayOfYear=(ensureCalendar().startDayOfYear+200-worldNow().dayOfYear+DAYS_PER_YEAR)%DAYS_PER_YEAR;
window.HALL=async(o)=>{const G=GARAGE_HALL,y=WORKSHOP_PAD_Y,img={},out=[];LAB.go();
 state.isPracticing=true;state.cameraMode='explore';state.followCam=false;exploreCameraUpdate=()=>{const h=window.__c;if(h){controls.minDistance=0;controls.maxDistance=1e5;controls.maxPolarAngle=3.1;controls.enableDamping=false;controls.target.set(h[3],h[4],h[5]);LAB.cam(...h);}return true;};
 wnShowInsides(true);if(typeof hallMachinesBuild==='function')hallMachinesBuild();wsBuildQueued&&wsBuildQueued(Infinity);
 const set=()=>{state.botPos={x:G.x+o.at[0],z:G.z+o.at[1]};state.targetPos={...state.botPos};state.botRotY=0;};
 for(const h of o.hours){LAB.go();const wn=window.__wn||(window.__wn=worldNow);worldNow=function(){return{...wn.apply(this,arguments),hour:h,isNight:h<6||h>20};};
  for(const[i,v]of o.views.entries()){LAB.go();const c=[G.x+v[0],y+v[1],G.z+v[2],G.x+v[3],y+v[4],G.z+v[5]];window.__c=c;set();await LAB.wait(o.hold||2500);set();await LAB.wait(300);LAB.freeze();applySkyForHour(h,200);SKY_STATE.envKey='';__nodraw=false;updateEnvironment();__nodraw=true;LAB.cam(...c);if(typeof wsUpdateLighting==='function')wsUpdateLighting();if(typeof hallLampFrame==='function'){hallLampFrame();await LAB.wait(700);hallLampFrame();}updateShadowCasters();LAB.lum(true);const L=LAB.lum(true),q=LAB.top(L);
   const lp=wnBuilt.north.userData.lamp;let m=0;for(const z of L)m+=z;out.push(`${h}h v${i} mean ${(m/L.length).toFixed(3)} top ${q.max} hot ${(100*q.hot/L.length).toFixed(2)}% lamp ${lp.intensity.toFixed(1)} dark ${skyDarkness().toFixed(2)} ${q.max>3.2?LAB.hit(q.at)[0]:''}`);img[o.out+'-'+h+'-'+i+'.jpg']=LAB.img();}}
 LAB.go();return{out,img};};1
