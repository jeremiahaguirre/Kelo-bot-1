// node ask.cjs site level late|'' prep 'js expression (async ok)'
const path=require('path'),R=__dirname + '/../../../scripts/',{chromium}=require('playwright'),{serve}=require(R+'perf-lib.cjs'),AJ=require(R+'all-jobs.cjs');
(async()=>{const[site,level,late,prep,ex]=process.argv.slice(2),srv=await serve(path.resolve(site)),b=await chromium.launch(),p=await AJ.open(`http://127.0.0.1:${srv.address().port}`,b,{day:200,hour:9,prep,level,late:late==='late'});
console.log(level,late,JSON.stringify(await p.evaluate(ex),null,0),p.errs);await b.close();srv.close()})().catch(e=>{console.log(String(e.stack).slice(0,600));process.exit(1)});
