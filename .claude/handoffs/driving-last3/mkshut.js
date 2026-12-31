const fs=require('fs');
// all the ground of the map gone over in squares of 0.3 by his own body: the pieces of it nothing leads out of (doors count as open), and what stands round them.
// box: x0,x1,z0,z1. Then the ones where he might be put: said with the names of what shuts them in
const run=(x0,x1,z0,z1,wait0)=>`(async()=>{ const P=l=>console.log('PROG '+l); await wait(${wait0}); for(let i=0;i<4;i++){ solid.restTill=0; let n=0; while(!solidScanFrame(50)&&n++<400); }
 const C=0.3,R=SOLID.R,X0=${x0},Z0=${z0},W=Math.ceil((${x1}-X0)/C),H=Math.ceil((${z1}-Z0)/C),T=20,free=new Uint8Array(W*H),lvl=new Float32Array(W*H); const real=__clock.real, t0=real(); let asked=0; const nm=o=>{const c=[];for(let q=o;q&&q!==scene&&c.length<5;q=q.parent)if(q.name&&!/^(Scene|body)$/.test(q.name))c.push(q.name);return c.join('<')||o.type;};
 const f0=solid.foot; solid.foot=SOLID.FOOT;
 for(let a=0;a<W;a+=T) for(let b=0;b<H;b+=T){ const cx=X0+(a+T/2)*C, cz=Z0+(b+T/2)*C, any=solidNear(cx-T*C/2-0.4,-50,cz-T*C/2-0.4,cx+T*C/2+0.4,200,cz+T*C/2+0.4,solidOwn()).filter(r=>!solidDoor(r.o)&&!solidVehicle(r.o)&&!(r.o.userData.solidPass));
  for(let i=a;i<Math.min(W,a+T);i++) for(let j=b;j<Math.min(H,b+T);j++){ const k=i*H+j,x=X0+(i+.5)*C,z=Z0+(j+.5)*C; if(!any.length){ free[k]=1; lvl[k]=NaN; continue; } const y=keloFloorAt(x,z); lvl[k]=y; const li=any.filter(r=>r.b[0]<x+R&&r.b[3]>x-R&&r.b[2]<z+R&&r.b[5]>z-R&&r.b[1]<y+SOLID.TOP&&r.b[4]>y+SOLID.FOOT); asked++; free[k]=!li.length||(solidRoom(li,x,z,y,R).d>=R-1e-3&&!solidWithin(li,x,z,y))?1:0; } }
 P('LOOKED '+W+'x'+H+' asked '+asked+' in '+((real()-t0)/1000).toFixed(0)+' s');
 const comp=new Int32Array(W*H),L=[]; for(let s=0;s<W*H;s++){ if(!free[s]||comp[s]) continue; const id=L.length+1,q=[s]; comp[s]=id; for(let n=0;n<q.length;n++){ const k=q[n],i=Math.floor(k/H),j=k%H; for(const m of [i>0?k-H:-1,i<W-1?k+H:-1,j>0?k-1:-1,j<H-1?k+1:-1]) if(m>=0&&free[m]&&!comp[m]){ comp[m]=id; q.push(m); } } L.push(q); }
 L.sort((a,b)=>b.length-a.length); P('PIECES '+L.length+' main '+L[0].length);

 // each once more on squares of 0.1: out of it to the big piece?
 const fine=(x,z)=>{ const c=0.1,seen=new Map(),q=[[0,0]],tiles=new Map(); seen.set('0,0',null); const li=(X,Z)=>{ const k=Math.floor(X/3)+','+Math.floor(Z/3); let l=tiles.get(k); if(!l){ l=solidNear(Math.floor(X/3)*3-.4,-50,Math.floor(Z/3)*3-.4,Math.floor(X/3)*3+3.4,200,Math.floor(Z/3)*3+3.4,solidOwn()).filter(r=>!solidDoor(r.o)&&!solidVehicle(r.o)); tiles.set(k,l); } return l; };
  let y0=keloFloorAt(x,z); for(let n=0;n<q.length&&n<60000;n++){ const [i,j]=q[n],X=x+i*c,Z=z+j*c,gi=Math.floor((X-X0)/C),gj=Math.floor((Z-Z0)/C); if(comp[gi*H+gj]===mainId) return 'OUT after '+n; if(Math.hypot(X-x,Z-z)>45) return 'FAR'; for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){ const k=(i+u)+','+(j+v); if(seen.has(k)) continue; const a=X+u*c,b=Z+v*c,y=keloFloorAt(a,b),l=li(a,b).filter(r=>r.b[1]<y+SOLID.TOP&&r.b[4]>y+SOLID.FOOT); if(l.length&&solidRoom(l,a,b,y,R).d<R-0.012){ seen.set(k,1); continue; } seen.set(k,1); q.push([i+u,j+v]); } } return 'SHUT '+(q.length*c*c).toFixed(1)+' m2 of ground'; };
 const mainId=comp[L[0][0]]; let shown=0;
 for(const q of L.slice(1)){ let ax=0,az=0,edge=false; for(const k of q){ const i=Math.floor(k/H),j=k%H; ax+=i;az+=j; if(!i||!j||i===W-1||j===H-1) edge=true; } if(edge||q.length<2) continue; const mid=q[Math.floor(q.length/2)],x=X0+(Math.floor(mid/H)+.5)*C,z=Z0+(mid%H+.5)*C,y=keloFloorAt(x,z),r=Math.sqrt(q.length)*C/2+0.8,by=new Map(); for(const rr of solidNear(x-r,y+SOLID.FOOT,z-r,x+r,y+SOLID.TOP,z+r,solidOwn())) by.set(nm(rr.o).slice(0,70),1);
  let pl='?'; try{ pl=pointBlocked(x,z,{x:999,z:999})?'blocked':'free'; }catch(e){} const how=fine(x,z); if(/^OUT/.test(how)){ shown++; continue; } P('POCKET '+how+' '+q.length+' cells at '+x.toFixed(1)+','+z.toFixed(1)+' y '+y.toFixed(1)+' planner '+pl+' by '+[...by.keys()].slice(0,5).join(' ; ')); }
 P('narrow only: '+shown); solid.foot=f0; return 'true done'; })()`;
const O={}; const add=(k,b,o,w=1500)=>O[k]={run:run(...b,w),day:200,hour:9,...o};
add('s:home',[-60,180,-175,30],{prep:'farm'}); add('s:farm',[180,480,-200,40],{prep:'farm'});
add('s:north',[-60,180,-420,-170],{prep:'farm'}); add('s:la1',[0,1,0,1],{prep:'la'});
fs.writeFileSync(__dirname+'/shut.json',JSON.stringify(O));
