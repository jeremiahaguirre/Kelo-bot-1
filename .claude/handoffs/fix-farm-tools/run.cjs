// node run.cjs <out.txt> <site dir> <key> <day> [playfile]: one job on High in its own page, traced every 10 game seconds
const path=require('path'),fs=require('fs');const [,,out,site,key,day,evalJs]=process.argv;process.argv.length=2;
const R=(process.env.JOBS||path.join(__dirname,'../../../scripts'))+'/';const {open}=require(R+'all-jobs.cjs'),L=require(R+'all-jobs-list.cjs'),{serve}=require(R+'perf-lib.cjs'),{chromium}=require('playwright');
const log=s=>fs.appendFileSync(out,s+'\n');
if(key.startsWith('cmd:')){const r=require('child_process').spawnSync('bash',['-c',key.slice(4)],{encoding:'utf8',maxBuffer:1e8});log(r.stdout+r.stderr+'\nRESULT '+key.slice(0,40)+' done');process.exit(0);}
(async()=>{const T=Date.now(),srv=await serve(path.resolve(site)),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch();
 const p=await open(base,b,{day:+day,hour:9,prep:'farm',level:'high'});const J=await p.evaluate(a=>__all(a),L.ACTS);if(!J[key])throw new Error('no such job');log('ready '+Math.round((Date.now()-T)/1000)+' s');p.errs.length=0;
 await p.evaluate(run=>{window.__res=null;window.__t0=__clock.now;window.__jump=[];let l={};
  setInterval(()=>{const F=state.farm;for(const k in farmImplMeshes){const m=farmImplMeshes[k],q=[m.position.x,m.position.z,m.rotation.y],o=l[k];if(o){const d=Math.hypot(q[0]-o[0],q[1]-o[1]),a=Math.abs(Math.atan2(Math.sin(q[2]-o[2]),Math.cos(q[2]-o[2])))*57.3;if(d>1||a>12)window.__jump.push(k+' '+((__clock.now-__t0)/1000).toFixed(0)+'s '+d.toFixed(1)+'u '+a.toFixed(0)+'deg');}l[k]=q;}},33);
  (0,eval)('(async () => ('+run+'))')().then(r=>{window.__res={r:r===undefined?'undefined':typeof r==='string'?r:JSON.stringify(r)};},e=>{window.__res={r:'ERROR '+String(e&&e.stack||e).slice(0,300)};});},J[key].run);
 let q;do{q=await p.evaluate(async()=>{const C=window.__clock,t=C.now;while(!window.__res&&C.now-t<10000)await C.go(1000/30);const s=state.botPos,n=(typeof drvLog!=='undefined'?drvLog:[]).slice(-1)[0];return{s:Math.round((C.now-__t0)/100)/10,l:s.x.toFixed(1)+','+s.z.toFixed(1)+' h'+state.botRotY.toFixed(2)+' '+state.moodTitle+' / '+String(state.speechBubble||'').slice(0,70)+' | '+(n?JSON.stringify(n).slice(0,110):''),res:window.__res};});log(q.s+' '+q.l);}while(!q.res&&q.s<1800);
 const fr=await p.evaluate(async()=>{let fr=null;free(60).then(v=>fr=v);while(fr===null)await __clock.go(1000/30);return fr;});
 log('RESULT '+key+' | '+(q.res?q.res.r.slice(0,160):'still at it')+' | '+q.s+' s | free after '+fr+' | jumps '+(await p.evaluate(()=>__jump.join('; ')))+' | errs '+JSON.stringify([...new Set(p.errs)].slice(0,3))+' | real '+Math.round((Date.now()-T)/1000)+' s');
 await b.close();srv.close();process.exit(0);})().catch(e=>{log('RESULT '+key+' | CRASH '+String(e.stack||e).slice(0,400));process.exit(3);});
