// node ret.cjs <out> <site> <STARTS json> [patch.js]: sets down and parks from each start in one page, High, traced
const path=require('path'),fs=require('fs');const [,,out,site,starts,patch]=process.argv;process.argv.length=2;
const R=(process.env.JOBS||path.join(__dirname,'../../../scripts'))+'/';const {open}=require(R+'all-jobs.cjs'),{serve}=require(R+'perf-lib.cjs'),{chromium}=require('playwright');
const src=fs.readFileSync(__dirname+'/ret.play.js','utf8');
(async()=>{const srv=await serve(path.resolve(site)),b=await chromium.launch();const p=await open(`http://127.0.0.1:${srv.address().port}`,b,{day:140,hour:9,prep:'farm',level:'high'});
 if(patch)await p.evaluate(fs.readFileSync(patch,'utf8')+'\n;0');
 for(const s of JSON.parse(starts))fs.appendFileSync(out,(await p.evaluate(src.replace('STARTS',JSON.stringify([s])).replace('TR?','true?')))+'\n');
 fs.appendFileSync(out,'END '+JSON.stringify(p.errs.slice(0,3))+'\n');process.exit(0);})().catch(e=>{fs.appendFileSync(out,'END CRASH '+String(e.stack||e).slice(0,500)+'\n');process.exit(3);});
