function exploreJoinW(boxes) {
      const out = [], thin = [];
      for (const b of boxes) {
        if (!(b.hw > 0) || !(b.hd > 0) || Math.max(b.hw, b.hd) < 1.5) continue;
        if (Math.min(b.hw, b.hd) >= 0.9) { out.push({ x: b.x, z: b.z, hw: b.hw, hd: b.hd, rot: b.rot || 0, parts: [b] }); continue; }
        const c = Math.abs(Math.cos(b.rot || 0)), n = Math.abs(Math.sin(b.rot || 0)), w = b.hw * c + b.hd * n, d = b.hw * n + b.hd * c;
        thin.push({ b, x0: b.x - w, x1: b.x + w, z0: b.z - d, z1: b.z + d, seen: false });
      }
      for (const t of thin) {
        if (t.seen) continue;
        t.seen = true; const set = [t]; let x0 = t.x0, x1 = t.x1, z0 = t.z0, z1 = t.z1;
        for (let i = 0; i < set.length; i++) for (const o of thin) if (!o.seen && o.x0 < set[i].x1 + 0.8 && o.x1 > set[i].x0 - 0.8 && o.z0 < set[i].z1 + 0.8 && o.z1 > set[i].z0 - 0.8) { o.seen = true; set.push(o); x0 = Math.min(x0, o.x0); x1 = Math.max(x1, o.x1); z0 = Math.min(z0, o.z0); z1 = Math.max(z1, o.z1); }
        // (a wall alone, or so long a row that it is a yard's wall and no building: each by itself)
        if (set.length > 1 && x1 - x0 < 70 && z1 - z0 < 70) out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, rot: 0, parts: set.map(q => q.b) });
        else for (const { b } of set) out.push({ x: b.x, z: b.z, hw: b.hw, hd: b.hd, rot: b.rot || 0, parts: [b] });
      }
      return out;
    }
try{ const N=(...a)=>window.__notes.push(a.join(' ')); const btn=m=>document.querySelector(`[data-explore-mode="${m}"]`).click(), key=(c,d)=>document.body.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c.replace('Key','').toLowerCase(),bubbles:true}));
const R=new THREE.Raycaster(), dirs=[]; for(const x of[-0.7,0,0.7])for(const y of[-0.55,0,0.55])dirs.push([x,y]); let M=null,last=null,n=0;
const upd=exploreCameraUpdate; const inBox=(c)=>{ for(const b of exploreWallBoxes()){ if(!(b.hw>0.9&&b.hd>0.9))continue; const cs=Math.cos(b.rot||0),sn=Math.sin(b.rot||0),x=c.x-b.x,z=c.z-b.z; if(Math.abs(x*cs-z*sn)<b.hw&&Math.abs(x*sn+z*cs)<b.hd&&c.y<(exploreRoofOf(b)??-99)-0.3)return b; } if(typeof laInLaArea==='function'&&laInLaArea(c.x,c.z))for(const b of laCamBuildingBoxes())if(Math.abs(c.x-b.x)<b.hw&&Math.abs(c.z-b.z)<b.hd&&c.y<b.roof-0.3)return b; return null; };
const f1=v=>[v.x,v.y,v.z].map(a=>a.toFixed(1)).join();
exploreCameraUpdate=function(){ const r=upd.apply(this,arguments); if(!M)return r; const c=camera.position,t=controls.target,lag=c.distanceTo(t)-exploreCam.goal.dist; M.lag=Math.max(M.lag,lag); M.n++; const st=last?c.distanceTo(last.c):0, dir=new THREE.Vector3().subVectors(t,c).normalize(), turn=last?Math.acos(Math.min(1,dir.dot(last.dir)))*57.3:0; if(st>1.5){M.big++; if(M.said++<(window.SAY||3)){ const b=inBox(t)||inBox(last.c); N('  LEAP',st.toFixed(1),f1(last.c),'->',f1(c),'target',f1(t),'hard',last.h.toFixed(2),'->',(exploreCam.adj.hard).toFixed(2),'bld',last.b.toFixed(2),'->',exploreCam.adj.bld.toFixed(2),'box',b?[b.x,b.z,b.hw,b.hd].map(a=>a.toFixed(1)).join()+' roof '+(b.roof!==undefined?b.roof:exploreRoofOf(b)):'-'); } } M.step=Math.max(M.step,st); M.turn=Math.max(M.turn,turn); last={c:c.clone(),dir,h:exploreCam.adj?exploreCam.adj.hard:1,b:exploreCam.adj?exploreCam.adj.bld:0}; if(inBox(c))M.inn++; M.near=Math.min(M.near,c.distanceTo(t)); if(window.TR)M.tr.push([t.x,t.y,t.z,c.x,c.y,c.z,exploreCam.adj.hard,exploreCam.adj.bld].map(a=>+a.toFixed(2)));
 if(n++%3)return r; camera.updateMatrixWorld(); let near=0; const L=exploreArmMeshes({x:c.x,y:c.y,z:c.z},3); if(L.length)for(const[x,y]of dirs){ R.setFromCamera(new THREE.Vector2(x,y),camera); R.near=0; R.far=2.2; const h=R.intersectObjects(L,false); if(h.some(q=>exploreArmShownSolid(q.object)))near++; } if(near>=8)M.wall+=0.1; return r; };

