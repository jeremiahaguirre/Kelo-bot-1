{const U=1.6,seen={};const shapes=()=>{const o=[],k=hvyKey()||hvyRt&&hvyRt.key,a=hvyRt.at;
if(hvyHeld.machine&&k){const s=smtSize(k);o.push(['machine',a.x,a.z,a.ry,s.w/2,s.d/2,0,0.3,s.h-0.1])}
const ang=q=>q.rotation.y;
if(hvyHeld.tug){const t=hvyRt.tug,p=t.position;o.push(['tug',p.x,p.z,ang(t),0.245*U,0.31*U,-0.13*U,0.08,0.42*U])}
for(const s of ['l','r'])if(hvyHeld[s]&&!hvyHeld.machine){const t=hvyRt.pairs[s],p=t.position;o.push(['pair '+s,p.x,p.z,ang(t)-Math.PI/2,0.11*U,0.61*U,0,0.03,0.18])}
if(hvyHeld.jack&&hvyHook&&hvyKitAt('jack').f!=='tug'){const t=hvyRt.jack,p=t.position;o.push(['jack',p.x,p.z,ang(t),0.11*U,0.13*U,0,p.y-wsFloorY(workshopTrip.floor)+0.02,p.y-wsFloorY(workshopTrip.floor)+0.35])}
return o};
let n=0;keloEveryFrame(()=>{if(!lineBusy||!hvyRt||!hvyActs||++n%3||(!hvyHook&&!indoorTrip.path))return;const G=wsGroup.position,y=G.y+wsFloorY(workshopTrip.floor),own=[keloGroup,hvyRt.tug,hvyRt.jack,hvyRt.pairs.l,hvyRt.pairs.r,hvyRt.machine].filter(Boolean),f0=solid.foot,t0=SOLID.TOP;
for(const [nm,x,z,h,hw,hd,oz,y0,y1] of shapes()){const c=Math.cos(h),s=Math.sin(h),W=G.x+x,Z=G.z+z,r=Math.hypot(hw,hd)+Math.abs(oz);const L=solidNear(W-r,y+y0,Z-r,W+r,y+y1,Z+r,own);if(!L.length)continue;solid.foot=y0;SOLID.TOP=y1;const iw=hw-0.09,id=hd-0.09,P=[];for(let u=-1;u<=1.001;u+=0.2){P.push([u*iw,id],[u*iw,-id],[iw,u*id],[-iw,u*id],[0,u*id],[u*iw,0])}
for(const [a,b0] of P){const b=b0+oz,X=W+a*c+b*s,q=Z+b*c-a*s,H=solidRoom(L,X,q,y,0.06);if(H.r){let o=H.r.o,ch=[];while(o&&ch.length<4){ch.push(o.name||o.type+Object.keys(o.userData).slice(0,3).join('+'));o=o.parent}const key=nm+ch.join()+H.r.b.map(v=>Math.round(v*2)).join();const e=seen[key];if(!e){seen[key]=1;console.log('DBG '+(performance.now()/1000).toFixed(1)+' THRU '+nm+' at '+x.toFixed(2)+' '+z.toFixed(2)+' '+h.toFixed(2)+' in '+ch.join('<')+' box '+[0,3,1,4,2,5].map(i=>(H.r.b[i]-(i%3===0?G.x:i%3===2?G.z:y)).toFixed(2)).join(' ')+' at '+(H.x-G.x).toFixed(2)+' '+(H.z-G.z).toFixed(2)+' | '+state.moodTitle.slice(0,46))}else seen[key]++;break}}
solid.foot=f0;SOLID.TOP=t0}})
setTimeout(()=>{},0);window.__thru=seen}
