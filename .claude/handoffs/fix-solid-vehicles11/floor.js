await FREE();const o=[];
for(const [x,z] of [[41.1,-4.4],[41.3,-2.9],[37.9,0],[36,-3],[34.7,-11.6],[31.3,-13.2],[29.5,-6.5],[28,-6],[24,-6]]){
 const rc=new THREE.Raycaster(new THREE.Vector3(x,1.2,z),new THREE.Vector3(0,-1,0),0,3);rc.camera=camera;
 const L=rc.intersectObjects(scene.children,true).filter(h=>{for(let q=h.object;q;q=q.parent)if(!q.visible||q===keloGroup)return false;return true;}).slice(0,5).map(h=>{const n=[];for(let q=h.object;q&&q!==scene;q=q.parent)n.push(q.name||Object.keys(q.userData).slice(0,2).join('+')||q.type);const m=h.object.material;return h.point.y.toFixed(3)+' '+n.join('<').slice(0,70)+' '+((m&&m.name)||(m&&m.color&&m.color.getHexString()))+' ny'+(h.face?h.face.normal.y.toFixed(1):'')});
 o.push([x,z]+' ground '+getAnalyticalGroundHeight(x,z).toFixed(3)+' keloFloor '+keloFloorAt(x,z).toFixed(3)+(typeof wheelFloorAt==='function'?' wheel '+wheelFloorAt(x,z):'')+'\n   '+L.join('\n   '));}
return o.join('\n');
