#!/bin/bash
# cost.sh <scratch dir>: what the helicopter costs a frame: shown and taken away in turn (A B B A ...) in the same open game, per level and place. Nothing else may run.
S=$1; PT=8900
for LV in ${2:-fast balanced high}; do PT=$((PT+1)); VW=480 VH=270 TMPDIR=$S bash .claude/handoffs/la-penthouse/up.sh _site $PT $LV
python3 - $PT $LV <<'P'
import sys,json,urllib.request as u
q=lambda d:u.urlopen(u.Request('http://localhost:'+sys.argv[1],json.dumps(d).encode()),timeout=280).read().decode()
JS='''(async()=>{const o=LA_ORIGIN,H=laWorld.heli,out=[],V={street:[230,3.2,30,224,58,-100],beach:[-262,3,75,222,60,-100],pad:[226-16,77,-90,226,72.5,-104],near:[226-2,75,-92,226,73,-104]},gl=renderer.getContext(),px=new Uint8Array(4),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
for(const n in V){const v=V[n];window.__cut({cam:[v[0]+o.x,v[1],v[2]+o.z],look:[v[3]+o.x,v[4],v[5]+o.z],f:50});await new Promise(r=>setTimeout(r,1200));const T=[[],[]],C=[0,0];for(let k=0;k<8;k++){const on=[1,0,0,1,1,0,0,1][k];H.g.visible=H.rings.visible=!!on;for(let i=0;i<3;i++){const a=renderer.info.render.frame;let c=0;renderer.info.autoReset=false;renderer.info.reset();const t=performance.now();window.__rw();fin();const d=performance.now()-t;if(i){T[on].push(d);C[on]=renderer.info.render.calls}renderer.info.autoReset=true}}
H.g.visible=H.rings.visible=true;const m=a=>a.sort((x,y)=>x-y)[a.length>>1];out.push(n+' with '+m(T[1]).toFixed(1)+' ms '+C[1]+' draws, without '+m(T[0]).toFixed(1)+' ms '+C[0])}
const t=performance.now();for(let i=0;i<2000;i++)laHeliTick(laWorld,H,i,.016);out.push('tick '+((performance.now()-t)/2000).toFixed(4)+' ms standing');H.rpm=1;const t2=performance.now();for(let i=0;i<2000;i++)laHeliTick(laWorld,H,i,.016);out.push(((performance.now()-t2)/2000).toFixed(4)+' turning');H.rpm=0;return out.join(' | ')})()'''
print(sys.argv[2],q({"eval":JS}),flush=True)
P
kill -9 $(cat $S/p$PT); sleep 1; done
