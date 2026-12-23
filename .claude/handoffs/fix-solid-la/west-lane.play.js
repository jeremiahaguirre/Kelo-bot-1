const stw=F.site; F.site=null; const V=farmSurveySite(FARM_SITE_CANDIDATES.find(s=>s.id==='west')); 
const H=[],SP=8; const nx=70,nz=80; for(let j=0;j<nz;j++){const r=[];for(let i=0;i<nx;i++){const x=150+i*SP/1.6,z=-160-j*SP;r.push(+getAnalyticalGroundHeight(x,z).toFixed(1));}H.push(r);}
const off=[];for(let j=0;j<nz;j++){const r=[];for(let i=0;i<nx;i++){const x=150+i*SP/1.6,z=-160-j*SP;const o=farmOrigOffLimits(x,z);r.push(o?1:0);}off.push(r);}
await say('LEVEL '+V.y+' WHY '+[...new Set(off.flatMap((r,j)=>r.map((v,i)=>v?farmOrigOffLimits(150+i*5,-160-j*8):null)).filter(Boolean))].join(';'));
await say('H '+JSON.stringify(H)); await say('OFF '+JSON.stringify(off.map(r=>r.join(''))));
const T=worldObstacles.filter(o=>o.x>150&&o.x<330&&o.z<-160&&o.z>-760).map(o=>[Math.round(o.x),Math.round(o.z),+(o.r||0).toFixed(1),o.tree?1:0]); await say('OBS '+JSON.stringify(T)); 
F.site=stw; F.land.lane=0; const e=[]; for(let s=0;s<=8;s+=1) e.push(getAnalyticalGroundHeight(312+s,-24+s/4).toFixed(2)); F.land.lane=1; const e2=[]; for(let s=0;s<=8;s+=1) e2.push(getAnalyticalGroundHeight(312+s,-24+s/4).toFixed(2)); await say('site '+stw.id+' lane off '+e+' | on '+e2);
