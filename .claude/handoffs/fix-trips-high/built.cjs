// built.cjs <site> <out.json> <parts>: trips of solid-check with every landmark built (LATER of origin/fix/play-check8 scripts/all-jobs.cjs), env SEED LA LEVEL
const R=require('path').join(__dirname,'..','..','..','scripts')+'/',fs=require('fs'),P=require(R+'solid-parts.cjs'),{serve}=require(R+'perf-lib.cjs');
const {chromium}=require(require.resolve('playwright')); const L=fs.readFileSync(__dirname+'/later.js','utf8'),[site,out,what]=process.argv.slice(2),names=what.split(',');
for(const n of names){const t=P[n].play.toString(),k=[ 'await free();\n  for (const n of arg.fleet)','for (const [name, stops] of arg.trips)'].find(x=>t.includes(x));if(!k)throw new Error('no place for it in '+n);
 const q=t.replace(k,()=>`(${L})({ late: true, built: 0 }); await wait(2000); { const lt = keloLongTermApi.liveLongTerm(localStorage); await step('landmarks', async () => lt.megaCompleted.length + ' of ' + keloLongTermApi.MEGA_PROJECTS.length + ' ' + lt.megaCompleted, 1000); }\n  `+k);P[n+'B']={...P[n],play:{toString:()=>q}};}
const {run,version}=require(R+'solid-check.cjs');
(async()=>{const srv=await serve(site),b=await chromium.launch(),o=[];for(const n of names){const r=await run(b,`http://127.0.0.1:${srv.address().port}`,n+'B').catch(e=>({log:[],hits:[],errors:[],fail:String(e).slice(0,300)}));r.name=n;o.push(r);console.log(version(),n,r.fail||'',r.level,r.errors.length,'errors',r.real+' s real');r.log.forEach(l=>console.log(`   ${l.s} s ${l.what}: ${String(l.end).slice(0,700)}`));}
fs.writeFileSync(out,JSON.stringify(o));await b.close();srv.close();process.exit(0);})();
