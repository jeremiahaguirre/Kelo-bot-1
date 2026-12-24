// node probe.cjs <site> <play.js file: async ({step,arg,wait,free,put,REG,at}) => ...> [max real s] ; prints log
const R=require('path').join(__dirname,'..','..','..','scripts')+'/'; const PARTS=require(R+'solid-parts.cjs'),{serve}=require(R+'perf-lib.cjs');
const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ const src=fs.readFileSync(process.argv[3],'utf8'); const base0=PARTS.v1.play.toString();
 // the parts' own set-up, then this file's body in place of the trips
 const cut=base0.indexOf("// what held it on the way"); 
 const body=base0.slice(0,cut)+"\nconst say = async (w, x) => step(w, async () => x, 1000);\n"+src+"\n}";
 PARTS.probe={play:{toString:()=>body},arg:{...PARTS.v1.arg,...(process.env.ARG?JSON.parse(process.env.ARG):{})},max:+process.argv[4]||100,game:+process.env.GAME||700};
 const {run}=require(R+'solid-check.cjs');   // (after PARTS.probe is there: it takes a copy of the parts)
 const srv=await serve(process.argv[2]),b=await chromium.launch(); const r=await run(b,`http://127.0.0.1:${srv.address().port}`,'probe');
 if(r.fail)console.log('FAIL',r.fail); r.errors.forEach(e=>console.log('ERR',e)); r.log.forEach(l=>console.log(`${l.s}s ${l.what}: ${String(l.end).replace(/\\n/g,'\n')}`)); console.log('game',r.game,'real',r.real);
 r.hits.filter(h=>process.env.ALL||h.vehicle||!/^(seated|lying|boarding)/.test(h.how)).sort((a,b)=>b.s-a.s).slice(0,12).forEach(h=>console.log(h.s+" s",h.cm,h.what,h.at,h.thing,h.how,h.step)); await b.close(); srv.close(); process.exit(0)})();