const fly=async(name,x,z,yaw,s,dist=8)=>{ exploreLetGo(); const g=exploreCam.goal,cu=exploreCam.cur; for(const q of[g,cu]){ q.target.set(x,getAnalyticalGroundHeight(x,z)+0.4,z); q.yaw=yaw; q.pitch=0.3; q.dist=dist; } exploreCam.arm=null; exploreCam.lastInput=Date.now(); await wait(1200); M={lag:0,step:0,wall:0,n:0,big:0,said:0,turn:0,inn:0,near:99,tr:[]}; last=null; for(let i=0;i<s*2;i++){key('KeyW',true);await wait(500);} key('KeyW',false); const m=M; M=null; if(window.TR)(window.__tr||(window.__tr={}))[name]=m.tr; N('FLY',name,'lag',m.lag.toFixed(1),'wall s',m.wall.toFixed(1),'step',m.step.toFixed(2),'leaps',m.big,'turn',m.turn.toFixed(0),'in a building s',(m.inn/30).toFixed(1),'nearest',m.near.toFixed(1),'to',controls.target.toArray().map(a=>a.toFixed(0)).join()); };
btn('explore'); await wait(2500); const P=Math.PI; exploreNearBuildings({x:400,y:0,z:-90},60);
for(let i=0;i<60;i++){for(const[x,z]of[[400,-90],[340,-60],[-200,-225],[130,-170],[0,0]])exploreNearBuildings({x,y:0,z},60);await wait(50);}
await fly('farm sheds',340,-60,-P/2,9); await fly('farm barns',370,-40,0,10); 
// straight through the middle of the biggest buildings of each place, both ways
const big=(x,z,r,n)=>{const o=[];for(const b of exploreJoinW(exploreWallBoxes()).filter(b=>Math.hypot(b.x-x,b.z-z)<r&&!exploreArmHere(b.x,b.z)&&Math.min(b.hw,b.hd)>1.5).sort((a,b)=>b.hw*b.hd-a.hw*a.hd)){ if(o.every(q=>Math.hypot(q.x-b.x,q.z-b.z)>14))o.push(b); if(o.length>=n)break; } return o;};
for(const[nm,x,z,r,n]of[['farm',400,-90,110,5],['quarry',-200,-225,90,2],['air',110,-150,80,2],['town',-10,0,60,3]]) for(const b of big(x,z,r,n)){ await fly(nm+' '+b.x.toFixed()+','+b.z.toFixed()+' ew',b.x-b.hw-12,b.z,-P/2,(2*b.hw+26)/10.8); await fly(nm+' ns',b.x,b.z+b.hd+12,0,(2*b.hd+26)/10.8); }
}catch(e){window.__notes.push('ERR '+e.stack);} window.__over=true; return 1;
