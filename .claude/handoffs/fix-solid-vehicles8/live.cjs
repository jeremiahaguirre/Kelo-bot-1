// node scripts/live.cjs site label [late] [level]: a page kept open; runs q/<label>.<n>.js (async body, C = clock) in turn, answers in q/<label>.<n>.txt
const path=require('path'),fs=require('fs');const [site,label,late='1',level='high']=process.argv.slice(2);process.argv.length=2;const Q=(process.env.Q || '/tmp/q');process.argv.push('--out',Q);
const {open}=require('./pc-jobs.cjs'),{serve}=require('./perf-lib.cjs'),{chromium}=require('playwright');
(async()=>{const srv=await serve(path.resolve(site)),b=await chromium.launch(),mk=()=>open(`http://127.0.0.1:${srv.address().port}`,b,{day:+(process.env.DAY||200),hour:9,prep:process.env.PREP||'',level,late:late==='1'});
let page=await mk();fs.writeFileSync(`${Q}/${label}.ready`,'');for(let n=1;;){const f=`${Q}/${label}.${n}.js`;if(fs.existsSync(`${Q}/${label}.stop`))break;if(!fs.existsSync(f)){await new Promise(r=>setTimeout(r,150));continue;}
const t=Date.now(),src=fs.readFileSync(f,'utf8');let r;try{if(/^\/\/ fresh/.test(src)){await page.context().close();page=await mk();}r=await page.evaluate('(async()=>{const C=window.__clock;'+src+'\n})()');}catch(e){r='ERR '+String(e.stack).slice(0,600);}
fs.writeFileSync(`${Q}/${label}.${n}.tmp`,(typeof r==='string'?r:JSON.stringify(r))+`\n(${((Date.now()-t)/1000).toFixed(0)} s real)`);fs.renameSync(`${Q}/${label}.${n}.tmp`,`${Q}/${label}.${n}.txt`);n++;}
await b.close();srv.close();process.exit(0)})();
