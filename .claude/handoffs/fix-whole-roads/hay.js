(()=>{ const P=l=>console.log('PROG '+(__clock.now/1000).toFixed(0)+' '+l), f=q=>q?q.map(a=>a.x.toFixed(0)+','+a.z.toFixed(0)).join(' ').slice(0,260):String(q), p=q=>q.x.toFixed(1)+','+q.z.toFixed(1); if(window.__hay) return; window.__hay=1;
 const a=farmDriveWay; farmDriveWay=function(x,y,t,s){ const r=a.apply(this,arguments); if(!s&&state.riding) P('WAY tool '+(+t).toFixed(1)+' '+p(x)+' > '+p(y)+' : '+f(r)); return r; };
 const b=farmGridPath; farmGridPath=function(x,y,t){ const r=b.apply(this,arguments); if(state.riding) P('WALK '+p(x)+' > '+p(y)+' : '+f(r)); return r; };
 const c=farmToolRouteBy; farmToolRouteBy=async function(me,to,near,face){ const at=p(state.botPos), r=await c.apply(this,arguments); P('TOOLROUTE '+at+' > '+p(to)+' : '+(r?(r.out?'OUT ':'')+f(r.filter((q,i)=>i%12===0||i===r.length-1)):'none '+JSON.stringify(farmToolRoute.why))); return r; };
 const d=farmDrive; farmDrive=async function(v,t,...o){ P('DRIVE '+p(v)+' > '+p(t)+' '+JSON.stringify(o)); const r=await d.apply(this,[v,t,...o]); P('DROVE '+r+' '+p(state.botPos)); return r; };
 setInterval(()=>state.riding&&P('at '+p(state.botPos)+' '+state.moodTitle),5000); })();0
