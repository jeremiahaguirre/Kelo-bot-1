#!/bin/bash
# cost.sh <scratch dir> [levels]: what the helicopter costs a frame: shown and taken away in turn (A B B A ...) in the same open game, per level and place, on the pad and in flight. Nothing else may run.
S=$1; PT=8900
for LV in ${2:-fast balanced high}; do PT=$((PT+1)); VW=480 VH=270 TMPDIR=$S bash .claude/handoffs/la-penthouse/up.sh _site $PT $LV
python3 - $PT $LV <<'P'
import sys,json,urllib.request as u
q=lambda d:u.urlopen(u.Request('http://localhost:'+sys.argv[1],json.dumps(d).encode()),timeout=280).read().decode()
JS='''(async()=>{const o=LA_ORIGIN,H=laWorld.heli,out=[],h=H.home,V={street:[230,3.2,30,224,58,-100],beach:[-262,3,75,222,60,-100],pad:[226-16,77,-90,226,72.5,-104],near:[226-2,75,-92,226,73,-104],flight:null},gl=renderer.getContext(),px=new Uint8Array(4),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px),n=NAME;
let v=V[n];if(n==='flight'){Object.assign(H.at,{x:60,y:104,z:-60,yaw:2.6,pitch:0,roll:0});Object.assign(H,{flying:true,gear:0,rpm:1,tied:0,moved:true});laHeliPose(H);const y=2.6,a=y+Math.PI-0.16,p=0.24,r=33;v=[60+Math.cos(a)*Math.cos(p)*r,107.4+Math.sin(p)*r,-60-Math.sin(a)*Math.cos(p)*r,60,107.4,-60]}
window.__cut({cam:[v[0]+o.x,v[1],v[2]+o.z],look:[v[3]+o.x,v[4],v[5]+o.z],f:50});await new Promise(r=>setTimeout(r,1500));const T=[[],[]],C=[0,0],G=[0,0];for(let k=0;k<16;k++){const on=[1,0,0,1][k%4];H.g.visible=H.rings.visible=!!on;for(let i=0;i<3;i++){renderer.info.autoReset=false;renderer.info.reset();const t=performance.now();window.__rw();fin();const d=performance.now()-t;if(i){T[on].push(d);C[on]=renderer.info.render.calls;G[on]=renderer.info.render.triangles}renderer.info.autoReset=true}}
H.g.visible=H.rings.visible=true;const s=[0,1].map(i=>T[i].sort((x,y)=>x-y)),m=a=>a[a.length>>1],q=a=>(a[Math.floor(a.length*.75)]-a[Math.floor(a.length*.25)])/2;
return n+': with '+m(s[1]).toFixed(1)+' ms (+-'+q(s[1]).toFixed(1)+'), without '+m(s[0]).toFixed(1)+' (+-'+q(s[0]).toFixed(1)+'), '+((m(s[1])/m(s[0])-1)*100).toFixed(1)+' %, draws '+C[1]+' / '+C[0]+', triangles '+G[1]+' / '+G[0]})()'''
for n in ('street','beach','pad','near','flight'): print(sys.argv[2],json.loads(q({"eval":JS.replace('NAME',"'"+n+"'")}).split(' errors')[0]) if 1 else 0,flush=True)
P
kill -9 $(cat $S/p$PT); sleep 1; done
