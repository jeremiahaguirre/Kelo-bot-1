// Washing the solar panel, live: node solar.cjs [wash|bring] [tag] [max s] [lanes]   SITE=_site folder
(async()=>{const W=process.argv[2]||'wash',TAG=process.argv[3]||'sol',MAX=+(process.argv[4]||110),LN=+(process.argv[5]||3);
const h=await require('./h.cjs')(process.env.SITE||'/home/user/Kelo-bot-1/_site',{wait:8000});const p=h.p;console.log(String(await h.season(+(process.env.DAY||150),+(process.env.HOUR||11))));for(let i=0;i<60&&await p.evaluate(()=>skyDarkness()>.3);i++)await p.waitForTimeout(500);console.log('dark',await p.evaluate(()=>skyDarkness()));
await p.evaluate(async([W,LN])=>{for(let i=0;i<100&&!(keloIsFree()&&solarKit.ready);i++)await new Promise(r=>setTimeout(r,100));
 state.toolInventory.unshift('A roof washing kit');choreState().roofKit=W==='wash'?'wall':'post';solarSync();SOLAR_LANES.splice(LN);
 state.botPos=W==='wash'?{x:-1.5,z:-9.5}:{x:19,z:3};state.targetPos={...state.botPos};
 window.TR=[];const P=o=>o.getWorldPosition(new THREE.Vector3());window.WP=[];window.kt=1;const cg=choreGo;choreGo=async(x,z,...a)=>{const t=performance.now(),f=[state.botPos.x,state.botPos.z];const r=await cg(x,z,...a);WP.push([+x.toFixed(2),+z.toFixed(2),r,Math.round(performance.now()-t),+Math.hypot(x-state.botPos.x,z-state.botPos.z).toFixed(2)]);return r;};
 keloEveryFrame(()=>{if(choreRunning!=='solar')return;const g=keloReach.fn?keloReach.fn():null,L=P(keloLeftHand),R=P(keloRightHand),q=keloGroup.position;
  const r={t:performance.now(),up:solarUp.on,m:['ladder','pole','reel'].map(k=>solarKit[k].mode+(solarKit[k].k<1?'~':'')).join('/'),y:q.y,s:state.moodTitle};
  if(g&&g.l)r.l=L.distanceTo(g.l)/1.6*100;if(g&&g.r)r.r=R.distanceTo(g.r)/1.6*100;
  if(solarUp.on){r.fl=Math.hypot(...['x','y','z'].map(a=>P(keloLeftFoot)[a]-solarFeetAt.L[a]))/1.6*100;r.fr=Math.hypot(...['x','y','z'].map(a=>P(keloRightFoot)[a]-solarFeetAt.R[a]))/1.6*100;}
  const last=TR[TR.length-1];if(last){r.dt=r.t-last.t;r.kj=q.distanceTo(last.q);r.pj=solarKit.pole.g.position.distanceTo(last.pp);r.lj=solarKit.ladder.g.position.distanceTo(last.lp);}
  r.q=q.clone();r.pp=solarKit.pole.g.position.clone();r.lp=solarKit.ladder.g.position.clone();TR.push(r);});
 window.RES=null;(W==='wash'?cleanTheSolarPanels('Test'):solarBringHome()).then(r=>RES=r,e=>RES={err:String(e&&e.stack)});},[W,LN]);
const seen=new Set(),t0=Date.now();let lt='';for(;;){await p.waitForTimeout(200);const s=await p.evaluate(()=>({r:RES,p:keloGroup.position.toArray(),y:keloGroup.rotation.y,up:solarUp.on,pp:solarUp.p,m:TR.length?TR[TR.length-1].m:'',t:state.moodTitle,u:solarBrush.u,li:solarBrush.lift,fly:solarKit.fly.position.y}));
 if(s.t!==lt){lt=s.t;console.log(Math.round((Date.now()-t0)/1000),s.t,s.p.map(v=>+v.toFixed(2)).join(),s.m);}
 let tag=s.r?'end':W==='bring'?(s.m.includes('~')?null:s.m.replace(/\//g,'-')):!s.up?(s.m.startsWith('hands/')?'carry':s.fly>.3&&s.fly<.6?'fly':s.m.startsWith('lean~')?'lean':s.m.startsWith('lean/hand')?'pole':null):(s.pp>5&&s.pp<7&&s.li<9?'climb':s.m==='lean/work/wall'&&s.li<.02?(s.u<-.3?'scrubfar':s.u>.4?'scrubnear':null):null);
 if(!process.env.NOSHOT&&tag&&!seen.has(tag)){seen.add(tag);const [x,y,z]=s.p;const f=Math.sin(s.y),c=Math.cos(s.y);
  if(/scrub|climb|end|lean/.test(tag)){await h.shot(TAG+'-'+tag,[x+3.4,y+3.2,z+4.2],[x-1.4,y+.6,z]);if(tag==='scrubfar')await h.shot(TAG+'-side',[x+.3,y+1.6,z+3.4],[x-.3,y+1,z]);}
  else await h.shot(TAG+'-'+tag,[x+4.2,y+2.8,z+3.8],[x-.4,y+1.2,z]);}
 if(s.r||Date.now()-t0>MAX*1000)break;}
console.log(Math.round((Date.now()-t0)/1000)+'s',JSON.stringify(await p.evaluate(()=>{const q=(a)=>{a=a.filter(v=>v!==undefined).sort((x,y)=>x-y);return a.length?[a[a.length>>1],a[Math.floor(a.length*.95)],a[a.length-1]].map(v=>+v.toFixed(1)):null;};
 const G={};for(const r of TR){const k=(r.up?'UP ':'')+r.m;(G[k]=G[k]||[]).push(r);}const O={};for(const k in G)O[k]={l:q(G[k].map(r=>r.l)),r:q(G[k].map(r=>r.r)),f:q(G[k].flatMap(r=>[r.fl,r.fr]))};
 const top=k=>TR.filter(r=>r.dt<40).sort((a,b)=>b[k]-a[k]).slice(0,2).map(r=>[+r[k].toFixed(2),Math.round(r.dt),r.m,r.s]);
 return {res:RES,say:state.speechBubble,busy:state.isBusy,O,kj:top('kj'),pj:top('pj'),lj:top('lj'),dirt:solarDirt(),st:JSON.stringify(state.chores.solar||0).slice(0,60),kit:state.chores.roofKit};}),null,1).replace(/\n\s+(?=[\d\]"nl])/g,' '));
console.log("WP",JSON.stringify(await p.evaluate(()=>WP)));console.log('errs',h.errs);await h.close();process.exit(0)})()
