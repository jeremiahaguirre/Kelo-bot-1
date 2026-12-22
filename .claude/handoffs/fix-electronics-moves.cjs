// Layout A: can each machine be brought from the lift to its place? node fix-electronics-moves.cjs <layoutA probe output.json>
// The machine as its real rectangle on skates or a pallet truck: any direction, turned on the spot in 5 degree steps, 5 cm
// grid (0.08 units), against the real boxes, walls, rails, columns and masts. The room to spare is the widest margin all round.
const fs=require('fs'),t=fs.readFileSync(process.argv[2],'utf8'),D=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)),B=D.boxes,u=1.6;
const fixed=[[-9,-3.9,-9,9],[-9,9,-9,-7.35],[-9,9,7.35,9],[7.85,9,-9,9],[-4.06,-3.84,-6.11,-5.89],[3.54,3.76,-6.11,-5.89],[3.54,3.76,-2.11,-1.89],[3.54,3.76,1.89,2.11],[3.54,3.76,5.89,6.11],[3.53,3.85,6.14,6.46],
 [3.65,3.85,-2.2,3.1],[3.65,3.85,5.8,7.35],[3.65,7.85,-2.2,-2.0]];
const M={oven:[2.0,1.4,0],juki:[1.5,1.81,0],dek:[2.06,1.5,0],aoi:[0.975,1.2,90],wave:[1.0,0.7,180],mill:[0.68,0.8,90],laser:[0.973,0.765,90]};
const shared=['esd','scopebench','elparts','testbench','wave'],small=['aoi','mill','laser','encl','gloves'];
function path(key,obst,m){ const [w,d,r0]=M[key],hw=w*u/2+m,hd=d*u/2+m,O=fixed.concat(obst.filter(k=>k!==key).map(k=>B[k])),st=0.08,x0=-3.9,z0=-7.35,nx=148,nz=184,na=36;
 const hit=(x,z,a)=>{ const c=Math.cos(a),s=Math.sin(a),ex=Math.abs(c)*hw+Math.abs(s)*hd,ez=Math.abs(s)*hw+Math.abs(c)*hd; for(const b of O){ if(x+ex<=b[0]+1e-6||x-ex>=b[1]-1e-6||z+ez<=b[2]+1e-6||z-ez>=b[3]-1e-6) continue; const cx=(b[0]+b[1])/2-x,cz=(b[2]+b[3])/2-z,bw=(b[1]-b[0])/2,bd=(b[3]-b[2])/2; const p=Math.abs(cx*c-cz*s),q=Math.abs(cx*s+cz*c); if(p<hw+bw*Math.abs(c)+bd*Math.abs(s)-1e-6&&q<hd+bw*Math.abs(s)+bd*Math.abs(c)-1e-6) return true; } return false; };
 const b=B[key],gx=(b[0]+b[1])/2,gz=(b[2]+b[3])/2,G=[Math.round((gx-x0)/st),Math.round((gz-z0)/st)],seen=new Uint8Array(nx*nz*na),free=new Int8Array(nx*nz*na),from=new Int32Array(nx*nz*na).fill(-1),id=(i,j,a)=>(j*nx+i)*na+a,q=[];
 const ok=(i,j,a)=>{ const k=id(i,j,a); if(!free[k]) free[k]=hit(x0+i*st,z0+j*st,a*Math.PI/18/2*2)?-1:1; return free[k]>0; };
 const si=Math.round((5.85-x0)/st),sj=Math.round((4.45-z0)/st); for(let a=0;a<na;a++) if(ok(si,sj,a)){ seen[id(si,sj,a)]=1; q.push([si,sj,a]); }
 const want=((r0/10)%18+18)%18; // (within one grid step of its place, turned as it stands; the last few cm are slid straight in)
 for(let h=0;h<q.length;h++){ const [i,j,a]=q[h]; if(Math.abs(i-G[0])<=1&&Math.abs(j-G[1])<=1+Math.ceil((m+0.02)/st)&&a%18===want%18){ let k=id(i,j,a),turn=0,len=0,P=[]; while(from[k]>=0){ const f=from[k]; if(f%na!==k%na) turn++; else len+=st; k=f; P.push(k); } return {turns:turn*10,m:+(len/u).toFixed(1)}; }
  for(const [di,dj,da] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){ const I=i+di,J=j+dj,A=(a+da+na)%na; if(I<0||J<0||I>=nx||J>=nz) continue; const k=id(I,J,A); if(seen[k]||!ok(I,J,A)) continue; seen[k]=1; from[k]=id(i,j,a); q.push([I,J,A]); } }
 return null; }
const out={}; const run=(key,obst)=>{ for(const cm of [15,10,5,3,1,0]){ const p=path(key,obst,cm/100*u); if(p) return `${cm} cm all round, ${p.m} m, turned ${p.turns} deg`; } return 'NO WAY'; };
const order=['oven','juki','dek']; order.forEach((k,i)=>{ out[k+' (benches there, side row not yet)']=run(k,shared.concat(order.slice(0,i))); });
order.forEach(k=>{ out[k+' taken out later, all else in place']=run(k,shared.concat(small,order)); });
['aoi','mill','laser','wave'].forEach(k=>{ out[k+' last']=run(k,shared.concat(small,order)); });
console.log(JSON.stringify(out,null,1));
