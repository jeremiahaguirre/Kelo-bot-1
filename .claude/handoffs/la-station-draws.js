(async()=>{const o=LA_ORIGIN,out={};for(const [k,e,l] of [['station',[239,9,195],[317,9,133]],['hall',[302,2.8,128],[309,8,152]]]){
 exploreCameraUpdate=()=>{camera.position.set(e[0]+o.x,e[1],e[2]+o.z);controls.target.set(l[0]+o.x,l[1],l[2]+o.z);camera.lookAt(l[0]+o.x,l[1],l[2]+o.z);return true;};
 await new Promise(r=>setTimeout(r,1500));for(let i=0;i<3;i++){exploreCameraUpdate();camera.updateMatrixWorld(true);window.__rw();await new Promise(r=>setTimeout(r,200));}
 const R=renderer,was=R.renderBufferDirect,L=[];R.renderBufferDirect=function(cam,sc,g,m,ob,gr){const p=[];let q=ob;while(q&&q!==laWorld.group&&p.length<4){if(q.name)p.push(q.name);q=q.parent;}
  const st=(()=>{let q=ob;while(q){if(q.name==='la-station')return 1;q=q.parent;}return 0;})();const mm=ob.material&&!Array.isArray(ob.material)?ob.material:m;
  L.push([cam.isPerspectiveCamera?'M':'S',st,p.join('<')||ob.type,mm.color?mm.color.getHexString():'',mm.map?'map':'',ob.castShadow?1:0,(g.index?g.index.count:g.attributes.position.count)/3|0,ob.isInstancedMesh?ob.count:1].join('|'));return was.apply(this,arguments);};
 exploreCameraUpdate();window.__rw();R.renderBufferDirect=was;out[k]=L;}return out;})()
