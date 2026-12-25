const ll=state.vehicles.find(q=>q.kind==='lowloader'),w=state.vehicles.find(q=>/pickup/i.test(q.name)),o=[];await FREE();
const x0=ll.x,z0=ll.z,go=async(to,cap)=>{let d;const t=C.now;llTelescope(ll,to,null).then(q=>d=q,e=>d='E'+e.message);while(d===undefined&&C.now-t<cap*1000)await C.go(1000/30);return d+' ext '+llExt(ll).toFixed(2)+' tractor '+(ll.x-x0).toFixed(2)+' '+((C.now-t)/1000).toFixed(0)+'s says '+state.speechBubble.slice(0,70);};
__put(x0+4,z0+4);const B=parkBody(ll,vehicleMeshes[ll.id]);w.x=x0+13;w.z=z0;w.rotY=Math.PI/2;renderVehicles3D();for(let i=0;i<20;i++)await C.go(33);
o.push('held by the pickup 2 u or so ahead: '+await go(6,120));{const X=vsBoxes(w.id,vehicleMeshes[w.id]);}
o.push('gap '+(Math.abs(w.x-ll.x)));w.x+=60;renderVehicles3D();for(let i=0;i<20;i++)await C.go(33);
o.push('free: '+await go(6,120));o.push('closing: '+await go(0,120));return o.join('\n');
