// node cars.cjs <name=site> <level> <seed> [game s]: LA's cars by themselves: touches (checker), jams, distance, crossings passed, cost
const D=(process.env.CHK||'/home/user/chk/scripts')+'/'; const {chromium}=require('playwright'); const P=require(D+'solid-parts-out.cjs'); const chk=require(D+'solid-check.cjs'); const {serve}=require(D+'perf-lib.cjs');
const [ns,level,seed,secs]=process.argv.slice(2),[nm,site]=ns.split('='); process.env.SEED=seed; process.env.LEVEL=level;
const src=P.latown2.play.toString(), body=src.slice(src.indexOf('await ensureLaLoaded'),src.lastIndexOf('}')).replace('await wait(arg.ms);',`
 const T=laWorld.traffic,cs=T.cars,n=cs.length,dist=cs.map(()=>0),still=cs.map(()=>0),long=cs.map(()=>0),last=cs.map(d=>d.s),pass=[0],why={};let us=0,fr=0,hard=0;const cr=new Set();
 const f0=laDrive;laDrive=function(W,d,dt){const t=S.real();f0(W,d,dt);us+=S.real()-t;};
 const pv=cs.map(d=>d.v),jump=[0];const t0=performance.now();let lt=t0;const was=cs.map(d=>d.route.cross.map(c=>c.passed));
 while(performance.now()-t0<arg.ms){await wait(33);const t=performance.now(),dt=(t-lt)/1000;lt=t;fr++;cs.forEach((d,i)=>{let q=d.s-last[i];if(q<-1)q+=d.route.lapLen;last[i]=d.s;dist[i]+=q;if(q>1.6)jump[0]++;if(d.v<0.05){still[i]+=dt;if(still[i]>long[i]){long[i]=still[i];why[i]=d.why;}}else still[i]=0;if((pv[i]-d.v)/dt>10.5)hard++;pv[i]=d.v;d.route.cross.forEach((c,k)=>{if(c.passed&&!was[i][k]){pass[0]++;cr.add(c.c.x.toFixed()+','+c.c.z.toFixed());}was[i][k]=c.passed;});});}
 laDrive=f0;return JSON.stringify({n,m:Math.round(dist.reduce((a,b)=>a+b)/1.6),pass:pass[0],crossings:cr.size,longest:+Math.max(...long).toFixed(1),why:why[long.indexOf(Math.max(...long))],jump:jump[0],hard,usPerFrame:Math.round(us*1000/fr)});`);
P.latown2.play=new Function('return async ({ step, arg, wait, free, own, S }) => {'+body+'}')(); P.latown2.arg={ms:1000*(+secs||240)};
(async()=>{const s=await serve(site),b=await chromium.launch();const r=await chk.run(b,'http://127.0.0.1:'+s.address().port,'latown2');const c={};(r.hits||[]).forEach(h=>{c[h.how]=c[h.how]||[0,0];c[h.how][0]+=h.s;c[h.how][1]=Math.max(c[h.how][1],h.cm)});
console.log(nm,level,'seed',seed,r.game+'s',(r.fail||'')+r.log.map(l=>l.end).join(' '),'| touches (s, cm):',Object.entries(c).map(([k,v])=>k+' '+v[0].toFixed(1)+' '+v[1]).join('; ')||'none','| page errors',r.errors.length,r.level);await b.close();process.exit()})();
