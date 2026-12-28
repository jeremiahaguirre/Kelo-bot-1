// aud.js: OPT {jobs:[keys], ms}: each job in turn with the detector of audit.js; what moved with nobody in it, seconds
window.__auditOn=1; const Jm=window.__opt.map; window.again=async f=>{let r,n=0;do{r=await f();}while((r==='again'||r==='more')&&++n<6);return r;}; window.free=async()=>{for(let i=0;i<200&&(state.isBusy||state.isPracticing||state.isBuilding);i++)await wait(500);};
for(const [k,ex] of Object.entries(Jm)){ __aud={}; let d=null; const t0=C.now; try{ (0,eval)('(async()=>('+ex+'))()').then(r=>d='r '+String(typeof r==='object'?JSON.stringify(r):r).slice(0,60),x=>d='ERR '+String(x.stack).slice(0,160)); }catch(x){d='SYN '+x.message;}
 while(!d&&C.now-t0<(__opt.ms||240000))await C.go(1000/30);
 out.push('## '+k+' '+((C.now-t0)/1000).toFixed(0)+' s '+(d||'still going')); for(const [a,n] of Object.entries(__aud)) if(n>8) out.push('   '+(n/30).toFixed(1)+' s  '+a);
 if(!d) break; }
