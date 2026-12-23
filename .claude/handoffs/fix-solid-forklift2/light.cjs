// node light.cjs <site> 0|1 out.json : the lighthouse's first stage, all its bags of concrete (28 pallets) or all its blocks (20), to the end
const PARTS=require('./scripts/solid-parts.cjs'),{run}=require('./scripts/solid-check.cjs'),{serve}=require('./scripts/perf-lib.cjs'),{chromium}=require('playwright'),fs=require('fs');
let src=PARTS.l14.play.toString(); const sw=(a,b)=>{if(!src.includes(a))throw new Error('not found '+a);src=src.split(a).join(b);};
sw("{ m: { ask: '56 bags of concrete mix (80 lb)', haul: { n, unit: 'bags', pallet: 56, barrow: 2, hand: 1 } }, item: null }","{ m: MEGA_BUILDS.find(b => b.id === id).stages[0].materials[n], item: null }"); sw('wait(1000000)','wait(20000000)'); sw('1500000','20000000');
sw('const r = await megaHaulLoads',"const tick = setInterval(() => { S0.prog = JSON.stringify(p.work.hauled) + ' charge ' + v.charge; }, 5000); const r = await megaHaulLoads");
Object.assign(PARTS.l14,{arg:{jobs:[['mega','lighthouse',+process.argv[3]]]},game:20000,play:{toString:()=>src}});
(async()=>{const srv=await serve(require('path').resolve(process.argv[2])),b=await chromium.launch();const r=await run(b,'http://127.0.0.1:'+srv.address().port,'l14');fs.writeFileSync(process.argv[4],JSON.stringify([r]));
const V=r.hits.filter(h=>h.vehicle),he=r.hits.filter(h=>!h.vehicle&&!/^(seated|lying|boarding|on stairs)/.test(h.how));const s=l=>l.reduce((a,h)=>a+h.s,0).toFixed(1);
console.log(process.argv[2],process.argv[3],r.fail||'',r.errors.length,JSON.stringify(r.rolled),'machines',V.length,s(V),'he',he.length,s(he));r.log.forEach(l=>console.log(l.s,String(l.end).slice(0,700)));V.concat(he).sort((a,b)=>b.s-a.s).slice(0,14).forEach(h=>console.log(h.cm,h.s,h.what.slice(0,90),h.vehicle||'he',h.at,h.doing));await b.close();srv.close();})();
