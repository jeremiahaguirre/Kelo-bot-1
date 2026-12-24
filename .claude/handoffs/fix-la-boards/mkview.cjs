// makes board-view.cjs out of scripts/follow-walks.cjs: the real electronics job in Follow; is the board (or what his hands are at) hidden by his own body?
const fs=require('fs'),R=require('path').join(__dirname,'../../../scripts/');let s=fs.readFileSync(R+'follow-walks.cjs','utf8');
const a=s.indexOf("  let inside = 0, near = 0"),b=s.indexOf("  await browser.close(); srv.close();\n})()");
const loop=`
  const T={},t0=Date.now(),PICS=(process.env.PICS||'').split(',').filter(Boolean),shot={};let n=0;
  for(;Date.now()-t0<+(process.env.SECS||240)*1000;n++){
    const r=await page.evaluate(async()=>{__nodraw=true;await __frames(6);if(__end!==null)return null;if(!indoorTrip.active||workshopTrip.floor!==2||indoorTrip.path)return {skip:1};
      camera.updateMatrixWorld();keloGroup.updateWorldMatrix(true,true);const V=()=>new THREE.Vector3(),w=o=>o.getWorldPosition(V()),E=camera.position.clone(),me=keloGroup.position;
      const L=w(keloLeftHand),RH=w(keloRightHand);let b=elFindBoard()||(typeof carriedObject!=='undefined'&&carriedObject)||null,what='board',P=[];
      if(b){const B=new THREE.Box3().setFromObject(b),c=B.getCenter(V());if(Math.hypot(c.x-me.x,c.z-me.z)<1.7&&Math.abs(c.y-me.y-1.5)<1.6)P=[c,V().set(B.min.x,c.y,B.min.z),V().set(B.max.x,c.y,B.max.z),V().set(B.min.x,c.y,B.max.z),V().set(B.max.x,c.y,B.min.z)]}
      if(!P.length){what='hands';P=[L,RH,L.clone().lerp(RH,0.5)]}
      const caps=[];const hip=w(keloBody),head=w(keloHead);caps.push([hip,head.clone().add(V().set(0,-0.35,0)),0.3],[head.clone(),head.clone().add(V().set(0,0.12,0)),0.27]);
      const seg=(p,q,a,b,r)=>{let m=9;for(let i=0;i<=30;i++){const x=p.clone().lerp(q,i/30),ab=b.clone().sub(a),t=Math.max(0,Math.min(1,x.clone().sub(a).dot(ab)/(ab.lengthSq()||1)));m=Math.min(m,x.distanceTo(a.clone().addScaledVector(ab,t)))}return m<r};
      const hid=P.filter(p=>caps.some(c=>seg(E,p,c[0],c[1],c[2]))).length/P.length;
      const v=P[0].clone().project(camera);
      return {what,hid,off:Math.abs(v.x)>1||Math.abs(v.y)>1||v.z>1?1:0,t:state.moodTitle||state.speechBubble||'',side:+fcamWrapAngle(exploreCam.cur.yaw-keloGroup.rotation.y-Math.PI).toFixed(2),d:+E.distanceTo(w(keloHead)).toFixed(2)};});
    if(!r)break;if(r.skip)continue;const k=r.t.slice(0,60)+' ('+r.what+')',q=T[k]||(T[k]={n:0,hid:0,off:0,side:0,near:9});q.n++;if(r.hid>0.5)q.hid++;q.off+=r.off;q.side+=r.side;q.near=Math.min(q.near,r.d);
    const hit=PICS.find(p=>r.t.includes(p)&&(shot[p]||0)<1&&q.n===6);if(hit){shot[hit]=1;const u=await page.evaluate(()=>{__nodraw=false;for(let j=0;j<3;j++){if(postComposer)postComposer.render();else renderer.render(scene,camera)}__nodraw=true;return renderer.domElement.toDataURL('image/jpeg',0.85)});fs.writeFileSync(path.join(OUT,hit.replace(/\\W+/g,'-')+'.jpg'),Buffer.from(u.split(',')[1],'base64'))}
  }
  let N=0,H=0,F=0;for(const [k,q] of Object.entries(T)){N+=q.n;H+=q.hid;F+=q.off;console.log(String(Math.round(100*q.hid/q.n)).padStart(4)+' % hidden, off picture '+Math.round(100*q.off/q.n)+' %, '+(q.n*0.2).toFixed(0)+' s, side '+(q.side/q.n).toFixed(2)+', lens nearest '+q.near+'  '+k)}
  console.log('ALL',N*0.2,'s standing, hidden',(100*H/N).toFixed(0)+' %, off',(100*F/N).toFixed(0)+' %; end',await page.evaluate(()=>String(window.__end)),'page errors',errors.length,'took',Math.round((Date.now()-t0)/1000),'s');
`;
s=s.replace("state.cameraMode = 'follow';","state.cameraMode = 'follow'; if (state.workshop) delete state.workshop.line;");s=s.replace('window.__boxes = {}; window.__leg = 0; window.__n = 1;','elGameMin = () => 2500; window.__boxes = {}; window.__leg = 0; window.__n = 1;');const a2=s.indexOf('  let inside = 0, near = 0'),b2=s.indexOf('  await browser.close(); srv.close();\n})()');
fs.writeFileSync(process.argv[2],s.slice(0,a2)+loop+s.slice(b2));
