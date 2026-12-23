// posted to hot.cjs once: AT(key, views, {hour, tools}) puts the lamp and floor for that machine of the north building and takes pictures
// view: [name, camera x y z, looked at x y z, gantry x, carriage z] in the machine's own metres
window.AT=async(k,views,o={})=>{const d=WORKSHOP_MACHINES[k],S=northBuildingSite(),st=machineStand(d),y=NORTH_BUILDING.floors[d.floor-1],p=siteToWorld(S,st.x,st.z,y);LAB.go();
 if(!window.__set){window.__set=1;state.isPracticing=true;state.cameraMode='explore';state.followCam=false;exploreCameraUpdate=()=>{const h=window.__c;if(h)LAB.cam(...h);return true;};buildWorkshop3D();await LAB.wait(3500);}
 state.botPos={x:p.x,z:p.z};state.targetPos={...state.botPos};Object.assign(indoorTrip,{active:true,site:S,pos:{...p},rotY:0,path:null,pose:null,crouch:0,crouchTarget:0,lastT:null,cutLevel:0});wnJobTrip.active=true;const moved=wnJobTrip.floor!==d.floor;wnJobTrip.floor=d.floor;wnSetDecksFor(d.floor);const m=northMachineModel(k);wnLampAt(d.floor,wnMachineLamp(d,st,d.floor));
 const G=wnBuilt.north,a=d.at.ry||0,w=(x,yy,z)=>{const X=x*1.6,Z=z*1.6;return G.localToWorld(new THREE.Vector3(d.at.x+X*Math.cos(a)+Z*Math.sin(a),y+yy*1.6,d.at.z-X*Math.sin(a)+Z*Math.cos(a))).toArray();};
 window.__c=[...w(0,1.2,4),...w(0,1,-9)];for(let i=0;i<40&&ML_WAITING.length;i++){window.__c=[...w(0,60,0),...w(0,90,1)];await LAB.wait(150);}window.__c=[...w(3,2.5,3),...w(0,1,0)];await LAB.wait(moved?1500:500);LAB.freeze();updateShadowCasters();
 keloGroup.visible=false;camera.fov=45;camera.updateProjectionMatrix();applySkyForHour(o.hour||14,200);if(o.tools&&m.userData.gantry&&typeof routerTools==='function')routerTools(m);const img={};
 for(const v of views){if(v.length>7&&m.userData.gantry)routerHead(m.userData,v[7],v[8]||0,0);LAB.cam(...w(v[1],v[2],v[3]),...w(v[4],v[5],v[6]));renderer.shadowMap.needsUpdate=true;updateShadowCasters();img[o.out+'/'+k+'-'+v[0]+'.jpg']=LAB.img();}
 keloGroup.visible=true;return{k,look:m.userData.look,hose:!!m.userData.hose,img};};1
