laLife=async()=>{};laJobLeft=()=>0;await ensureLaLoaded();laSetUnlocked(true,'test');await __run(async()=>laTripTeleport(),60);
{const p=laWorld.places.pacificSurf;indoorTrip.pos.x=LA_ORIGIN.x+p.door.x;indoorTrip.pos.z=LA_ORIGIN.z+p.door.z;indoorTrip.pos.y=p.door.y??LA_CURB;laLifeNow.at='pacificSurf';}
walletState().balance=5000;const a=LA_ACTIVITIES.find(q=>q.key==='coast:pacificSurf');const T=[30,41,42.5,44,46,120,199,215,300,345,352];let i=0;const out=[];
await __run(async()=>a.run(laWorld),356,async t=>{if(i<T.length&&t>=T[i]){const p=keloGroup.position,y=keloGroup.rotation.y,b=carriedObject;for(const [n,d] of [['a',1.57]])await __pic('carry-'+i+n,[p.x+Math.sin(y+d)*7.5,p.y+2.2,p.z+Math.cos(y+d)*7.5],[p.x,p.y+1.4,p.z]);
 if(b){b.updateMatrixWorld(true);const x=new THREE.Box3().setFromObject(b,true),c=x.getCenter(new THREE.Vector3()),w=h=>h.getWorldPosition(new THREE.Vector3()).distanceTo(c)/1.6;out.push([t|0,'palms from its middle m',+w(keloLeftHand).toFixed(2),+w(keloRightHand).toFixed(2),'lowest over his feet m',+((x.min.y-p.y)/1.6).toFixed(2)]);}i++;}});
return out;
