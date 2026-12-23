(async()=>{ const go=p=>{let d=null;p.then(v=>d=[v],e=>d=['ERR '+e.stack]);return (async()=>{const C=window.__clock;for(let i=0;i<40000&&!d;i++)await C.go(1000/30);return d?d[0]:'never';})();};
await go(wait(3000)); const S=farmSite(),out=['site '+JSON.stringify(S)]; const T=farmImplParked();
for(let dm=108;dm>=54;dm--){let r=String(dm).padStart(3)+' ';for(let xm=0;xm<=84;xm+=1){const p=farmWorld(xm+.5,dm+.5);let c='.';if(farmTooSteep(p.x,p.z))c='/';for(const o of worldObstacles){if(obstacleProbe(o,p.x,p.z).d<0.1){c='#';break;}}
 for(const b of T){const dx=p.x-b.x,dz=p.z-b.z;if(Math.abs(dx*b.ux+dz*b.uz)<b.hl&&Math.abs(-dx*b.uz+dz*b.ux)<b.hw)c=(b.key||'?')[0];} for(const q of state.vehicles){if(Math.hypot(q.x-p.x,q.z-p.z)<2)c='V';} r+=c;}out.push(r);}
out.push(T.map(b=>b.key+' '+b.hl.toFixed(1)+'x'+b.hw.toFixed(1)).join(', ')); return out.join('\n'); })()
