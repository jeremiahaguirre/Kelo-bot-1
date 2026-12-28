// the shot as the shift fires it: a row of holes, the face, the ground going; pictures at 0.3, 1, 3, 8 s and the crusher
const Q=quarryState();Object.assign(Q,{stage:5,face:4,benches:3,shifts:12,startedAt:Date.now(),shiftWork:{},crush:undefined});quarryRefresh();__put(-190,-190);
for(let i=0;i<90;i++)await C.go(1000/30);
const face=quarryShotFace(Q),row=quarryRowPlan(Q).map(p=>({x:p.hole.x,z:p.hole.z})),V=window.__opt.far?[[-190,16,-190],[-240,5,-240],50]:[[-212,15,-200],[-243,6,-243],50];
out.push('face '+JSON.stringify(face)+' row '+row.length);
const shotOpts={row,out:{x:QUARRY_MOUTH.x-face.x,z:QUARRY_MOUTH.z-face.z},foot:SITE.quarry.floorY,edge:(Q.holes=row,quarryRowEdge(Q))};delete Q.holes;out.push('edge '+shotOpts.edge.toFixed(2));
await shoot('0before',...V);blastEffect(face,shotOpts);Q.notch=1;Q.shiftWork.blasted=true;
const T0=C.now,at=window.__opt.at||{'1at03':300,'2at1':1000,'3at3':3000,'4at8':8000,'5at15':15000};
const level=SITE.quarry.floorY,r=4.5;let cut=0;
while(C.now-T0<15200){await C.go(1000/30);const t=C.now-T0;if(cut<6&&t>cut*250){for(let gz=Math.floor((face.z-r)/EARTH_CELL);gz<=Math.floor((face.z+r)/EARTH_CELL);gz++)for(let gx=Math.floor((face.x-r)/EARTH_CELL);gx<=Math.floor((face.x+r)/EARTH_CELL);gx++){const cx=(gx+.5)*EARTH_CELL,cz=(gz+.5)*EARTH_CELL,d=Math.hypot(cx-face.x,cz-face.z);if(d>r)continue;const want=level+Math.max(0,d-r*.6)*.35,h=getAnalyticalGroundHeight(cx,cz);if(h>want+.02)earthSet(gx,gz,earthCell(gx,gz)-(h-want)/(6-cut));}earthVersion++;earthDirty(face.x,face.z,r+1);earthFlush(true);if(cut%3===2)blastValleyRedraw(face,r);cut++;}
for(const n in at)if(t>=at[n]){delete at[n];await shoot(n,...V);}}
Q.shiftWork={};Q.crush={tipped:Date.now(),until:Date.now()+1e8};for(let i=0;i<60;i++)await C.go(1000/30);await shoot('6crush',[-172,13,-188],[-184,6,-205],50);
